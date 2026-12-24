import type { Camera } from '../render/camera';
import type { ActorLook } from '../render/cinematic-actors';
import type { Cinematic } from '../sim/cinematics';
import {
  advanceWithVoice,
  cinematicCues,
  cinematicFrame,
  EXPLOSION_SOUND,
  type ImageFrame,
  imageTransform,
  type LineEvent,
  type VoiceProgress,
} from './cinematic';
import { type SpeakerLook, withGestures } from './cinematic-gestures';
import { lineSkipTarget, SKIP_LEGEND, SkipControl } from './cinematic-skip';

/**
 * Lo que se espera a una voz que no avanza (no carga, el navegador no la deja
 * sonar…) antes de seguir sin ella (ms), para que la cinemática no se quede
 * parada.
 */
export const VOICE_STALL_MS = 4000;

/** Las teclas que hacen de toque (y, mantenidas, la saltan). */
const SKIP_KEYS = new Set(['Escape', ' ', 'Enter']);

/**
 * Tras acabarse la cinemática por un toque, lo que tarda en llegar su clic (ms):
 * ese clic no cae en lo que sale debajo (el «Siguiente misión» de la victoria).
 */
const CLICK_GUARD_MS = 500;

/** La voz de la línea que suena y lo que lleva sin avanzar. */
interface Voice {
  audio: HTMLAudioElement;
  lastTime: number;
  stuckMs: number;
}

/** Lo que la cinemática mueve y suena en la partida. */
export interface CinematicStage {
  camera: Camera;
  /** Punto del mapa a punto del mundo (con su altura). */
  toWorld(x: number, y: number): { x: number; y: number };
  actors: { sync(actors: readonly ActorLook[]): void; clear(): void };
  sound: {
    cue(id: string): boolean;
    stopMusic(): void;
    resumeMusic(): void;
    /** La música propia de la cinemática: esa pista (o ninguna) a ese volumen. */
    cinematicTrack(track: string | null, volume: number, fade: number): void;
    /** Acaba la música propia de la cinemática (con un fundido). */
    endCinematicTrack(): void;
    /** Empieza o acaba la voz de una línea (mientras suena, la música baja). */
    cinematicVoice(on: boolean): void;
  } | null;
  /** Nombre y retrato (dirección de imagen) de quien habla. */
  speaker(character: string): { name: string; portrait: string | null };
  /** A qué unidad se parece un personaje, para saber qué actor es quien habla. */
  look: SpeakerLook;
  /** Dirección de la voz de una línea, o null. */
  voice(audio: string | null): string | null;
  /** Dirección de una ilustración. */
  image(image: string): string;
  /** Volumen de las voces (0 a 1). */
  volume(): number;
  /** Una explosión en un punto del mapa, de ese tamaño (sin su sonido). */
  explode?(x: number, y: number, size: number): void;
}

/**
 * Reproduce las cinemáticas que lanzan los triggers: con la partida parada,
 * franjas negras arriba y abajo, la cámara, los actores, los fundidos, los
 * subtítulos con su voz, los sonidos y la música. Para que un toque sin querer
 * no se la salte entera, el primero solo enseña la leyenda; con ella a la vista,
 * cada toque (o Espacio, Intro o Esc) pasa el texto, y mantener pulsado un
 * segundo la salta entera (`SkipControl`).
 */
export class CinematicPlayer {
  private readonly queue: Cinematic[] = [];
  private current: Cinematic | null = null;
  /** Segundos desde que empezó la actual. */
  private t = 0;
  private line: LineEvent | null = null;
  /** La música de la misión está callada por esta cinemática. */
  private held = false;
  /** Ha puesto música propia. */
  private ownMusic = false;
  /** La voz que suena (null si la línea no tiene, o ya ha acabado). */
  private voice: Voice | null = null;
  /** La voz de esta línea ya ha acabado: quien hablaba se queda quieto. */
  private spoken = false;
  /** Dónde estaba la cámara antes (se deja igual al acabar). */
  private before: { x: number; y: number; zoom: number } | null = null;
  private readonly overlay: HTMLElement;
  private readonly fade: HTMLElement;
  /** Las ilustraciones a pantalla completa, debajo del fundido y de los subtítulos. */
  private readonly images: HTMLElement;
  private readonly shown = new Map<number, HTMLImageElement>();
  private readonly subtitle: HTMLElement;
  private readonly portrait: HTMLImageElement;
  private readonly name: HTMLElement;
  private readonly text: HTMLElement;
  /** La leyenda de arriba y su barra, que se llena mientras se mantiene pulsado. */
  private readonly legend: HTMLElement;
  private readonly legendFill: HTMLElement;
  private readonly control = new SkipControl();
  /** El dedo (o el ratón) o la tecla que la tiene pulsada. */
  private pointer: number | null = null;
  private key: string | null = null;
  /**
   * El dedo o la tecla de un toque que ya la acabó: lo que queda de él (soltar,
   * su clic, las repeticiones de la tecla) no llega a lo que sale debajo.
   */
  private spentPointer: number | null = null;
  private spentKey: string | null = null;
  private clickGuardUntil = 0;
  /** Cinemáticas que han empezado (para los tests e2e). */
  played = 0;

