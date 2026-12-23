/**
 * Qué parte de la animación de golpear (de 0 a 1) toca enseñar para que el
 * golpe del dibujo caiga justo cuando la simulación hace el daño.
 *
 * `toHit`: segundos que faltan para el siguiente golpe. `reload`: segundos de un
 * golpe al siguiente. `length`: lo que dura la animación; si no cabe entre dos
 * golpes, se acelera. `hit`: en qué parte de la animación cae el golpe.
 *
 * Entre que acaba un golpe y empieza el siguiente se queda en guardia (0).
 */
export function strikePhase(toHit: number, reload: number, length: number, hit: number): number {
  const span = Math.min(length, reload);
  if (span <= 0) return 0;
  const left = Math.max(0, toHit);
  if (left <= hit * span) return hit - left / span;
  const since = Math.max(0, reload - left);
  return since < (1 - hit) * span ? hit + since / span : 0;
}
