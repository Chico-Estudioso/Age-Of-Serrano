import { CHARACTERS } from '../data/characters';
import type { MapFile } from '../data/map-format';
import { fillAudioNames } from '../editor/dialog-doc';

/**
 * Las voces del equipo (docs/TEAM_DESIGN.md, fase 2): el autor pide a un
 * colaborador que grabe líneas de una misión; él las graba o sube y las envía;
 * el autor las acepta o pide repetirlas.
 */

export type VoiceState = 'pendiente' | 'enviada' | 'aceptada' | 'repetir';

/** Cómo lo ve el autor. */
export const VOICE_STATES: Readonly<Record<VoiceState, string>> = {
  pendiente: 'Por grabar',
  enviada: 'Para revisar',
  aceptada: 'Aprobada',
  repetir: 'Repetir',
};

/** Y cómo lo ve quien graba. */
export const MEMBER_STATES: Readonly<Record<VoiceState, string>> = {
  ...VOICE_STATES,
  enviada: 'En revisión',
};

/** Una línea de una misión que se puede pedir. */
export interface MissionLine {
  /** Dónde está: `dialogo:<id>:<n>` (n, la línea) o `cinematica:<id>:<n>` (n, el evento). */
  where: string;
  character: string;
  characterName: string;
  text: string;
  /** Nombre de su audio (`voces/<nombre>.m4a`), o null si aún no tiene. */
  audio: string | null;
  /** Para enseñarlo: «Diálogo Intro, línea 2». */
  place: string;
}

/** Lo que se le pide a un colaborador (un documento de `voces`). */
export interface VoiceRequest {
  id: string;
  /** Correo del colaborador. */
  para: string;
  campana: string;
  mision: string;
  /** Id del mapa en el editor del autor. */
  mapa: string;
  donde: string;
  personaje: string;
  texto: string;
  notas: string;
  ruta: string;
  estado: VoiceState;
  comentario: string;
  partes: number;
  tipo: string;
  segundos: number;
  actualizada: number;
  /** Correo de quien hace ese personaje entero (`cast.ts`); vacío si se pidió suelta. */
  reparto: string;
  /** Lo que dice otro justo antes, para coger el tono. */
  antes: string;
  /** Su sitio en la campaña, para grabarlas en orden (0 si se pidió suelta). */
  orden: number;
  /** El texto que propone quien graba en lugar del suyo; vacío si no propone nada. */
  propuesta: string;
  /** Lo que le dice al autor de esta línea; vacío si nada. */
  nota: string;
  /** El autor ha cambiado su texto al revisarla: hay que llevarlo a la misión. */
  cambiado: boolean;
  /** Cuándo aprobó el autor la voz o el texto por última vez (ms desde 1970); 0 si aún no. */
  aprobada: number;
}

export const MAX_TEXT = 300;
export const MAX_NOTE = 500;

export const VOICE_COLLECTION = 'voces';
/** Lo más que va en cada trozo de audio (un documento de Firestore no pasa de 1 MiB). */
export const PART_BYTES = 900_000;
/** Trozos como mucho por línea (como en las reglas): unos 80 s de WAV. */
export const MAX_PARTS = 8;
/** Lo más que dura una línea (s). */
export const MAX_SECONDS = 120;

/** Las líneas de una misión: las de sus diálogos y las de sus cinemáticas, en orden. */
export function missionLines(
  map: MapFile,
  global: readonly { id: string; name: string }[] = CHARACTERS,
): MissionLine[] {
  const who = (id: string) => [...map.characters, ...global].find((c) => c.id === id)?.name ?? id;
  const lines: MissionLine[] = [];
  for (const dialog of map.dialogs) {
    dialog.lines.forEach((line, k) => {
      lines.push({
        where: `dialogo:${dialog.id}:${k}`,
        character: line.character,
        characterName: who(line.character),
        text: line.text,
        audio: line.audio,
        place: `Diálogo ${dialog.name || dialog.id}, línea ${k + 1}`,
      });
    });
  }
  for (const c of map.cinematics) {
    let n = 0;
    c.events.forEach((e, k) => {
      if (e.type !== 'line') return;
      n++;
      lines.push({
        where: `cinematica:${c.id}:${k}`,
        character: e.character,
        characterName: who(e.character),
        text: e.text,
        audio: e.audio,
        place: `Cinemática ${c.name || c.id}, línea ${n}`,
      });
    });
  }
  return lines;
}

