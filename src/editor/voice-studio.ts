import { type CleanLevel, cleanNoise } from './audio-clean';
import {
  afterCut,
  applyEdit,
  CEILING,
  cutOut,
  dbText,
  dbToGain,
  findSilences,
  lengthOf,
  levelingDb,
  MAX_GAIN_DB,
  meterFill,
  muteOut,
  SQUASHED_DB,
  suggestedEdit,
  takeTime,
  tooLoud,
  type VoiceEdit,
  waveform,
} from './audio-edit';
import { button, download, element } from './dom';
import { decodeVoice, encodeWav, VOICE_RATE } from './voice-file';

/**
 * El estudio de grabación (docs/EDITOR.md, «Grabar las voces»): se elige el
 * micrófono, se ve el nivel mientras se habla, se graba con pausa, y al acabar
 * se recorta, se cortan o silencian trozos, se quitan los silencios y el ruido
 * de fondo, se ajusta el volumen (todo se puede deshacer) y se escucha antes de
 * guardarla. Con una voz ya guardada (`take`) se abre directamente para editarla.
 * Lo guardado es un WAV como los del juego (mono, 22 050 Hz), que ya no se
 * vuelve a tocar.
 */
export interface StudioOptions {
  /** El nombre de la línea (el del archivo). */
  name: string;
  /** La voz ya guardada que se va a editar; sin ella, se graba una nueva. */
  take?: Blob;
  /** Quién la dice y qué dice, para leerla mientras se graba. */
  who?: string;
  text?: string;
  /**
   * Si se da, el texto se puede cambiar en el estudio (el panel de
   * administrador): recibe el texto nuevo cuando cambia, y devuelve si se ha
   * guardado (si no, el cuadro vuelve a lo que había).
   */
  onText?: (text: string) => Promise<boolean>;
  /**
   * Descargar también la voz al guardar, como `<nombre>.wav` (el editor lo hace,
   * para no perderla y comprimirla con tools/voices/compress.ts, que la deja como está).
   */
  download?: boolean;
  /** Dónde recordar el micrófono elegido y si se quita el ruido. */
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** Lo que dice el botón de guardar (el equipo, «Enviar»). */
  saveLabel?: string;
  /** Lo que ayuda a decirla, debajo de la línea: a quién se responde, con qué tono. */
  hints?: readonly string[];
  /**
   * Para quien solo viene a grabar: escuchar, repetir y guardar a mano, y los
   * retoques (cortar, volumen, ruido…) plegados.
   */
  simple?: boolean;
}

/** ¿Puede grabar este navegador? */
export function canRecord(): boolean {
  return typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

const MIC_KEY = 'age-of-serrano/microfono';
const CLEAN_KEY = 'age-of-serrano/microfono-sin-ruido';
/** Lo mínimo que puede durar lo que se guarda, y un trozo elegido (s). */
const MIN_LENGTH = 0.05;
/** A cuánto de una marca se coge (px), con el ratón y con el dedo. */
const GRAB = { mouse: 9, touch: 20 } as const;

type Phase = 'listo' | 'grabando' | 'pausa' | 'editar';

/** Lo que se está editando. No se cambia: cada cambio es otro, y así se deshace. */
interface Take {
  /** La toma con sus cortes, pero con su ruido, para poder quitarlo más o menos. */
  raw: Float32Array;
  /** La misma sin el ruido: es la que se ve, se escucha y se guarda. */
  samples: Float32Array;
  clean: CleanLevel;
  edit: VoiceEdit;
}

interface Part {
  start: number;
  end: number;
}

/** Una duración para leerla: "0,8 s". */
const secondsText = (s: number): string => `${s.toFixed(1).replace('.', ',')} s`;

/** Abre el estudio; `saved` recibe la voz al pulsar Guardar. */
export function openStudio(options: StudioOptions, saved: (voice: Blob) => void): VoiceStudio {
  return new VoiceStudio(options, saved);
}

/**
 * Un cuadro para cambiar lo que dice una línea: se guarda al salir de él o con
 * Intro (los subtítulos van en una línea: los saltos se quedan en espacios).
 * `save` dice si se ha guardado; si no, vuelve a lo que había.
 */
export function lineTextBox(
  text: string,
  save: (text: string) => Promise<boolean>,
): HTMLTextAreaElement {
  const box = element('textarea', 'line-text');
  box.value = text;
  box.rows = 2;
  box.maxLength = MAX_TEXT;
  box.spellcheck = true;
  let saved = text;
  let busy = false;
  const commit = async () => {
    const next = box.value.replace(/\s+/g, ' ').trim();
    if (busy || next === saved) {
      if (!busy) box.value = saved;
      return;
    }
    busy = true;
    try {
      if (await save(next)) saved = next;
    } finally {
      busy = false;
    }
    box.value = saved;
  };
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    box.blur();
  });
  // Al salir del cuadro (también al cerrar el estudio con Escape).
  box.addEventListener('focusout', () => void commit());
  return box;
}

