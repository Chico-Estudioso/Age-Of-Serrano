import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { mapToWorldOptions, parseMap } from '../data/map-format';
import { MAPS } from '../data/maps';
import { createWorld, type World } from '../sim/world';
import { defeatLines, endDetail, newlyDone, objectiveLines } from './mission-text';

const rules = rulesFrom(CATALOG);

function mission(): World {
  return createWorld(mapToWorldOptions(parseMap(MAPS['mision-ejemplo']), 1), rules);
}

describe('textos de la misión', () => {
  it('los objetivos, con su estado y los secundarios marcados', () => {
    const world = mission();
    world.mission!.done.push('oro');
    expect(objectiveLines(world.mission)).toEqual([
      { id: 'cuartel', text: 'Construye un cuartel', done: false, optional: false },
      { id: 'oro', text: 'Reúne 300 de oro', done: true, optional: false },
      {
        id: 'centro-rival',
        text: 'Destruye el centro urbano del rival',
        done: false,
        optional: false,
      },
      {
        id: 'colina',
        text: 'Sube un soldado a la colina del sur',
        done: false,
        optional: true,
      },
    ]);
    expect(objectiveLines(null)).toEqual([]);
  });

  it('cuándo se pierde, en palabras', () => {
    expect(defeatLines(mission().mission, CATALOG)).toEqual([
      'Si pierdes todo lo que tengas de: Centro urbano.',
      'Se acaba el tiempo en el minuto 40.',
    ]);
  });

  it('solo avisa de lo recién cumplido', () => {
    const world = mission();
    expect(newlyDone(world.mission, 0)).toEqual([]);
    world.mission!.done.push('oro', 'cuartel');
    expect(newlyDone(world.mission, 1).map((l) => l.id)).toEqual(['cuartel']);
    expect(newlyDone(world.mission, 2)).toEqual([]);
  });

  it('el final dice por qué', () => {
    const world = mission();
    world.mission!.done.push('cuartel', 'oro', 'centro-rival');
    expect(endDetail(world, rules, CATALOG, 'victoria')).toBe(
      'Has cumplido los objetivos de la misión.',
    );
    const lost = mission();
    lost.buildings = lost.buildings.filter((b) => b.owner !== 1);
    expect(endDetail(lost, rules, CATALOG, 'derrota')).toBe(
      'Has perdido lo que no podías perder: Centro urbano.',
    );
    const free = createWorld(mapToWorldOptions(parseMap(MAPS.prueba), 1), rules);
    expect(endDetail(free, rules, CATALOG, 'victoria')).toBe('No le queda nada al rival.');
  });

  it('los objetivos escondidos no se enseñan, y un trigger puede decidir el final', () => {
    const world = mission();
    world.mission!.objectives[0]!.hidden = true;
    expect(objectiveLines(world.mission).map((o) => o.id)).toEqual([
      'oro',
      'centro-rival',
      'colina',
    ]);
    world.script!.result = 'victoria';
    expect(endDetail(world, rules, CATALOG, 'victoria')).toBe('Has cumplido la misión.');
    world.script!.result = 'derrota';
    expect(endDetail(world, rules, CATALOG, 'derrota')).toBe('Has perdido la misión.');
  });
});