/** La misión con nombre de audio en todas sus líneas (las que ya tienen, igual), y si ha cambiado. */
export function withVoiceNames(map: MapFile): { map: MapFile; changed: boolean } {
  const filled = fillAudioNames(map);
  const before = missionLines(map).map((l) => l.audio);
  const after = missionLines(filled).map((l) => l.audio);
  return { map: filled, changed: before.some((a, k) => a !== after[k]) };
}

/**
 * La misión con ese nombre de audio (y ese texto) en la línea de `where`, si
 * sigue ahí, o null si ya no existe esa línea.
 */
export function setLine(
  map: MapFile,
  where: string,
  patch: { audio?: string; text?: string },
): MapFile | null {
  const [kind, id, index] = where.split(':');
  const k = Number(index);
  if (!Number.isInteger(k) || k < 0) return null;
  if (kind === 'dialogo') {
    const dialog = map.dialogs.find((d) => d.id === id);
    if (!dialog?.lines[k]) return null;
    return {
      ...map,
      dialogs: map.dialogs.map((d) =>
        d === dialog
          ? { ...d, lines: d.lines.map((line, j) => (j === k ? { ...line, ...patch } : line)) }
          : d,
      ),
    };
  }
  if (kind === 'cinematica') {
    const cinematic = map.cinematics.find((c) => c.id === id);
    if (cinematic?.events[k]?.type !== 'line') return null;
    return {
      ...map,
      cinematics: map.cinematics.map((c) =>
        c === cinematic
          ? {
              ...c,
              events: c.events.map((e, j) =>
                j === k && e.type === 'line' ? { ...e, ...patch } : e,
              ),
            }
          : c,
      ),
    };
  }
  return null;
}

/**
 * El id del documento de una línea: el nombre de su audio, que es el mismo aunque
 * se metan líneas delante o el autor tenga el mapa copiado con otro id.
 */
export function voiceRequestId(audio: string): string {
  return `voz~${audio}`.replace(/[^A-Za-z0-9~_.-]/g, '-').slice(0, 300);
}

/** Lo que se le pide a un colaborador para esa línea. */
export function newVoiceRequest(input: {
  mapId: string;
  campaign: string;
  mission: string;
  line: MissionLine & { audio: string };
  para: string;
  notes: string;
  now: number;
}): VoiceRequest {
  return {
    id: voiceRequestId(input.line.audio),
    para: input.para,
    campana: input.campaign.slice(0, 80),
    mision: input.mission.slice(0, 80),
    mapa: input.mapId,
    donde: input.line.where,
    personaje: input.line.characterName.slice(0, 40),
    texto: input.line.text.slice(0, MAX_TEXT),
    notas: input.notes.trim().slice(0, 300),
    ruta: input.line.audio,
    estado: 'pendiente',
    comentario: '',
    partes: 0,
    tipo: '',
    segundos: 0,
    actualizada: input.now,
    reparto: '',
    antes: '',
    orden: 0,
    propuesta: '',
    nota: '',
    cambiado: false,
    aprobada: 0,
  };
}

/** ¿Le toca aún a quien graba? (por grabar o por repetir). */
export const isTodo = (r: VoiceRequest): boolean =>
  r.estado === 'pendiente' || r.estado === 'repetir';

/** ¿Ha propuesto o dicho algo que el autor aún no ha contestado? */
export const hasProposal = (r: VoiceRequest): boolean =>
  r.estado !== 'aceptada' && (r.propuesta !== '' || r.nota !== '');

/** ¿Tiene que mirarla el autor? */
export const toReview = (r: VoiceRequest): boolean => r.estado === 'enviada' || hasProposal(r);

/** Cuándo aprobó algo de ella el autor (0 si nada; las de antes de `aprobada`, por su fecha). */
export const approvedAt = (r: VoiceRequest): number =>
  r.aprobada || (r.estado === 'aceptada' ? r.actualizada : 0);

/** Lo que decide el autor de una línea: con qué texto se queda y qué contesta. */
export interface VoiceReply {
  texto: string;
  comentario: string;
}

/** Los campos que cambian al aprobar la voz, con el texto que se queda. */
export function approval(voice: VoiceRequest, texto: string, now: number): Partial<VoiceRequest> {
  return { ...answer(voice, { texto, comentario: '' }, now), estado: 'aceptada', aprobada: now };
}

