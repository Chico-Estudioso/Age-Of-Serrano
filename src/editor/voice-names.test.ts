import { describe, expect, it } from 'vitest';
import { carryNames, freeName } from './voice-names';

const line = (text: string, audio: string | null = null) => ({ text, audio });

describe('nombres de las voces', () => {
  it('un nombre que ya es de otra línea no se repite', () => {
    expect(freeName('uno-hola-02', new Set())).toBe('uno-hola-02');
    expect(freeName('uno-hola-02', new Set(['uno-hola-02', 'uno-hola-02-2']))).toBe(
      'uno-hola-02-3',
    );
    const long = 'x'.repeat(70);
    expect(freeName(long, new Set())).toHaveLength(60);
    expect(freeName(long, new Set(['x'.repeat(60)]))).toBe(`${'x'.repeat(58)}-2`);
  });

  it('cada frase conserva el suyo aunque se mueva, y la nueva no hereda el de otra', () => {
    const before = [line('A', 'v-01'), line('B', 'v-02'), line('C', 'v-03')];
    expect(carryNames([line('A'), line('N'), line('B'), line('C')], before)).toEqual([
      'v-01',
      null,
      'v-02',
      'v-03',
    ]);
    // Al quitar una, las demás tampoco cambian.
    expect(carryNames([line('A'), line('C')], before)).toEqual(['v-01', 'v-03']);
  });

  it('la frase corregida se queda con el de su sitio; la que ya trae nombre, con el suyo', () => {
    const before = [line('Ola', 'v-01'), line('B', 'v-02')];
    expect(carryNames([line('Hola'), line('B')], before)).toEqual(['v-01', 'v-02']);
    expect(carryNames([line('Otra', 'v-02'), line('B')], before)).toEqual(['v-02', null]);
    expect(carryNames([line('Nueva')], [])).toEqual([null]);
  });
});
