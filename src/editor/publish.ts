import { parseCampaign } from '../data/campaign-format';
import type { CampaignData } from '../data/campaigns';
import { voiceUrl } from '../data/characters';
import { type MapFile, readMap } from '../data/map-format';
import type { Published } from '../data/published';
import {
  type AssembledCampaign,
  type CampaignDraft,
  campaignVersion,
  type PublishedDraft,
  uniqueId,
} from './campaign-doc';
import { fillAudioNames } from './dialog-doc';
import { lineTexts, sameWords } from './library';
import { type PieceHashes, pieceHashes } from './map-merge';
import { missionMediaPaths } from './mission-package';
import { newPublicationId, type Publication, publicationBranch, sha256 } from './publication';
import { makeZip, type ZipEntry } from './zip';

/**
 * «Publicar en el juego» (docs/PUBLICAR.md), la parte del panel: qué cambia una
 * campaña tuya respecto a la del juego y qué hay que subir. No toca la nube
 * (eso es `src/team/publications.ts`) ni el repositorio (`tools/campaigns/publish.ts`).
 */
export interface PublishPlan {
  /** La ficha, sin los trozos ni los datos de cada archivo que pone quien la sube. */
  publication: Omit<Publication, 'parts' | 'hash' | 'media'>;
  /** El guion y los mapas que cambian. */
  zip: Uint8Array;
  /** Los archivos de este navegador que el juego no tiene o tiene de otra manera. */
  media: PlannedMedia[];
  /** Los nombres de los mapas que cambian, los nuevos y los que se quitan. */
  changed: string[];
  added: string[];
  removed: string[];
  /** El guion también cambia (el orden, las escenas, la aldea, la descripción…). */
  order: boolean;
  /** Las líneas que aún no tienen voz, ni aquí ni en el juego. */
  silent: number;
  /** Lo que se apunta en tu campaña al publicarla. */
  record: PublishedDraft;
}

export interface PlannedMedia {
  path: string;
  hash: string;
  data: Uint8Array;
  /** El juego ya tiene uno con ese nombre: se cambia. */
  replaces: boolean;
}

export type PlanResult =
  | { kind: 'ok'; plan: PublishPlan }
  /** No se puede publicar así, y por qué. */
  | { kind: 'problem'; problem: string };

/** Dos líneas distintas con el mismo archivo de voz: una diría lo de la otra. */
export function sharedVoice(maps: readonly MapFile[]): string | null {
  const said = new Map<string, { text: string; map: string }>();
  for (const map of maps) {
    const lines = [
      ...map.dialogs.flatMap((d) => d.lines),
      ...map.cinematics.flatMap((c) => c.events.flatMap((e) => (e.type === 'line' ? [e] : []))),
    ];
    for (const line of lines) {
      if (!line.audio) continue;
      const before = said.get(line.audio);
      if (before && before.text !== line.text) {
        const where = before.map === map.name ? map.name : `${before.map} y ${map.name}`;
        return `dos líneas distintas usan la misma voz, «${line.audio}» (${where}): cámbiale el nombre a una en el editor`;
      }
      said.set(line.audio, { text: line.text, map: map.name });
    }
  }
  return null;
}

/**
 * El mapa con un nombre de voz en cada línea. A la que no lo tenía no se le da el
 * de una voz que dice otra frase: sonaría con ella. `said`: lo que dice la voz con
 * ese nombre (null si no hay o no se sabe).
 */
export function nameVoices(map: MapFile, said: (name: string) => string | null): MapFile {
  const own = lineTexts(map);
  const taken = new Set<string>();
  for (;;) {
    const named = fillAudioNames(map, taken);
    const before = taken.size;
    for (const [name, text] of lineTexts(named)) {
      const other = own.has(name) ? null : said(name);
      if (other !== null && !sameWords(other, text)) taken.add(name);
    }
    if (taken.size === before) return named;
  }
}

/** Publicaciones seguidas, sin recargar el juego, de las que se acuerda una copia. */
const MAX_SENT = 20;

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** El mapa como lo lee el juego, o null si no se entiende. */
function canonical(raw: unknown): MapFile | null {
  try {
    return readMap(raw);
  } catch {
    return null;
  }
}

/**
 * El nombre fijo de cada mapa de tu copia. Los que salieron de un mapa del
 * juego conservan el suyo aunque les hayas cambiado el título: con él se guarda
 * el progreso de los jugadores. `ids`: los que saldrían de sus títulos.
 */
function gameIds(draft: CampaignDraft, ids: readonly string[], game: CampaignData): string[] {
  const key = (hashes: PieceHashes) => JSON.stringify(Object.entries(hashes).sort());
  const originals = new Map<string, string>();
  for (const [id, raw] of Object.entries(game.maps)) {
    const map = canonical(raw);
    if (map) originals.set(key(pieceHashes(map)), id);
  }
  const fixed = draft.missions.map((mission) => {
    const base = draft.source?.game?.[mission];
    return base ? originals.get(key(base)) : undefined;
  });
  const used = new Set(fixed.filter((id) => id !== undefined));
  return ids.map((id, k) => {
    // Dos copias del mismo mapa: la primera se queda con su nombre.
    const kept = fixed[k];
    if (kept !== undefined && fixed.indexOf(kept) === k) return kept;
    const fresh = uniqueId(id, used, 'mision');
    used.add(fresh);
    return fresh;
  });
}

