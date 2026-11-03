import { describe, expect, it } from 'vitest';
import { flatKinds } from './shadows';

describe('sombras', () => {
  it('no echan sombra los edificios que se pisan ni los recursos llanos o del agua', () => {
    const flat = flatKinds(
      [{ id: 'casa' }, { id: 'granja', blocking: false }, { id: 'muralla', blocking: true }],
      [{ id: 'arbol' }, { id: 'carne', blocking: false }, { id: 'peces', water: true }],
    );
    expect([...flat].sort()).toEqual(['carne', 'granja', 'peces']);
  });
});
