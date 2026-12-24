import { CHARACTERS } from '../data/characters';
import type { MapFile } from '../data/map-format';
import {
  MAX_TEXT,
  type MissionLine,
  missionLines,
  newVoiceRequest,
  type VoiceRequest,
  withVoiceNames,
} from './voices';

/**
 * El reparto (docs/TEAM_DESIGN.md, fase 5): un personaje de la campaña se le da
 * a una persona con todas sus líneas, de todas las misiones. Quién hace cada
 * personaje se sabe por sus líneas pedidas (`reparto`), sin otro documento.
 */

/** Una misión de la campaña, en el orden en que se juegan. */
export interface CastMission {
  mapId: string;
  campaign: string;
  map: MapFile;
}

/** Una campaña con sus misiones: una del juego o una de las que el autor tiene en su panel. */
export interface CastCampaign {
  name: string;
  maps: readonly { id: string; map: MapFile }[];
}

const audiosOf = (map: MapFile): string[] => missionLines(map).flatMap((l) => l.audio ?? []);

/**
 * Las misiones cuyas líneas se reparten, sin repetir: las del juego en su orden
 * (con la copia del autor en lugar de la del juego si la tiene, que es la que
 * está al día) y luego las que solo están en sus campañas. Dos mapas son el
 * mismo si comparten alguna voz.
 */
export function castMissions(
  game: readonly CastCampaign[],
  drafts: readonly CastCampaign[],
): CastMission[] {
  const out: CastMission[] = [];
  const own = drafts.flatMap((d) =>
    d.maps.map(({ id, map }) => ({ mapId: id, campaign: d.name, map, audios: audiosOf(map) })),
  );
  const ownByAudio = new Map<string, (typeof own)[number]>();
  for (const m of own) for (const a of m.audios) if (!ownByAudio.has(a)) ownByAudio.set(a, m);
  const used = new Set<string>();
  const add = (mission: CastMission) => {
    if (used.has(mission.mapId)) return;
    used.add(mission.mapId);
    out.push({ mapId: mission.mapId, campaign: mission.campaign, map: mission.map });
  };
  for (const c of game) {
    for (const { id, map } of c.maps) {
      const copy = audiosOf(map).flatMap((a) => ownByAudio.get(a) ?? [])[0];
      add({ mapId: copy?.mapId ?? id, campaign: c.name, map: copy?.map ?? map });
    }
  }
  own.forEach(add);
  return out;
}

/** Una línea de un personaje, con dónde va y lo que se dice justo antes. */
export interface CastLine extends MissionLine {
  audio: string;
  mapId: string;
  campaign: string;
  mission: string;
  /** Su sitio en la campaña, para grabarlas en orden. */
  order: number;
  /** Lo que dice otro justo antes (vacío si abre ella). */
  before: string;
}

/** Un personaje con todas sus líneas. */
export interface CastRole {
  id: string;
  name: string;
  lines: CastLine[];
}

/** Sitio para las líneas de cada misión en `order`. */
const LINES_PER_MISSION = 1000;

/** El diálogo o la cinemática de una línea: su `where` sin el número. */
const sceneOf = (where: string): string => where.slice(0, where.lastIndexOf(':'));

/**
 * Los personajes de esas misiones, de más a menos líneas. Una voz (un nombre de
 * audio) cuenta una vez: en la primera misión que la tenga. Los que se llaman
 * igual son el mismo aunque cambie su id (Titoh, antes y después de liberarlo).
 */
export function castRoles(
  missions: readonly CastMission[],
  global: readonly { id: string; name: string }[] = CHARACTERS,
): CastRole[] {
  const seen = new Set<string>();
  const byId = new Map<string, CastLine[]>();
  missions.forEach(({ mapId, campaign, map }, m) => {
    const lines = missionLines(withVoiceNames(map).map, global);
    lines.forEach((line, k) => {
      const audio = line.audio;
      if (!audio || seen.has(audio)) return;
      seen.add(audio);
      const prior = lines[k - 1];
      const before =
        prior && prior.character !== line.character && sceneOf(prior.where) === sceneOf(line.where)
          ? `${prior.characterName}: «${prior.text}»`
          : '';
      const own: CastLine = {
        ...line,
        audio,
        mapId,
        campaign,
        mission: map.name,
        order: m * LINES_PER_MISSION + k,
        before,
      };
      byId.set(line.character, [...(byId.get(line.character) ?? []), own]);
    });
  });
  const byName = new Map<string, CastRole>();
  for (const [id, lines] of byId) {
    const name = usualName(lines);
    const same = byName.get(name);
    if (same) same.lines = [...same.lines, ...lines].sort((a, b) => a.order - b.order);
    else byName.set(name, { id, name, lines });
  }
  return [...byName.values()].sort(
    (a, b) => b.lines.length - a.lines.length || a.name.localeCompare(b.name),
  );
}