/** Lo más largo que puede ser el texto de una línea (como en el formato de mapa). */
const MAX_TEXT = 300;

export class VoiceStudio {
  readonly dialog: HTMLDialogElement;
  private phase: Phase = 'listo';
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private frame = 0;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private take: Take | null = null;
  /** La voz guardada tal como se abrió: sin cambios no hay nada que guardar. */
  private opened: Take | null = null;
  /** Lo de antes de cada cambio, para deshacerlo. */
  private history: Take[] = [];
  /** Lo de antes de mover una marca o un deslizador (es un solo cambio, aunque avise muchas veces). */
  private moving: Take | null = null;
  /** El trozo elegido en la forma de onda, y dónde se empezó a arrastrar. */
  private part: Part | null = null;
  private partFrom = 0;
  private wave: {
    samples: Float32Array;
    width: number;
    shape: ReturnType<typeof waveform>;
  } | null = null;
  /** Lo grabado antes de la última pausa (s) y cuándo se siguió (ms, reloj del navegador). */
  private recorded = 0;
  private since = 0;
  private hot = -Infinity;
  private peakHold = 0;
  private playing: { source: AudioBufferSourceNode; started: number; from: number } | null = null;
  private dragging: 'start' | 'end' | 'part' | null = null;
  private closed = false;

  private readonly mic: HTMLSelectElement;
  private readonly clean: HTMLSelectElement;
  private readonly meterBar: HTMLElement;
  private readonly meterPeak: HTMLElement;
  private readonly meter: HTMLElement;
  private readonly status: HTMLElement;
  private readonly clock: HTMLElement;
  private readonly recordButton: HTMLButtonElement;
  private readonly pauseButton: HTMLButtonElement;
  private readonly stopButton: HTMLButtonElement;
  private readonly editor: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly startInput: HTMLInputElement;
  private readonly endInput: HTMLInputElement;
  private readonly gainInput: HTMLInputElement;
  private readonly gainText: HTMLOutputElement;
  private readonly rangeText: HTMLElement;
  private readonly warning: HTMLElement;
  private readonly listenButton: HTMLButtonElement;
  private readonly undoButton: HTMLButtonElement;
  private readonly partText: HTMLElement;
  private readonly partButtons: readonly HTMLButtonElement[];
  private readonly saveButton: HTMLButtonElement;
  private readonly textBox: HTMLTextAreaElement | null = null;

