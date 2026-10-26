import { describe, expect, it } from 'vitest';
import { CATALOG } from '../data/catalog';
import { parseMap } from '../data/map-format';
import {
  catalogSizes,
  RANDOM_SIZES,
  skirmishFrom,
  skirmishMap,
  skirmishMapName,
  skirmishUrl,
} from './skirmish';

describe('escaramuza', () => {
  it('lee de la dirección el mapa, el tamaño, la semilla y la IA', () => {
    const races = { race: 'sergones', rivalRace: 'sergones' };
    expect(skirmishFrom('')).toEqual({ map: 'valle', size: 96, seed: 1, ai: 'normal', ...races });
    expect(
      skirmishFrom(
        '?mapa=aleatorio&tamano=64&semilla=42&ia=dificil&raza=sevix&raza-rival=lohloboh',
      ),
    ).toEqual({
      map: 'aleatorio',
      size: 64,
      seed: 42,
      ai: 'dificil',
      race: 'sevix',
      rivalRace: 'lohloboh',
    });
    // Lo que no existe, lo de siempre.
    expect(skirmishFrom('?mapa=luna&tamano=7&semilla=x&ia=no&raza=elfos')).toEqual({
      map: 'valle',
      size: 96,
      seed: 1,
      ai: null,
      ...races,
    });
  });

  it('escribe la dirección y al leerla sale lo mismo', () => {
    const choice = {
      map: 'aleatorio',
      size: 128,
      seed: 7,
      ai: 'facil',
      race: 'querberos',
      rivalRace: 'sevix',
    } as const;
    const url = skirmishUrl(
      'https://x.app/?debug&cargar=partida-1&campana=ejemplo&mision=2',
      choice,
    );
    expect(new URL(url).searchParams.has('cargar')).toBe(false);
    // Ya no es la misión de la campaña.
    expect(new URL(url).searchParams.has('campana')).toBe(false);
    expect(new URL(url).searchParams.has('mision')).toBe(false);
    expect(skirmishFrom(new URL(url).search)).toEqual(choice);
    expect(
      new URL(skirmishUrl(url, { ...choice, map: 'prueba' })).searchParams.has('semilla'),
    ).toBe(false);
  });

  it('los mapas aleatorios de todos los tamaños son mapas válidos', () => {
    const sizes = catalogSizes(CATALOG);
    for (const size of RANDOM_SIZES) {
      const map = parseMap(
        skirmishMap(
          { map: 'aleatorio', size, seed: 3, ai: null, race: 'sergones', rivalRace: 'sergones' },
          sizes,
        ),
      );
      expect(map.width).toBe(size);
      expect(map.players).toHaveLength(2);
    }
    const valle = parseMap(
      skirmishMap(
        { map: 'valle', size: 64, seed: 3, ai: null, race: 'sergones', rivalRace: 'sergones' },
        sizes,
      ),
    );
    expect(valle.name).toBe('Valle');
  });

  it('el nombre del aleatorio dice su tamaño y su semilla', () => {
    expect(
      skirmishMapName(
        { map: 'aleatorio', size: 64, seed: 9, ai: null, race: 'sergones', rivalRace: 'sergones' },
        'Aleatorio',
      ),
    ).toBe('Aleatorio 64 (semilla 9)');
    const races = { race: 'sergones', rivalRace: 'sergones' };
    expect(skirmishMapName({ map: 'valle', size: 64, seed: 9, ai: null, ...races }, 'Valle')).toBe(
      'Valle',
    );
  });
});
