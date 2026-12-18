import { AUDIO } from '../data/audio';
import { voiceUrl } from '../data/characters';
import { musicUrl } from '../data/soundtrack';
import { Synth } from '../audio/synth';
import type { Volumes } from '../audio/volume';
import type { MediaStore } from '../game/media-store';
import type { Cinematic } from '../sim/cinematics';
import { gainCurves, soundCues, voiceCues } from './timeline-audio';

/** Lo que se espera desde que se pulsa hasta que empieza a sonar (s): da tiempo a programarlo todo. */
const LEAD = 0.05;

/**
 * Las voces y pistas abiertas para la línea de tiempo (para dibujar su forma
 * de onda y para oírlas): la subida al navegador o, si no, la del juego. Se
 * abre cada una una sola vez; null si no está o el navegador no la entiende.
 */
export class AudioLibrary {
  private readonly loading = new Map<string, Promise<AudioBuffer | null>>();
  private readonly ready = new Map<string, AudioBuffer | null>();
  private decoder: BaseAudioContext | null = null;

  constructor(
    private readonly media: () => Promise<MediaStore | null>,
    private readonly makeDecoder: () => BaseAudioContext = () =>
      new OfflineAudioContext(1, 1, 44100),
    private readonly download: (path: string) => Promise<ArrayBuffer | null> = async (path) => {
      const response = await fetch(path);
      return response.ok ? response.arrayBuffer() : null;
    },
  ) {}

  /** La abre (o espera a la que ya se está abriendo). */
  load(path: string): Promise<AudioBuffer | null> {
    let promise = this.loading.get(path);
    if (!promise) {
      promise = this.open(path).then((buffer) => {
        if (this.loading.get(path) === promise) this.ready.set(path, buffer);
        return buffer;
      });
      this.loading.set(path, promise);
    }
    return promise;
  }

  /** La ya abierta (undefined si aún no se ha terminado de abrir). */
  peek(path: string): AudioBuffer | null | undefined {
    return this.ready.get(path);
  }

  /** Se ha grabado o subido otra: la próxima vez se vuelve a abrir. */
  forget(path: string): void {
    this.loading.delete(path);
    this.ready.delete(path);
  }

  private async open(path: string): Promise<AudioBuffer | null> {
    try {
      const blob = await (await this.media())?.get(path).catch(() => null);
      const data = blob ? await blob.arrayBuffer() : await this.download(path);
      if (!data) return null;
      this.decoder ??= this.makeDecoder();
      return await this.decoder.decodeAudioData(data);
    } catch {
      // No está, o no es audio (el servidor de desarrollo devuelve la página).
      return null;
    }
  }
}

/**
 * Reproduce una cinemática en la línea de tiempo, desde cualquier segundo:
 * las voces (cortadas al acabar su línea, como en la partida), los efectos y
 * la música con su volumen por tramos y lo que baja con las voces. Cada vez
 * con su propio contexto de audio: parar lo cierra y calla todo de golpe.
 */
export class TimelinePlayer {
  private ctx: AudioContext | null = null;
  private start = 0;
  private from = 0;
  /** Cuenta las veces que se pulsa (lo que acaba de abrir una anterior ya no suena). */
  private run = 0;
  private loading = false;

  constructor(private readonly context: () => AudioContext = () => new AudioContext()) {}

  /** Abriendo las voces y las pistas, antes de empezar a sonar. */
  get waiting(): boolean {
    return this.loading;
  }

  /** El segundo de la cinemática que suena ahora (null si no suena). */
  get time(): number | null {
    if (!this.ctx || this.loading) return null;
    return this.from + Math.max(0, this.ctx.currentTime - this.start);
  }

  /** Empieza a sonar desde `from`; false si se ha parado (o vuelto a pulsar) mientras se abría. */
  async play(
    c: Pick<Cinematic, 'events'>,
    from: number,
    library: Pick<AudioLibrary, 'load'>,
    volumes: Volumes,
  ): Promise<boolean> {
    this.stop();
    const run = ++this.run;
    // El contexto se crea al pulsar: así el navegador lo deja sonar.
    const ctx = this.context();
    this.ctx = ctx;
    this.loading = true;
    void ctx.resume?.().catch(() => {});
    const voices = voiceCues(c, from);
    const music = gainCurves(c, from);
    const paths = [
      ...new Set([
        ...voices.map((v) => voiceUrl(v.audio)!),
        ...music.map((m) => musicUrl(m.track)),
      ]),
    ];
    const buffers = new Map(
      await Promise.all(paths.map(async (p) => [p, await library.load(p)] as const)),
    );
    if (run !== this.run) return false;
    this.loading = false;
    const synth = new Synth(ctx, volumes);
    const start = ctx.currentTime + LEAD;
    const speaking: { start: number; end: number }[] = [];
    for (const v of voices) {
      const buffer = buffers.get(voiceUrl(v.audio)!);
      if (!buffer || v.offset >= buffer.duration) continue;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(synth.effectsBus);
      source.start(start + v.when, v.offset);
      source.stop(start + v.until);
      const end = Math.min(v.until, v.when + buffer.duration - v.offset);
      speaking.push({ start: start + v.when, end: start + end });
    }
    // Como en la partida: mientras habla alguien, la música baja.
    synth.duckMusicDuring(speaking);
    for (const s of soundCues(c, from)) {
      const sound = AUDIO.sounds[s.sound];
      if (sound) synth.play(sound.layers, 'effects', { gain: sound.volume, when: start + s.when });
    }
    for (const m of music) {
      const buffer = buffers.get(musicUrl(m.track));
      if (!buffer) continue;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setValueCurveAtTime(m.values, start + m.when, m.duration);
      gain.connect(synth.musicBus);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      source.start(start + m.when, m.position % buffer.duration);
      source.stop(start + m.when + m.duration);
    }
    this.start = start;
    this.from = from;
    return true;
  }

  stop(): void {
    this.run++;
    this.loading = false;
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
