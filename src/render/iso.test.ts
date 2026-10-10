import { describe, expect, it } from 'vitest';
import { diamondPoints, TILE_HEIGHT, TILE_WIDTH, tileToWorld } from './iso';

describe('diamondPoints', () => {
  it('genera un rombo 2:1 centrado en el origen', () => {
    expect(diamondPoints(64)).toEqual([0, -16, 32, 0, 0, 16, -32, 0]);
  });

  it('respeta una altura explícita', () => {
    expect(diamondPoints(10, 4)).toEqual([0, -2, 5, 0, 0, 2, -5, 0]);
  });

  it('la casilla mantiene la proporción 2:1', () => {
    expect(TILE_WIDTH / TILE_HEIGHT).toBe(2);
  });
});

describe('tileToWorld', () => {
  it('el origen del mapa queda en el origen del mundo', () => {
    expect(tileToWorld(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it('avanzar en i baja a la derecha y en j baja a la izquierda', () => {
    expect(tileToWorld(1, 0)).toEqual({ x: TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
    expect(tileToWorld(0, 1)).toEqual({ x: -TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
  });
});
