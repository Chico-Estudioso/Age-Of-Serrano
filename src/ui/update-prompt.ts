import { registerSW } from 'virtual:pwa-register';

/** Registra el service worker y avisa cuando hay versión nueva, sin recargar a la fuerza. */
export function setupUpdatePrompt(banner: HTMLElement): void {
  const updateSW = registerSW({
    onNeedRefresh() {
      banner.hidden = false;
    },
  });
  banner.querySelector('button')?.addEventListener('click', () => {
    void updateSW(true);
  });
}