  constructor(
    root: HTMLElement,
    private readonly stage: CinematicStage,
    /** Al empezar y al acabar cada una (la partida se para o sigue). */
    private readonly onChange: (playing: Cinematic | null) => void = () => {},
  ) {
    this.overlay = document.createElement('div');
    this.overlay.className = 'cinematic';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-label', 'Cinemática');
    this.overlay.hidden = true;
    const top = document.createElement('div');
    top.className = 'cinematic-bar';
    this.legend = document.createElement('div');
    this.legend.className = 'cinematic-skip';
    this.legend.hidden = true;
    const hint = document.createElement('small');
    hint.textContent = SKIP_LEGEND;
    const bar = document.createElement('span');
    bar.className = 'cinematic-skip-bar';
    this.legendFill = document.createElement('span');
    bar.append(this.legendFill);
    this.legend.append(hint, bar);
    top.append(this.legend);
    const bottom = document.createElement('div');
    bottom.className = 'cinematic-bar';
    this.subtitle = document.createElement('div');
    this.subtitle.className = 'cinematic-subtitle';
    this.subtitle.hidden = true;
    this.portrait = document.createElement('img');
    this.portrait.className = 'dialog-portrait';
    this.portrait.alt = '';
    this.portrait.addEventListener('error', () => {
      this.portrait.hidden = true;
    });
    const words = document.createElement('div');
    this.name = document.createElement('strong');
    this.name.className = 'dialog-name';
    this.text = document.createElement('p');
    this.text.className = 'dialog-text';
    words.append(this.name, this.text);
    this.subtitle.append(this.portrait, words);
    bottom.append(this.subtitle);
    this.fade = document.createElement('div');
    this.fade.className = 'cinematic-fade';
    this.images = document.createElement('div');
    this.images.className = 'cinematic-images';
    this.overlay.append(this.images, this.fade, top, bottom);
    this.overlay.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!this.current || this.pointer !== null || this.key !== null) return;
      this.pointer = e.pointerId;
      try {
        this.overlay.setPointerCapture(e.pointerId);
      } catch {
        // Sin captura también vale: el soltar se escucha en toda la ventana.
      }
      this.control.press();
      this.showLegend();
    });
    // El soltar y el clic se escuchan en toda la ventana y antes que nadie: si el toque
    // la acabó (pasando el último texto o manteniendo pulsado), lo que sale debajo al
    // acabar (el «Siguiente misión» de la victoria) no se entera de ese toque.
    const capture = { capture: true };
    // Un toque nuevo es de verdad: su clic sí cuenta.
    window.addEventListener('pointerdown', () => (this.clickGuardUntil = 0), capture);
    window.addEventListener('pointerup', (e) => this.onPointerUp(e), capture);
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e, true), capture);
    window.addEventListener(
      'click',
      (e) => {
        if (performance.now() >= this.clickGuardUntil) return;
        this.clickGuardUntil = 0;
        e.stopPropagation();
        e.preventDefault();
      },
      capture,
    );
    // Mientras dura, el teclado no llega a la partida; Espacio, Intro y Esc hacen de toque.
    window.addEventListener('keydown', (e) => this.onKey(e, true), capture);
    window.addEventListener('keyup', (e) => this.onKey(e, false), capture);
    root.append(this.overlay);
  }

  private onPointerUp(e: PointerEvent, cancelled = false): void {
    if (e.pointerId === this.spentPointer) {
      this.spentPointer = null;
      this.clickGuardUntil = performance.now() + CLICK_GUARD_MS;
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    if (e.pointerId !== this.pointer) return;
    this.pointer = null;
    e.stopPropagation();
    e.preventDefault();
    this.clickGuardUntil = performance.now() + CLICK_GUARD_MS;
    if (cancelled) this.control.cancel();
    else if (this.control.release() === 'line') this.advanceLine();
    this.showLegend();
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    if (e.key === this.spentKey) {
      if (!down) this.spentKey = null;
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    if (!down) {
      // Las demás teclas se sueltan en la partida: si no, una que ya estaba pulsada al
      // empezar (una flecha que mueve la cámara) se quedaría pulsada.
      if (e.key !== this.key) return;
      e.stopPropagation();
      e.preventDefault();
      this.key = null;
      if (this.control.release() === 'line') this.advanceLine();
      this.showLegend();
      return;
    }
    if (!this.current) return;
    e.stopPropagation();
    e.preventDefault();
    if (e.repeat || !SKIP_KEYS.has(e.key) || this.pointer !== null || this.key !== null) return;
    this.key = e.key;
    this.control.press();
    this.showLegend();
  }

  /** Pasa el texto que se lee (o va al siguiente, si no se lee ninguno). */
  private advanceLine(): void {
    const c = this.current;
    if (!c) return;
    const to = lineSkipTarget(c, this.t);
    if (to === null || to <= this.t) return;
    const from = this.t;
    this.t = to;
    this.apply(c, from);
  }

  private showLegend(): void {
    this.legend.hidden = !this.current || !this.control.legend;
    this.legendFill.style.transform = `scaleX(${this.control.progress.toFixed(3)})`;
  }

  /** Hay una cinemática en marcha (o esperando): la partida no avanza. */
  get active(): boolean {
    return this.current !== null || this.queue.length > 0;
  }

  /** La que se está viendo, o null. */
  get playing(): Cinematic | null {
    return this.current;
  }

  /** Pone una en la cola; si no hay otra, empieza ya. */
  play(cinematic: Cinematic): void {
    this.queue.push(cinematic);
    if (!this.current) this.next();
  }

  /**
   * Avanza `deltaMs` y dibuja ese instante. Mientras suena la voz de una línea,
   * la cinemática la espera: va más despacio si la voz dura más que la línea.
   */
  update(deltaMs: number): void {
    const c = this.current;
    if (!c) return;
    if (this.control.tick(deltaMs) === 'skip') {
      this.skip();
      this.showLegend();
      return;
    }
    const from = this.t;
    this.t = advanceWithVoice(this.t, deltaMs / 1000, this.line, this.voiceProgress(deltaMs));
    this.apply(c, from);
    this.showLegend();
  }

  /** Cómo va la voz que suena, o null si no hay (o se ha atascado y se sigue sin ella). */
  private voiceProgress(deltaMs: number): VoiceProgress | null {
    const voice = this.voice;
    if (!voice) return null;
    const { audio } = voice;
    if (audio.ended) {
      this.spoken = true;
      this.setVoice(null);
      return null;
    }
    if (audio.currentTime === voice.lastTime) voice.stuckMs += deltaMs;
    else voice.stuckMs = 0;
    voice.lastTime = audio.currentTime;
    if (voice.stuckMs > VOICE_STALL_MS) {
      this.setVoice(null);
      return null;
    }
    const known = Number.isFinite(audio.duration) && audio.duration > 0;
    return { elapsed: audio.currentTime, duration: known ? audio.duration : null };
  }

  /** Salta la que se está viendo (sus sonidos y su voz se cortan). */
  skip(): void {
    if (this.current) this.finish();
  }

  private next(): void {
    const c = this.queue.shift() ?? null;
    this.current = c;
    if (!c) return;
    this.played++;
    this.t = 0;
    this.line = null;
    this.held = false;
    this.ownMusic = false;
    const cam = this.stage.camera;
    this.before ??= { x: cam.x, y: cam.y, zoom: cam.zoom };
    this.overlay.hidden = false;
    this.onChange(c);
    this.apply(c, -1);
  }

  private apply(c: Cinematic, from: number): void {
    const frame = cinematicFrame(c, this.t);
    const { camera } = this.stage;
    if (frame.camera) {
      camera.setZoom(frame.camera.zoom);
      const p = this.stage.toWorld(frame.camera.x, frame.camera.y);
      camera.centerOn(p.x, p.y);
    }
    this.fade.style.opacity = String(frame.fade);
    this.showImages(frame.images);
    if (frame.line !== this.line) this.showLine(frame.line);
    this.stage.actors.sync(withGestures(c, frame, this.t, this.stage.look, this.spoken));
    for (const cue of cinematicCues(c, from, this.t)) {
      if (cue.type === 'sound') this.stage.sound?.cue(cue.sound);
      if (cue.type === 'explosion') {
        this.stage.explode?.(cue.x, cue.y, cue.size);
        this.stage.sound?.cue(EXPLOSION_SOUND);
      }
    }
    // La de la misión calla si lo pide un evento o mientras suena la de la cinemática.
    const hold = frame.track !== null || frame.music === false;
    if (hold !== this.held) {
      if (hold) this.stage.sound?.stopMusic();
      else this.stage.sound?.resumeMusic();
      this.held = hold;
    }
    if (frame.track) {
      this.ownMusic = true;
      this.stage.sound?.cinematicTrack(frame.track.track, frame.track.volume, frame.track.fade);
    }
    if (frame.done) this.finish();
  }

  /** Pone, mueve y quita las ilustraciones de este instante (la de arriba, la última). */
  private showImages(images: readonly ImageFrame[]): void {
    const keep = new Set(images.map((i) => i.key));
    for (const [key, img] of this.shown) {
      if (keep.has(key)) continue;
      img.remove();
      this.shown.delete(key);
    }
    for (const frame of images) {
      let img = this.shown.get(frame.key);
      if (!img) {
        img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.src = this.stage.image(frame.image);
        img.dataset.image = frame.image;
        // Si no está, no se ve (y se ve lo de debajo), como una voz que falta.
        img.addEventListener('error', () => img?.classList.add('cinematic-image-missing'));
        this.shown.set(frame.key, img);
      }
      // En su orden: la que empieza después, encima.
      this.images.append(img);
      const { scale, x } = imageTransform(frame.effect, frame.progress);
      img.style.opacity = String(frame.opacity);
      img.style.transform = `translateX(${(x * 100).toFixed(3)}%) scale(${scale.toFixed(4)})`;
    }
    this.images.dataset.count = String(images.length);
  }

  private showLine(line: LineEvent | null): void {
    this.line = line;
    this.spoken = false;
    this.stopVoice();
    this.subtitle.hidden = line === null;
    if (!line) return;
    const who = this.stage.speaker(line.character);
    this.name.textContent = who.name;
    this.text.textContent = line.text;
    this.portrait.hidden = who.portrait === null;
    if (who.portrait) this.portrait.src = who.portrait;
    const url = this.stage.voice(line.audio);
    const volume = Math.min(1, Math.max(0, this.stage.volume()));
    // Con las voces sin volumen, solo el subtítulo (y la cinemática no espera a nadie).
    if (!url || volume === 0) return;
    const audio = new Audio(url);
    audio.volume = volume;
    const voice: Voice = { audio, lastTime: 0, stuckMs: 0 };
    // Si no está el archivo o no se deja oír, se queda en subtítulo y sigue a su paso.
    const lost = () => {
      if (this.voice === voice) this.setVoice(null);
    };
    audio.addEventListener('ended', () => {
      if (this.voice === voice) this.spoken = true;
      lost();
    });
    audio.addEventListener('error', lost);
    audio.play().catch(lost);
    this.setVoice(voice);
  }

  private stopVoice(): void {
    this.voice?.audio.pause();
    this.setVoice(null);
  }

  /** La voz que suena (o ninguna): mientras haya una, la música baja. */
  private setVoice(voice: Voice | null): void {
    const was = this.voice !== null;
    this.voice = voice;
    if (was !== (voice !== null)) this.stage.sound?.cinematicVoice(voice !== null);
  }

  private finish(): void {
    this.stopVoice();
    this.showImages([]);
    this.stage.actors.clear();
    // Se va la suya y, si la calló, vuelve la de la misión.
    if (this.ownMusic) this.stage.sound?.endCinematicTrack();
    if (this.held) this.stage.sound?.resumeMusic();
    this.ownMusic = false;
    this.held = false;
    this.current = null;
    if (this.queue.length > 0) {
      this.next();
      return;
    }
    this.overlay.hidden = true;
    this.subtitle.hidden = true;
    // Si se acaba con el dedo o la tecla aún pulsados, lo que queda de ese toque no
    // llega a la partida.
    if (this.pointer !== null) this.spentPointer = this.pointer;
    if (this.key !== null) this.spentKey = this.key;
    this.pointer = null;
    this.key = null;
    this.control.reset();
    this.showLegend();
    const before = this.before;
    if (before) {
      this.stage.camera.setZoom(before.zoom);
      this.stage.camera.centerOn(before.x, before.y);
    }
    this.before = null;
    this.onChange(null);
  }
}
