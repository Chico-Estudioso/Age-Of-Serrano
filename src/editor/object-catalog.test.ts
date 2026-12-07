import { describe, expect, it } from 'vitest';
import { CATALOG } from '../data/catalog';
import { catalogEntries, filterEntries } from './object-catalog';

const entries = catalogEntries(CATALOG);
const kinds = (list: { kind: string }[]) => list.map((e) => e.kind);

describe('catálogo de objetos del editor', () => {
  it('tiene todo lo del juego, cada cosa en su pestaña', () => {
    const total =
      Object.keys(CATALOG.units).length +
      Object.keys(CATALOG.buildings).length +
      Object.keys(CATALOG.nodes).length;
    expect(entries).toHaveLength(total);
    const category = (kind: string) => entries.find((e) => e.kind === kind)?.category;
    expect(category('soldado')).toBe('tropas');
    expect(category('aldeano')).toBe('tropas');
    expect(category('durotan')).toBe('heroes');
    expect(category('ciervo')).toBe('animales');
    expect(category('gansito')).toBe('animales');
    expect(category('cuartel')).toBe('edificios');
    expect(category('arbol')).toBe('recursos');
  });

  it('por raza: solo lo suyo y lo que no es de ninguna', () => {
    const lobos = kinds(
      filterEntries(entries, { category: 'tropas', race: 'lohloboh', query: '' }),
    );
    expect(lobos).toContain('can');
    expect(lobos).toContain('aldeano');
    expect(lobos).not.toContain('soldado');
    const all = kinds(filterEntries(entries, { category: 'tropas', race: null, query: '' }));
    expect(all).toEqual(expect.arrayContaining(['can', 'soldado', 'aldeano']));
    expect(all).not.toContain('durotan');
  });

  it('la búsqueda mira en todas las pestañas, sin tildes ni mayúsculas', () => {
    expect(
      kinds(filterEntries(entries, { category: 'tropas', race: 'sevix', query: 'ARBOL' })),
    ).toEqual(['arbol', 'arbol-seco']);
    expect(
      kinds(filterEntries(entries, { category: 'recursos', race: null, query: 'centro' })),
    ).toEqual(['centro-urbano']);
    expect(filterEntries(entries, { category: 'tropas', race: null, query: 'zzz' })).toEqual([]);
  });
});
