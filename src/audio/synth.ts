import type { SoundLayer } from '../data/audio';
import { sliderGain, type Volumes } from './volume';

/** Por dónde sale: los efectos y la música tienen cada uno su volumen. */
export type Bus = 'effects' | 'music';

export interface PlayOptions {
  /** Cuándo empieza (reloj del contexto de audio); ahora si no se dice. */
  when?: number;
  /** Multiplica todas las frecuencias (las notas de la música, la variación de los efectos). */
  pitch?: number;
  /** Volumen de esta vez, de 0 a 1. */
  gain?: number;
  /** De izquierda (-1) a derecha (1). */
  pan?: number;
  /** Segundos que se mantiene la nota (instrumentos que sostienen). */
  sustain?: number;
}

/** Efectos sonando a la vez como mucho; los que no caben no suenan. */
export const MAX_EFFECT_VOICES = 16;

/** Lo que se queda la música mientras habla una voz (ganancia): muy baja, pero se oye. */
export const VOICE_DUCK = 0.15;
/** Lo que tarda en bajar la música al empezar una voz (s). */
export const DUCK_DOWN = 0.3;
/** Lo que espera al acabar la voz, por si sigue otra línea enseguida (s). */
export const DUCK_HOLD = 0.6;
/** Lo que tarda después en volver a su volumen (s). */
export const DUCK_UP = 1;

/**
 * Los tramos (de `start` a `end`, en segundos) en que la música está baja por
 * las voces: las que se tocan o están tan cerca que no le daría tiempo a volver
 * van juntas.
 */
export function duckSpans(
  voices: readonly { start: number; end: number }[],
): { start: number; end: number }[] {
  const sorted = [...voices].sort((a, b) => a.start - b.start);
  const spans: { start: number; end: number }[] = [];
  for (const v of sorted) {
    const last = spans[spans.length - 1];
    if (last && v.start <= last.end + DUCK_HOLD + DUCK_UP) last.end = Math.max(last.end, v.end);
    else spans.push({ start: v.start, end: v.end });
  }
  return spans;
}
const SILENCE = 0.0001;
const NOISE_SECONDS = 1;

/** Segundos que dura una capa desde que empieza el sonido. */
export function layerEnd(layer: SoundLayer, sustain?: number): number {
  return layer.delay + layer.attack + layerHold(layer, sustain) + layer.release;
}

function layerHold(layer: SoundLayer, sustain?: number): number {
  return sustain === undefined ? layer.hold : Math.max(layer.hold, sustain - layer.attack);
}

/**
 * Sintetizador de Web Audio: hace sonar sonidos descritos por capas (ondas o ruido
 * con envolvente, barrido de tono y filtro), sin archivos. Todo pasa por el volumen
 * de su bus (efectos o música) y por el general; la música, además, baja mientras
 * habla una voz.
 */
export class Synth {
  private readonly master: GainNode;
  private readonly buses: Record<Bus, GainNode>;
  /** Entre el bus de la música y el general: baja con las voces (aparte del volumen del menú). */
  private readonly ducker: GainNode;
  private noise: AudioBuffer | null = null;
  private effectVoices = 0;
  /** Sonidos que han empezado a sonar (para los tests e2e). */
  played = 0;

  constructor(
    private readonly ctx: BaseAudioContext,
    volumes: Volumes,
  ) {
    this.master = ctx.createGain();
    // Un compresor a la salida: cien golpes a la vez no saturan.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    this.master.connect(limiter);
    limiter.connect(ctx.destination);
    this.buses = { effects: ctx.createGain(), music: ctx.createGain() };
    this.ducker = ctx.createGain();
    this.ducker.gain.value = 1;
    this.buses.effects.connect(this.master);
    this.buses.music.connect(this.ducker).connect(this.master);
    this.setVolumes(volumes);
  }

  /**
   * Baja mucho la música porque empieza a hablar una voz (`true`), o la deja
   * volver poco a poco porque ya no habla nadie (`false`): espera un momento por
   * si sigue otra línea enseguida, y así no sube y baja entre frase y frase.
   */
  duckMusic(on: boolean): void {
    const gain = this.ducker.gain;
    const now = this.ctx.currentTime;
    // Desde donde esté, también a medio bajar o subir: sin saltos.
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    if (on) {
      gain.linearRampToValueAtTime(VOICE_DUCK, now + DUCK_DOWN);
    } else {
      gain.setValueAtTime(gain.value, now + DUCK_HOLD);
      gain.linearRampToValueAtTime(1, now + DUCK_HOLD + DUCK_UP);
    }
  }

