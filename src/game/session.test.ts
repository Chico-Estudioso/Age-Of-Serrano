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

  it('mide el coste de los ticks con el reloj que se le dé', () => {
    const rules = rulesFrom(CATALOG);
    let t = 0;
    const session = new GameSession(
      createWorld(mapToWorldOptions(parseMap(prueba), 1), rules),
      rules,
      () => (t += 2),
    );
    for (let k = 0; k < 50; k++) session.advance(50);
    expect(session.tickMs).toBeCloseTo(2, 1);
  });

  it('devuelve la fracción para interpolar el dibujo', () => {
    const session = newSession();
    expect(session.advance(25)).toBeCloseTo(0.5);
  });

  it('en pausa no corre el tiempo ni se aplican las órdenes, y sigue al quitarla', () => {
    const session = newSession();
    session.advance(75);
    session.paused = true;
    const unit = session.world.units[0]!;
    session.queue({ type: 'move', player: 1, units: [unit.id], x: unit.x + 5, y: unit.y });
    expect(session.advance(1000)).toBeCloseTo(0.5);
    expect(session.world.tick).toBe(1);
    expect(unit.target).toBeNull();
    session.paused = false;
    session.advance(25);
    expect(session.world.tick).toBe(2);
    expect(unit.target).not.toBeNull();
  });
});
