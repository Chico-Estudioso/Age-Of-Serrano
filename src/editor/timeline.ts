import { browserStorage, loadVolumes } from '../audio/volume';
import { AUDIO } from '../data/audio';
import { CHARACTERS, findCharacter, voiceUrl } from '../data/characters';
import { illustrationUrl } from '../data/illustrations';
import type { MapFile } from '../data/map-format';
import { musicUrl, SOUNDTRACK, trackName } from '../data/soundtrack';
import { cinematicFrame } from '../game/cinematic';
import { MAX_MUSIC_FADE } from '../sim/music';
import type { MediaStore } from '../game/media-store';
import {
  CINEMATIC_ANIMS,
  CINEMATIC_ZOOMS,
  cinematicLength,
  MAX_EXPLOSION_SIZE,
} from '../sim/cinematics';
import { waveform } from './audio-edit';
import {
  addEvent,
  type CinematicEventType,
  EVENT_NAMES,
  eventLabel,
  IMAGE_EFFECT_NAMES,
  type MapCinematic,
  type MapCinematicEvent,
  moveEvent,
  newCinematicEvent,
  removeEvent,
  snapTime,
  trackOf,
  TRACKS,
  updateEvent,
} from './cinematic-doc';
import { button, element, field, select } from './dom';
import { uploadIllustrationButton } from './illustration-file';
import { lineNumberIn, suggestedAudio } from './dialog-doc';
import { libraryTracks } from './music-library';
import { listenTrack, uploadTrackButton } from './music-panel';
import { variableName } from './trigger-doc';
import {
  curveHandles,
  DEFAULT_ZOOM,
  dragHandle,
  lengthForVoice,
  musicCurve,
  rulerStep,
  voiceIsCut,
  volumePoint,
  zoomed,
} from './timeline-audio';
import { AudioLibrary, TimelinePlayer } from './timeline-player';
import { editButton, recordButton } from './voice-recorder';
import { loadVoice, playVoice, saveEdited, saveVoice, uploadButton } from './voice-tools';

export interface TimelineCallbacks {
  /** El mapa tal como está ahora. */
  current(): MapFile;
  /** El mapa ha cambiado desde la línea de tiempo. */
  change(next: MapFile): void;
  /** Elegir un punto del mapa con el siguiente clic (para la cámara y los actores). */
  pick(done: (x: number, y: number) => void): void;
  /** Ver la cinemática en una partida. */
  preview(id: string): void;
  /** Las voces y retratos guardados en el navegador (null si no deja). */
  media(): Promise<MediaStore | null>;
}

/** Lo más estrecho que se dibuja un bloque (px): los instantáneos también se tienen que poder tocar. */
const MIN_BLOCK = 64;
/** Alto de cada fila de bloques de una pista (px). */
const ROW = 24;
/** Las del diálogo, más altas: llevan la forma de onda de su voz. */
const VOICE_ROW = 36;
/** Alto de la curva de volumen, debajo de los bloques de la música (px). */
const CURVE = 72;
/** Margen de arriba y abajo de la curva (para que los puntos del 0 y del 100 % se puedan tocar). */
const CURVE_PAD = 8;
/** Lo que sigue sonando después del final de la cinemática (la música se va en ese tiempo). */
const PLAY_TAIL = 1;
const SVG = 'http://www.w3.org/2000/svg';

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  className?: string,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, tag);
  if (className) el.setAttribute('class', className);
  return el;
}

/** Altura en la curva de un volumen (0 abajo, 1 arriba). */
function curveY(volume: number): number {
  return CURVE_PAD + (1 - volume) * (CURVE - 2 * CURVE_PAD);
}

/** "4.25" → "4,3" (segundos, para leerlos). */
function seconds(s: number): string {
  return s.toFixed(1).replace('.', ',');
}

/** La forma de onda de una voz, de `width` px de ancho y `height` de alto. */
function waveCanvas(buffer: AudioBuffer, width: number, height: number): HTMLCanvasElement {
  const canvas = element('canvas', 'editor-wave');
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.min(4096, Math.round(width * ratio)));
  canvas.width = w;
  canvas.height = Math.round(height * ratio);
  canvas.style.width = `${width}px`;
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  const { min, max } = waveform(buffer.getChannelData(0), w);
  const middle = canvas.height / 2;
  g.fillStyle = 'rgb(246 224 143 / 90%)';
  for (let x = 0; x < w; x++) {
    const top = middle - max[x]! * middle;
    const bottom = middle - min[x]! * middle;
    g.fillRect(x, top, 1, Math.max(1, bottom - top));
  }
  return canvas;
}

/** Un número con decimales (segundos, coordenadas). */
function decimal(
  parent: HTMLElement,
  label: string,
  value: number,
  min: number,
  max: number,
  key: string,
  onChange: (n: number) => void,
): void {
  const el = element('input');
  el.type = 'number';
  el.min = String(min);
  el.max = String(max);
  el.step = '0.1';
  el.value = String(value);
  el.dataset.key = key;
  el.addEventListener('change', () => {
    const n = Number(el.value);
    if (el.value !== '' && Number.isFinite(n)) {
      onChange(Math.min(max, Math.max(min, Math.round(n * 10) / 10)));
    } else {
      el.value = String(value);
    }
  });
  field(parent, label, el);
}

