/** Una décima de segundo en silencio (WAV de 8 bits): lo que suena al desbloquear. */
export const SILENCE =
  'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

/**
 * `<audio>` que ya pueden sonar sin otro toque. Safari solo deja empezar un
 * `<audio>` con sonido dentro de un gesto del usuario, pero después ese mismo
 * puede volver a sonar (también con otra dirección): hay que llamarla dentro
 * del manejador del toque, como `unlockAudio`. Son para la música.
 */
export function unlockedAudioElements(count: number): HTMLAudioElement[] {
  if (typeof Audio === 'undefined') return [];
  return Array.from({ length: count }, () => {
    const element = new Audio();
    element.preload = 'auto';
    element.src = SILENCE;
    // Si ya le han puesto música (antes de acabar de desbloquear), no se para.
    element
      .play()
      .then(() => {
        if (element.src === SILENCE) element.pause();
      })
      .catch(() => {});
    return element;
  });
}
