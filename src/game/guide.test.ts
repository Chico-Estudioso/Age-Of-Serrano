import { describe, expect, it } from 'vitest';
import { CATALOG } from '../data/catalog';
import { guideSections } from './guide';

describe('guía de la partida', () => {
  it('lo de la raza de quien juega: sus tropas y héroes, con lo que no es de ninguna', () => {
    const sections = guideSections(CATALOG, 'lohloboh');
    expect(sections.map((s) => s.name)).toEqual([
      'Edificios',
      'Tropas',
      'Héroes',
      'Recursos y animales',
    ]);
    const kinds = (id: string) => sections.find((s) => s.id === id)!.kinds;
    expect(kinds('edificios')).toContain('cuartel');
    expect(kinds('tropas')).toEqual(expect.arrayContaining(['aldeano', 'can', 'colmillo-alto']));
    expect(kinds('tropas')).not.toContain('soldado');
    // Solo lo que se entrena: el arquero antiguo, no.
    expect(kinds('tropas')).not.toContain('arquero');
    expect(kinds('heroes')).toContain('titoh');
    expect(kinds('heroes')).not.toContain('durotan');
    // Ni los que solo salen en la campaña: destriparían la historia.
    const querberos = guideSections(CATALOG, 'querberos').find((s) => s.id === 'heroes')!.kinds;
    expect(querberos).toHaveLength(4);
    expect(querberos).not.toContain('carterista-transformado');
    expect(kinds('mapa')).toEqual(expect.arrayContaining(['arbol', 'mina-oro', 'ciervo']));
  });
});