/** Un volumen (0 a 1) que se escribe en %. */
function percentField(
  parent: HTMLElement,
  label: string,
  value: number,
  key: string,
  onChange: (v: number) => void,
): void {
  const el = element('input');
  el.type = 'number';
  el.min = '0';
  el.max = '100';
  el.step = '5';
  el.value = String(Math.round(value * 100));
  el.dataset.key = key;
  el.addEventListener('change', () => {
    const n = Number(el.value);
    if (el.value !== '' && Number.isFinite(n))
      onChange(Math.min(100, Math.max(0, Math.round(n))) / 100);
    else el.value = String(Math.round(value * 100));
  });
  field(parent, label, el);
}

function choice(
  parent: HTMLElement,
  label: string,
  options: readonly (readonly [string, string])[],
  value: string,
  key: string,
  onChange: (v: string) => void,
): void {
  const el = select(options, value);
  el.dataset.key = key;
  el.addEventListener('change', () => onChange(el.value));
  field(parent, label, el);
}

/**
 * La línea de tiempo de una cinemática, abajo: una pista por clase de evento
 * (cámara, personajes, diálogo, pantalla, sonido y música), con sus eventos
 * como bloques que se arrastran para cambiarlos de segundo. Tocar una pista
 * pone ahí el cursor (donde se añade lo nuevo y desde donde se reproduce);
 * tocar un bloque lo elige y sus datos salen a la derecha. Las líneas con voz
 * llevan su forma de onda y la música, su curva de volumen con puntos que se
 * arrastran. Se acerca y se aleja con − y + (o Ctrl y la rueda).
 */
export class Timeline {
  readonly root = element('section', 'editor-timeline');
  private id: string | null = null;
  private selected: number | null = null;
  /** Dónde se añaden los eventos nuevos y desde dónde se reproduce (s). */
  private cursor = 0;
  /** Píxeles por segundo. */
  private scale = DEFAULT_ZOOM;
  /** Las pistas de música del navegador (se miran al abrir y al subir una). */
  private library: string[] = [];
  /** Las voces y pistas abiertas (para las formas de onda y para reproducir). */
  private readonly audio: AudioLibrary;
  private readonly player = new TimelinePlayer();
  /** El cuadro de animación mientras se reproduce. */
  private frame: number | null = null;
  /** Arrastrando algo: no se vuelve a dibujar hasta soltarlo (y al soltarlo, siempre se dibuja). */
  private dragging = false;
  /** Las ilustraciones para verlas: la dirección de la del navegador o la del juego (null: mirando). */
  private readonly thumbs = new Map<string, string | null>();

  constructor(private readonly callbacks: TimelineCallbacks) {
    this.root.setAttribute('aria-label', 'Línea de tiempo');
    this.root.hidden = true;
    this.audio = new AudioLibrary(() => callbacks.media());
    void this.refreshTracks();
  }

