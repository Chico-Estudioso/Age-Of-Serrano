/**
 * El robot de «Publicar en el juego» (docs/PUBLICAR.md): recoge de la nube lo
 * que el autor publica desde el panel y lo mete en el repositorio. Lo lanza
 * `.github/workflows/publicar.yml`; la PR, las pruebas y la fusión van allí.
 *
 *   node tools/campaigns/publish.ts pendiente
 *     `id=<id>` si hay una publicación que el juego no tiene; si no, `id=`.
 *   node tools/campaigns/publish.ts instalar <id> <resumen.md>
 *     La descarga, la comprueba y la deja en `src/data/campaigns/` y `public/`.
 *     Escribe en <resumen.md> lo que cuenta la PR.
 *   node tools/campaigns/publish.ts revisar <informe.json> <resumen.md>
 *     Mira el informe de `vitest --reporter=json`. Si solo fallan pruebas de diseño
 *     de misiones (`[durotan/<mapa>]`), las apunta en `published.json` (y en el
 *     resumen) para revisarlas y acaba bien; si falla cualquier otra cosa, acaba mal.
 *
 * Lee Firestore sin cuenta: las reglas dejan leer lo publicado, que va a ser
 * público de todas formas (docs/DECISIONS.md, 2026-12-22).
 */
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Published } from '../../src/data/published';
import { readCampaignPackage } from '../../src/editor/campaign-package.ts';
import { campaignVersion } from '../../src/editor/campaign-version.ts';
import {
  mediaPart,
  type Publication,
  PUBLICATION_PATH,
  publicationPart,
  readPublication,
  sha256,
} from '../../src/editor/publication.ts';
import { mediaFile } from '../../src/game/media-paths.ts';
import { type AudioKind, ffmpegToAac } from './install.ts';

const ROOT = join(import.meta.dirname, '../..');
const PROJECT = 'age-of-serrano';
const PUBLISHED_FILE = 'src/data/campaigns/published.json';

/** Lee un documento: sus campos, o null si no está. */
export type ReadDoc = (path: string) => Promise<Record<string, unknown> | null>;

type RestValue = Record<string, unknown>;

/** Los campos de un documento de la API REST de Firestore, en valores normales. */
export function plainFields(fields: Readonly<Record<string, RestValue>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => {
      if ('integerValue' in value) return [key, Number(value.integerValue)];
      if ('bytesValue' in value) {
        return [key, new Uint8Array(Buffer.from(String(value.bytesValue), 'base64'))];
      }
      return [key, Object.values(value)[0]];
    }),
  );
}

/** Firebase dice que no: aún tiene las reglas de antes de este botón. */
export class MissingRules extends Error {
  constructor() {
    super('Firebase aún no tiene las reglas nuevas (docs/PUBLICAR.md, "Una sola vez")');
  }
}

/** Firestore por su API REST, sin cuenta. */
export function publicFirestore(project = PROJECT): ReadDoc {
  const root = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
  return async (path) => {
    const response = await fetch(`${root}/${path}`);
    if (response.status === 404) return null;
    if (response.status === 403) throw new MissingRules();
    if (!response.ok) throw new Error(`Firestore respondió ${response.status} (${path})`);
    const doc = (await response.json()) as { fields?: Record<string, RestValue> };
    return plainFields(doc.fields ?? {});
  };
}

const readJson = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
const jsonText = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;
/**
 * El guion y los mapas, sin sangrar: el workflow les pasa Prettier, que así deja
 * una línea por unidad y edificio (como los demás), y en la PR se ve lo que cambia.
 */
const compactText = (value: unknown): string => `${JSON.stringify(value)}\n`;

function readPublished(root: string): Published {
  return readJson(join(root, PUBLISHED_FILE)) as Published;
}

/** La publicación que hay en la nube si el juego no la tiene todavía; si no, null. */
export async function pendingPublication(read: ReadDoc, root = ROOT): Promise<Publication | null> {
  const fields = await read(PUBLICATION_PATH);
  if (!fields) return null;
  const publication = readPublication(fields);
  if (!publication) throw new Error('la ficha de la publicación no se entiende');
  return publication.id === readPublished(root).id ? null : publication;
}

async function download(
  read: ReadDoc,
  parts: number,
  path: (n: number) => string,
  hash: string,
  what: string,
): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  for (let n = 0; n < parts; n++) {
    const datos = (await read(path(n)))?.datos;
    if (!(datos instanceof Uint8Array))
      throw new Error(`falta un trozo de ${what}: publica otra vez`);
    chunks.push(datos);
  }
  const data = new Uint8Array(Buffer.concat(chunks));
  if ((await sha256(data)) !== hash) throw new Error(`${what} ha llegado mal: publica otra vez`);
  return data;
}

