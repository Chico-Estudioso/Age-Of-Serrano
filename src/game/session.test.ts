import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { mapToWorldOptions, parseMap } from '../data/map-format';
import prueba from '../data/maps/prueba.json';
import { createWorld } from '../sim/world';
import { GameSession } from './session';

function newSession(): GameSession {
  const rules = rulesFrom(CATALOG);
  return new GameSession(createWorld(mapToWorldOptions(parseMap(prueba), 1), rules), rules);
}

describe('GameSession', () => {
  it('avanza 20 ticks por segundo de tiempo real', () => {
    const session = newSession();
    for (let k = 0; k < 60; k++) session.advance(1000 / 60);
    expect(session.world.tick).toBe(20);
  });

  it('aplica las órdenes en el siguiente tick y solo una vez', () => {
    const session = newSession();
    const unit = session.world.units[0]!;
    session.queue({ type: 'move', player: 1, units: [unit.id], x: unit.x + 5, y: unit.y });
    session.advance(1000);
    const speed = CATALOG.units.soldado!.speed;
    expect(unit.x - unit.px).toBeCloseTo(speed / 20);
    expect(unit.target).not.toBeNull();
  });

  it('devuelve la fracción para interpolar el dibujo', () => {
    const session = newSession();
    expect(session.advance(25)).toBeCloseTo(0.5);
  });
});