/** Cómo se llama casi siempre (en alguna misión puede salir como «¿?» o «El capataz»). */
function usualName(lines: readonly CastLine[]): string {
  const times = new Map<string, number>();
  for (const l of lines) times.set(l.characterName, (times.get(l.characterName) ?? 0) + 1);
  return [...times].sort((a, b) => b[1] - a[1])[0]![0];
}

/** Lo que se ha pedido de cada voz, por el nombre de su audio. */
export function requestsByAudio(
  requests: readonly VoiceRequest[],
): ReadonlyMap<string, VoiceRequest> {
  return new Map(requests.map((r) => [r.ruta, r]));
}

/** Ya hay audio suyo en la nube: no se vuelve a pedir, que se perdería. */
const hasAudio = (r: VoiceRequest): boolean => r.estado === 'enviada' || r.estado === 'aceptada';

/** Cómo va un personaje: quién lo hace y cuántas de sus líneas pedidas ha enviado ya. */
export interface RoleProgress {
  /** Correo de quien lo hace, o null si no lo hace nadie. */
  who: string | null;
  asked: number;
  sent: number;
}

export function roleProgress(
  role: CastRole,
  asked: ReadonlyMap<string, VoiceRequest>,
): RoleProgress {
  const own = role.lines.flatMap((l) => asked.get(l.audio) ?? []);
  const cast = own.filter((r) => r.reparto !== '');
  const who = cast[0]?.reparto ?? null;
  const his = who ? own.filter((r) => r.reparto === who) : [];
  return { who, asked: his.length, sent: his.filter(hasAudio).length };
}

/** Lo que hay que escribir en la nube para un cambio de reparto. */
export interface CastPlan {
  /** Líneas que se piden (o se vuelven a pedir), ya con todo. */
  ask: VoiceRequest[];
  /** Con audio ya enviado: solo se apunta de quién es ahora el personaje. */
  mark: { id: string; reparto: string }[];
  /** Se quitan: nadie ha enviado nada. */
  drop: VoiceRequest[];
}

export const emptyPlan = (plan: CastPlan): boolean =>
  plan.ask.length + plan.mark.length + plan.drop.length === 0;

/**
 * Dar un personaje a alguien: todas sus líneas, menos las que ya tienen audio
 * enviado o aceptado. Con `skip`, tampoco las que ya tienen voz en el juego.
 */
export function planCast(
  role: CastRole,
  para: string,
  asked: ReadonlyMap<string, VoiceRequest>,
  options: { now: number; notes?: string; skip?: (audio: string) => boolean },
): CastPlan {
  const plan: CastPlan = { ask: [], mark: [], drop: [] };
  for (const line of role.lines) {
    const prior = asked.get(line.audio);
    if (prior && hasAudio(prior)) {
      if (prior.reparto !== para) plan.mark.push({ id: prior.id, reparto: para });
      continue;
    }
    if (options.skip?.(line.audio)) continue;
    const next = lineRequest(role, line, para, options.now, options.notes ?? '');
    // La que ya estaba pedida sigue siendo la misma, con lo que se hayan dicho de ella.
    plan.ask.push(
      prior && prior.para === para
        ? { ...next, id: prior.id, notas: next.notas || prior.notas, ...talkOf(prior) }
        : prior
          ? { ...next, id: prior.id }
          : next,
    );
  }
  return plan;
}

/** Lo que se queda al volver a pedir una línea a la misma persona. */
const talkOf = (r: VoiceRequest): Partial<VoiceRequest> => ({
  estado: r.estado,
  comentario: r.comentario,
  partes: r.partes,
  tipo: r.tipo,
  segundos: r.segundos,
  propuesta: r.propuesta,
  nota: r.nota,
  ...(r.cambiado ? { texto: r.texto, cambiado: true, aprobada: r.aprobada } : {}),
});

function lineRequest(
  role: CastRole,
  line: CastLine,
  para: string,
  now: number,
  notes: string,
): VoiceRequest {
  return {
    ...newVoiceRequest({
      mapId: line.mapId,
      campaign: line.campaign,
      mission: line.mission,
      line,
      para,
      notes,
      now,
    }),
    // Siempre el mismo, aunque en esa misión salga como «¿?».
    personaje: role.name,
    reparto: para,
    antes: line.before.slice(0, 360),
    orden: line.order,
  };
}