export interface InstalledPublication {
  /** Los mapas escritos, los quitados y los archivos nuevos y cambiados. */
  maps: string[];
  removed: string[];
  newMedia: string[];
  changedMedia: string[];
}

/** Mete la publicación en el repositorio; falla, con el motivo en español, si no se puede. */
export async function installPublication(
  publication: Publication,
  read: ReadDoc,
  {
    root = ROOT,
    toAac = ffmpegToAac,
  }: { root?: string; toAac?: (data: Uint8Array, kind: AudioKind) => Uint8Array } = {},
): Promise<InstalledPublication> {
  const published = readPublished(root);
  const folder = join(root, 'src/data/campaigns', publication.campaign);
  const current = readFolder(folder);
  // Solo encima de la versión de la que sale (o de una publicación anterior de la misma copia).
  const version = current ? campaignVersion(current) : '';
  const follows = publication.after.includes(published.id) && version === published.version;
  if (version !== publication.base && !follows) {
    throw new Error(
      'el juego ha cambiado desde que se hizo tu copia. Recarga el juego, pulsa «Poner al día mi copia» y publica otra vez',
    );
  }

  const zip = await download(
    read,
    publication.parts,
    publicationPart,
    publication.hash,
    'la campaña',
  );
  const pack = await readCampaignPackage(zip);
  const script = pack.campaign as { id?: unknown; nodes?: { map?: unknown }[] };
  const nodes = (script.nodes ?? []).map((n) => String(n.map));
  if (script.id !== publication.campaign || nodes.length === 0) {
    throw new Error('el guion no es el de la campaña que dice la ficha');
  }
  const maps: Record<string, unknown> = {};
  for (const map of nodes) {
    const data = publication.maps.includes(map) ? pack.maps[map] : current?.maps[map];
    if (data === undefined) throw new Error(`falta el mapa ${map}: publica otra vez`);
    maps[map] = data;
  }
  if (campaignVersion({ campaign: script, maps }) !== publication.version) {
    throw new Error(
      'lo que quedaría no es lo que se publicó. Recarga el juego, pulsa «Poner al día mi copia» y publica otra vez',
    );
  }

  // Los archivos, antes de escribir nada: si falta uno, el repositorio se queda como estaba.
  const media: { path: string; data: Uint8Array; hash: string }[] = [];
  for (const m of publication.media) {
    if (published.media[m.path] === m.hash) continue;
    const data = await download(read, m.parts, (n) => mediaPart(m.hash, n), m.hash, m.path);
    const file = mediaFile(m.path, data);
    if (!file) throw new Error(`${m.path} no es lo que dice su nombre`);
    const kind: AudioKind = m.path.startsWith('musica/') ? 'musica' : 'voz';
    media.push({ path: m.path, hash: m.hash, data: file === m.path ? data : toAac(data, kind) });
  }

  mkdirSync(folder, { recursive: true });
  if (JSON.stringify(current?.campaign) !== JSON.stringify(script)) {
    writeFileSync(join(folder, 'campana.json'), compactText(script));
  }
  for (const map of publication.maps) {
    writeFileSync(join(folder, `${map}.json`), compactText(maps[map]));
  }
  const removed = Object.keys(current?.maps ?? {}).filter((map) => !nodes.includes(map));
  for (const map of removed) rmSync(join(folder, `${map}.json`));
  const newMedia: string[] = [];
  const changedMedia: string[] = [];
  for (const m of media) {
    const target = join(root, 'public', m.path);
    (existsSync(target) ? changedMedia : newMedia).push(m.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, m.data);
  }
  const key = (map: string) => `${publication.campaign}/${map}`;
  const gone = new Set(removed.map(key));
  const next: Published = {
    id: publication.id,
    version: publication.version,
    date: publication.date,
    media: sorted({
      ...published.media,
      ...Object.fromEntries(media.map((m) => [m.path, m.hash])),
    }),
    maps: [...new Set([...published.maps, ...publication.maps.map(key)])]
      .filter((map) => !gone.has(map))
      .sort(),
    review: published.review.filter((map) => !gone.has(map)),
  };
  writeFileSync(join(root, PUBLISHED_FILE), jsonText(next));
  return { maps: publication.maps, removed, newMedia, changedMedia };
}

