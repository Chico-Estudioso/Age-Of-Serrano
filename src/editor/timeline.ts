import { AUDIO } from '../data/audio';
import { CHARACTERS, findCharacter, voiceUrl } from '../data/characters';
import type { MapFile } from '../data/map-format';
import { SOUNDTRACK, trackName } from '../data/soundtrack';
import { MAX_MUSIC_FADE } from '../sim/music';
import type { MediaStore } from '../game/media-store';
import { CINEMATIC_ANIMS, CINEMATIC_ZOOMS, cinematicLength } from '../sim/cinematics';
import {
  addEvent,
  type CinematicEventType,
  EVENT_NAMES,
  eventLabel,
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
import { lineNumberIn, suggestedAudio } from './dialog-doc';
import { libraryTracks } from './music-library';
import { listenTrack, uploadTrackButton } from './music-panel';
import { variableName } from './trigger-doc';
import { recordButton } from './voice-recorder';
import { playVoice, saveVoice, uploadButton } from './voice-tools';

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

/** Píxeles por segundo. */
const SCALE = 48;
/** Lo más estrecho que se dibuja un bloque (px): los instantáneos también se tienen que poder tocar. */
const MIN_BLOCK = 64;
/** Alto de cada fila de bloques de una pista (px). */
const ROW = 24;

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
 * (cámara, personajes, diálogo, pantalla y sonido), con sus eventos como
 * bloques que se arrastran para cambiarlos de segundo. Tocar una pista pone
 * ahí el cursor (donde se añade lo nuevo); tocar un bloque lo elige y sus
 * datos salen a la derecha.
 */
export class Timeline {
  readonly root = element('section', 'editor-timeline');
  private id: string | null = null;
  private selected: number | null = null;
  /** Dónde se añaden los eventos nuevos (s). */
  private cursor = 0;
  /** Las pistas de música del navegador (se miran al abrir y al subir una). */
  private library: string[] = [];

  constructor(private readonly callbacks: TimelineCallbacks) {
    this.root.setAttribute('aria-label', 'Línea de tiempo');
    this.root.hidden = true;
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
    this.id = id;
    this.selected = null;
    this.cursor = 0;
    this.root.hidden = false;
    this.render();
  }

  close(): void {
    this.root.hidden = true;
    this.id = null;
  }

  /** Lo vuelve a dibujar con el mapa de ahora (si su cinemática ya no está, se cierra). */
  render(): void {
    if (this.root.hidden) return;
    const doc = this.callbacks.current();
    const index = doc.cinematics.findIndex((c) => c.id === this.id);
    const c = doc.cinematics[index];
    if (!c) {
      this.close();
      return;
    }
    if (this.selected !== null && !c.events[this.selected]) this.selected = null;
    const scroll = this.root.querySelector('.editor-lanes')?.scrollLeft ?? 0;
    this.root.replaceChildren(this.header(c), this.body(doc, index, c));
    const lanes = this.root.querySelector('.editor-lanes');
    if (lanes) lanes.scrollLeft = scroll;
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
    length.textContent = `Dura ${cinematicLength(c).toFixed(1)} s · cursor en ${this.cursor.toFixed(1)} s`;
    length.dataset.key = 'linea-duracion';
    const preview = button('▶ Ver en la partida');
    preview.title = 'Probar el mapa con esta cinemática al empezar';
    preview.addEventListener('click', () => this.callbacks.preview(c.id));
    const close = button('Cerrar');
    close.addEventListener('click', () => this.close());
    head.append(title, length, preview, close);
    return head;
  }

  private body(doc: MapFile, index: number, c: MapCinematic): HTMLElement {
    const body = element('div', 'editor-timeline-body');
    const labels = element('div', 'editor-tracks');
    const lanes = element('div', 'editor-lanes');
    const seconds = Math.ceil(Math.max(cinematicLength(c), this.cursor) + 6);
    const width = seconds * SCALE;
    const inner = element('div', 'editor-lanes-inner');
    inner.style.width = `${width}px`;

    // Regla de segundos: tocarla pone el cursor.
    const ruler = element('div', 'editor-ruler');
    for (let s = 0; s <= seconds; s++) {
      const tick = element('span');
      tick.style.left = `${s * SCALE}px`;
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
      const rows = this.blocks(doc, index, c, track.id, lane);
      const height = `${Math.max(1, rows) * ROW + 6}px`;
      lane.style.height = height;
      label.style.height = height;
      labels.append(label);
      inner.append(lane);
    }
    const head = element('div', 'editor-playhead');
    head.style.left = `${this.cursor * SCALE}px`;
    inner.append(head);
    lanes.append(inner);
    body.append(labels, lanes, this.form(doc, index, c));
    return body;
  }

  /** Tocar (sin arrastrar) en la regla o en una pista vacía: ahí va el cursor. */
  private cursorOnClick(el: HTMLElement): void {
    el.addEventListener('pointerdown', (e) => {
      if (e.target !== el) return;
      this.cursor = snapTime(e.offsetX / SCALE);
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
  ): number {
    const ends: number[] = [];
    const order = c.events
      .map((e, k) => ({ e, k }))
      .filter(({ e }) => trackOf(e.type) === track)
      .sort((a, b) => a.e.at - b.e.at || a.k - b.k);
    for (const { e, k } of order) {
      const left = e.at * SCALE;
      const w = Math.max(MIN_BLOCK, ('duration' in e ? e.duration : 0) * SCALE);
      let row = ends.findIndex((end) => end <= left);
      if (row < 0) row = ends.length;
      ends[row] = left + w;
      const block = button(eventLabel(doc, e));
      block.className = 'editor-block';
      block.classList.toggle('editor-block-selected', k === this.selected);
      block.dataset.key = `evento-${k}`;
      block.title = `${EVENT_NAMES[e.type]} en el segundo ${e.at}`;
      block.style.left = `${left}px`;
      block.style.width = `${w}px`;
      block.style.top = `${row * ROW + 3}px`;
      this.draggable(block, doc, index, k, e.at);
      lane.append(block);
    }
    return ends.length;
  }

  /** Arrastrar un bloque lo cambia de segundo; tocarlo sin moverlo lo elige. */
  private draggable(block: HTMLElement, doc: MapFile, index: number, k: number, at: number): void {
    block.addEventListener('pointerdown', (down) => {
      down.preventDefault();
      block.setPointerCapture(down.pointerId);
      let moved = false;
      const time = (e: PointerEvent) => snapTime(at + (e.clientX - down.clientX) / SCALE);
      const move = (e: PointerEvent) => {
        if (Math.abs(e.clientX - down.clientX) > 3) moved = true;
        if (moved) block.style.left = `${time(e) * SCALE}px`;
      };
      const up = (e: PointerEvent) => {
        block.removeEventListener('pointermove', move);
        block.removeEventListener('pointerup', up);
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
    });
  }

  /** Los datos del evento elegido, a la derecha. */
  private form(doc: MapFile, index: number, c: MapCinematic): HTMLElement {
    const box = element('div', 'editor-params editor-event');
    const k = this.selected;
    const e = k === null ? undefined : c.events[k];
    if (k === null || !e) {
      const note = element('p', 'editor-note');
      note.textContent =
        'Toca una pista para poner el cursor y añade con "+"; toca un bloque para cambiarlo o arrástralo para moverlo en el tiempo.';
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
    if (e.type === 'camera' || e.type === 'move') {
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
        const named = () => {
          const now = this.callbacks.current();
          const at = now.cinematics.findIndex((x) => x.id === c.id);
          const line = now.cinematics[at]?.events[k];
          if (line?.type === 'line' && line.audio === null) {
            this.change(updateEvent(now, at, k, { ...line, audio: voice }));
          }
        };
        const record = recordButton(
          voice,
          (blob) => {
            void saveVoice(this.callbacks, voiceUrl(voice)!, blob).then((saved) => {
              if (saved) named();
            });
          },
          { who: findCharacter(e.character, doc.characters)?.name ?? e.character, text: e.text },
        );
        const upload = uploadButton(
          this.callbacks,
          voiceUrl(voice)!,
          `Subir la voz de la línea del segundo ${e.at}`,
          named,
        );
        const listen = button('▶');
        listen.title = 'Escuchar la voz';
        listen.setAttribute('aria-label', `Escuchar la línea del segundo ${e.at}`);
        listen.disabled = e.audio === null;
        listen.addEventListener('click', () => {
          if (e.audio) void playVoice(this.callbacks, voiceUrl(e.audio)!);
        });
        const voices = element('div', 'editor-line');
        voices.append(record, upload, listen);
        box.append(voices);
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
