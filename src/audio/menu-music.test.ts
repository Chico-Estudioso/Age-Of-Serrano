import { describe, expect, it } from 'vitest';
import {
  loadMenuMusic,
  MENU_MUSIC_KEY,
  menuMusic,
  parseMenuMusic,
  saveMenuMusic,
} from './menu-music';

/** Un localStorage de mentira. */
function storage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

const game = { tracks: [], menu: { track: 'tema', volume: 0.6 } };

describe('música de la portada', () => {
  it('sin elegir, la del juego; se puede elegir otra pista o ninguna', () => {
    const s = storage();
    expect(menuMusic(s, game)).toEqual({ track: 'tema', volume: 0.6 });
    saveMenuMusic(s, { track: 'calma', volume: 0.4 });
    expect(menuMusic(s, game)).toEqual({ track: 'calma', volume: 0.4 });
    saveMenuMusic(s, null);
    expect(s.data.get(MENU_MUSIC_KEY)).toBe('null');
    expect(menuMusic(s, game)).toBeNull();
    saveMenuMusic(s, undefined);
    expect(s.data.has(MENU_MUSIC_KEY)).toBe(false);
    expect(menuMusic(s, game)).toEqual({ track: 'tema', volume: 0.6 });
  });

  it('lo que no se entiende es como no haber elegido; el volumen, entre 0 y 1', () => {
    expect(parseMenuMusic(null)).toBeUndefined();
    expect(parseMenuMusic('{roto')).toBeUndefined();
    expect(parseMenuMusic('7')).toBeUndefined();
    expect(parseMenuMusic('{"track":"Mal Nombre"}')).toBeUndefined();
    expect(parseMenuMusic('{"track":"calma"}')).toEqual({ track: 'calma', volume: 0.8 });
    expect(parseMenuMusic('{"track":"calma","volume":3}')).toEqual({ track: 'calma', volume: 1 });
  });

  it('sin almacenamiento (Safari en privado), la del juego y no falla al guardar', () => {
    const broken = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
      removeItem: () => {
        throw new Error('bloqueado');
      },
    };
    expect(loadMenuMusic(broken)).toBeUndefined();
    expect(menuMusic(broken, game)).toEqual({ track: 'tema', volume: 0.6 });
    expect(() => saveMenuMusic(broken, null)).not.toThrow();
    expect(menuMusic(null)).toBeNull();
  });
});
