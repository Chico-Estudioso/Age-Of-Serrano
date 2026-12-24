import { canRecord } from '../editor/voice-studio';
import { Tour, type TourStep } from './tour';

/** La guía de quien graba voces: de ver cuántas le quedan a enviar la primera. */

const SEEN_KEY = 'age-of-serrano/guia-voces';

const read = (target: string, text: string): TourStep => ({ target, text: () => text, on: 'leer' });
const press = (target: string, text: string): TourStep => ({
  target,
  text: () => text,
  on: 'pulsar',
});

const micDenied = (): boolean =>
  document.querySelector('dialog.voice-studio[data-mic="no"]') !== null;

export function voiceTourSteps(record: boolean): TourStep[] {
  return [
    read('voces-cuenta', 'Aquí ves cuántas líneas te quedan por grabar y cuántas llevas.'),
    read(
      'voces-linea',
      'Esta es la línea que toca. Si alguien habla justo antes, sale encima, para que cojas el tono.',
    ),
    read(
      'voces-proponer',
      '¿Dirías la frase de otra forma? Ábrelo y escríbela a tu manera, o déjale una nota al autor. Él decide.',
    ),
    ...(record
      ? [
          press(
            'voces-grabar',
            'Pulsa «Grabar». Si el navegador te pide usar el micrófono, dile que sí.',
          ),
          {
            target: 'estudio-nivel',
            on: 'leer',
            text: () =>
              micDenied()
                ? 'El navegador no deja usar el micrófono. Dale permiso como pone aquí debajo y vuelve a entrar.'
                : 'Di algo para probar: la barra tiene que moverse por lo verde, sin llegar al rojo.',
          } satisfies TourStep,
          press('estudio-grabar', 'Ahora de verdad: pulsa aquí y di la línea en voz alta.'),
          press('estudio-parar', 'Cuando acabes, pulsa «Parar».'),
          {
            target: 'estudio-escuchar',
            on: 'ambos',
            text: () => 'Escúchate. El silencio de antes y de después ya está quitado.',
          } satisfies TourStep,
          read('estudio-repetir', '¿No te convence? Graba otra vez, todas las que quieras.'),
          press(
            'estudio-guardar',
            'Cuando la tengas perfecta, pulsa «Enviar al autor». Le llega para revisarla: si la aprueba, entra en el juego; si hay que ajustar algo, te saldrá aquí otra vez.',
          ),
        ]
      : [
          read(
            'voces-subir',
            'Este navegador no puede grabar. Graba la línea con otra aplicación, sube aquí el audio y pulsa «Enviar al autor».',
          ),
        ]),
    read(
      'voces-lista',
      'Aquí están todas tus líneas, por misiones. Puedes parar cuando quieras: lo que envías queda guardado.',
    ),
  ];
}

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

export function tourSeen(storage: Store): boolean {
  try {
    return storage?.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

/** Empieza la guía; al acabarla o saltarla no vuelve a salir sola en este navegador. */
export function startVoiceTour(storage: Store): Tour {
  return new Tour(voiceTourSteps(canRecord()), () => {
    try {
      storage?.setItem(SEEN_KEY, '1');
    } catch {
      // Sin almacenamiento, saldrá otra vez.
    }
  });
}
