import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom, type UnitType } from '../data/catalog';
import { flatMap } from '../sim/terrain';
import { createWorld, step } from '../sim/world';
import { beamEnd, projectileOf, Projectiles } from './projectiles';

describe('lo que vuela', () => {
  it('cada tropa tira lo suyo: lo que diga su ficha o, si no, flechas y piedras', () => {
    expect(projectileOf(CATALOG, 'arquero')).toBe('arrow');
    expect(projectileOf(CATALOG, 'catapulta')).toBe('stone');
    const orbital = { ...CATALOG.units.orbital, projectile: 'beam' } as UnitType;
    expect(projectileOf({ units: { orbital } }, 'orbital')).toBe('beam');
  });

  it('un rayo sigue recto por su objetivo hasta donde llega, y nunca se queda corto', () => {
    expect(beamEnd({ x: 1, y: 1 }, { x: 4, y: 5 }, 10)).toEqual({ x: 7, y: 9 });
    expect(beamEnd({ x: 1, y: 1 }, { x: 4, y: 5 }, 2)).toEqual({ x: 4, y: 5 });
    expect(beamEnd({ x: 1, y: 1 }, { x: 1, y: 1 }, 5)).toEqual({ x: 1, y: 1 });
  });

  it('una bomba avisa de dónde cae, una vez y al llegar', () => {
    const rules = rulesFrom(CATALOG);
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(20, 20),
        players: [
          { id: 1, name: 'Jugador', team: 'azul' },
          { id: 2, name: 'Rival', team: 'rojo' },
        ],
        units: [
          { owner: 1, kind: 'pistolero', x: 5, y: 5 },
          { owner: 2, kind: 'aldeano', x: 9, y: 5 },
        ],
        fog: false,
      },
      rules,
    );
    const landed: [number, number][] = [];
    const units = { pistolero: { ...CATALOG.units.pistolero, projectile: 'bomb' } as UnitType };
    const view = new Projectiles({ units }, (x, y) => landed.push([x, y]));
    const draw = (ms: number) =>
      view.update(
        world,
        rules,
        ms,
        () => 0,
        () => true,
      );
    const target = world.units[1]!;
    for (let t = 0; t < 100 && target.damage === 0; t++) {
      step(world, rules);
      draw(1);
    }
    expect(target.damage).toBeGreaterThan(0);
    expect(landed).toHaveLength(0);
    draw(2000);
    draw(2000);
    expect(landed).toHaveLength(1);
  });
});