function sorted(media: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(media).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** La campaña que hay en el repositorio, o null si no está. */
function readFolder(folder: string): { campaign: unknown; maps: Record<string, unknown> } | null {
  if (!existsSync(join(folder, 'campana.json'))) return null;
  const maps: Record<string, unknown> = {};
  for (const file of readdirSync(folder)) {
    if (file.endsWith('.json') && file !== 'campana.json') {
      maps[file.slice(0, -'.json'.length)] = readJson(join(folder, file));
    }
  }
  return { campaign: readJson(join(folder, 'campana.json')), maps };
}

/** Lo que cuenta la PR, con los apartados de la plantilla. */
export function pullRequestBody(publication: Publication, done: InstalledPublication): string {
  const list = (title: string, items: readonly string[]) =>
    items.length > 0 ? [`- ${title}: ${items.map((i) => `\`${i}\``).join(', ')}`] : [];
  const what = [
    ...list('Mapas cambiados o nuevos', done.maps),
    ...list('Mapas quitados', done.removed),
    ...(done.newMedia.length > 0 ? [`- Voces y archivos nuevos: ${done.newMedia.length}`] : []),
    ...list('Voces y archivos cambiados', done.changedMedia),
  ];
  // CLAUDE.md: lo que no es del autor va en CREDITS.md con su licencia.
  const credits = [...done.newMedia, ...done.changedMedia].filter((p) => !p.startsWith('voces/'));
  return `## Qué hace esta PR
Mete en el juego lo publicado desde el panel de administrador (campaña \`${publication.campaign}\`, publicación \`${publication.id}\`; \`docs/PUBLICAR.md\`).

${what.length > 0 ? what.join('\n') : '- Solo cambia el guion de la campaña'}

## Tarea del ROADMAP
Ninguna: es contenido del autor, no una tarea.

## Cómo probarlo
Con el juego desplegado, en el menú de campaña.

## Lista de comprobación
- [x] Lint, tipos, pruebas, build y tamaño, en verde antes de fusionar (los pasa el propio robot)
${credits.length > 0 ? `- [ ] Apuntar en \`CREDITS.md\` los que no sean del autor: ${credits.map((p) => `\`${p}\``).join(', ')}\n` : ''}`;
}

/** El informe de \`vitest --reporter=json\`: lo que se mira de él. */
export interface TestReport {
  testResults: {
    name: string;
    status: string;
    message?: string;
    assertionResults: { status: string; ancestorTitles: string[]; fullName: string }[];
  }[];
}

/**
 * Separa los fallos: los de las pruebas de diseño de una misión (llevan
 * `[<campaña>/<mapa>]` en su título) y los demás, que no dejan publicar.
 */
export function sortFailures(report: TestReport): { review: string[]; blocking: string[] } {
  const review = new Set<string>();
  const blocking: string[] = [];
  for (const file of report.testResults) {
    const failed = file.assertionResults.filter((t) => t.status === 'failed');
    if (file.status === 'failed' && failed.length === 0) {
      blocking.push(`${file.name}: ${file.message ?? 'no se ha podido ejecutar'}`);
    }
    for (const test of failed) {
      const tag = test.ancestorTitles
        .map((title) => /\[([a-z0-9-]+\/[a-z0-9-]+)\]$/.exec(title)?.[1])
        .find(Boolean);
      if (tag) review.add(tag);
      else blocking.push(test.fullName);
    }
  }
  return { review: [...review].sort(), blocking };
}

/** Apunta en `published.json` las misiones cuyas pruebas hay que poner al día. */
export function addReview(review: readonly string[], root = ROOT): void {
  const published = readPublished(root);
  const next = { ...published, review: [...new Set([...published.review, ...review])].sort() };
  writeFileSync(join(root, PUBLISHED_FILE), jsonText(next));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, first, second] = process.argv.slice(2);
  try {
    if (command === 'pendiente') {
      const id = await pendingPublication(publicFirestore()).then(
        (p) => p?.id ?? '',
        (error: unknown) => {
          // Sin las reglas nuevas aún no se puede haber publicado nada: no es un fallo.
          if (!(error instanceof MissingRules)) throw error;
          console.error(error.message);
          return '';
        },
      );
      console.log(`id=${id}`);
    } else if (command === 'instalar' && first && second) {
      const read = publicFirestore();
      const publication = await pendingPublication(read);
      if (publication?.id !== first) {
        throw new Error('mientras tanto se ha publicado otra cosa: va esa en su lugar');
      }
      const done = await installPublication(publication, read);
      writeFileSync(second, pullRequestBody(publication, done));
      console.log(done);
    } else if (command === 'revisar' && first && second) {
      const { review, blocking } = sortFailures(readJson(first) as TestReport);
      if (blocking.length > 0) {
        throw new Error(`no pasa las pruebas del juego: ${blocking.slice(0, 3).join('; ')}`);
      }
      if (review.length > 0) {
        addReview(review);
        const list = review.map((map) => `\`${map}\``).join(', ');
        appendFileSync(
          second,
          `- [ ] Pruebas de diseño por poner al día (la misión ya no es como decían): ${list}\n`,
        );
      }
      console.log(review.length > 0 ? `Por revisar: ${review.join(', ')}` : 'Nada que revisar.');
    } else {
      throw new Error(
        'Uso: publish.ts pendiente | instalar <id> <resumen.md> | revisar <informe> <resumen.md>',
      );
    }
  } catch (error) {
    // La última línea es la que sale en el panel (el workflow la pone en el título de la PR).
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
