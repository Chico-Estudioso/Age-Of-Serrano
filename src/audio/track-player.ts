import { sliderGain } from './volume';

/** Lo que hace falta de un `<audio>` (así se prueba sin navegador). */
export interface TrackElement {
  src: string;
  loop: boolean;
  currentTime: number;
  play(): Promise<void>;
  pause(): void;
  addEventListener(type: 'error', listener: () => void): void;
}

/** Un `<audio>` con su volumen en el grafo de Web Audio. */
export interface TrackSlot {
  element: TrackElement;
  gain: { readonly gain: AudioParam };
}

/** Lo que hace falta del contexto de audio: su reloj. */
export interface TrackClock {
  readonly currentTime: number;
}

/** Lo mínimo que dura un fundido, para que no chasque. */
const MIN_FADE = 0.05;
/** Lo que tarda en callar y en volver al pausar y seguir (una cinemática). */
const PAUSE_FADE = 0.3;

/**
 * Las ranuras de música: cada `<audio>` entra en Web Audio con su volumen y
 * sale por `out` (el bus de la música, con el volumen del menú). En Safari el
 * volumen de un `<audio>` no se puede cambiar: hay que pasarlo por Web Audio.
 */
export function trackSlots(
  ctx: AudioContext,
  out: AudioNode,
  elements: readonly HTMLAudioElement[],
): TrackSlot[] {
  return elements.map((element) => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(element).connect(gain).connect(out);
    return { element, gain };
  });
}

/** Lleva un volumen a `value` en `seconds` desde ahora (sin saltos). */
function rampTo(param: AudioParam, value: number, now: number, seconds: number): void {
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(value, now + Math.max(seconds, MIN_FADE));
}

interface Playing {
  slot: TrackSlot;
  url: string;
  /** De 0 a 1, como el deslizador (suena al cuadrado, como los del menú). */
  volume: number;
}

/**
 * Suena pistas de música en bucle, pasando de una a otra con un fundido
 * cruzado (por eso dos ranuras), y las pausa y las sigue (las cinemáticas).
 * Si una no se puede cargar, avisa con `onError` (la partida pone la del juego).
 */
export class TrackPlayer {
  private current: Playing | null = null;
  private paused = false;
  /** Cada uso de una ranura: una pausa programada solo para si sigue siendo el mismo. */
  private readonly turns = new Map<TrackSlot, number>();

  constructor(
    private readonly clock: TrackClock,
    private readonly slots: readonly TrackSlot[],
    private readonly onError: (url: string) => void = () => {},
    private readonly wait: (seconds: number, then: () => void) => void = (s, then) =>
      void setTimeout(then, s * 1000),
  ) {
    for (const slot of slots) {
      slot.element.loop = true;
      slot.element.addEventListener('error', () => {
        if (this.current?.slot === slot && slot.element.src) this.onError(this.current.url);
      });
    }
  }

  /** La dirección de la que suena (o está en pausa), o null. */
  get playing(): string | null {
    return this.current?.url ?? null;
  }

  /** Pone una pista (si ya es esa, solo cambia el volumen). */
  play(url: string, volume: number, fade: number): void {
    const now = this.clock.currentTime;
    if (this.current?.url === url) {
      this.current.volume = volume;
      if (!this.paused) rampTo(this.current.slot.gain.gain, sliderGain(volume), now, fade);
      return;
    }
    this.release(fade);
    // La otra ranura: la de ahora se va apagando mientras entra la nueva.
    const slot = this.slots.find((s) => s !== this.current?.slot) ?? this.slots[0];
    if (!slot) return;
    this.turn(slot);
    const gain = slot.gain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(0, now);
    slot.element.src = url;
    slot.element.currentTime = 0;
    this.current = { slot, url, volume };
    if (this.paused) return;
    rampTo(gain, sliderGain(volume), now, fade);
    slot.element.play().catch(() => {});
  }

  /** Calla la que suena en `fade` segundos. */
  stop(fade: number): void {
    this.release(fade);
    this.current = null;
  }

  /** Calla la que suena sin perder por dónde iba (una cinemática). */
  pause(): void {
    if (this.paused) return;
    this.paused = true;
    const current = this.current;
    if (!current) return;
    const turn = this.turn(current.slot);
    rampTo(current.slot.gain.gain, 0, this.clock.currentTime, PAUSE_FADE);
    this.wait(PAUSE_FADE, () => {
      if (this.turns.get(current.slot) === turn && this.paused) current.slot.element.pause();
    });
  }

  /** Sigue la que estaba (o empieza la que se puso mientras estaba en pausa). */
  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    const current = this.current;
    if (!current) return;
    this.turn(current.slot);
    rampTo(current.slot.gain.gain, sliderGain(current.volume), this.clock.currentTime, PAUSE_FADE);
    current.slot.element.play().catch(() => {});
  }

  /** Funde la de ahora a nada y la para al acabar (si no se ha vuelto a usar). */
  private release(fade: number): void {
    const current = this.current;
    if (!current) return;
    const turn = this.turn(current.slot);
    rampTo(current.slot.gain.gain, 0, this.clock.currentTime, fade);
    this.wait(Math.max(fade, MIN_FADE), () => {
      if (this.turns.get(current.slot) === turn) current.slot.element.pause();
    });
  }

  private turn(slot: TrackSlot): number {
    const next = (this.turns.get(slot) ?? 0) + 1;
    this.turns.set(slot, next);
    return next;
  }
}
