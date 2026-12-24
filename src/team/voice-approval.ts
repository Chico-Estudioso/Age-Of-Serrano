import type { CampaignData } from '../data/campaigns';
import { type MapFile, readMap } from '../data/map-format';
import { type CampaignDraft, draftOf, rememberText } from '../editor/campaign-doc';
import { copyGameCampaign } from '../editor/campaign-import';
import type { MapStore } from '../editor/map-store';
import type { MediaStore } from '../game/media-store';
import { approvedAt, missionLines, setLine, type VoiceRequest } from './voices';

/**
 * Lo aprobado, en el navegador del autor (docs/TEAM_DESIGN.md, fase 6). La nube
 * dice qué voces y textos ha aprobado; de ahí van a los mapas y a las voces de
 * su copia de la campaña, que es lo que lleva al juego «Publicar en el juego».
 * Puede revisar en el móvil y publicar en el ordenador: cada navegador apunta
 * qué ha recogido ya, y lo que le falte lo trae al publicar.
 */
export interface ApprovalHome {
  maps: () => Promise<MapStore | null>;
  media: () => Promise<MediaStore | null>;
  drafts: { load: () => CampaignDraft[]; save: (drafts: readonly CampaignDraft[]) => void };
  /** Las campañas del juego, para copiar la que haga falta. */
  games: Readonly<Record<string, CampaignData>>;
  /** Lo último publicado: cuándo y qué archivos (`src/data/published.ts`). */
  published: { date: number; media: Readonly<Record<string, string>> };
  storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  now: () => number;
  random: () => number;
}

/** `lista`: en su misión; `sin-mision`: aquí no está; `sin-linea`: la misión ya no la tiene. */
export type Brought = 'lista' | 'sin-mision' | 'sin-linea';

/** Qué aprobaciones ha recogido ya este navegador: id de la voz → cuándo se aprobó. */
const DONE_KEY = 'age-of-serrano/voces-aprobadas';

const voicePath = (voice: VoiceRequest): string => `voces/${voice.ruta}.m4a`;

export class Approvals {
  /** Los mapas de las campañas ya leídos, mientras se traen varias a la vez. */
  private maps: Map<string, MapFile> | null = null;

  constructor(private readonly home: ApprovalHome) {}

  /** ¿Tiene algo aprobado que este navegador no ha recogido? */
  waiting(voice: VoiceRequest): boolean {
    const at = approvedAt(voice);
    return at > 0 && this.done()[voice.id] !== at;
  }

  /**
   * Las aprobadas que aún no están en el juego: aprobadas después de lo último
   * que se publicó, sin su archivo en lo publicado, o que no llegaron a este
   * navegador cuando se publicó desde él. Las de misiones sueltas no cuentan.
   */
  unpublished(voices: readonly VoiceRequest[]): VoiceRequest[] {
    const { published } = this.home;
    const own = new Set(this.home.drafts.load().map((d) => d.name));
    return voices.filter((r) => {
      const at = approvedAt(r);
      if (at === 0 || r.campana === '') return false;
      if (at > published.date) return true;
      if (r.estado === 'aceptada' && !(voicePath(r) in published.media)) return true;
      return own.has(r.campana) && this.waiting(r);
    });
  }

  /**
   * Lleva una aprobada a su misión de este navegador: el audio, el nombre de la
   * línea y, si se cambió, su texto. Sin la misión aquí no hace nada.
   */
  async bring(voice: VoiceRequest, audio: () => Promise<Uint8Array>): Promise<Brought> {
    const store = await this.home.maps();
    const found = store ? await this.find(store, voice) : null;
    // Una misión suelta no se puede copiar del juego: al menos se guarda su audio.
    if (!found && voice.campana !== '') return 'sin-mision';
    if (voice.estado === 'aceptada') {
      const media = await this.home.media();
      if (!media) throw new Error('este navegador no deja guardar archivos');
      // Las aprobadas antes de que se apuntaran aquí ya están (y pueden estar retocadas).
      const old = voice.aprobada === 0 && (await media.get(voicePath(voice))) !== null;
      if (!old) {
        const type = voice.tipo || 'audio/wav';
        const blob = new Blob([(await audio()) as BlobPart], { type });
        await media.put(voicePath(voice), blob, voice.texto);
      }
    }
    const line = found ? lineOf(found.map, voice) : undefined;
    if (store && found && line) {
      const patch = { audio: voice.ruta, ...(voice.cambiado ? { text: voice.texto } : {}) };
      const next = setLine(found.map, line.where, patch)!;
      if (line.audio !== voice.ruta || (voice.cambiado && line.text !== voice.texto)) {
        await store.put(found.id, next, this.home.now());
        this.maps?.set(found.id, next);
      }
      if (voice.cambiado) {
        const { drafts } = this.home;
        drafts.save(rememberText(drafts.load(), found.id, voice.ruta, voice.texto));
      }
    }
    this.markDone(voice);
    return line ? 'lista' : 'sin-linea';
  }