/**
 * Compara tu campaña (ya montada y comprobada, `assembleCampaign`) con la del
 * juego y prepara lo que hay que subir. `stored` da un archivo de este
 * navegador: los que no están se quedan como estén en el juego.
 */
export async function planPublication(
  draft: CampaignDraft,
  built: Extract<AssembledCampaign, { kind: 'ok' }>,
  deps: {
    /** Las campañas del juego, por su id. */
    games: Readonly<Record<string, CampaignData>>;
    published: Published;
    stored: (path: string) => Promise<Uint8Array | null>;
    /** Lo que dice una voz de este navegador (null si no está o no se sabe). */
    said?: (path: string) => string | null;
    now: number;
    random: number;
  },
): Promise<PlanResult> {
  const { published } = deps;
  // La suya del juego, aunque le hayas cambiado el nombre a tu copia.
  const id = draft.source?.campaign ?? String(built.campaign.id);
  const game = deps.games[id] ?? null;
  // Lo que esta copia ha publicado y quizá no estaba aún en el juego cargado.
  const sent = draft.published ? [draft.published.id, ...(draft.published.previous ?? [])] : [];
  // Si lo que tiene el juego salió de esta copia, no hay nada que traer.
  const ours = (version: string) => sent.includes(published.id) && published.version === version;
  const current = game ? campaignVersion(game) : '';
  if (game && draft.source?.version !== current && !ours(current)) {
    return {
      kind: 'problem',
      problem:
        'el juego trae cambios que tu copia no tiene. Pulsa antes «Poner al día mi copia» (en Campañas del juego) y vuelve a publicar',
    };
  }
  // Cada línea, con su nombre de voz fijo: así lo que se grabe después sigue enganchado.
  const titles = Object.keys(built.maps);
  const ids = game ? gameIds(draft, titles, game) : titles;
  const named = {
    ...built.campaign,
    id,
    nodes: (built.campaign.nodes as object[]).map((node, k) => ({ ...node, map: ids[k] })),
  };
  const inGame = new Map(
    Object.values(game?.maps ?? {}).flatMap((raw) => {
      const map = canonical(raw);
      return map ? [...lineTexts(map)] : [];
    }),
  );
  const said = (name: string) => deps.said?.(voiceUrl(name)!) ?? inGame.get(name) ?? null;
  const maps = Object.fromEntries(ids.map((m, k) => [m, nameVoices(built.parsed[k]!, said)]));
  const shared = sharedVoice(Object.values(maps));
  if (shared) return { kind: 'problem', problem: shared };

  const before = Object.fromEntries(
    Object.entries(game?.maps ?? {}).map(([m, raw]) => [m, canonical(raw)]),
  );
  const nodes = game ? parseCampaign(game.campaign, game.maps).campaign.nodes : [];
  const dirty = ids.filter((m) => !before[m] || !same(before[m], maps[m]));
  // El guion, igual que el del juego si dice lo mismo (aunque esté escrito de otra forma).
  const { campaign } = parseCampaign(named, maps);
  const order = !game || !same(parseCampaign(game.campaign, game.maps).campaign, campaign);

  const media: PlannedMedia[] = [];
  const voiced = new Set<string>();
  const paths = new Set(Object.values(maps).flatMap(missionMediaPaths));
  for (const path of paths) {
    const data = await deps.stored(path);
    if (data) {
      const hash = await sha256(data);
      if (published.media[path] !== hash) {
        media.push({ path, hash, data, replaces: path in published.media });
      }
    }
    if (data || path in published.media) voiced.add(path);
  }

  // Lo que quedará en el juego: lo que no cambia, tal como está; lo demás, lo nuestro.
  const script = order ? named : game.campaign;
  const next = {
    campaign: script,
    maps: Object.fromEntries(
      ids.map((m) => [m, dirty.includes(m) ? (maps[m] as unknown) : game!.maps[m]]),
    ),
  };
  const version = campaignVersion(JSON.parse(JSON.stringify(next)) as CampaignData);
  const text = (value: unknown) => new TextEncoder().encode(`${JSON.stringify(value)}\n`);
  const entries: ZipEntry[] = [
    { name: 'campana.json', data: text(script) },
    ...dirty.map((m) => ({ name: `mapas/${m}.json`, data: text(maps[m]) })),
  ];
  const publication: PublishPlan['publication'] = {
    id: newPublicationId(deps.now, deps.random),
    campaign: id,
    name: draft.name,
    base: current,
    after: sent.slice(0, MAX_SENT),
    version,
    maps: dirty,
    date: deps.now,
  };
  const name = (m: string) => maps[m]!.name;
  return {
    kind: 'ok',
    plan: {
      publication,
      zip: makeZip(entries),
      media,
      changed: dirty.filter((m) => before[m]).map(name),
      added: dirty.filter((m) => !before[m]).map(name),
      removed: nodes.filter((n) => !(n.map in maps)).map((n) => before[n.map]?.name ?? n.map),
      order,
      silent: [...paths].filter((p) => p.startsWith('voces/') && !voiced.has(p)).length,
      record: {
        id: publication.id,
        date: deps.now,
        campaign: id,
        version,
        ...(sent.length > 0 ? { previous: sent.slice(0, MAX_SENT) } : {}),
        maps: Object.fromEntries(draft.missions.map((m, k) => [m, pieceHashes(maps[ids[k]!]!)])),
      },
    },
  };
}

