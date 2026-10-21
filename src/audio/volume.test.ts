import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VOLUMES,
  loadVolumes,
  parseVolumes,
  saveVolumes,
  sliderGain,
  VOLUMES_KEY,
} from './volume';

describe('volúmenes', () => {
  it('sin nada guardado, o con algo que no se entiende, los de siempre', () => {
    expect(parseVolumes(null)).toEqual(DEFAULT_VOLUMES);
    expect(parseVolumes('esto no es json')).toEqual(DEFAULT_VOLUMES);
    expect(parseVolumes('[1, 2]')).toEqual(DEFAULT_VOLUMES);
  });

  it('lo guardado se lee entre 0 y 1; lo que falta, el de siempre', () => {
    expect(parseVolumes('{"general": 2, "effects": -1, "music": "alto"}')).toEqual({
      general: 1,
      effects: 0,
      music: DEFAULT_VOLUMES.music,
    });
  });

  it('se guardan y se leen del almacenamiento; si falla, no pasa nada', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    };
    saveVolumes(storage, { general: 0.3, effects: 0.6, music: 0 });
    expect(store.has(VOLUMES_KEY)).toBe(true);
    expect(loadVolumes(storage)).toEqual({ general: 0.3, effects: 0.6, music: 0 });

    const broken = {
      getItem: (): string => {
        throw new Error('bloqueado');
      },
      setItem: (): void => {
        throw new Error('cuota llena');
      },
    };
    expect(loadVolumes(broken)).toEqual(DEFAULT_VOLUMES);
    expect(() => saveVolumes(broken, DEFAULT_VOLUMES)).not.toThrow();
    expect(loadVolumes(null)).toEqual(DEFAULT_VOLUMES);
  });

  it('el deslizador va con curva y entre 0 y 1', () => {
    expect(sliderGain(0)).toBe(0);
    expect(sliderGain(0.5)).toBe(0.25);
    expect(sliderGain(1)).toBe(1);
    expect(sliderGain(4)).toBe(1);
    expect(sliderGain(-1)).toBe(0);
  });
});