  private async refreshTracks(): Promise<void> {
    const tracks = await libraryTracks(await this.callbacks.media());
    if (tracks.join() === this.library.join()) return;
    this.library = tracks;
    this.render();
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  /** La cinemática que se está editando, o null. */
  get editing(): string | null {
    return this.visible ? this.id : null;
  }

  open(id: string): void {
    if (id !== this.id) this.stop();
    this.id = id;
    this.selected = null;
    this.cursor = 0;
    this.root.hidden = false;
    this.render();
  }

  close(): void {
    this.stop();
    this.root.hidden = true;
    this.id = null;
  }

  /** Lo vuelve a dibujar con el mapa de ahora (si su cinemática ya no está, se cierra). */
  render(): void {
    if (this.root.hidden) return;
    if (this.dragging) return;
    const doc = this.callbacks.current();
    const index = doc.cinematics.findIndex((c) => c.id === this.id);
    const c = doc.cinematics[index];
    if (!c) {
      this.close();
      return;
    }
    if (this.selected !== null && !c.events[this.selected]) this.selected = null;
    const before = this.root.querySelector('.editor-lanes');
    const scroll = { left: before?.scrollLeft ?? 0, top: before?.scrollTop ?? 0 };
    this.root.replaceChildren(this.header(c), this.body(doc, index, c));
    const lanes = this.root.querySelector('.editor-lanes');
    if (lanes) {
      lanes.scrollLeft = scroll.left;
      lanes.scrollTop = scroll.top;
    }
    this.followPlayback();
  }

  private change(next: MapFile): void {
    this.callbacks.change(next);
    this.render();
  }

  private header(c: MapCinematic): HTMLElement {
    const head = element('div', 'editor-timeline-head');
    const title = element('strong');
    title.textContent = `Cinemática: ${c.name || c.id}`;
    const length = element('span', 'editor-note');
    length.textContent = this.lengthText(c);
    length.dataset.key = 'linea-duracion';
    const subtitle = element('span', 'editor-timeline-subtitle');
    subtitle.dataset.key = 'linea-subtitulo';
    subtitle.setAttribute('aria-live', 'polite');
    const zoom = element('span', 'editor-zoom');
    const out = button('−');
    out.setAttribute('aria-label', 'Alejar');
    out.title = 'Alejar (Ctrl y la rueda)';
    out.addEventListener('click', () => this.zoom(-1));
    const zoomIn = button('+');
    zoomIn.setAttribute('aria-label', 'Acercar');
    zoomIn.title = 'Acercar (Ctrl y la rueda)';
    zoomIn.addEventListener('click', () => this.zoom(1));
    zoom.append(out, zoomIn);
    const playing = this.player.time !== null || this.player.waiting;
    const play = button(playing ? '■ Parar' : '♪ Reproducir');
    play.dataset.key = 'linea-reproducir';
    play.title = 'Oírla desde el cursor: las voces, los efectos y la música con su volumen';
    play.addEventListener('click', () => (playing ? this.stop() : void this.play()));
    const preview = button('▶ Ver en la partida');
    preview.title = 'Probar el mapa con esta cinemática al empezar';
    preview.addEventListener('click', () => {
      this.stop();
      this.callbacks.preview(c.id);
    });
    const close = button('Cerrar');
    close.addEventListener('click', () => this.close());
    head.append(title, length, subtitle, zoom, play, preview, close);
    return head;
  }

  private lengthText(c: MapCinematic): string {
    return `Dura ${cinematicLength(c).toFixed(1)} s · cursor en ${this.cursor.toFixed(1)} s`;
  }

  /** Acerca o aleja, dejando quieto el segundo que hay en `x` (px desde el borde de las pistas). */
  private zoom(direction: 1 | -1, x?: number): void {
    const lanes = this.root.querySelector<HTMLElement>('.editor-lanes');
    const next = zoomed(this.scale, direction);
    if (!lanes || next === this.scale) return;
    // Sin decir dónde: el cursor si se ve; si no, el centro.
    const cursorX = this.cursor * this.scale - lanes.scrollLeft;
    const anchor =
      x ?? (cursorX >= 0 && cursorX <= lanes.clientWidth ? cursorX : lanes.clientWidth / 2);
    const time = (lanes.scrollLeft + anchor) / this.scale;
    this.scale = next;
    this.render();
    const after = this.root.querySelector<HTMLElement>('.editor-lanes');
    if (after) after.scrollLeft = Math.max(0, time * this.scale - anchor);
  }

  private body(doc: MapFile, index: number, c: MapCinematic): HTMLElement {
    const body = element('div', 'editor-timeline-body');
    const labels = element('div', 'editor-tracks');
    const lanes = element('div', 'editor-lanes');
    const scale = this.scale;
    const seconds = Math.ceil(Math.max(cinematicLength(c), this.cursor) + 6);
    const width = seconds * scale;
    const inner = element('div', 'editor-lanes-inner');
    inner.style.width = `${width}px`;

    // Regla de segundos: tocarla pone el cursor.
    const ruler = element('div', 'editor-ruler');
    const step = rulerStep(scale);
    for (let s = 0; s <= seconds; s += step) {
      const tick = element('span');
      tick.style.left = `${s * scale}px`;
      tick.textContent = `${s}s`;
      ruler.append(tick);
    }
    this.cursorOnClick(ruler);
    labels.append(element('div', 'editor-track-name'));
    inner.append(ruler);

    for (const track of TRACKS) {
      const label = element('div', 'editor-track-name');
      const name = element('span');
      name.textContent = track.name;
      // Añadir en el cursor un evento de los de esta pista.
      const add = select(
        [['', '+'], ...track.types.map((t): [string, string] => [t, EVENT_NAMES[t]])],
        '',
      );
      add.setAttribute('aria-label', `Añadir a ${track.name}`);
      add.dataset.key = `linea-anadir-${track.id}`;
      for (const option of add.options) {
        if (option.value) {
          option.disabled =
            newCinematicEvent(doc, index, option.value as CinematicEventType, 0, this.library) ===
            null;
        }
      }
      add.addEventListener('change', () => {
        const event = newCinematicEvent(
          doc,
          index,
          add.value as CinematicEventType,
          this.cursor,
          this.library,
        );
        if (!event) return;
        this.selected = c.events.length;
        this.change(addEvent(doc, index, event));
      });
      label.append(name, add);

      const lane = element('div', 'editor-lane');
      lane.dataset.track = track.id;
      this.cursorOnClick(lane);
      const row = track.id === 'dialogo' ? VOICE_ROW : ROW;
      const rows = this.blocks(doc, index, c, track.id, lane, row);
      let height = Math.max(1, rows) * row + 6;
      if (track.id === 'musica') {
        lane.append(this.curve(doc, index, c, width, height));
        height += CURVE;
      }
      lane.style.height = `${height}px`;
      label.style.height = `${height}px`;
      labels.append(label);
      inner.append(lane);
    }
    const head = element('div', 'editor-playhead');
    head.style.left = `${this.cursor * scale}px`;
    const playback = element('div', 'editor-playback');
    playback.hidden = true;
    inner.append(head, playback);
    lanes.append(inner);
    // Los nombres de las pistas bajan con ellas.
    lanes.addEventListener('scroll', () => {
      labels.scrollTop = lanes.scrollTop;
    });
    // Ctrl (o ⌘) y la rueda, o pellizcar en el trackpad: acercar y alejar donde está el ratón.
    let wheel = 0;
    lanes.addEventListener(
      'wheel',
      (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        wheel += e.deltaY;
        if (Math.abs(wheel) < 40) return;
        const x = e.clientX - lanes.getBoundingClientRect().left;
        this.zoom(wheel < 0 ? 1 : -1, x);
        wheel = 0;
      },
      { passive: false },
    );
    body.append(labels, lanes, this.form(doc, index, c));
    return body;
  }

  /** Tocar (sin arrastrar) en la regla o en una pista vacía: ahí va el cursor. */
  private cursorOnClick(el: HTMLElement): void {
    el.addEventListener('pointerdown', (e) => {
      if (e.target !== el) return;
      this.cursor = snapTime(e.offsetX / this.scale);
      this.render();
    });
  }

  /** Los bloques de una pista, en filas para que no se tapen. Devuelve cuántas filas usa. */
  private blocks(
    doc: MapFile,
    index: number,
    c: MapCinematic,
    track: string,
    lane: HTMLElement,
    row: number,
  ): number {
    const scale = this.scale;
    const ends: number[] = [];
    const order = c.events
      .map((e, k) => ({ e, k }))
      .filter(({ e }) => trackOf(e.type) === track)
      .sort((a, b) => a.e.at - b.e.at || a.k - b.k);
    for (const { e, k } of order) {
      const left = e.at * scale;
      const w = Math.max(MIN_BLOCK, ('duration' in e ? e.duration : 0) * scale);
      let r = ends.findIndex((end) => end <= left);
      if (r < 0) r = ends.length;
      ends[r] = left + w;
      const block = button('');
      const text = element('span');
      text.textContent = eventLabel(doc, e);
      block.className = 'editor-block';
      block.classList.toggle('editor-block-selected', k === this.selected);
      block.dataset.key = `evento-${k}`;
      block.title = `${EVENT_NAMES[e.type]} en el segundo ${e.at}`;
      block.style.left = `${left}px`;
      block.style.width = `${w}px`;
      block.style.top = `${r * row + 3}px`;
      block.style.height = `${row - 4}px`;
      block.style.lineHeight = `${row - 6}px`;
      // Con voz: el texto arriba y su forma de onda debajo.
      if (e.type === 'line' && e.audio !== null && this.voiceWave(block, e.audio, e.duration, 16)) {
        block.classList.add('editor-block-voice');
        block.style.lineHeight = '';
      }
      if (e.type === 'image') {
        block.classList.add('editor-block-image');
        const url = this.thumb(illustrationUrl(e.image));
        if (url) {
          block.style.backgroundImage = `linear-gradient(rgb(0 0 0 / 50%), rgb(0 0 0 / 50%)), url("${url}")`;
        }
      }
      block.append(text);
      this.draggable(block, doc, index, k, e.at);
      lane.append(block);
    }
    return ends.length;
  }

  /** Dónde se ve una ilustración (undefined o null mientras se mira si está en el navegador). */
  private thumb(path: string): string | null | undefined {
    if (this.thumbs.has(path)) return this.thumbs.get(path);
    this.thumbs.set(path, null);
    void (async () => {
      const blob = await (await this.callbacks.media())?.get(path).catch(() => null);
      this.thumbs.set(path, blob ? URL.createObjectURL(blob) : path);
      this.render();
    })();
    return undefined;
  }

  /** Se ha subido otra: se vuelve a mirar. */
  private forgetThumb(path: string): void {
    const url = this.thumbs.get(path);
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
    this.thumbs.delete(path);
  }

  /** La forma de onda de la voz de una línea en su bloque (y si es más larga que la línea, se marca); false si aún no hay. */
  private voiceWave(block: HTMLElement, audio: string, duration: number, height: number): boolean {
    const path = voiceUrl(audio)!;
    const buffer = this.audio.peek(path);
    if (buffer === undefined) {
      void this.audio.load(path).then(() => this.render());
      return false;
    }
    if (!buffer) return false;
    block.dataset.voice = buffer.duration.toFixed(2);
    block.append(waveCanvas(buffer, buffer.duration * this.scale, height));
    if (voiceIsCut(duration, buffer.duration)) {
      block.classList.add('editor-block-cut');
      block.title += ` · La voz dura ${seconds(buffer.duration)} s: en la partida, la cinemática la espera`;
    }
    return true;
  }

  /**
   * La curva del volumen de la música, debajo de sus bloques: la línea es el
   * volumen por tramos (sus puntos se arrastran) y lo de debajo, lo que suena
   * de verdad (baja con las voces). Doble clic en ella añade un punto.
   */
  private curve(
    doc: MapFile,
    index: number,
    c: MapCinematic,
    width: number,
    top: number,
  ): SVGSVGElement {
    const scale = this.scale;
    const box = svg('svg', 'editor-curve');
    box.setAttribute('width', String(width));
    box.setAttribute('height', String(CURVE));
    box.style.top = `${top}px`;
    box.dataset.key = 'linea-curva';
    box.setAttribute('aria-label', 'Volumen de la música');
    for (const v of [1, 0.5, 0]) {
      const grid = svg('line', 'editor-curve-grid');
      grid.setAttribute('x1', '0');
      grid.setAttribute('x2', String(width));
      grid.setAttribute('y1', String(curveY(v)));
      grid.setAttribute('y2', String(curveY(v)));
      box.append(grid);
    }
    const sound = svg('path', 'editor-curve-sound');
    const level = svg('polyline', 'editor-curve-level');
    const draw = (events: MapCinematic['events']) => {
      const points = musicCurve({ events }, Math.max(0.02, 4 / scale));
      level.setAttribute(
        'points',
        points.map((p) => `${p.t * scale},${curveY(p.level)}`).join(' '),
      );
      const bottom = curveY(0);
      sound.setAttribute(
        'd',
        points.length === 0
          ? ''
          : `M${points[0]!.t * scale},${bottom} ${points
              .map((p) => `L${p.t * scale},${curveY(p.volume)}`)
              .join(' ')} L${points[points.length - 1]!.t * scale},${bottom} Z`,
      );
    };
    draw(c.events);
    box.append(sound, level);
    const readout = svg('text', 'editor-curve-readout');
    readout.setAttribute('y', '12');
    for (const h of curveHandles(c)) {
      const e = c.events[h.k]!;
      const handle = svg('circle', 'editor-curve-handle');
      handle.classList.toggle('editor-curve-handle-selected', h.k === this.selected);
      handle.setAttribute('r', '6');
      handle.setAttribute('cx', String(h.t * scale));
      handle.setAttribute('cy', String(curveY(h.volume)));
      handle.dataset.key = `curva-${h.k}`;
      handle.setAttribute(
        'aria-label',
        `Punto de la música: ${Math.round(h.volume * 100)} % en el segundo ${seconds(h.t)}`,
      );
      const tip = svg('title');
      tip.textContent = `${EVENT_NAMES[e.type]}: ${Math.round(h.volume * 100)} % en el segundo ${seconds(h.t)}. Arrástralo: de lado, lo que tarda; de arriba abajo, el volumen.`;
      handle.append(tip);
      handle.addEventListener('pointerdown', (down) => {
        down.preventDefault();
        down.stopPropagation();
        handle.setPointerCapture(down.pointerId);
        this.dragging = true;
        let moved = false;
        let next = e;
        const move = (m: PointerEvent) => {
          const dx = m.clientX - down.clientX;
          const dy = m.clientY - down.clientY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
          if (!moved) return;
          next = dragHandle(e, h.t + dx / scale, h.volume - dy / (CURVE - 2 * CURVE_PAD));
          const [at] = curveHandles({ events: [next] });
          if (!at) return;
          handle.setAttribute('cx', String(at.t * scale));
          handle.setAttribute('cy', String(curveY(at.volume)));
          readout.setAttribute('x', String(at.t * scale + 10));
          readout.textContent = `${Math.round(at.volume * 100)} % · ${seconds(at.t)} s`;
          draw(c.events.map((x, j) => (j === h.k ? next : x)));
        };
        const up = () => {
          handle.removeEventListener('pointermove', move);
          handle.removeEventListener('pointerup', up);
          handle.removeEventListener('pointercancel', up);
          this.dragging = false;
          this.selected = h.k;
          if (moved) this.change(updateEvent(doc, index, h.k, next));
          else this.render();
        };
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', up);
        handle.addEventListener('pointercancel', up);
      });
      box.append(handle);
    }
    box.append(readout);
    // Doble clic fuera de los puntos: uno nuevo ahí.
    box.addEventListener('dblclick', (e) => {
      if (e.target instanceof SVGCircleElement) return;
      const r = box.getBoundingClientRect();
      const t = (e.clientX - r.left) / scale;
      const v = 1 - (e.clientY - r.top - CURVE_PAD) / (CURVE - 2 * CURVE_PAD);
      this.selected = c.events.length;
      this.change(addEvent(doc, index, volumePoint(t, v)));
    });
    return box;
  }

  /** Arrastrar un bloque lo cambia de segundo; tocarlo sin moverlo lo elige. */
  private draggable(block: HTMLElement, doc: MapFile, index: number, k: number, at: number): void {
    block.addEventListener('pointerdown', (down) => {
      down.preventDefault();
      block.setPointerCapture(down.pointerId);
      this.dragging = true;
      let moved = false;
      const scale = this.scale;
      const time = (e: PointerEvent) => snapTime(at + (e.clientX - down.clientX) / scale);
      const move = (e: PointerEvent) => {
        if (Math.abs(e.clientX - down.clientX) > 3) moved = true;
        if (moved) block.style.left = `${time(e) * scale}px`;
      };
      const up = (e: PointerEvent) => {
        block.removeEventListener('pointermove', move);
        block.removeEventListener('pointerup', up);
        block.removeEventListener('pointercancel', up);
        this.dragging = false;
        this.selected = k;
        if (moved) {
          this.cursor = time(e);
          this.change(moveEvent(doc, index, k, time(e)));
        } else {
          this.render();
        }
      };
      block.addEventListener('pointermove', move);
      block.addEventListener('pointerup', up);
      block.addEventListener('pointercancel', up);
    });
  }

  /** Reproduce la cinemática desde el cursor, con sonido. */
  private async play(): Promise<void> {
    const c = this.callbacks.current().cinematics.find((x) => x.id === this.id);
    if (!c) return;
    const started = this.player.play(c, this.cursor, this.audio, loadVolumes(browserStorage()));
    this.render();
    if (!(await started)) return;
    this.render();
    const end = cinematicLength(c) + PLAY_TAIL;
    const tick = () => {
      const t = this.player.time;
      if (t === null || t >= end || this.root.hidden) {
        this.stop();
        return;
      }
      this.followPlayback(c);
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private stop(): void {
    const was = this.player.time !== null || this.player.waiting;
    this.player.stop();
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    if (was) this.render();
  }

  /** Mientras suena: la raya de lo que suena, que no se salga de la vista, y el subtítulo. */
  private followPlayback(c?: MapCinematic): void {
    const t = this.player.time;
    const playback = this.root.querySelector<HTMLElement>('.editor-playback');
    const subtitle = this.root.querySelector<HTMLElement>('.editor-timeline-subtitle');
    if (!playback || !subtitle) return;
    playback.hidden = t === null;
    this.root.dataset.playing = t === null ? '' : t.toFixed(1);
    if (t === null) {
      subtitle.textContent = this.player.waiting ? 'Abriendo las voces y la música…' : '';
      return;
    }
    const x = t * this.scale;
    playback.style.left = `${x}px`;
    const lanes = this.root.querySelector<HTMLElement>('.editor-lanes');
    if (lanes && (x < lanes.scrollLeft || x > lanes.scrollLeft + lanes.clientWidth - 24)) {
      lanes.scrollLeft = Math.max(0, x - 48);
    }
    const cinematic = c ?? this.callbacks.current().cinematics.find((x) => x.id === this.id);
    const line = cinematic ? cinematicFrame(cinematic, t).line : null;
    const doc = this.callbacks.current();
    subtitle.textContent = line
      ? `${findCharacter(line.character, doc.characters)?.name ?? line.character}: ${line.text}`
      : '';
  }

  /** Los datos del evento elegido, a la derecha. */
  private form(doc: MapFile, index: number, c: MapCinematic): HTMLElement {
    const box = element('div', 'editor-params editor-event');
    const k = this.selected;
    const e = k === null ? undefined : c.events[k];
    if (k === null || !e) {
      const note = element('p', 'editor-note');
      note.textContent =
        'Toca una pista para poner el cursor y añade con "+"; toca un bloque para cambiarlo o arrástralo para moverlo en el tiempo. En la curva de la música, arrastra sus puntos (de lado, lo que tarda; de arriba abajo, el volumen) o haz doble clic para poner uno. «♪ Reproducir» la hace sonar desde el cursor.';
      box.append(note);
      return box;
    }
    const title = element('strong');
    title.textContent = EVENT_NAMES[e.type];
    box.append(title);
    const set = (next: MapCinematicEvent) => this.change(updateEvent(doc, index, k, next));
    const key = `evento-${k}`;
    decimal(box, 'Segundo', e.at, 0, 300, `${key}-segundo`, (at) => set({ ...e, at }));
    if ('duration' in e) {
      decimal(box, 'Dura (s)', e.duration, 0, 60, `${key}-dura`, (duration) =>
        set({ ...e, duration }),
      );
    }
    if ('actor' in e) {
      choice(
        box,
        'Actor',
        c.actors.map((a): [string, string] => [a.id, a.id]),
        e.actor,
        `${key}-actor`,
        (actor) => set({ ...e, actor }),
      );
    }
    if (e.type === 'camera' || e.type === 'move' || e.type === 'explosion') {
      decimal(box, 'x', e.x, 0, doc.width, `${key}-x`, (x) => set({ ...e, x }));
      decimal(box, 'y', e.y, 0, doc.height, `${key}-y`, (y) => set({ ...e, y }));
      const pick = button('📍 Elegir en el mapa');
      pick.dataset.key = `${key}-punto`;
      pick.addEventListener('click', () => this.callbacks.pick((x, y) => set({ ...e, x, y })));
      box.append(pick);
    }
    switch (e.type) {
      case 'camera':
        choice(
          box,
          'Zoom',
          CINEMATIC_ZOOMS.map((z): [string, string] => [String(z), `x${z}`]),
          String(e.zoom),
          `${key}-zoom`,
          (z) => set({ ...e, zoom: Number(z) }),
        );
        break;
      case 'animate':
        choice(
          box,
          'Animación',
          CINEMATIC_ANIMS.map((a): [string, string] => [a, a]),
          e.anim,
          `${key}-anim`,
          (anim) => set({ ...e, anim: anim as (typeof CINEMATIC_ANIMS)[number] }),
        );
        break;
      case 'line': {
        choice(
          box,
          'Quién',
          [...doc.characters, ...CHARACTERS].map((p): [string, string] => [p.id, p.name]),
          e.character,
          `${key}-quien`,
          (character) => set({ ...e, character }),
        );
        const text = element('input');
        text.type = 'text';
        text.maxLength = 300;
        text.value = e.text;
        text.dataset.key = `${key}-texto`;
        text.addEventListener('change', () => set({ ...e, text: text.value.trim() || e.text }));
        field(box, 'Texto', text);
        // La voz: su nombre (o el sugerido) y grabarla, subirla y escucharla, como en los diálogos.
        const suggested = suggestedAudio(doc, c.id, lineNumberIn(c, k));
        const audio = element('input');
        audio.type = 'text';
        audio.maxLength = 60;
        audio.value = e.audio ?? '';
        audio.placeholder = suggested;
        audio.title = 'Nombre del archivo en public/voces/ (sin .m4a). Vacío: solo subtítulo.';
        audio.dataset.key = `${key}-voz`;
        audio.addEventListener('change', () =>
          set({ ...e, audio: variableName(audio.value) || null }),
        );
        field(box, 'Voz', audio);
        const voice = e.audio ?? suggested;
        // Guardada con el nombre sugerido: la línea se queda con él (en el mapa de ese momento).
        // Y su forma de onda se vuelve a sacar de la nueva.
        const named = () => {
          this.audio.forget(voiceUrl(voice)!);
          const now = this.callbacks.current();
          const at = now.cinematics.findIndex((x) => x.id === c.id);
          const line = now.cinematics[at]?.events[k];
          if (line?.type === 'line' && line.audio === null) {
            this.change(updateEvent(now, at, k, { ...line, audio: voice }));
          } else {
            this.render();
          }
        };
        const who = findCharacter(e.character, doc.characters)?.name ?? e.character;
        const record = recordButton(
          voice,
          (blob) => {
            void saveVoice(this.callbacks, voiceUrl(voice)!, blob, e.text).then((saved) => {
              if (saved) named();
            });
          },
          { who, text: e.text },
        );
        const upload = uploadButton(
          this.callbacks,
          voiceUrl(voice)!,
          `Subir la voz de la línea del segundo ${e.at}`,
          named,
          () => e.text,
        );
        const listen = button('▶');
        listen.title = 'Escuchar la voz';
        listen.setAttribute('aria-label', `Escuchar la línea del segundo ${e.at}`);
        listen.disabled = e.audio === null;
        listen.addEventListener('click', () => {
          if (e.audio) void playVoice(this.callbacks, voiceUrl(e.audio)!);
        });
        const edit = editButton(
          voice,
          () => loadVoice(this.callbacks, voiceUrl(voice)!),
          (blob) => {
            void saveEdited(this.callbacks, voiceUrl(voice)!, blob).then((saved) => {
              if (!saved) return;
              this.audio.forget(voiceUrl(voice)!);
              this.render();
            });
          },
          { who, text: e.text },
        );
        edit.setAttribute('aria-label', `Editar la voz de la línea del segundo ${e.at}`);
        edit.disabled = e.audio === null;
        const voices = element('div', 'editor-line');
        voices.append(record, upload, listen, edit);
        box.append(voices);
        // Lo que dura la voz: si es más larga que la línea, en la partida la cinemática va más despacio hasta que acaba.
        const buffer = e.audio ? this.audio.peek(voiceUrl(e.audio)!) : null;
        if (buffer) {
          const info = element('p', 'editor-note');
          info.dataset.key = `${key}-largo`;
          const cut = voiceIsCut(e.duration, buffer.duration);
          info.textContent = cut
            ? `La voz dura ${seconds(buffer.duration)} s y la línea ${seconds(e.duration)} s: en la partida, la cinemática irá más despacio hasta que acabe.`
            : `La voz dura ${seconds(buffer.duration)} s.`;
          info.classList.toggle('editor-warning', cut);
          box.append(info);
          const fit = lengthForVoice(buffer.duration);
          if (fit !== e.duration) {
            const adjust = button(`Que dure lo que la voz (${seconds(fit)} s)`);
            adjust.dataset.key = `${key}-ajustar`;
            adjust.addEventListener('click', () => set({ ...e, duration: fit }));
            box.append(adjust);
          }
        }
        break;
      }
      case 'fade':
        choice(
          box,
          'A',
          [
            ['1', 'Negro'],
            ['0', 'Se ve todo'],
          ],
          e.to >= 0.5 ? '1' : '0',
          `${key}-a`,
          (to) => set({ ...e, to: Number(to) }),
        );
        break;
      case 'sound':
        choice(
          box,
          'Sonido',
          Object.keys(AUDIO.sounds).map((s): [string, string] => [s, s]),
          e.sound,
          `${key}-sonido`,
          (sound) => set({ ...e, sound }),
        );
        break;
      case 'explosion':
        decimal(box, 'Tamaño', e.size, 0.5, MAX_EXPLOSION_SIZE, `${key}-tamano`, (size) =>
          set({ ...e, size }),
        );
        break;
      case 'music':
        choice(
          box,
          'Música',
          [
            ['no', 'Calla'],
            ['si', 'Vuelve'],
          ],
          e.play ? 'si' : 'no',
          `${key}-musica`,
          (v) => set({ ...e, play: v === 'si' }),
        );
        break;
      case 'track': {
        const ids = new Set([
          ...SOUNDTRACK.tracks.map((t) => t.id),
          ...this.library,
          ...(e.track ? [e.track] : []),
        ]);
        choice(
          box,
          'Pista',
          [['', 'Ninguna (calla)'], ...[...ids].map((id): [string, string] => [id, trackName(id)])],
          e.track ?? '',
          `${key}-pista`,
          (track) => set({ ...e, track: track || null }),
        );
        decimal(box, 'Fundido (s)', e.fade, 0, MAX_MUSIC_FADE, `${key}-fundido`, (fade) =>
          set({ ...e, fade }),
        );
        if (e.track) {
          const track = e.track;
          percentField(box, 'Volumen (%)', e.volume, `${key}-volumen`, (volume) =>
            set({ ...e, volume }),
          );
          percentField(box, 'Con las voces (%)', e.duck, `${key}-voces`, (duck) =>
            set({ ...e, duck }),
          );
          const listen = button('▶');
          listen.title = 'Escuchar la pista';
          listen.setAttribute('aria-label', `Escuchar la música ${track}`);
          listen.addEventListener('click', () => {
            void listenTrack(this.callbacks, track).then((playing) => {
              listen.textContent = playing ? '■' : '▶';
            });
          });
          field(box, 'Escuchar', listen);
        }
        const upload = uploadTrackButton(
          { media: () => this.callbacks.media(), refreshTracks: () => this.refreshTracks() },
          'Subir la música de la cinemática',
          (track) => {
            this.audio.forget(musicUrl(track));
            const now = this.callbacks.current();
            const at = now.cinematics.findIndex((x) => x.id === c.id);
            const event = now.cinematics[at]?.events[k];
            if (event?.type === 'track') this.change(updateEvent(now, at, k, { ...event, track }));
          },
        );
        const note = element('p', 'editor-note');
        note.textContent =
          'Suena en bucle desde aquí; la de la misión calla mientras tanto y vuelve al acabar la cinemática. «Con las voces» la baja mientras hablan (100 %: no baja). Para cambiar el volumen por tramos, «Volumen de la música».';
        box.append(upload, note);
        break;
      }
      case 'musicVolume':
        percentField(box, 'Volumen (%)', e.to, `${key}-volumen`, (to) => set({ ...e, to }));
        break;
      case 'image': {
        const name = element('input');
        name.type = 'text';
        name.maxLength = 60;
        name.value = e.image;
        name.title = 'Nombre del archivo en public/ilustraciones/ (sin .jpg)';
        name.dataset.key = `${key}-imagen`;
        name.addEventListener('change', () =>
          set({ ...e, image: variableName(name.value) || e.image }),
        );
        field(box, 'Imagen', name);
        choice(
          box,
          'Efecto',
          Object.entries(IMAGE_EFFECT_NAMES),
          e.effect,
          `${key}-efecto`,
          (effect) => set({ ...e, effect: effect as keyof typeof IMAGE_EFFECT_NAMES }),
        );
        decimal(box, 'Fundido (s)', e.fade, 0, 5, `${key}-fundido`, (fade) => set({ ...e, fade }));
        const path = illustrationUrl(e.image);
        const url = this.thumb(path);
        if (url) {
          const img = element('img', 'editor-illustration');
          img.src = url;
          img.alt = `Ilustración ${e.image}`;
          img.dataset.key = `${key}-vista`;
          img.addEventListener('error', () => {
            img.hidden = true;
          });
          box.append(img);
        }
        box.append(
          uploadIllustrationButton(
            () => this.callbacks.media(),
            path,
            `Subir la ilustración del segundo ${e.at}`,
            () => {
              this.forgetThumb(path);
              this.render();
            },
          ),
        );
        const note = element('p', 'editor-note');
        note.textContent =
          'A pantalla completa, encima del mapa y debajo de los subtítulos. Si la sigue otra antes de acabar, se funden; si no, se va con su fundido. Mejor apaisada (16:9): se recorta para llenar la pantalla y se guarda en JPEG de hasta 1920 × 1080.';
        box.append(note);
        break;
      }
      default:
        break;
    }
    const remove = button('Quitar evento');
    remove.dataset.key = `${key}-quitar`;
    remove.addEventListener('click', () => {
      this.selected = null;
      this.change(removeEvent(doc, index, k));
    });
    box.append(remove);
    return box;
  }
}
