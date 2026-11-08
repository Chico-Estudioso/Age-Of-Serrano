import { button, download } from './dom';

/** La extensión del archivo según lo que graba el navegador. */
export function recordingExtension(mimeType: string): string {
  const type = mimeType.split(';')[0]?.trim() ?? '';
  if (type === 'audio/mp4') return 'm4a';
  if (type === 'audio/ogg') return 'ogg';
  if (type === 'audio/wav') return 'wav';
  return 'webm';
}

/** La grabación en marcha (solo una a la vez), con el nombre de su línea. */
let current: { name: string; recorder: MediaRecorder } | null = null;

export interface RecordOptions {
  /** Descargar también el original al parar (el editor sí; el equipo, no). */
  download?: boolean;
}

/** Los botones de grabar que haya en pantalla dicen si graban o no (el panel se rehace a menudo). */
function refresh(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('button[data-voice]')) {
    b.textContent = current?.name === b.dataset.voice ? '■ Parar' : '● Grabar';
  }
}

/**
 * Botón para grabar una línea con el micrófono. Al parar, `recorded` recibe la
 * grabación (el panel la guarda en el navegador) y se descarga el archivo con
 * el nombre de la línea, en el formato del navegador (webm en Chrome, m4a en
 * Safari), para guardar el original; `tools/voices/compress.ts` lo deja en AAC
 * para el juego (docs/EDITOR.md).
 */
export function recordButton(
  name: string,
  recorded: (blob: Blob) => void,
  options: RecordOptions = {},
): HTMLButtonElement {
  const keep = options.download ?? true;
  const b = button(current?.name === name ? '■ Parar' : '● Grabar');
  b.dataset.voice = name;
  b.title = keep
    ? `Graba la línea con el micrófono, la guarda en este navegador y descarga ${name}`
    : 'Graba la línea con el micrófono (otro toque para parar)';
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    b.disabled = true;
    b.title = 'Este navegador no puede grabar';
    return b;
  }
  b.addEventListener('click', () => {
    if (current) {
      // Un toque en cualquier botón para lo que se esté grabando.
      current.recorder.stop();
      current = null;
      refresh();
      return;
    }
    void start(name, b, recorded, keep);
  });
  return b;
}

async function start(
  name: string,
  b: HTMLButtonElement,
  recorded: (blob: Blob) => void,
  keep: boolean,
): Promise<void> {
  b.disabled = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.addEventListener('dataavailable', (e) => chunks.push(e.data));
    recorder.addEventListener('stop', () => {
      for (const track of stream.getTracks()) track.stop();
      const type = recorder.mimeType || 'audio/webm';
      const blob = new Blob(chunks, { type });
      recorded(blob);
      if (keep) download(blob, `${name}.${recordingExtension(type)}`);
    });
    recorder.start();
    current = { name, recorder };
  } catch {
    alert('No se puede usar el micrófono: mira el permiso del navegador.');
  } finally {
    b.disabled = false;
    refresh();
  }
}
