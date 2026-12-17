/**
 * Pantalla completa en el ordenador. Se recomienda en la portada: así el
 * ratón no se sale de la ventana y, al llevarlo al borde, mueve la cámara (en
 * una ventana, en cuanto pasa al borde del navegador, la partida deja de
 * saber dónde está).
 */

/** La tecla del navegador para la pantalla completa: F11, o ⌃⌘F en un Mac. */
export function fullscreenKeys(userAgent: string): string {
  return /Macintosh|Mac OS X/.test(userAgent) ? '⌃⌘F' : 'F11';
}

/**
 * Si la página ocupa toda la pantalla: con el botón (la API del navegador) o
 * con la tecla del navegador (F11), que no se ve en `fullscreenElement` pero
 * sí en `display-mode`.
 */
export function isFullscreen(doc: Document = document, win: Window = window): boolean {
  return (
    doc.fullscreenElement !== null ||
    Boolean(win.matchMedia?.('(display-mode: fullscreen)').matches)
  );
}

/** Si este navegador deja poner la página a pantalla completa con un botón. */
export function canFullscreen(doc: Document = document): boolean {
  return Boolean(doc.fullscreenEnabled && doc.documentElement.requestFullscreen);
}

/**
 * Pone la página a pantalla completa o la quita. Con ella puesta, Esc llega a la
 * partida (para saltar una cinemática o dejar de poner un edificio) donde el
 * navegador lo deja: entonces se sale manteniéndolo pulsado.
 */
export async function toggleFullscreen(doc: Document = document): Promise<void> {
  if (doc.fullscreenElement) {
    await doc.exitFullscreen();
    return;
  }
  await doc.documentElement.requestFullscreen({ navigationUI: 'hide' });
  const keyboard = (navigator as { keyboard?: { lock?(keys: string[]): Promise<void> } }).keyboard;
  await keyboard?.lock?.(['Escape']).catch(() => {});
}

/** Avisa con `run` cada vez que la página entra o sale de pantalla completa (también con F11). */
export function onFullscreenChange(
  run: () => void,
  doc: Document = document,
  win: Window = window,
) {
  doc.addEventListener('fullscreenchange', run);
  win.addEventListener('resize', run);
}

/** El texto del botón: para ponerla o para quitarla. */
export function fullscreenLabel(on: boolean, keys: string): string {
  return on ? 'Salir de pantalla completa' : `⛶ Pantalla completa (${keys})`;
}

/**
 * Un botón que pone o quita la pantalla completa, con su texto al día (también
 * si se pone o se quita con la tecla del navegador).
 */
export function fullscreenButton(keys: string, className: string): HTMLButtonElement {
  const go = document.createElement('button');
  go.type = 'button';
  go.className = className;
  go.addEventListener('click', () => void toggleFullscreen().catch(() => {}));
  const update = () => {
    go.textContent = fullscreenLabel(isFullscreen(), keys);
  };
  onFullscreenChange(update);
  update();
  return go;
}

/**
 * El consejo de la portada (solo en el ordenador): que se juega mejor a
 * pantalla completa, con qué tecla, y un botón que la pone. Se esconde solo
 * mientras la página está a pantalla completa.
 */
export function fullscreenTip(userAgent: string = navigator.userAgent): HTMLElement {
  const keys = fullscreenKeys(userAgent);
  const tip = document.createElement('p');
  tip.className = 'start-tip';
  tip.id = 'fullscreen-tip';
  const text = document.createElement('span');
  // El botón ya dice la tecla; sin botón, la dice el texto.
  text.textContent = `Se juega mejor a pantalla completa: el ratón no se sale y, en el borde, mueve la cámara.${canFullscreen() ? '' : ` Pulsa ${keys}.`}`;
  tip.append(text);
  if (canFullscreen()) tip.append(' ', fullscreenButton(keys, 'start-link'));
  const update = () => {
    tip.hidden = isFullscreen();
  };
  onFullscreenChange(update);
  update();
  return tip;
}