/** ¿Hay algo que publicar? */
export function planEmpty(plan: PublishPlan): boolean {
  return plan.publication.maps.length === 0 && !plan.order && plan.media.length === 0;
}

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** Lo que se va a publicar, en líneas, para confirmarlo antes. */
export function planSummary(plan: PublishPlan): string[] {
  const lines: string[] = [];
  const maps = (names: readonly string[], one: string, many: string) => {
    if (names.length > 0) {
      lines.push(`${count(names.length, one, many)}: ${names.join(', ')}`);
    }
  };
  maps(plan.changed, 'mapa cambiado', 'mapas cambiados');
  maps(plan.added, 'mapa nuevo', 'mapas nuevos');
  maps(plan.removed, 'mapa que se quita', 'mapas que se quitan');
  if (plan.order && plan.publication.base) {
    lines.push('El guion de la campaña (el orden, las escenas, la aldea o su descripción)');
  }
  const voices = plan.media.filter((m) => m.path.startsWith('voces/'));
  const fresh = voices.filter((m) => !m.replaces).length;
  const again = voices.length - fresh;
  if (fresh > 0) lines.push(count(fresh, 'voz nueva', 'voces nuevas'));
  if (again > 0) lines.push(count(again, 'voz cambiada', 'voces cambiadas'));
  const others = plan.media.length - voices.length;
  if (others > 0) {
    lines.push(
      count(
        others,
        'retrato, música o ilustración',
        'archivos más (retratos, música o ilustraciones)',
      ),
    );
  }
  return lines;
}

/**
 * Cuando este navegador ya tiene el juego con lo que publicaste, tu copia pasa
 * a salir de esa versión: así «Poner al día» solo trae lo que haya cambiado
 * después. Si después se publicó otra cosa sin pasar por la tuya, se olvida.
 */
export function settlePublished(
  draft: CampaignDraft,
  published: Pick<Published, 'id' | 'date'>,
  game: Readonly<Record<string, CampaignData>>,
): CampaignDraft {
  const mine = draft.published;
  if (!mine || published.date < mine.date) return draft;
  const rest = { ...draft };
  delete rest.published;
  const data = game[mine.campaign];
  if (published.id !== mine.id || !data) return rest;
  const version = campaignVersion(data);
  return {
    ...rest,
    source: {
      campaign: mine.campaign,
      // Si no es la misma, hay algo más nuevo: que se vea que hay que ponerla al día.
      version: version === mine.version ? version : `publicada:${mine.id}`,
      game: mine.maps,
    },
  };
}

/** Cómo va una publicación, por su PR en GitHub. */
export type PublicationState =
  /** El robot aún no la ha cogido (o no se puede saber). */
  | { kind: 'cola' }
  | { kind: 'probando'; url: string }
  /** Ya está en el juego: falta que se despliegue y que este navegador lo cargue. */
  | { kind: 'publicada'; url: string }
  | { kind: 'fallo'; reason: string; url: string };

export const REPO = 'Chico-Estudioso/Age-Of-Serrano';
/** Con lo que empieza el título de la PR cuando el robot no ha podido publicarla. */
export const FAILED_TITLE = 'No publicado: ';

/** Dónde lo mira el panel (la API pública de GitHub, sin cuenta). */
export function publicationQuery(id: string): string {
  const head = encodeURIComponent(`${REPO.split('/')[0]}:${publicationBranch(id)}`);
  return `https://api.github.com/repos/${REPO}/pulls?state=all&head=${head}`;
}

/** Lo que dice la lista de PRs de esa rama. */
export function publicationState(pulls: unknown): PublicationState {
  const pr = (Array.isArray(pulls) ? pulls[0] : null) as {
    title?: unknown;
    html_url?: unknown;
    merged_at?: unknown;
  } | null;
  if (!pr || typeof pr.title !== 'string') return { kind: 'cola' };
  const url = typeof pr.html_url === 'string' ? pr.html_url : `https://github.com/${REPO}/pulls`;
  if (pr.merged_at) return { kind: 'publicada', url };
  if (pr.title.startsWith(FAILED_TITLE)) {
    return { kind: 'fallo', reason: pr.title.slice(FAILED_TITLE.length), url };
  }
  return { kind: 'probando', url };
}
