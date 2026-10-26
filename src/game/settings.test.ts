import { describe, expect, it } from 'vitest';
import { loadSettings, parseSettings, saveSettings, SETTINGS_KEY } from './settings';

describe('ajustes de quien juega', () => {
  it('lo que falta o no se entiende es lo de siempre', () => {
    expect(parseSettings(null)).toEqual({ oneFingerPan: false });
    expect(parseSettings('{roto')).toEqual({ oneFingerPan: false });
    expect(parseSettings('{"oneFingerPan":"si"}')).toEqual({ oneFingerPan: false });
    expect(parseSettings('{"oneFingerPan":true}')).toEqual({ oneFingerPan: true });
  });

  it('se guardan y se leen; sin almacenamiento, lo de siempre sin fallar', () => {
    const items = new Map<string, string>();
    const storage = {
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => void items.set(k, v),
    };
    saveSettings(storage, { oneFingerPan: true });
    expect(items.get(SETTINGS_KEY)).toBe('{"oneFingerPan":true}');
    expect(loadSettings(storage)).toEqual({ oneFingerPan: true });
    const broken = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    };
    expect(loadSettings(broken)).toEqual({ oneFingerPan: false });
    expect(() => saveSettings(broken, { oneFingerPan: true })).not.toThrow();
    expect(loadSettings(null)).toEqual({ oneFingerPan: false });
  });
});
