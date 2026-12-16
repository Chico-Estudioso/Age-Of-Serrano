import { describe, expect, it } from 'vitest';
import { fullscreenKeys, fullscreenLabel } from './fullscreen';

describe('la pantalla completa en el ordenador', () => {
  it('dice la tecla de cada sistema: ⌃⌘F en un Mac y F11 en el resto', () => {
    const mac =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';
    const windows =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    const linux = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';
    expect(fullscreenKeys(mac)).toBe('⌃⌘F');
    expect(fullscreenKeys(windows)).toBe('F11');
    expect(fullscreenKeys(linux)).toBe('F11');
  });

  it('el botón dice la tecla para ponerla y cómo quitarla', () => {
    expect(fullscreenLabel(false, 'F11')).toBe('⛶ Pantalla completa (F11)');
    expect(fullscreenLabel(true, 'F11')).toBe('Salir de pantalla completa');
  });
});
