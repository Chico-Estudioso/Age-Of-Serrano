/** Una línea tal como se enseña: el retrato ya es una imagen (o ninguno). */
export interface ShownLine {
  name: string;
  /** Dirección de la imagen del retrato, o null. */
  portrait: string | null;
  text: string;
  /** Dirección del audio, o null: solo subtítulo. */
  audio: string | null;
}

/** Lo más que se espera a que acabe un audio (por si no avisa al acabar). */
const MAX_AUDIO_MS = 30_000;

/**
 * Diálogos arriba a la izquierda: retrato, nombre y texto de quien habla. La
 * partida sigue mientras tanto. Cada línea dura lo que su audio o, si no hay
 * (o no se encuentra el archivo), lo que se tarda en leerla; un toque pasa a
 * la siguiente.
 */
export class DialogBox {
  private readonly box: HTMLElement;
  private readonly portrait: HTMLImageElement;
  private readonly name: HTMLElement;
  private readonly text: HTMLElement;
  private readonly queue: ShownLine[] = [];
  private current: ShownLine | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private audio: HTMLAudioElement | null = null;
  /** Líneas enseñadas en total (para los tests e2e). */
  shown = 0;

  constructor(
    root: HTMLElement,
    /** Volumen de las voces (0 a 1) en cada momento. */
    private readonly volume: () => number,
    /** Lo que se tarda en leer una línea (ms). */
    private readonly reading: (text: string) => number,
    /** Empieza (`true`) o acaba (`false`) una voz: mientras suena, la música baja. */
    private readonly speaking: (on: boolean) => void = () => {},
  ) {
    this.box = document.createElement('div');
    this.box.className = 'dialog-box';
    this.box.setAttribute('role', 'log');
    this.box.setAttribute('aria-live', 'polite');
    this.box.setAttribute('aria-label', 'Diálogo');
    this.box.hidden = true;
    this.portrait = document.createElement('img');
    this.portrait.className = 'dialog-portrait';
    this.portrait.alt = '';
    // Si el retrato no se encuentra, sin retrato.
    this.portrait.addEventListener('error', () => {
      this.portrait.hidden = true;
    });
    const body = document.createElement('div');
    this.name = document.createElement('strong');
    this.name.className = 'dialog-name';
    this.text = document.createElement('p');
    this.text.className = 'dialog-text';
    const hint = document.createElement('small');
    hint.textContent = 'Toca para seguir';
    body.append(this.name, this.text, hint);
    this.box.append(this.portrait, body);
    this.box.addEventListener('click', () => this.next());
    root.append(this.box);
  }

  /** Pone en cola las líneas de un diálogo; si no hay otro, empieza ya. */
  play(lines: readonly ShownLine[]): void {
    this.queue.push(...lines);
    if (!this.current) this.next();
  }

  /** Pasa a la siguiente línea (o cierra si no hay más). */
  next(): void {
    this.stop();
    const line = this.queue.shift() ?? null;
    this.current = line;
    this.box.hidden = line === null;
    if (!line) return;
    this.shown++;
    // De dónde sale la voz (para los tests e2e): un archivo del juego, uno del navegador (blob:) o ninguno.
    this.box.dataset.audio = line.audio ?? '';
    this.name.textContent = line.name;
    this.text.textContent = line.text;
    this.portrait.hidden = line.portrait === null;
    if (line.portrait) this.portrait.src = line.portrait;
    const fallback = () => {
      this.timer = setTimeout(() => this.next(), this.reading(line.text));
    };
    if (!line.audio) {
      fallback();
      return;
    }
    // Con audio: la línea dura lo que dure; si falla (no está el archivo), lo que se tarda en leerla.
    const audio = new Audio(line.audio);
    this.audio = audio;
    audio.volume = Math.min(1, Math.max(0, this.volume()));
    let failed = false;
    const fail = () => {
      if (failed || this.audio !== audio) return;
      failed = true;
      this.speaking(false);
      fallback();
    };
    audio.addEventListener('ended', () => {
      if (this.audio === audio) this.next();
    });
    audio.addEventListener('error', fail);
    // Con las voces sin volumen, la música no tiene por qué bajar.
    if (audio.volume > 0) this.speaking(true);
    audio.play().catch(fail);
    this.timer = setTimeout(() => {
      if (this.audio === audio && !failed) this.next();
    }, MAX_AUDIO_MS);
  }

  private stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.audio) {
      this.audio.pause();
      this.audio = null;
      this.speaking(false);
    }
  }
}