  /**
   * Programa de antemano cuándo baja la música, para voces que ya se sabe
   * cuándo suenan (tiempos del reloj del contexto): la vista previa del editor.
   */
  duckMusicDuring(voices: readonly { start: number; end: number }[]): void {
    const gain = this.ducker.gain;
    for (const span of duckSpans(voices)) {
      const start = Math.max(span.start, this.ctx.currentTime);
      const release = Math.max(span.end, start + DUCK_DOWN) + DUCK_HOLD;
      gain.setValueAtTime(1, start);
      gain.linearRampToValueAtTime(VOICE_DUCK, start + DUCK_DOWN);
      gain.setValueAtTime(VOICE_DUCK, release);
      gain.linearRampToValueAtTime(1, release + DUCK_UP);
    }
  }

  /** El bus de los efectos (con su volumen del menú): por él salen también las voces que se ensayan. */
  get effectsBus(): AudioNode {
    return this.buses.effects;
  }

  /** El bus de la música (con el volumen del menú): por él salen también las pistas. */
  get musicBus(): AudioNode {
    return this.buses.music;
  }

  /** Reloj del contexto de audio (s). */
  get now(): number {
    return this.ctx.currentTime;
  }

  setVolumes(v: Volumes): void {
    this.master.gain.value = sliderGain(v.general);
    this.buses.effects.gain.value = sliderGain(v.effects);
    this.buses.music.gain.value = sliderGain(v.music);
  }

  /** Hace sonar las capas; false si no caben más efectos a la vez. */
  play(layers: readonly SoundLayer[], bus: Bus, options: PlayOptions = {}): boolean {
    if (bus === 'effects' && this.effectVoices >= MAX_EFFECT_VOICES) return false;
    const start = Math.max(options.when ?? this.ctx.currentTime, this.ctx.currentTime);
    const out = this.ctx.createGain();
    out.gain.value = options.gain ?? 1;
    let target: AudioNode = this.buses[bus];
    if (options.pan && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.min(Math.max(options.pan, -1), 1);
      panner.connect(target);
      target = panner;
    }
    out.connect(target);

    let last: AudioScheduledSourceNode | null = null;
    let lastEnd = -1;
    for (const layer of layers) {
      const voice = this.layer(layer, out, start, options.pitch ?? 1, options.sustain);
      if (voice.end > lastEnd) {
        last = voice.source;
        lastEnd = voice.end;
      }
    }
    if (bus === 'effects') this.effectVoices++;
    if (last) {
      last.onended = () => {
        out.disconnect();
        if (bus === 'effects') this.effectVoices--;
      };
    }
    this.played++;
    return true;
  }

  private layer(
    layer: SoundLayer,
    out: AudioNode,
    start: number,
    pitch: number,
    sustain: number | undefined,
  ): { source: AudioScheduledSourceNode; end: number } {
    const t0 = start + layer.delay;
    const peak = t0 + layer.attack;
    const held = peak + layerHold(layer, sustain);
    const end = held + layer.release;

    const envelope = this.ctx.createGain();
    envelope.gain.setValueAtTime(0, t0);
    envelope.gain.linearRampToValueAtTime(Math.max(layer.gain, SILENCE), peak);
    envelope.gain.setValueAtTime(Math.max(layer.gain, SILENCE), held);
    envelope.gain.exponentialRampToValueAtTime(SILENCE, end);

    let source: AudioScheduledSourceNode;
    if (layer.wave === 'noise') {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer();
      noise.loop = true;
      // Cada vez desde otro punto del ruido, para que dos golpes no suenen idénticos.
      noise.start(t0, Math.random() * NOISE_SECONDS);
      source = noise;
    } else {
      const osc = this.ctx.createOscillator();
      osc.type = layer.wave;
      sweep(osc.frequency, layer.freq * pitch, layer.freqEnd && layer.freqEnd * pitch, t0, end);
      osc.start(t0);
      source = osc;
    }
    let node: AudioNode = source;
    if (layer.filter) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = layer.filter.type;
      filter.Q.value = layer.filter.q;
      const f = layer.filter;
      sweep(filter.frequency, f.freq * pitch, f.freqEnd && f.freqEnd * pitch, t0, end);
      node.connect(filter);
      node = filter;
    }
    node.connect(envelope);
    envelope.connect(out);
    source.stop(end + 0.02);
    return { source, end };
  }

  /** Un segundo de ruido blanco, hecho una vez y reutilizado. */
  private noiseBuffer(): AudioBuffer {
    if (!this.noise) {
      const length = Math.floor(this.ctx.sampleRate * NOISE_SECONDS);
      this.noise = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }
}

/** Frecuencia fija o que va de `from` a `to` entre `t0` y `t1`. */
function sweep(param: AudioParam, from: number, to: number | undefined, t0: number, t1: number) {
  param.setValueAtTime(from, t0);
  if (to !== undefined && to !== from) param.exponentialRampToValueAtTime(to, t1);
}
