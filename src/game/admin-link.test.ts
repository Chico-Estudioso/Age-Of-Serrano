import { describe, expect, it } from 'vitest';
import { adminFrom, adminUrl, clearFromAdmin, markFromAdmin, readFromAdmin } from './admin-link';

function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => void values.set(k, v),
    removeItem: (k: string) => void values.delete(k),
  };
}

describe('enlaces del panel de administrador', () => {
  it('lee el apartado de la dirección', () => {
    expect(adminFrom('')).toBeNull();
    expect(adminFrom('?admin')).toBe('inicio');
    expect(adminFrom('?admin=audio')).toBe('audio');
    expect(adminFrom('?admin=nada')).toBe('inicio');
  });

  it('hace la dirección del panel sin editor, prueba ni equipo', () => {
    expect(adminUrl('https://x.app/?editor=campana&probar&equipo', 'niveles')).toBe(
      'https://x.app/?admin=niveles',
    );
    expect(adminUrl('https://x.app/')).toBe('https://x.app/?admin=');
  });

  it('recuerda a qué apartado volver desde el editor o el equipo', () => {
    const storage = memory();
    expect(readFromAdmin(storage)).toBeNull();
    markFromAdmin(storage, 'cinematicas');
    expect(readFromAdmin(storage)).toBe('cinematicas');
    clearFromAdmin(storage);
    expect(readFromAdmin(storage)).toBeNull();
    storage.setItem('age-of-serrano:volver-al-panel', 'otra-cosa');
    expect(readFromAdmin(storage)).toBeNull();
    // Sin sesión del navegador, no pasa nada.
    markFromAdmin(null, 'audio');
    expect(readFromAdmin(null)).toBeNull();
  });
});
