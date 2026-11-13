import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { type MapFile, mapToWorldOptions, parseMap } from '../data/map-format';
import { SIM_TICKS_PER_SECOND } from '../sim/constants';
import { createWorld, step } from '../sim/world';
import { blankMap } from './map-doc';
import { applyTemplate, MISSION_TEMPLATES, type TemplateId } from './mission-templates';
import { campaignMission } from './prefabs';

const rules = rulesFrom(CATALOG);

function apply(doc: MapFile, id: TemplateId): { doc: MapFile; summary: string } {
  const result = applyTemplate(doc, id);
  if ('problem' in result) throw new Error(result.problem);
  return result;
}

const region = (doc: MapFile, id: string) => doc.regions.find((r) => r.id === id)!;

describe('plantillas de misión', () => {
  it.each(MISSION_TEMPLATES.map((t) => t.id))(
    '%s: deja un mapa válido, en una misión de campaña y en uno en blanco',
    (id) => {
      for (const doc of [
        campaignMission('Prueba', 64),
        blankMap({ name: 'Vacío', width: 48, height: 48, terrain: 'h', level: 1 }),
      ]) {
        const result = apply(doc, id);
        expect(() => parseMap(result.doc)).not.toThrow();
        expect(result.doc.objectives.length).toBeGreaterThan(0);
        expect(result.doc.triggers.length).toBeGreaterThan(0);
        // Las regiones caben en el mapa.
        for (const r of result.doc.regions) {
          expect(r.x + r.width).toBeLessThanOrEqual(result.doc.width);
          expect(r.y + r.height).toBeLessThanOrEqual(result.doc.height);
        }
      }
    },
  );

  it('dos veces, sin que se pisen los nombres; los objetivos son los de la última', () => {
    const once = apply(campaignMission('Prueba', 64), 'oleadas').doc;
    const twice = apply(once, 'oleadas');
    expect(twice.doc.regions.map((r) => r.id)).toEqual(['base', 'entrada', 'base-2', 'entrada-2']);
    expect(Object.keys(twice.doc.variables)).toEqual(['oleada', 'oleada-2']);
    expect(twice.doc.triggers).toHaveLength(4);
    expect(twice.doc.objectives).toHaveLength(1);
    expect(twice.summary).toBe('Defensa por oleadas: 2 regiones, 1 objetivo, 2 triggers.');
    expect(() => parseMap(twice.doc)).not.toThrow();
  });

  it('sustituye los objetivos y la derrota; añade un enemigo o un aliado si no los hay', () => {
    const mission = campaignMission('Prueba', 64);
    expect(mission.objectives.map((o) => o.type)).toEqual(['conquer']);
    const timed = apply(mission, 'contrarreloj').doc;
    expect(timed.objectives.map((o) => o.type)).toEqual(['destroy']);
    expect(timed.defeat).toEqual([
      { type: 'timeLimit', minutes: 20 },
      { type: 'lose', kind: 'centro-urbano' },
    ]);
    const alone = blankMap({ name: 'Solo', width: 32, height: 32, terrain: 'h', level: 1 });
    const betrayal = apply({ ...alone, players: alone.players.slice(0, 1) }, 'traicion').doc;
    expect(betrayal.players.map((p) => [p.name, p.side, p.ai])).toEqual([
      ['Jugador', 1, null],
      ['Enemigo', 2, 'normal'],
      ['Aliado', 1, 'normal'],
    ]);
    const change = betrayal.triggers[0]!.actions.find((a) => a.type === 'changeOwner');
    expect(change).toMatchObject({ player: 3, to: 2, buildings: true });
  });

  it('escolta y huida: tu héroe, que no puede morir, puesto sin pisar nada', () => {
    const doc = apply(campaignMission('Prueba', 64), 'escolta').doc;
    const hero = doc.units.find((u) => u.owner === 1 && CATALOG.units[u.kind]?.hero);
    expect(hero?.kind).toBe('durotan');
    expect(doc.defeat).toEqual([{ type: 'lose', kind: 'durotan' }]);
    expect(doc.objectives[0]).toMatchObject({ type: 'reach', region: 'destino', kind: 'durotan' });
    // Con un héroe ya puesto, no pone otro.
    const again = apply(doc, 'huida').doc;
    expect(again.units.filter((u) => CATALOG.units[u.kind]?.hero)).toHaveLength(1);
  });

  it('sin jugadores no se puede', () => {
    const doc = blankMap({ name: 'Nadie', width: 16, height: 16, terrain: 'h', level: 1 });
    expect(applyTemplate({ ...doc, players: [] }, 'oleadas')).toEqual({
      problem: 'El mapa no tiene jugadores.',
    });
  });
});

describe('plantillas de misión en la partida', () => {
  it('oleadas: al minuto y medio salen en la Entrada y van a por tu Base', () => {
    const doc = parseMap(apply(campaignMission('Prueba', 64), 'oleadas').doc);
    const world = createWorld(mapToWorldOptions(doc, 1), rules);
    const entrance = region(doc, 'entrada');
    const before = world.units.filter((u) => u.owner === 2).length;
    for (let t = 0; t < 91 * SIM_TICKS_PER_SECOND; t++) step(world, rules);
    expect(world.units.filter((u) => u.owner === 2).length).toBeGreaterThanOrEqual(before + 4);
    expect(world.script!.variables.oleada).toBe(1);
    expect(entrance.width).toBe(4);
  });

  it('rescate: al llegar a la Prisión, los prisioneros son tuyos y aparece el objetivo', () => {
    const doc = parseMap(apply(campaignMission('Prueba', 64), 'rescate').doc);
    const world = createWorld(mapToWorldOptions(doc, 1), rules);
    const prison = region(doc, 'prision');
    const mine = () => world.units.filter((u) => u.owner === 1).length;
    const before = mine();
    const scout = world.units.find((u) => u.owner === 1)!;
    const target = { x: prison.x + prison.width / 2, y: prison.y + prison.height / 2 };
    step(world, rules, [{ type: 'move', player: 1, units: [scout.id], ...target }]);
    for (let t = 0; t < 60 * SIM_TICKS_PER_SECOND && mine() === before; t++) step(world, rules);
    expect(mine()).toBe(before + 6);
    expect(world.mission!.objectives.find((o) => o.id === 'fortaleza')!.hidden).toBe(false);
  });
});
