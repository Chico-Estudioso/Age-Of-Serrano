import { describe, expect, it } from 'vitest';
import { aiDifficultyFrom, withAi } from './ai-setup';

describe('IA de la partida', () => {
  it('la dificultad sale de ?ia= (normal si no se dice; no, sin IA)', () => {
    expect(aiDifficultyFrom('')).toBe('normal');
    expect(aiDifficultyFrom('?ia=dificil&mapa=prueba')).toBe('dificil');
    expect(aiDifficultyFrom('?ia=facil')).toBe('facil');
    expect(aiDifficultyFrom('?ia=no')).toBeNull();
    expect(aiDifficultyFrom('?ia=imposible')).toBe('normal');
  });

  it('el que mira juega; los demás son la IA', () => {
    const players = [
      { id: 1, name: 'Jugador', team: 'azul' },
      { id: 2, name: 'Rival', team: 'rojo' },
    ];
    expect(withAi(players, 1, 'facil').map((p) => p.ai)).toEqual([null, 'facil']);
    expect(withAi(players, 1, null).map((p) => p.ai)).toEqual([null, null]);
  });
});
