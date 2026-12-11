import { describe, expect, it } from 'vitest';

import { CATALOG, rulesFrom } from '../catalog';
import { parseCampaign } from '../campaign-format';
import { mapToWorldOptions, parseMap } from '../map-format';
import { CAMPAIGNS } from '.';
import { fillAudioNames, lineNumberIn, suggestedAudio } from '../../editor/dialog-doc';
import { navGrid, zoneAt } from '../../sim/nav';
import { SIM_TICKS_PER_SECOND } from '../../sim/constants';
import { missionResult } from '../../sim/outcome';
import { inRegion } from '../../sim/triggers';
import { createWorld, spawnUnit, step, type World } from '../../sim/world';

const rules = rulesFrom(CATALOG);
const durotan = CAMPAIGNS.durotan!;

const run = (world: World, seconds: number) => {
  for (let t = 0; t < seconds * SIM_TICKS_PER_SECOND; t++) step(world, rules);
};

describe('campaña de Durotan', () => {
  it('el prólogo va en orden: la granja y luego la aldea tomada', () => {
    const { campaign } = parseCampaign(durotan.campaign, durotan.maps);
    expect(campaign.nodes.map((n) => [n.type, n.map])).toEqual([
      ['mision', 'lecciones-en-la-granja'],
      ['mision', 'la-aldea-tomada'],
    ]);
  });

  it('cada línea trae su nombre de voz fijo, el que sugiere el editor (lo grabado sigue enganchado)', () => {
    const names = new Set<string>();
    for (const [id, raw] of Object.entries(durotan.maps)) {
      const map = parseMap(raw);
      // Los que ya tienen nombre lo conservan: si están todos, no cambia nada.
      expect(fillAudioNames(map), id).toEqual(map);
      for (const d of map.dialogs) {
        d.lines.forEach((line, k) => {
          expect(line.audio, `${id} ${d.id} ${k}`).toBe(suggestedAudio(map, d.id, k));
          names.add(line.audio!);
        });
      }
      for (const c of map.cinematics) {
        c.events.forEach((e, k) => {
          if (e.type !== 'line') return;
          expect(e.audio, `${id} ${c.id} ${k}`).toBe(suggestedAudio(map, c.id, lineNumberIn(c, k)));
          names.add(e.audio!);
        });
      }
    }
    // Ninguna se pisa con otra.
    const lines = Object.values(durotan.maps)
      .map((raw) => parseMap(raw))
      .reduce(
        (n, m) =>
          n +
          m.dialogs.reduce((a, d) => a + d.lines.length, 0) +
          m.cinematics.reduce((a, c) => a + c.events.filter((e) => e.type === 'line').length, 0),
        0,
      );
    expect(names.size).toBe(lines);
  });

  describe('Lecciones en la granja (M01, misión P1)', () => {
    const map = parseMap(durotan.maps['lecciones-en-la-granja']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const gonzard = (world: World) => world.players.find((p) => p.id === 1)!;

    it('64 x 64: el Carterista y sus lanceros contra un campamento de espías sin IA', () => {
      expect([map.width, map.height]).toEqual([64, 64]);
      expect(map.players.map((p) => [p.race, p.ai])).toEqual([
        ['sergones', null],
        ['querberos', null],
      ]);
      const mine = map.units.filter((u) => u.owner === 1);
      expect(mine.filter((u) => u.kind === 'carterista')).toHaveLength(1);
      expect(mine.filter((u) => u.kind === 'lancero')).toHaveLength(3);
      expect(map.buildings.filter((b) => b.owner === 2).map((b) => b.kind)).toContain('cuartel');
      // Solo se ve el primer objetivo: los demás los van enseñando los triggers.
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['granja']);
    });

    it('el río solo se cruza por el vado', () => {
      const zones = (terrain: string[]) => {
        const world = createWorld(mapToWorldOptions({ ...map, terrain }, 1), rules);
        const grid = navGrid(world, rules, 'land');
        const base = world.buildings.find((b) => b.owner === 1 && b.kind === 'centro-urbano')!;
        const camp = world.buildings.find((b) => b.owner === 2 && b.kind === 'cuartel')!;
        return [zoneAt(grid, base.x - 1, base.y - 1), zoneAt(grid, camp.x - 1, camp.y - 1)];
      };
      const [base, camp] = zones(map.terrain);
      expect(base).toBeGreaterThan(0);
      expect(camp).toBe(base);
      // Sin el vado (todo agua profunda), las dos orillas quedan separadas.
      const vado = region('vado');
      const flooded = map.terrain.map((row, y) =>
        [...row].map((c, x) => (inRegion(vado, x + 0.5, y + 0.5) && c === 's' ? 'p' : c)).join(''),
      );
      const [baseDry, campDry] = zones(flooded);
      expect(baseDry).toBeGreaterThan(0);
      expect(campDry).not.toBe(baseDry);
    });

    it('cada paso enseña el siguiente sin ganar antes de tiempo, y al final se escapa el espía', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 2);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada']);
      expect(world.script!.said.map((s) => s.dialog)).toEqual(['mover']);

      // 1. A la granja.
      const hero = world.units.find((u) => u.kind === 'carterista')!;
      hero.x = hero.px = 13.5;
      hero.y = hero.py = 48.5;
      run(world, 2);
      expect(objective(world, 'madera').hidden).toBe(false);
      expect(objective(world, 'comida').hidden).toBe(false);
      expect(world.script!.said.map((s) => s.dialog)).toContain('recoger');
      expect(missionResult(world, rules)).toBeNull();

      // 2. Madera y comida, aunque no se tengan las dos a la vez.
      gonzard(world).resources.madera = 120;
      run(world, 2);
      expect(objective(world, 'casa').hidden).toBe(true);
      gonzard(world).resources.madera = 0;
      gonzard(world).resources.comida = 100;
      run(world, 2);
      expect(objective(world, 'casa').hidden).toBe(false);
      expect(objective(world, 'cuartel').hidden).toBe(false);
      expect(missionResult(world, rules)).toBeNull();

      // 3. El cuartel enseña los soldados.
      gonzard(world).resources.madera = 500;
      world.buildings.push(
        ...['casa', 'cuartel'].map((kind, i) => ({
          ...world.buildings.find((b) => b.owner === 1)!,
          id: world.nextId++,
          kind,
          x: 20 + i * 4,
          y: 40,
          queue: [],
          built: true,
        })),
      );
      run(world, 2);
      expect(objective(world, 'soldados').hidden).toBe(false);
      expect(missionResult(world, rules)).toBeNull();

      // 4. Con cinco soldados salen los espías, y aún no se ha ganado.
      for (let i = 0; i < 5; i++) {
        spawnUnit(world, rules, { kind: 'soldado', owner: 1, x: 20.5 + i, y: 46.5 });
      }
      run(world, 2);
      expect(objective(world, 'espias').hidden).toBe(false);
      expect(world.script!.said.map((s) => s.dialog)).toEqual([
        'mover',
        'recoger',
        'construir',
        'entrenar',
        'atacar',
      ]);
      expect(missionResult(world, rules)).toBeNull();

      // 5. Sin espías, victoria y la cinemática del final.
      world.units = world.units.filter((u) => u.owner !== 2);
      world.buildings = world.buildings.filter((b) => b.owner !== 2);
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'final']);
    });

    it('si cae el Carterista, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'carterista');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'carterista' });
    });
  });

  describe('La aldea tomada (M02, misión P2)', () => {
    const map = parseMap(durotan.maps['la-aldea-tomada']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const count = (world: World, owner: number, kind: string | null, where?: string) =>
      world.units.filter(
        (u) =>
          u.owner === owner &&
          (kind === null || u.kind === kind) &&
          (where === undefined || inRegion(region(where), u.x, u.y)),
      ).length;

    it('80 x 80: el Carterista contra los Querberos (IA fácil), encerrados en su empalizada', () => {
      expect([map.width, map.height]).toEqual([80, 80]);
      expect(map.players.map((p) => [p.race, p.ai])).toEqual([
        ['sergones', null],
        ['querberos', 'facil'],
      ]);
      expect(map.units.filter((u) => u.owner === 1 && u.kind === 'carterista')).toHaveLength(1);
      const walls = map.buildings.filter((b) => b.owner === 2 && b.kind === 'muralla');
      const gates = map.buildings.filter((b) => b.owner === 2 && b.kind === 'puerta');
      expect(walls.length).toBeGreaterThan(70);
      // Dos por cada camino (oeste, sur y el del norte) y la de la cárcel.
      expect(gates).toHaveLength(7);
      // La cárcel, dentro de la empalizada.
      const xs = walls.map((w) => w.x);
      const ys = walls.map((w) => w.y);
      const carcel = region('carcel');
      expect(carcel.x).toBeGreaterThan(Math.min(...xs));
      expect(carcel.x + carcel.width).toBeLessThan(Math.max(...xs));
      expect(carcel.y).toBeGreaterThan(Math.min(...ys));
      expect(carcel.y + carcel.height).toBeLessThan(Math.max(...ys));
    });

    it('al llegar el Carterista a la cárcel salen los vecinos y el objetivo; después, el contraataque', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      // Sin guardias en la cárcel (como si hubieran caído), y el Carterista dentro.
      world.units = world.units.filter(
        (u) => !(u.owner === 2 && inRegion(region('carcel'), u.x, u.y)),
      );
      expect(count(world, 2, null, 'carcel')).toBe(0);
      const hero = world.units.find((u) => u.kind === 'carterista')!;
      const villagers = count(world, 1, 'aldeano');
      const enemies = count(world, 2, null);
      hero.x = hero.px = 35;
      hero.y = hero.py = 42;
      run(world, 1);
      expect(count(world, 1, 'aldeano')).toBe(villagers + 8);
      expect(world.mission!.done).toContain('carcel');
      expect(world.mission!.objectives.find((o) => o.id === 'centro-querbero')!.hidden).toBe(false);
      expect(world.script!.said.map((s) => s.dialog)).toContain('liberados');
      // El contraataque llega como mucho 20 s después: 8 Querberos más y su cinemática.
      run(world, 21);
      expect(count(world, 2, null)).toBeGreaterThanOrEqual(enemies + 8 - 2);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'contraataque']);
    });
  });
});