/** Quitarle un personaje a quien lo hace: lo que no ha enviado se quita; lo enviado se queda. */
export function planRelease(
  role: CastRole,
  who: string,
  asked: ReadonlyMap<string, VoiceRequest>,
): CastPlan {
  const plan: CastPlan = { ask: [], mark: [], drop: [] };
  for (const line of role.lines) {
    const r = asked.get(line.audio);
    if (r?.reparto !== who) continue;
    if (hasAudio(r)) plan.mark.push({ id: r.id, reparto: '' });
    else plan.drop.push(r);
  }
  return plan;
}

/**
 * Lo que ha cambiado en la campaña desde que se repartió: líneas nuevas (sin
 * pedir y sin voz) de personajes que ya hace alguien, y textos cambiados de
 * líneas que aún no se han enviado. `waiting`: las que tienen un texto aprobado
 * que aún no ha llegado a la misión de este navegador, que no es un cambio.
 */
export function planUpdate(
  roles: readonly CastRole[],
  asked: ReadonlyMap<string, VoiceRequest>,
  options: {
    now: number;
    voiced: (audio: string) => boolean;
    waiting?: (voice: VoiceRequest) => boolean;
  },
): CastPlan {
  const plan: CastPlan = { ask: [], mark: [], drop: [] };
  for (const role of roles) {
    const { who } = roleProgress(role, asked);
    if (!who) continue;
    for (const line of role.lines) {
      const prior = asked.get(line.audio);
      if (!prior) {
        if (!options.voiced(line.audio))
          plan.ask.push(lineRequest(role, line, who, options.now, ''));
      } else if (
        prior.reparto === who &&
        !hasAudio(prior) &&
        prior.texto !== line.text.slice(0, MAX_TEXT) &&
        !options.waiting?.(prior)
      ) {
        plan.ask.push({
          ...prior,
          texto: line.text.slice(0, MAX_TEXT),
          cambiado: false,
          aprobada: 0,
          actualizada: options.now,
        });
      }
    }
  }
  return plan;
}

/**
 * El mensaje para invitar a alguien (por WhatsApp, por correo…): qué hace, el
 * enlace y los pasos.
 */
export function invitationText(input: {
  name: string;
  email: string;
  roles: readonly { name: string; lines: number }[];
  /** Las misiones que le deja para jugar, en palabras (vacío si ninguna). */
  demo?: string;
  url: string;
}): string {
  const names = input.roles.map((r) => r.name);
  const lines = input.roles.reduce((n, r) => n + r.lines, 0);
  const what =
    names.length > 0
      ? `Te he apuntado para poner la voz de ${listText(names)} en Age of Serrano (${lines} ${lines === 1 ? 'línea' : 'líneas'}).`
      : 'Te he apuntado al equipo de Age of Serrano.';
  return [
    `¡Hola, ${input.name}! ${what}`,
    '',
    `1. Abre este enlace: ${input.url}`,
    `2. Pulsa «Entrar con Google» y elige este correo: ${input.email}`,
    ...(names.length > 0
      ? [
          '3. Pulsa «Grabar» y sigue la guía. Se puede desde el móvil o el ordenador, y a ratos.',
          '4. Cuando una línea te guste, pulsa «Enviar al autor»: me llega para revisarla y, si está bien, entra en el juego. Si dirías la frase de otra forma, ahí mismo me lo puedes proponer.',
        ]
      : ['3. Ahí verás lo que tienes que hacer.']),
    '',
    ...(input.demo ? [`También te he dejado para jugar ${input.demo}.`, ''] : []),
    'Y si se te ocurre algo para el juego, abajo del todo tienes «Ideas y sugerencias»: escríbeme lo que quieras.',
  ].join('\n');
}

/** Con más líneas que estas, el mensaje dice cuántas quedan. */
const LISTED = 8;

/** El mensaje para pedir que repita unas líneas, con el enlace que lleva a ellas. */
export function redoText(input: {
  name: string;
  voices: readonly VoiceRequest[];
  url: string;
}): string {
  const { voices } = input;
  const one = voices.length === 1;
  const url = one ? `${input.url}&voz=${encodeURIComponent(voices[0]!.id)}` : input.url;
  const rest = voices.length - LISTED;
  return [
    `¡Hola, ${input.name}! He escuchado lo que me has mandado y hay ${one ? 'una línea' : `${voices.length} líneas`} que te pido repetir:`,
    '',
    ...voices
      .slice(0, LISTED)
      .map(
        (r) =>
          `• ${r.personaje} (${r.mision}): «${r.texto}»${r.comentario ? `\n   → ${r.comentario}` : ''}`,
      ),
    ...(rest > 0 ? [`• … y ${rest === 1 ? 'otra' : `otras ${rest}`}.`] : []),
    '',
    `${one ? 'Ábrela' : 'Las tienes'} aquí: ${url}`,
  ].join('\n');
}

/** «Durotan», «Durotan y Elma», «Durotan, Elma y Titoh». */
export function listText(names: readonly string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
}
