import {
  applyEdit,
  clips,
  dbText,
  findVoice,
  lengthOf,
  levelingDb,
  MAX_GAIN_DB,
  meterFill,
  takeTime,
  type VoiceEdit,
  suggestedEdit,
  waveform,
} from './audio-edit';
import { button, download, element } from './dom';
import { decodeVoice, encodeWav, VOICE_RATE } from './voice-file';

/**
 * El estudio de grabación (docs/PANEL_ADMIN.md, fase 2): se elige el
 * micrófono, se ve el nivel mientras se habla, se graba con pausa, y al
 * acabar se ve la forma de onda, se recorta, se sube o baja el volumen y se
 * escucha antes de guardarla. Lo guardado es un WAV como los del juego (mono,
 * 22 050 Hz), que ya no se vuelve a tocar.
 */
export interface StudioOptions {
  /** El nombre de la línea (el del archivo). */
  name: string;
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
}

/** ¿Puede grabar este navegador? */
export function canRecord(): boolean {
  return typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

const MIC_KEY = 'age-of-serrano/microfono';
const CLEAN_KEY = 'age-of-serrano/microfono-sin-ruido';
/** Lo mínimo que puede durar lo que se guarda (s). */
const MIN_LENGTH = 0.05;

type Phase = 'listo' | 'grabando' | 'pausa' | 'editar';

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
  private samples: Float32Array | null = null;
  private edit: VoiceEdit = { start: 0, end: 0, gainDb: 0 };
  /** Lo grabado antes de la última pausa (s) y cuándo se siguió (ms, reloj del navegador). */
  private recorded = 0;
  private since = 0;
  private hot = -Infinity;
  private peakHold = 0;
  private playing: { source: AudioBufferSourceNode; started: number } | null = null;
  private dragging: 'start' | 'end' | null = null;
  private closed = false;

  private readonly mic: HTMLSelectElement;
  private readonly clean: HTMLInputElement;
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

    // Micrófono y si se quita el ruido de fondo.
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
    const cleanLabel = element('label', 'voice-studio-check');
    this.clean = element('input');
    this.clean.type = 'checkbox';
    this.clean.checked = this.read(CLEAN_KEY) === '1';
    this.clean.addEventListener('change', () => {
      this.remember(CLEAN_KEY, this.clean.checked ? '1' : '0');
      void this.openMic();
    });
    cleanLabel.append(this.clean, ' Quitar el ruido de fondo');
    setup.append(micLabel, cleanLabel);

    // El nivel del micrófono: verde, amarillo cerca de -6 dB y rojo al saturar.
    this.meter = element('div', 'voice-meter');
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
    this.recordButton.classList.add('voice-record');
    this.recordButton.addEventListener('click', () => this.record());
    this.pauseButton = button('❚❚ Pausar');
    this.pauseButton.addEventListener('click', () => this.togglePause());
    this.stopButton = button('■ Parar');
    this.stopButton.addEventListener('click', () => this.stop());
    this.clock = element('span', 'voice-studio-clock');
    this.clock.textContent = takeTime(0);
    controls.append(this.recordButton, this.pauseButton, this.stopButton, this.clock);

    this.status = element('p', 'voice-studio-status');
    this.status.setAttribute('role', 'status');

    // Al acabar: forma de onda, recorte y volumen.
    this.editor = element('div', 'voice-studio-edit');
    this.canvas = element('canvas', 'voice-wave');
    this.canvas.height = 120;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.addEventListener('pointerdown', (e) => this.grab(e));
    this.canvas.addEventListener('pointermove', (e) => this.drag(e));
    this.canvas.addEventListener('pointerup', () => (this.dragging = null));
    this.canvas.addEventListener('pointercancel', () => (this.dragging = null));
    const ranges = element('div', 'voice-studio-ranges');
    const slider = (label: string) => {
      const wrap = element('label');
      wrap.append(Object.assign(element('span'), { textContent: label }));
      const input = element('input');
      input.type = 'range';
      input.step = '0.01';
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
    this.gainInput.addEventListener('input', () => {
      this.edit = { ...this.edit, gainDb: Number(this.gainInput.value) };
      this.showEdit();
    });
    this.gainText = element('output');
    // El valor ya lo dice el deslizador (aria-valuetext): que no se anuncie dos veces.
    this.gainText.setAttribute('aria-hidden', 'true');
    gainLabel.append(this.gainInput, this.gainText);
    this.warning = element('p', 'voice-studio-warning');
    this.warning.textContent = 'Satura: se oirá roto. Baja el volumen o pulsa «Igualar volumen».';
    const tools = element('div', 'voice-studio-controls');
    this.listenButton = button('▶ Escuchar');
    this.listenButton.addEventListener('click', () => this.togglePlay());
    const trim = button('Quitar silencios');
    trim.title = 'Deja la voz sin el silencio del principio y del final';
    trim.addEventListener('click', () => {
      if (!this.samples) return;
      const { start, end } = findVoice(this.samples, VOICE_RATE);
      this.edit = { ...this.edit, start, end };
      this.showEdit();
    });
    const level = button('Igualar volumen');
    level.title = 'Sube o baja el volumen para que el pico quede a -1 dB, como las demás voces';
    level.addEventListener('click', () => {
      if (!this.samples) return;
      this.edit = {
        ...this.edit,
        gainDb: levelingDb(this.samples, VOICE_RATE, this.edit.start, this.edit.end),
      };
      this.showEdit();
    });
    const again = button('↺ Grabar otra vez');
    again.addEventListener('click', () => this.reset());
    tools.append(this.listenButton, trim, level, again);
    this.editor.append(this.canvas, ranges, this.rangeText, gainLabel, this.warning, tools);

    const actions = element('div', 'menu-actions');
    this.saveButton = button('Guardar');
    this.saveButton.addEventListener('click', () => this.save());
    const cancel = button('Cancelar');
    cancel.addEventListener('click', () => this.dialog.close());
    actions.append(this.saveButton, cancel);

    dialog.append(title, line, setup, this.meter, controls, this.status, this.editor, actions);
    dialog.addEventListener('close', () => this.cleanup());
    document.body.append(dialog);
    dialog.showModal();
    this.show();
    void this.openMic();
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

  /** Abre el micrófono elegido (o el del sistema) y pone en marcha el medidor. */
  private async openMic(): Promise<void> {
    this.closeMic();
    const wanted = this.mic.value || this.read(MIC_KEY) || '';
    const audio = (deviceId: string): MediaTrackConstraints => ({
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      echoCancellation: false,
      autoGainControl: false,
      noiseSuppression: this.clean.checked,
    });
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: audio(wanted) });
    } catch {
      try {
        // El que estaba elegido ya no está: el del sistema.
        stream = await navigator.mediaDevices.getUserMedia({ audio: audio('') });
      } catch {
        this.say('No se puede usar el micrófono: mira el permiso del navegador.');
        this.recordButton.disabled = true;
        return;
      }
    }
    if (this.closed) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }
    this.stream = stream;
    this.context ??= new AudioContext();
    void this.context.resume();
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 2048;
    this.context.createMediaStreamSource(stream).connect(this.analyser);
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
    const take = new Blob(this.chunks, { type });
    try {
      this.samples = await decodeVoice(take);
    } catch (error) {
      if (this.closed) return;
      this.reset();
      this.say(
        `No se puede leer la toma (${error instanceof Error ? error.message : error}): graba otra vez.`,
      );
      return;
    }
    if (this.closed) return;
    this.edit = suggestedEdit(this.samples, VOICE_RATE);
    const length = lengthOf(this.samples, VOICE_RATE);
    for (const input of [this.startInput, this.endInput]) {
      input.min = '0';
      input.max = length.toFixed(2);
    }
    this.say('Ya está. Recorta arrastrando las marcas, ajusta el volumen, escúchala y «Guardar».');
    this.show();
    this.showEdit();
  }

  /** Vuelve a empezar: se tira la toma. */
  private reset(): void {
    this.stopPlaying();
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
    this.recorder = null;
    this.samples = null;
    this.recorded = 0;
    this.clock.textContent = takeTime(0);
    this.phase = 'listo';
    this.say('Listo: habla para ver el nivel y pulsa «● Grabar».');
    this.show();
  }

  /** Qué se puede pulsar en cada momento. */
  private show(): void {
    const phase = this.phase;
    this.recordButton.hidden = phase !== 'listo';
    this.pauseButton.hidden = phase !== 'grabando' && phase !== 'pausa';
    this.pauseButton.textContent = phase === 'pausa' ? '▶ Seguir' : '❚❚ Pausar';
    this.stopButton.hidden = phase !== 'grabando' && phase !== 'pausa';
    this.mic.disabled = phase === 'grabando' || phase === 'pausa';
    this.clean.disabled = this.mic.disabled;
    this.editor.hidden = phase !== 'editar' || !this.samples;
    this.saveButton.disabled = phase !== 'editar' || !this.samples;
    this.dialog.dataset.phase = phase;
  }

  private setRange(start: number | null, end: number | null): void {
    if (!this.samples) return;
    const length = lengthOf(this.samples, VOICE_RATE);
    let s = start ?? this.edit.start;
    let e = end ?? this.edit.end;
    s = Math.max(0, Math.min(s, length - MIN_LENGTH));
    e = Math.max(s + MIN_LENGTH, Math.min(e, length));
    if (start !== null && s > e - MIN_LENGTH) s = e - MIN_LENGTH;
    this.edit = { ...this.edit, start: s, end: e };
    this.showEdit();
  }

  /** Pone los controles y la forma de onda como está la edición. */
  private showEdit(): void {
    const samples = this.samples;
    if (!samples) return;
    this.startInput.value = this.edit.start.toFixed(2);
    this.endInput.value = this.edit.end.toFixed(2);
    this.startInput.setAttribute('aria-valuetext', takeTime(this.edit.start));
    this.endInput.setAttribute('aria-valuetext', takeTime(this.edit.end));
    this.gainInput.setAttribute('aria-valuetext', dbText(this.edit.gainDb));
    this.gainInput.value = String(this.edit.gainDb);
    this.gainText.textContent = dbText(this.edit.gainDb);
    this.rangeText.textContent = `De ${takeTime(this.edit.start)} a ${takeTime(this.edit.end)}: dura ${takeTime(this.edit.end - this.edit.start)}`;
    this.warning.hidden = !clips(samples, VOICE_RATE, this.edit);
    this.draw();
  }

  /** La forma de onda: lo que se queda, en oro; lo recortado, apagado; y por dónde va al escucharla. */
  private draw(at: number | null = null): void {
    const samples = this.samples;
    const ctx = this.canvas.getContext('2d');
    if (!samples || !ctx) return;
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
    ctx.fillRect(x(this.edit.start), 0, x(this.edit.end) - x(this.edit.start), height);
    const { min, max } = waveform(samples, width);
    const gain = 10 ** (this.edit.gainDb / 20);
    const mid = height / 2;
    for (let c = 0; c < width; c++) {
      const t = ((c + 0.5) / width) * length;
      const inside = t >= this.edit.start && t <= this.edit.end;
      const g = inside ? gain : 1;
      const top = Math.max(-1, Math.min(1, max[c]! * g));
      const bottom = Math.max(-1, Math.min(1, min[c]! * g));
      ctx.fillStyle = !inside
        ? 'rgba(179, 163, 126, 0.35)'
        : Math.max(top, -bottom) >= 1
          ? '#f08a6c'
          : '#f6e08f';
      ctx.fillRect(c, mid - top * mid, 1, Math.max(1, (top - bottom) * mid));
    }
    // Las marcas de recorte, con un asa arriba y abajo (hacia dentro) para cogerlas.
    ctx.fillStyle = '#d9b44a';
    const grip = 8 * ratio;
    for (const [t, inward] of [
      [this.edit.start, 0],
      [this.edit.end, -1],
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

  /** Arrastrar una marca (la más cercana) por la forma de onda. */
  private grab(e: PointerEvent): void {
    if (!this.samples) return;
    const t = this.timeAt(e);
    this.dragging = Math.abs(t - this.edit.start) <= Math.abs(t - this.edit.end) ? 'start' : 'end';
    this.canvas.setPointerCapture(e.pointerId);
    this.drag(e);
  }

  private drag(e: PointerEvent): void {
    if (!this.dragging) return;
    const t = this.timeAt(e);
    if (this.dragging === 'start') this.setRange(t, null);
    else this.setRange(null, t);
  }

  private timeAt(e: PointerEvent): number {
    const box = this.canvas.getBoundingClientRect();
    const length = this.samples ? lengthOf(this.samples, VOICE_RATE) : 0;
    return Math.max(0, Math.min(1, (e.clientX - box.left) / Math.max(1, box.width))) * length;
  }

  private togglePlay(): void {
    if (this.playing) {
      this.stopPlaying();
      return;
    }
    const samples = this.samples;
    const context = this.context;
    if (!samples || !context) return;
    const voice = applyEdit(samples, VOICE_RATE, this.edit);
    const buffer = context.createBuffer(1, Math.max(1, voice.length), VOICE_RATE);
    buffer.getChannelData(0).set(voice);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.addEventListener('ended', () => {
      if (this.playing?.source === source) this.stopPlaying();
    });
    void context.resume();
    source.start();
    this.playing = { source, started: context.currentTime };
    this.listenButton.textContent = '■ Parar';
    const follow = () => {
      if (this.playing?.source !== source) return;
      this.draw(this.edit.start + (context.currentTime - this.playing.started));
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
    this.listenButton.textContent = '▶ Escuchar';
    this.draw();
  }

  private save(): void {
    const samples = this.samples;
    if (!samples) return;
    const wav = encodeWav(applyEdit(samples, VOICE_RATE, this.edit), VOICE_RATE);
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