  /**
   * Trae todas las que falten antes de publicar. Si alguna es de una campaña del
   * juego que el autor no tiene en su panel, primero la copia. Devuelve lo que
   * ha pasado con cada una y las campañas copiadas.
   */
  async bringAll(
    voices: readonly VoiceRequest[],
    audio: (voice: VoiceRequest) => Promise<Uint8Array>,
    progress: (done: number, total: number) => void = () => {},
  ): Promise<{ missing: VoiceRequest[]; copied: string[] }> {
    const copied: string[] = [];
    const missing: VoiceRequest[] = [];
    this.maps = new Map();
    try {
      for (const [k, voice] of voices.entries()) {
        let result = await this.bring(voice, () => audio(voice));
        if (result === 'sin-mision') {
          const name = await this.copyCampaignOf(voice);
          if (name) {
            copied.push(name);
            result = await this.bring(voice, () => audio(voice));
          }
        }
        if (result === 'sin-mision') missing.push(voice);
        progress(k + 1, voices.length);
      }
    } finally {
      this.maps = null;
    }
    return { missing, copied };
  }

  /** Copia al panel la campaña del juego que tiene esa misión, si no hay copia. Dice cuál. */
  private async copyCampaignOf(voice: VoiceRequest): Promise<string | null> {
    const store = await this.home.maps();
    if (!store) return null;
    for (const [id, data] of Object.entries(this.home.games)) {
      const name = String((data.campaign as { name?: unknown }).name ?? '');
      const has =
        Object.hasOwn(data.maps, voice.mapa) ||
        (name === voice.campana &&
          Object.values(data.maps).some((m) => (m as { name?: unknown }).name === voice.mision));
      if (!has) continue;
      const drafts = this.home.drafts.load();
      if (draftOf(drafts, id, name)) return null; // La tiene, pero sin esa misión: a ponerla al día.
      const copy = await copyGameCampaign(id, data, {
        maps: store,
        media: await this.home.media(),
        drafts,
        now: this.home.now,
        random: this.home.random,
      });
      this.home.drafts.save(copy.drafts);
      return copy.draft.name;
    }
    return null;
  }

  /** La misión de esa voz en este navegador: la suya, la que use su audio o la que se llame igual. */
  private async find(
    store: MapStore,
    voice: VoiceRequest,
  ): Promise<{ id: string; map: MapFile } | null> {
    const own = await this.read(store, voice.mapa);
    if (own) return { id: voice.mapa, map: own };
    let same: { id: string; map: MapFile } | null = null;
    for (const id of new Set(this.home.drafts.load().flatMap((d) => d.missions))) {
      const map = await this.read(store, id);
      if (!map) continue;
      if (missionLines(map).some((l) => l.audio === voice.ruta)) return { id, map };
      if (map.name === voice.mision && lineOf(map, voice)) same ??= { id, map };
    }
    return same;
  }

  private async read(store: MapStore, id: string): Promise<MapFile | null> {
    const known = this.maps?.get(id);
    if (known) return known;
    const raw = await store.get(id);
    if (!raw) return null;
    try {
      const map = readMap(raw);
      this.maps?.set(id, map);
      return map;
    } catch {
      return null; // Un mapa roto: como si no estuviera.
    }
  }

  private done(): Record<string, number> {
    try {
      const saved: unknown = JSON.parse(this.home.storage?.getItem(DONE_KEY) ?? '{}');
      return typeof saved === 'object' && saved !== null ? (saved as Record<string, number>) : {};
    } catch {
      return {};
    }
  }

  private markDone(voice: VoiceRequest): void {
    try {
      const done = { ...this.done(), [voice.id]: approvedAt(voice) };
      this.home.storage?.setItem(DONE_KEY, JSON.stringify(done));
    } catch {
      // Sin almacenamiento: se traerá otra vez, y da lo mismo.
    }
  }
}

/** La línea de esa voz: la que lleva su audio o, si perdió el nombre, la de su sitio. */
function lineOf(map: MapFile, voice: VoiceRequest) {
  const lines = missionLines(map);
  return (
    lines.find((l) => l.audio === voice.ruta) ??
    lines.find((l) => l.where === voice.donde && (l.audio === null || l.text === voice.texto))
  );
}
