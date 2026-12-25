import { describe, expect, it } from 'vitest';
import { specialsOf } from './specials';

const attack = { damage: { corte: 5 }, range: 0.3, reload: 1, bonus: {} };

describe('lo especial de una tropa, en palabras', () => {
  it('sin nada especial, nada', () => {
    expect(specialsOf({ attack })).toEqual([]);
  });

  it('dice cada cosa con sus números', () => {
    const text = specialsOf({
      attack: {
        ...attack,
        desperation: 1,
        fire: { radius: 1, seconds: 4, damage: 5 },
        pierce: { length: 8, width: 0.6, fraction: 0.6 },
      },
      aura: { radius: 4, attack: 1.15, speed: 1.1, shield: 4 },
      lastBreath: { radius: 1, heal: 15 },
    }).map((s) => `${s.label}: ${s.value}`);
    expect(text).toEqual([
      'Desesperación: pega más cuanta menos vida le queda, hasta ×2',
      'Deja fuego: 5 de daño por segundo a quien se quede encima, durante 4 s',
      'Atraviesa: 60 % del golpe a los que pille en línea, hasta 8 casillas',
      'Aura: los tuyos a 4 casillas pegan un 15 % más, van un 10 % más rápido y recuperan 4 de escudo por segundo',
      'Al morir: cura 15 de vida a los tuyos a 1 casilla',
    ]);
  });
});