/** Al pedir que la repita (el texto puede cambiar a la vez). */
export function redo(voice: VoiceRequest, reply: VoiceReply, now: number): Partial<VoiceRequest> {
  return { ...answer(voice, reply, now), estado: 'repetir' };
}

/** Al contestar a lo que propone o dice: con otro texto, cambia; con el suyo, se queda. */
export function answer(voice: VoiceRequest, reply: VoiceReply, now: number): Partial<VoiceRequest> {
  const texto = reply.texto.trim().slice(0, MAX_TEXT) || voice.texto;
  return {
    comentario: reply.comentario.trim().slice(0, 300),
    propuesta: '',
    nota: '',
    actualizada: now,
    ...(texto === voice.texto ? {} : { texto, cambiado: true, aprobada: now }),
  };
}

/** Lo que propone quien graba, recortado; un texto igual que el suyo no es una propuesta. */
export function proposal(
  voice: VoiceRequest,
  input: { propuesta: string; nota: string },
): Pick<VoiceRequest, 'propuesta' | 'nota'> {
  const propuesta = input.propuesta.trim().slice(0, MAX_TEXT);
  return {
    propuesta: propuesta === voice.texto ? '' : propuesta,
    nota: input.nota.trim().slice(0, MAX_NOTE),
  };
}

/** Las líneas en el orden de la campaña (las pedidas sueltas, por misión y sitio). */
export function inOrder(requests: readonly VoiceRequest[]): VoiceRequest[] {
  return [...requests].sort(
    (a, b) =>
      a.orden - b.orden ||
      a.mision.localeCompare(b.mision) ||
      a.donde.localeCompare(b.donde, undefined, { numeric: true }),
  );
}

/**
 * La siguiente que toca grabar después de `after` (como estaba antes de enviarla;
 * null: al entrar): primero las que el autor pide repetir y luego, en orden, las
 * que faltan, empezando por las de detrás. Null si no queda ninguna.
 */
export function nextVoice(
  requests: readonly VoiceRequest[],
  after: VoiceRequest | null,
): VoiceRequest | null {
  const all = inOrder(requests);
  const from = after ? all.findIndex((r) => r.id === after.id) + 1 : 0;
  const turn = [...all.slice(from), ...all.slice(0, from)].filter((r) => r.id !== after?.id);
  const redo = turn.find((r) => r.estado === 'repetir');
  if (redo && (!after || after.estado === 'repetir')) return redo;
  return turn.find((r) => r.estado === 'pendiente') ?? redo ?? null;
}

/** Un audio grande en trozos que caben en un documento. */
export function splitParts(bytes: Uint8Array, size = PART_BYTES): Uint8Array[] {
  const parts: Uint8Array[] = [];
  for (let i = 0; i < bytes.length; i += size) parts.push(bytes.slice(i, i + size));
  return parts.length > 0 ? parts : [new Uint8Array(0)];
}

/** Los trozos otra vez en uno. */
export function joinParts(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Lo que dura un WAV (s), por su cabecera; 0 si no lo es. */
export function wavSeconds(bytes: Uint8Array): number {
  if (bytes.length < 44) return 0;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return 0;
  const byteRate = view.getUint32(28, true);
  const dataSize = view.getUint32(40, true);
  return byteRate > 0 ? Math.round((dataSize / byteRate) * 10) / 10 : 0;
}

/** Por qué no se puede enviar ese audio (o null si se puede). */
export function voiceProblem(bytes: Uint8Array, seconds: number): string | null {
  if (bytes.length === 0) return 'La grabación está vacía.';
  if (seconds > MAX_SECONDS) return `Como mucho ${MAX_SECONDS} segundos por línea.`;
  if (Math.ceil(bytes.length / PART_BYTES) > MAX_PARTS) {
    return 'El audio es demasiado largo: córtalo en dos líneas.';
  }
  return null;
}

/** Pide primero lo que hay que hacer: repetir y por grabar, luego para revisar y las aceptadas. */
export function sortRequests(requests: readonly VoiceRequest[]): VoiceRequest[] {
  const order: Record<VoiceState, number> = { repetir: 0, pendiente: 1, enviada: 2, aceptada: 3 };
  return [...requests].sort(
    (a, b) =>
      order[a.estado] - order[b.estado] ||
      a.orden - b.orden ||
      a.mision.localeCompare(b.mision) ||
      a.donde.localeCompare(b.donde, undefined, { numeric: true }),
  );
}
