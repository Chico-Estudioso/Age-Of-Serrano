import { button } from './dom';
import { canRecord, openStudio, type StudioOptions } from './voice-studio';

export interface RecordOptions {
  /** Descargar también la voz al guardar (el editor sí; el equipo y el panel, no). */
  download?: boolean;
  /** Quién dice la línea y qué dice, para leerla en el estudio. */
  who?: string;
  text?: string;
  /** Dónde recordar el micrófono elegido (por defecto, el localStorage del navegador). */
  storage?: StudioOptions['storage'];
}

function defaultStorage(): StudioOptions['storage'] {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * Botón para grabar una línea: abre el estudio de grabación (elegir
 * micrófono, pausar, recortar y ajustar el volumen; `voice-studio.ts`). Al
 * guardar, `recorded` recibe la voz como WAV del juego (el panel la guarda en
 * el navegador); con `download`, además se descarga como `<nombre>.wav`, para
 * no perderla y comprimirla para el juego (docs/EDITOR.md).
 */
export function recordButton(
  name: string,
  recorded: (blob: Blob) => void,
  options: RecordOptions = {},
): HTMLButtonElement {
  const keep = options.download ?? true;
  const b = button('● Grabar');
  b.dataset.voice = name;
  const label = options.who ? `Grabar la línea de ${options.who}` : `Grabar ${name}`;
  b.setAttribute('aria-label', label);
  b.title = keep
    ? `Abre el estudio: elige micrófono, graba con pausa, recorta y ajusta el volumen (y descarga ${name}.wav)`
    : 'Abre el estudio: elige micrófono, graba con pausa, recorta y ajusta el volumen';
  if (!canRecord()) {
    b.disabled = true;
    b.title = 'Este navegador no puede grabar';
    return b;
  }
  b.addEventListener('click', () => {
    openStudio(
      {
        name,
        download: keep,
        ...(options.who ? { who: options.who } : {}),
        ...(options.text ? { text: options.text } : {}),
        storage: options.storage === undefined ? defaultStorage() : options.storage,
      },
      recorded,
    );
  });
  return b;
}
