import { describe, expect, it } from 'vitest';
import { buildCatalog, CATALOG } from '../data/catalog';
import { createWorld, type World } from '../sim/world';
import { flatMap } from '../sim/terrain';
import { rulesFrom } from '../data/catalog';
import { hudModel } from './hud-model';

const rules = rulesFrom(CATALOG);

function world(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(10, 10),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [
        { owner: 1, kind: 'soldado', x: 1.5, y: 1.5 },
        { owner: 1, kind: 'soldado', x: 2.5, y: 1.5 },
        { owner: 1, kind: 'soldado', x: 3.5, y: 1.5 },
        { owner: 2, kind: 'soldado', x: 8.5, y: 8.5 },
      ],
      fog: false,
    },
    rules,
  );
}

const onlyStop = (id: string): boolean => id === 'parar';

describe('modelo del HUD', () => {
  it('muestra los recursos del jugador y su población ocupada y máxima', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [], onlyStop);
    expect(model.resources.map((r) => [r.name, r.amount])).toEqual([
      ['Oro', 100],
      ['Madera', 200],
      ['Comida', 200],
    ]);
    expect(model.population).toEqual({ used: 3, cap: 10 });
  });

  it('sin selección no hay panel ni órdenes', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [], onlyStop);
    expect(model.selection).toEqual({ type: 'none' });
    expect(model.commands).toHaveLength(12);
    expect(model.commands.every((c) => c === null)).toBe(true);
  });

  it('una unidad: nombre y características con coma decimal', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [1], onlyStop);
    expect(model.selection).toMatchObject({
      type: 'single',
      id: 1,
      name: 'Soldado',
      stats: [
        { label: 'Velocidad', value: '1,2' },
        { label: 'Visión', value: '5' },
      ],
    });
  });

  it('varias unidades: un grupo por tipo con su número', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [1, 2, 3], onlyStop);
    expect(model.selection).toEqual({
      type: 'group',
      total: 3,
      groups: [{ kind: 'soldado', name: 'Soldado', owner: 1, count: 3 }],
    });
  });

  it('cada orden va en el hueco de su tecla y sale desactivada si aún no funciona', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [1, 2], onlyStop);
    const keys = model.commands.map((c) => c?.key ?? '·').join('');
    expect(keys).toBe('····AS······');
    expect(model.commands[4]).toMatchObject({ id: 'atacar-mover', enabled: false });
    expect(model.commands[5]).toMatchObject({ id: 'parar', name: 'Parar', enabled: true });
  });

  it('con tipos distintos junta sus órdenes', () => {
    const units = [
      {
        id: 'a',
        name: 'A',
        domain: 'land',
        speed: 1,
        sight: 1,
        radius: 0.3,
        sprite: 'a',
        commands: ['x'],
      },
      {
        id: 'b',
        name: 'B',
        domain: 'land',
        speed: 1,
        sight: 1,
        radius: 0.3,
        sprite: 'b',
        commands: ['y'],
      },
    ];
    const commands = [
      { id: 'x', name: 'X', key: 'Q' },
      { id: 'y', name: 'Y', key: 'V' },
    ];
    const catalog = buildCatalog(units, undefined, commands);
    const w = createWorld(
      {
        seed: 1,
        map: flatMap(5, 5),
        players: [{ id: 1, name: 'J', team: 'azul' }],
        units: [
          { owner: 1, kind: 'b', x: 1.5, y: 1.5 },
          { owner: 1, kind: 'a', x: 2.5, y: 1.5 },
        ],
        fog: false,
      },
      rulesFrom(catalog),
    );
    const model = hudModel(w, catalog, rulesFrom(catalog), 1, [1, 2], () => true);
    expect(model.commands[0]?.id).toBe('x');
    expect(model.commands[11]?.id).toBe('y');
    expect(model.selection).toMatchObject({ groups: [{ kind: 'a' }, { kind: 'b' }] });
  });
});