  constructor(
    private readonly options: StudioOptions,
    private readonly saved: (voice: Blob) => void,
  ) {
    const dialog = element('dialog', 'menu-dialog voice-studio');
    dialog.setAttribute('aria-labelledby', 'voice-studio-title');
    this.dialog = dialog;
    const title = element('h2');
    title.id = 'voice-studio-title';
    title.textContent = 'Estudio de grabación';
    const line = element(options.onText ? 'label' : 'p', 'voice-studio-line');
    if (options.who) line.append(Object.assign(element('b'), { textContent: `${options.who}: ` }));
    if (options.onText) {
      this.textBox = lineTextBox(options.text ?? '', options.onText);
      this.textBox.setAttribute('aria-label', 'Texto de la línea');
      line.append(this.textBox);
    } else {
      line.append(options.text ? `«${options.text}»` : `Voz ${options.name}`);
    }

    for (const hint of options.hints ?? []) {
      line.append(Object.assign(element('small', 'voice-studio-hint'), { textContent: hint }));
    }

    // Qué micrófono.
    const setup = element('div', 'voice-studio-setup');
    const micLabel = element('label');
    micLabel.append(Object.assign(element('span'), { textContent: 'Micrófono' }));
    this.mic = element('select');
    this.mic.append(new Option('El del sistema', ''));
    this.mic.addEventListener('change', () => {
      this.remember(MIC_KEY, this.mic.value);
      void this.openMic();
    });
    micLabel.append(this.mic);
    setup.append(micLabel);

    // El nivel del micrófono: verde, amarillo cerca de -6 dB y rojo al saturar.
    this.meter = element('div', 'voice-meter');
    this.meter.dataset.guia = 'estudio-nivel';
    this.meter.setAttribute('role', 'meter');
    this.meter.setAttribute('aria-label', 'Nivel del micrófono');
    this.meter.setAttribute('aria-valuemin', '0');
    this.meter.setAttribute('aria-valuemax', '100');
    this.meter.setAttribute('aria-valuenow', '0');
    this.meterBar = element('div', 'voice-meter-fill');
    this.meterPeak = element('div', 'voice-meter-peak');
    this.meter.append(this.meterBar, this.meterPeak);

    const controls = element('div', 'voice-studio-controls');
    this.recordButton = button('● Grabar');
    this.recordButton.dataset.guia = 'estudio-grabar';
    this.recordButton.classList.add('voice-record');
    this.recordButton.addEventListener('click', () => this.record());
    this.pauseButton = button('❚❚ Pausar');
    this.pauseButton.addEventListener('click', () => this.togglePause());
    this.stopButton = button('■ Parar');
    this.stopButton.dataset.guia = 'estudio-parar';
    this.stopButton.addEventListener('click', () => this.stop());
    this.clock = element('span', 'voice-studio-clock');
    this.clock.textContent = takeTime(0);
    controls.append(this.recordButton, this.pauseButton, this.stopButton, this.clock);

    this.status = element('p', 'voice-studio-status');
    this.status.setAttribute('role', 'status');

    // Al acabar (o con una voz ya guardada): forma de onda, cortes, ruido y volumen.
    this.editor = element('div', 'voice-studio-edit');
    this.canvas = element('canvas', 'voice-wave');
    this.canvas.height = 120;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.addEventListener('pointerdown', (e) => this.grab(e));
    this.canvas.addEventListener('pointermove', (e) => this.drag(e));
    this.canvas.addEventListener('pointerup', () => this.drop());
    this.canvas.addEventListener('pointercancel', () => this.drop());
    // El trozo elegido con el ratón o el dedo, y qué hacer con él.
    const part = element('div', 'voice-studio-controls voice-studio-part');
    this.partText = element('span');
    const cut = button('Cortar');
    cut.title = 'Quita el trozo elegido y junta lo de antes con lo de después';
    cut.addEventListener('click', () => this.cutPart());
    const mute = button('Silenciar');
    mute.title = 'Deja el trozo elegido en silencio, sin cambiar lo que dura la voz';
    mute.addEventListener('click', () => this.mutePart());
    this.partButtons = [cut, mute];
    part.append(this.partText, cut, mute);
    const ranges = element('div', 'voice-studio-ranges');
    const slider = (label: string) => {
      const wrap = element('label');
      wrap.append(Object.assign(element('span'), { textContent: label }));
      const input = element('input');
      input.type = 'range';
      input.step = '0.01';
      input.addEventListener('change', () => this.settle());
      wrap.append(input);
      ranges.append(wrap);
      return input;
    };
    this.startInput = slider('Empieza en');
    this.endInput = slider('Acaba en');
    this.startInput.addEventListener('input', () =>
      this.setRange(Number(this.startInput.value), null),
    );
    this.endInput.addEventListener('input', () => this.setRange(null, Number(this.endInput.value)));
    this.rangeText = element('span', 'voice-studio-range');
    const gainLabel = element('label', 'voice-studio-gain');
    gainLabel.append(Object.assign(element('span'), { textContent: 'Volumen' }));
    this.gainInput = element('input');
    this.gainInput.type = 'range';
    this.gainInput.min = String(-MAX_GAIN_DB);
    this.gainInput.max = String(MAX_GAIN_DB);
    this.gainInput.step = '0.5';
    this.gainInput.addEventListener('input', () =>
      this.adjust({ gainDb: Number(this.gainInput.value) }),
    );
    this.gainInput.addEventListener('change', () => this.settle());
    this.gainText = element('output');
    // El valor ya lo dice el deslizador (aria-valuetext): que no se anuncie dos veces.
    this.gainText.setAttribute('aria-hidden', 'true');
    gainLabel.append(this.gainInput, this.gainText);
    this.warning = element('p', 'voice-studio-warning');
    this.warning.textContent =
      'Demasiado alto: la voz sonará aplastada. Baja el volumen o pulsa «Igualar volumen».';
    const noiseLabel = element('label', 'voice-studio-noise');
    noiseLabel.append(Object.assign(element('span'), { textContent: 'Quitar el ruido de fondo' }));
    this.clean = element('select');
    this.clean.append(new Option('No', '0'), new Option('Normal', '1'), new Option('Mucho', '2'));
    this.clean.addEventListener('change', () => void this.setClean());
    noiseLabel.append(this.clean);
    const tools = element('div', 'voice-studio-controls');
    this.listenButton = button('▶ Escuchar');
    this.listenButton.classList.add('voice-listen');
    this.listenButton.dataset.guia = 'estudio-escuchar';
    this.listenButton.addEventListener('click', () => this.togglePlay());
    this.undoButton = button('↶ Deshacer');
    this.undoButton.title = 'Vuelve a como estaba antes del último cambio';
    this.undoButton.addEventListener('click', () => this.undo());
    const trim = button('Quitar silencios');
    trim.title = 'Quita el silencio del principio y del final, y acorta las pausas largas';
    trim.addEventListener('click', () => this.removeSilences());
    const level = button('Igualar volumen');
    level.title = 'Sube o baja el volumen para que se oiga tan fuerte como las demás voces';
    level.addEventListener('click', () => this.level());
    const again = button('↺ Grabar otra vez');
    again.dataset.guia = 'estudio-repetir';
    again.hidden = !canRecord();
    again.addEventListener('click', () => this.reset());
    const sound = element('div', 'voice-studio-sound');
    sound.append(gainLabel, noiseLabel);
    if (options.simple) {
      tools.append(this.listenButton, again);
      const fine = element('div', 'voice-studio-controls');
      fine.append(this.undoButton, trim, level);
      const more = element('details', 'voice-studio-more');
      more.append(
        Object.assign(element('summary'), { textContent: 'Retocarla: cortar, volumen, ruido…' }),
        part,
        ranges,
        this.rangeText,
        sound,
        fine,
      );
      this.editor.append(this.canvas, tools, this.warning, more);
    } else {
      tools.append(this.listenButton, this.undoButton, trim, level, again);
      this.editor.append(this.canvas, part, ranges, this.rangeText, sound, this.warning, tools);
    }

    const actions = element('div', 'menu-actions');
    this.saveButton = button(this.saveLabel);
    this.saveButton.dataset.guia = 'estudio-guardar';
    this.saveButton.addEventListener('click', () => this.save());
    const cancel = button('Cancelar');
    cancel.addEventListener('click', () => this.dialog.close());
    actions.append(this.saveButton, cancel);

    dialog.append(title, line, setup, this.meter, controls, this.status, this.editor, actions);
    dialog.addEventListener('close', () => this.cleanup());
    document.body.append(dialog);
    dialog.showModal();
    if (options.simple) {
      // Que no salga marcado el micrófono, que casi nadie toca: se empieza por el cuadro entero.
      dialog.tabIndex = -1;
      dialog.focus();
    }
    if (options.take) {
      void this.open(options.take);
    } else {
      this.show();
      void this.openMic();
    }
  }

