import { registerSW } from 'virtual:pwa-register';

/**
 * Registra el service worker y avisa cuando hay versión nueva, sin recargar a la
 * fuerza. `onOfflineReady` se llama cuando el juego ya está guardado en el
 * aparato y se puede jugar sin conexión (al instalarse o, si ya lo estaba, al abrir).
 */
export function setupUpdatePrompt(banner: HTMLElement, onOfflineReady: () => void): void {
  const updateSW = registerSW({
    onNeedRefresh() {
      banner.hidden = false;
    },
    onOfflineReady,
  });
  if (navigator.serviceWorker?.controller) onOfflineReady();
  banner.querySelector('button')?.addEventListener('click', () => {
    void updateSW(true);
  });
}
