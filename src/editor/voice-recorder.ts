import { button } from './dom';
import { canRecord, openStudio, type StudioOptions } from './voice-studio';

export interface RecordOptions {
  /** Descargar también la voz al guardar (el editor sí; el equipo y el panel, no). */
  download?: boolean;
  /** Quién dice la línea y qué dice, para leerla en el estudio (lo que diga al abrirlo). */
  who?: string;
  text?: string | (() => string);
  /** Para cambiar el texto en el estudio (`StudioOptions.onText`). */
  onText?: StudioOptions['onText'];
  /** Dónde recordar el micrófono elegido (por defecto, el localStorage del navegador). */
  storage?: StudioOptions['storage'];
  /** Lo que dice el botón de guardar del estudio (`StudioOptions.saveLabel`). */
  saveLabel?: string;
  /** Lo que ayuda a decirla y si se pliegan los retoques (`StudioOptions`). */
  hints?: readonly string[];
  simple?: boolean;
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
    openStudio(studioOptions(name, options), recorded);
  });
  return b;
}

/**
 * Botón para editar una voz ya grabada en el mismo estudio: cortar, quitar
 * silencios o ruido, ajustar el volumen… `load` da la voz (null si no está; ya
 * lo dice quien la busca) y `edited` recibe la cambiada al guardar.
 */
export function editButton(
  name: string,
  load: () => Promise<Blob | null>,
  edited: (blob: Blob) => void,
  options: RecordOptions = {},
): HTMLButtonElement {
  const b = button('Editar');
  const label = options.who ? `Editar la voz de ${options.who}` : `Editar la voz ${name}`;
  b.setAttribute('aria-label', label);
  b.title =
    'Abre la voz en el estudio: cortar trozos, quitar silencios o ruido y ajustar el volumen';
  b.addEventListener('click', () => {
    b.disabled = true;
    void load()
      .then((take) => {
        if (take) openStudio({ ...studioOptions(name, options), take }, edited);
      })
      .finally(() => {
        b.disabled = false;
      });
  });
  return b;
}

function studioOptions(name: string, options: RecordOptions): StudioOptions {
  const text = typeof options.text === 'function' ? options.text() : options.text;
  return {
    name,
    download: options.download ?? true,
    ...(options.who ? { who: options.who } : {}),
    ...(text ? { text } : {}),
    ...(options.onText ? { onText: options.onText } : {}),
    ...(options.saveLabel ? { saveLabel: options.saveLabel } : {}),
    ...(options.hints ? { hints: options.hints } : {}),
    simple: options.simple ?? false,
    storage: options.storage === undefined ? defaultStorage() : options.storage,
  };
}