  private get saveLabel(): string {
    return this.options.saveLabel ?? 'Guardar';
  }

  private read(key: string): string | null {
    try {
      return this.options.storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  private remember(key: string, value: string): void {
    try {
      this.options.storage?.setItem(key, value);
    } catch {
      // Sin almacén, se elige cada vez.
    }
  }

  private say(text: string): void {
    this.status.textContent = text;
  }

  private sound(): AudioContext {
    this.context ??= new AudioContext();
    void this.context.resume();
    return this.context;
  }

  /** Abre el micrófono elegido (o el del sistema) y pone en marcha el medidor. */
  private async openMic(): Promise<void> {
    this.closeMic();
    const wanted = this.mic.value || this.read(MIC_KEY) || '';
    const audio = (deviceId: string): MediaTrackConstraints => ({
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      echoCancellation: false,
      autoGainControl: false,
      // Como suena: el ruido se quita después, igual en todos los navegadores y con vuelta atrás.
      noiseSuppression: false,
    });
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: audio(wanted) });
    } catch {
      try {
        // El que estaba elegido ya no está: el del sistema.
        stream = await navigator.mediaDevices.getUserMedia({ audio: audio('') });
      } catch {
        this.dialog.dataset.mic = 'no';
        this.say(
          'No se puede usar el micrófono: el navegador no tiene permiso. Dáselo en el icono que hay junto a la dirección de la página (en iPhone y iPad, «aA» o Ajustes > Safari > Micrófono), cierra este cuadro y vuelve a pulsar «Grabar».',
        );
        this.recordButton.disabled = true;
        return;
      }
    }
    if (this.closed) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }
    this.stream = stream;
    const context = this.sound();
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 2048;
    context.createMediaStreamSource(stream).connect(this.analyser);
    await this.listDevices(stream.getAudioTracks()[0]?.getSettings().deviceId ?? '');
    this.recordButton.disabled = false;
    if (this.phase === 'listo') this.say('Listo: habla para ver el nivel y pulsa «● Grabar».');
    this.tick();
  }

  /** La lista de micrófonos (con nombre, ya con permiso), con el que se usa elegido. */
  private async listDevices(current: string): Promise<void> {
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter(
      (d) => d.kind === 'audioinput',
    );
    const options = [new Option('El del sistema', '')];
    devices.forEach((d, k) => {
      if (d.deviceId && d.deviceId !== 'default') {
        options.push(new Option(d.label || `Micrófono ${k + 1}`, d.deviceId));
      }
    });
    this.mic.replaceChildren(...options);
    const chosen = this.read(MIC_KEY) ?? '';
    this.mic.value = options.some((o) => o.value === chosen) ? chosen : '';
    if (!this.mic.value && current && options.some((o) => o.value === current)) {
      this.mic.title = `Ahora: ${options.find((o) => o.value === current)!.text}`;
    }
  }

  private closeMic(): void {
    cancelAnimationFrame(this.frame);
    for (const track of this.stream?.getTracks() ?? []) track.stop();
    this.stream = null;
    this.analyser = null;
  }

  /** Cada fotograma: el medidor y el tiempo grabado. */
  private tick(): void {
    this.frame = requestAnimationFrame(() => this.tick());
    if (this.analyser) {
      const data = new Float32Array(this.analyser.fftSize);
      this.analyser.getFloatTimeDomainData(data);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v));
      const fill = meterFill(peak);
      this.peakHold = Math.max(fill, this.peakHold - 0.01);
      this.meterBar.style.clipPath = `inset(0 ${(100 - fill * 100).toFixed(1)}% 0 0)`;
      this.meterPeak.style.left = `${(this.peakHold * 100).toFixed(1)}%`;
      this.meter.setAttribute('aria-valuenow', String(Math.round(fill * 100)));
      const now = performance.now();
      if (peak >= 0.99) this.hot = now;
      const hot = now - this.hot < 1500;
      this.meter.classList.toggle('voice-meter-hot', hot);
    }
    if (this.phase === 'grabando') this.clock.textContent = takeTime(this.elapsed());
  }

  private elapsed(): number {
    return (
      this.recorded + (this.phase === 'grabando' ? (performance.now() - this.since) / 1000 : 0)
    );
  }

  private record(): void {
    if (!this.stream || this.phase !== 'listo') return;
    const recorder = new MediaRecorder(this.stream);
    this.chunks = [];
    recorder.addEventListener('dataavailable', (e) => {
      if (e.data.size > 0) this.chunks.push(e.data);
    });
    recorder.addEventListener('stop', () => void this.finish(recorder.mimeType || 'audio/webm'));
    recorder.start();
    this.recorder = recorder;
    this.recorded = 0;
    this.since = performance.now();
    this.phase = 'grabando';
    this.say('Grabando… «❚❚ Pausar» para respirar y «■ Parar» al acabar.');
    this.show();
  }

  private togglePause(): void {
    const recorder = this.recorder;
    if (!recorder) return;
    if (this.phase === 'grabando') {
      recorder.pause();
      this.recorded = this.elapsed();
      this.phase = 'pausa';
      this.say('En pausa: «▶ Seguir» sigue grabando en la misma toma.');
    } else if (this.phase === 'pausa') {
      recorder.resume();
      this.since = performance.now();
      this.phase = 'grabando';
      this.say('Grabando…');
    }
    this.show();
  }

  private stop(): void {
    if (!this.recorder || (this.phase !== 'grabando' && this.phase !== 'pausa')) return;
    this.recorded = this.elapsed();
    this.recorder.stop();
    this.recorder = null;
    this.phase = 'editar';
    this.say('Preparando la toma…');
    this.show();
  }

  /** La toma ya está: se decodifica y se propone sin silencios y con el volumen igualado. */
  private async finish(type: string): Promise<void> {
    let raw: Float32Array;
    try {
      raw = await decodeVoice(new Blob(this.chunks, { type }));
    } catch (error) {
      if (this.closed) return;
      this.reset();
      this.say(`No se puede leer la toma (${problem(error)}): graba otra vez.`);
      return;
    }
    if (this.closed) return;
    const clean = cleanLevel(this.read(CLEAN_KEY));
    const samples = cleanNoise(raw, VOICE_RATE, clean);
    this.start({ raw, samples, clean, edit: suggestedEdit(samples, VOICE_RATE) });
    this.say(`Ya está. Arréglala si hace falta, escúchala y «${this.saveLabel}».`);
  }

  /** Una voz ya guardada: se abre tal como está, sin cambiarle nada. */
  private async open(voice: Blob): Promise<void> {
    this.phase = 'editar';
    this.say('Abriendo la voz…');
    this.show();
    let samples: Float32Array;
    try {
      samples = await decodeVoice(voice);
    } catch (error) {
      if (!this.closed) this.say(`No se puede abrir la voz: ${problem(error)}.`);
      return;
    }
    if (this.closed) return;
    const edit = { start: 0, end: lengthOf(samples, VOICE_RATE), gainDb: 0 };
    this.opened = { raw: samples, samples, clean: 0, edit };
    this.start(this.opened);
    this.say(`La voz guardada. Cambia lo que quieras, escúchala y «${this.saveLabel}».`);
  }

  private start(take: Take): void {
    this.take = take;
    this.history = [];
    this.moving = null;
    this.part = null;
    this.show();
    this.showEdit();
  }

  /** Un cambio que se puede deshacer. */
  private change(next: Take): void {
    this.settle();
    if (this.take) this.history.push(this.take);
    this.take = next;
    this.stopPlaying();
    this.showEdit();
  }

  /** Mover una marca o un deslizador: hasta que se suelta (`settle`) es un solo cambio. */
  private adjust(edit: Partial<VoiceEdit>): void {
    const take = this.take;
    if (!take) return;
    this.moving ??= take;
    this.take = { ...take, edit: { ...take.edit, ...edit } };
    this.showEdit();
  }

  private settle(): void {
    const before = this.moving;
    this.moving = null;
    if (!before || !this.take) return;
    const [a, b] = [before.edit, this.take.edit];
    if (a.start === b.start && a.end === b.end && a.gainDb === b.gainDb) this.take = before;
    else this.history.push(before);
    this.showEdit();
  }

  private undo(): void {
    this.settle();
    const before = this.history.pop();
    if (!before) return;
    this.take = before;
    this.part = null;
    this.stopPlaying();
    this.showEdit();
    this.say('Deshecho.');
  }

  /** Lo mismo en la toma con ruido y sin él, para que sigan siendo la misma. */
  private both(take: Take, work: (samples: Float32Array) => Float32Array): Take {
    const samples = work(take.samples);
    return { ...take, samples, raw: take.raw === take.samples ? samples : work(take.raw) };
  }

  private cutPart(): void {
    const [take, part] = [this.take, this.part];
    if (!take || !part) return;
    const { start, end } = part;
    if (take.edit.end - take.edit.start - (end - start) < MIN_LENGTH) {
      this.say('No se puede cortar todo: no quedaría voz.');
      return;
    }
    this.part = null;
    this.change({
      ...this.both(take, (s) => cutOut(s, VOICE_RATE, start, end)),
      edit: {
        ...take.edit,
        start: afterCut(take.edit.start, start, end),
        end: afterCut(take.edit.end, start, end),
      },
    });
    this.say(`Cortado: ${secondsText(end - start)} menos.`);
  }

  private mutePart(): void {
    const [take, part] = [this.take, this.part];
    if (!take || !part) return;
    this.part = null;
    this.change(this.both(take, (s) => muteOut(s, VOICE_RATE, part.start, part.end)));
    this.say(`En silencio: ${secondsText(part.end - part.start)}.`);
  }

  private removeSilences(): void {
    const take = this.take;
    if (!take) return;
    const { start, end, cuts } = findSilences(take.samples, VOICE_RATE, take.edit);
    const cutTime = cuts.reduce((sum, c) => sum + c.end - c.start, 0);
    const less = take.edit.end - take.edit.start - (end - start - cutTime);
    if (less < MIN_LENGTH) {
      this.say('No hay silencios que quitar.');
      return;
    }
    let next = take;
    for (const c of cuts) next = this.both(next, (s) => cutOut(s, VOICE_RATE, c.start, c.end));
    this.part = null;
    this.change({ ...next, edit: { ...take.edit, start, end: end - cutTime } });
    const pauses =
      cuts.length === 0
        ? ''
        : cuts.length === 1
          ? ' (y una pausa larga, más corta)'
          : ` (y ${cuts.length} pausas largas, más cortas)`;
    this.say(`Silencios quitados: ${secondsText(less)} menos${pauses}.`);
  }

  private level(): void {
    const take = this.take;
    if (!take) return;
    const { start, end, gainDb } = take.edit;
    const next = levelingDb(take.samples, VOICE_RATE, start, end);
    if (next === gainDb) {
      this.say('Ya se oye como las demás voces.');
      return;
    }
    this.change({ ...take, edit: { ...take.edit, gainDb: next } });
    this.say(`Volumen igualado al de las demás voces: ${dbText(next)}.`);
  }

  /** Quita el ruido de fondo (más, menos o nada) y lo recuerda para las próximas tomas. */
  private async setClean(): Promise<void> {
    const take = this.take;
    const clean = cleanLevel(this.clean.value);
    if (!take || clean === take.clean) return;
    this.remember(CLEAN_KEY, String(clean));
    this.say(clean === 0 ? 'Como se grabó.' : 'Quitando el ruido de fondo…');
    this.clean.disabled = true;
    // Una toma larga tarda un poco: que antes se vea el aviso.
    await new Promise((done) => setTimeout(done, 30));
    this.clean.disabled = false;
    if (this.closed || this.take !== take) {
      this.showEdit();
      return;
    }
    const samples = cleanNoise(take.raw, VOICE_RATE, clean);
    this.change({ ...take, samples, clean });
    if (clean === 0) return;
    this.say(
      samples === take.raw
        ? 'No hay ruido que quitar, o la voz no tiene un silencio del que aprender cómo suena.'
        : 'Ruido de fondo quitado. Escúchala: si la voz suena rara, quita menos.',
    );
  }

  /** Vuelve a empezar: se tira la toma. */
  private reset(): void {
    this.stopPlaying();
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
    this.recorder = null;
    this.take = null;
    this.opened = null;
    this.history = [];
    this.recorded = 0;
    this.clock.textContent = takeTime(0);
    this.phase = 'listo';
    this.show();
    if (this.stream) {
      this.say('Listo: habla para ver el nivel y pulsa «● Grabar».');
    } else {
      // Se estaba editando una voz guardada: el micrófono aún no se había abierto.
      this.recordButton.disabled = true;
      this.say('Abriendo el micrófono…');
      void this.openMic();
    }
  }

  /** Qué se puede pulsar en cada momento. */
  private show(): void {
    const phase = this.phase;
    this.recordButton.hidden = phase !== 'listo';
    this.pauseButton.hidden = phase !== 'grabando' && phase !== 'pausa';
    this.pauseButton.textContent = phase === 'pausa' ? '▶ Seguir' : '❚❚ Pausar';
    this.stopButton.hidden = phase !== 'grabando' && phase !== 'pausa';
    this.mic.disabled = phase === 'grabando' || phase === 'pausa';
    this.clock.hidden = phase === 'editar' && this.recorded === 0;
    this.editor.hidden = phase !== 'editar' || !this.take;
    this.saveButton.disabled = phase !== 'editar' || !this.take;
    this.dialog.dataset.phase = phase;
  }

  private setRange(start: number | null, end: number | null): void {
    const take = this.take;
    if (!take) return;
    const length = lengthOf(take.samples, VOICE_RATE);
    let s = start ?? take.edit.start;
    let e = end ?? take.edit.end;
    s = Math.max(0, Math.min(s, length - MIN_LENGTH));
    e = Math.max(s + MIN_LENGTH, Math.min(e, length));
    if (start !== null && s > e - MIN_LENGTH) s = e - MIN_LENGTH;
    this.adjust({ start: s, end: e });
  }

  /** Pone los controles y la forma de onda como está la edición. */
  private showEdit(): void {
    const take = this.take;
    if (!take) return;
    const { start, end, gainDb } = take.edit;
    const length = lengthOf(take.samples, VOICE_RATE);
    for (const input of [this.startInput, this.endInput]) {
      input.min = '0';
      input.max = length.toFixed(2);
    }
    this.startInput.value = start.toFixed(2);
    this.endInput.value = end.toFixed(2);
    this.startInput.setAttribute('aria-valuetext', takeTime(start));
    this.endInput.setAttribute('aria-valuetext', takeTime(end));
    this.gainInput.setAttribute('aria-valuetext', dbText(gainDb));
    this.gainInput.value = String(gainDb);
    this.gainText.textContent = dbText(gainDb);
    this.clean.value = String(take.clean);
    this.rangeText.textContent = `De ${takeTime(start)} a ${takeTime(end)}: dura ${takeTime(end - start)}`;
    this.warning.hidden = !tooLoud(take.samples, VOICE_RATE, take.edit);
    this.undoButton.disabled = this.history.length === 0 && this.moving === null;
    this.saveButton.disabled = take === this.opened;
    this.saveButton.title = take === this.opened ? 'Aún no has cambiado nada' : '';
    // El trozo elegido, si sigue dentro de lo que se queda.
    if (this.part) {
      const from = Math.max(this.part.start, start);
      const to = Math.min(this.part.end, end);
      this.part = to - from >= MIN_LENGTH ? { start: from, end: to } : null;
    }
    this.partText.textContent = this.part
      ? `Trozo de ${takeTime(this.part.start)} a ${takeTime(this.part.end)}`
      : 'Arrastra por la onda para elegir un trozo.';
    for (const b of this.partButtons) b.disabled = !this.part;
    if (!this.playing) this.listenButton.textContent = this.listenText();
    this.draw();
  }

  private listenText(): string {
    return this.part ? '▶ Escuchar el trozo' : '▶ Escuchar';
  }

  /** La forma de onda: lo que se queda, en oro; lo recortado, apagado; el trozo elegido, y por dónde va al escucharla. */
  private draw(at: number | null = null): void {
    const take = this.take;
    const ctx = this.canvas.getContext('2d');
    if (!take || !ctx) return;
    const { samples, edit } = take;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(200, Math.round((this.canvas.clientWidth || 560) * ratio));
    const height = Math.round(120 * ratio);
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
    const length = lengthOf(samples, VOICE_RATE);
    const x = (t: number) => (t / length) * width;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(217, 180, 74, 0.12)';
    ctx.fillRect(x(edit.start), 0, x(edit.end) - x(edit.start), height);
    if (this.part) {
      ctx.fillStyle = 'rgba(120, 170, 220, 0.4)';
      ctx.fillRect(x(this.part.start), 0, x(this.part.end) - x(this.part.start), height);
    }
    if (this.wave?.samples !== samples || this.wave.width !== width) {
      this.wave = { samples, width, shape: waveform(samples, width) };
    }
    const { min, max } = this.wave.shape;
    const gain = dbToGain(edit.gainDb);
    const squashed = CEILING * dbToGain(SQUASHED_DB);
    const mid = height / 2;
    for (let c = 0; c < width; c++) {
      const t = ((c + 0.5) / width) * length;
      const inside = t >= edit.start && t <= edit.end;
      const g = inside ? gain : 1;
      const top = Math.min(CEILING, max[c]! * g);
      const bottom = Math.max(-CEILING, min[c]! * g);
      ctx.fillStyle = !inside
        ? 'rgba(179, 163, 126, 0.35)'
        : Math.max(max[c]!, -min[c]!) * g > squashed
          ? '#f08a6c'
          : '#f6e08f';
      ctx.fillRect(c, mid - top * mid, 1, Math.max(1, (top - bottom) * mid));
    }
    // Las marcas de recorte, con un asa arriba y abajo (hacia dentro) para cogerlas.
    ctx.fillStyle = '#d9b44a';
    const grip = 8 * ratio;
    for (const [t, inward] of [
      [edit.start, 0],
      [edit.end, -1],
    ] as const) {
      const mark = Math.min(width - ratio, Math.max(ratio, x(t)));
      ctx.fillRect(mark - ratio, 0, 2 * ratio, height);
      ctx.fillRect(mark + inward * grip, 0, grip, grip);
      ctx.fillRect(mark + inward * grip, height - grip, grip, grip);
    }
    if (at !== null) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x(at), 0, ratio, height);
    }
  }

  /** Qué se coge al pulsar ahí: una marca de recorte, si está cerca, o nada (se elige un trozo). */
  private markAt(e: PointerEvent): 'start' | 'end' | null {
    if (!this.take) return null;
    const { start, end } = this.take.edit;
    const t = this.timeAt(e);
    const near = Math.abs(t - start) <= Math.abs(t - end) ? 'start' : 'end';
    const length = lengthOf(this.take.samples, VOICE_RATE);
    const pixels = (Math.abs(t - this.take.edit[near]) / length) * this.canvas.clientWidth;
    return pixels <= (e.pointerType === 'mouse' ? GRAB.mouse : GRAB.touch) ? near : null;
  }

  private grab(e: PointerEvent): void {
    if (!this.take) return;
    this.settle();
    this.canvas.setPointerCapture(e.pointerId);
    this.dragging = this.markAt(e) ?? 'part';
    if (this.dragging === 'part') {
      this.partFrom = this.timeAt(e);
      this.part = null;
      this.showEdit();
    }
  }

  private drag(e: PointerEvent): void {
    if (!this.dragging) {
      this.canvas.style.cursor = this.markAt(e) ? 'ew-resize' : 'text';
      return;
    }
    const t = this.timeAt(e);
    if (this.dragging === 'start') this.setRange(t, null);
    else if (this.dragging === 'end') this.setRange(null, t);
    else {
      this.part = { start: Math.min(t, this.partFrom), end: Math.max(t, this.partFrom) };
      this.showEdit();
    }
  }

  private drop(): void {
    this.dragging = null;
    this.settle();
  }

  private timeAt(e: PointerEvent): number {
    const box = this.canvas.getBoundingClientRect();
    const length = this.take ? lengthOf(this.take.samples, VOICE_RATE) : 0;
    return Math.max(0, Math.min(1, (e.clientX - box.left) / Math.max(1, box.width))) * length;
  }

  /** Escucha la voz como se guardará, o solo el trozo elegido. */
  private togglePlay(): void {
    if (this.playing) {
      this.stopPlaying();
      return;
    }
    const take = this.take;
    if (!take) return;
    const context = this.sound();
    const range = { ...take.edit, ...this.part };
    const voice = applyEdit(take.samples, VOICE_RATE, range);
    const buffer = context.createBuffer(1, Math.max(1, voice.length), VOICE_RATE);
    buffer.getChannelData(0).set(voice);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.addEventListener('ended', () => {
      if (this.playing?.source === source) this.stopPlaying();
    });
    source.start();
    this.playing = { source, started: context.currentTime, from: range.start };
    this.listenButton.textContent = '■ Parar';
    const follow = () => {
      if (this.playing?.source !== source) return;
      this.draw(this.playing.from + (context.currentTime - this.playing.started));
      requestAnimationFrame(follow);
    };
    follow();
  }

  private stopPlaying(): void {
    const playing = this.playing;
    this.playing = null;
    if (playing) {
      try {
        playing.source.stop();
      } catch {
        // Ya había acabado.
      }
    }
    this.listenButton.textContent = this.listenText();
    this.draw();
  }

  private save(): void {
    const take = this.take;
    if (!take) return;
    const wav = encodeWav(applyEdit(take.samples, VOICE_RATE, take.edit), VOICE_RATE);
    const voice = new Blob([wav as BlobPart], { type: 'audio/wav' });
    if (this.options.download) download(voice, `${this.options.name}.wav`);
    this.saved(voice);
    this.dialog.close();
  }

  private cleanup(): void {
    if (this.closed) return;
    this.closed = true;
    this.stopPlaying();
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
    this.closeMic();
    void this.context?.close();
    this.dialog.remove();
  }
}

const problem = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

function cleanLevel(text: string | null): CleanLevel {
  return text === '1' ? 1 : text === '2' ? 2 : 0;
}
