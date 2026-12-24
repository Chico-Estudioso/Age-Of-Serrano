import { type CastPlan, requestsByAudio } from './cast';
import { applyCast, type VoiceStore } from './voice-store';
import type { VoiceRequest } from './voices';

/**
 * Las voces pedidas, leídas una vez y al día en memoria: con personajes de casi
 * 200 líneas, leerlas todas a cada cambio se comería la cuota gratuita de
 * Firestore (50 000 lecturas al día).
 */
export class VoiceDesk {
  requests: readonly VoiceRequest[] = [];
  private readonly listeners: (() => void)[] = [];

  constructor(
    readonly store: VoiceStore,
    /** Cómo se leen: todas (el autor) o las de una persona. */
    private readonly read: () => Promise<VoiceRequest[]>,
  ) {}

  onChange(listener: () => void): void {
    this.listeners.push(listener);
  }

  byAudio(): ReadonlyMap<string, VoiceRequest> {
    return requestsByAudio(this.requests);
  }

  async reload(): Promise<void> {
    this.replace(await this.read());
  }

  /** Cambia unos campos de una, ya guardados en la nube. */
  patch(id: string, fields: Partial<VoiceRequest>): void {
    this.replace(this.requests.map((r) => (r.id === id ? { ...r, ...fields } : r)));
  }

  /** Cambia unos campos de una en la nube y aquí. */
  async change(id: string, fields: Partial<VoiceRequest>): Promise<void> {
    await this.store.change(id, fields);
    this.patch(id, fields);
  }

  /** Un cambio de reparto, en la nube y aquí. Si se corta a medias, se lee lo que ha quedado. */
  async apply(plan: CastPlan, progress?: (done: number, total: number) => void): Promise<void> {
    try {
      await applyCast(this.store, plan, progress);
    } catch (error) {
      await this.reload().catch(() => {});
      throw error;
    }
    const byId = new Map(this.requests.map((r) => [r.id, r]));
    for (const r of plan.ask) byId.set(r.id, r);
    for (const { id, reparto } of plan.mark) byId.set(id, { ...byId.get(id)!, reparto });
    for (const r of plan.drop) byId.delete(r.id);
    this.replace([...byId.values()]);
  }

  private replace(requests: readonly VoiceRequest[]): void {
    this.requests = requests;
    for (const listener of this.listeners) listener();
  }
}
