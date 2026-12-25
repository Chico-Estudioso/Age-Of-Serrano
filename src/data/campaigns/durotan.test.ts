import { describe, expect, it } from 'vitest';

import { CATALOG, rulesFrom } from '../catalog';
import { parseCampaign } from '../campaign-format';
import { mapToWorldOptions, parseMap } from '../map-format';
import { PUBLISHED } from '../published';
import { CAMPAIGNS } from '.';
import { fillAudioNames } from '../../editor/dialog-doc';
import { sharedVoice } from '../../editor/publish';
import { removeDestroyed } from '../../sim/combat';
import { navGrid, zoneAt } from '../../sim/nav';
import { SIM_TICKS_PER_SECOND } from '../../sim/constants';
import { missionResult } from '../../sim/outcome';
import { trainable } from '../../sim/production';
import { standIns } from '../../game/cinematic';
import { placeBuilding } from '../../sim/structures';
import { reachedAge } from '../../sim/techs';
import { inRegion } from '../../sim/triggers';
import { createWorld, spawnUnit, step, type Unit, type World } from '../../sim/world';

const rules = rulesFrom(CATALOG);
const durotan = CAMPAIGNS.durotan!;

const run = (world: World, seconds: number) => {
  for (let t = 0; t < seconds * SIM_TICKS_PER_SECOND; t++) step(world, rules);
};

/**
 * Las pruebas de diseño de una misión: que siga siendo como se pensó. Llevan su
 * mapa en el título (`[durotan/<mapa>]`). Si el autor la cambia desde el panel y
 * ya no es así, el robot que publica la apunta en `published.json` (`review`) y
 * no se pasan hasta ponerlas al día con la misión nueva (docs/PUBLICAR.md). Lo
 * que tiene que cumplir cualquier campaña está en `campaigns.test.ts`.
 */
function mission(map: string, name: string, tests: () => void) {
  const id = `durotan/${map}`;
  if (PUBLISHED.review.includes(id)) {
    describe(`${name} [${id}]`, () => {
      it.todo('poner al día sus pruebas: la misión ha cambiado desde el panel');
    });
    return;
  }
  describe(`${name} [${id}]`, () => {
    try {
      tests();
    } catch (error) {
      // Sus datos ya no están donde estaban: que falle ella, no todo el archivo.
      it('tiene lo que miran sus pruebas', () => {
        throw error;
      });
    }
  });
}

describe('campaña de Durotan', () => {
  mission('campana', 'El guion', () => {
    it('va en orden: el prólogo (la granja y la aldea tomada), el puente, las aguas hirvientes, la aldea de ceniza, el lanzallamas, los miradores, la mina aislada, las minas de Surtur, la emboscada del Yacimiento, la linde del Khan, los tótems de RolCa, los claros de la manada, la guarida de Elma, el río de Ledal, el festín de RolCa, las Fauces del Lobo, la escena de los hijos de Durotan, la tierra extraña, los escudos, los teletransportadores, la colonia, el observatorio y la costa del oeste', () => {
      const { campaign } = parseCampaign(durotan.campaign, durotan.maps);
      expect(campaign.nodes.map((n) => [n.type, n.map])).toEqual([
        ['mision', 'lecciones-en-la-granja'],
        ['mision', 'la-aldea-tomada'],
        ['mision', 'el-puente-del-cachorrillo'],
        ['mision', 'aguas-hirvientes'],
        ['mision', 'la-aldea-de-ceniza'],
        ['mision', 'el-gran-lanzallamas'],
        ['mision', 'los-miradores-del-volcan'],
        ['mision', 'la-mina-aislada'],
        ['mision', 'las-minas-de-surtur'],
        ['mision', 'emboscada-en-el-yacimiento'],
        ['mision', 'la-linde-del-khan'],
        ['mision', 'los-totems-de-rolca'],
        ['mision', 'los-claros-de-la-manada'],
        ['mision', 'la-guarida-de-elma'],
        ['mision', 'el-rio-de-ledal'],
        ['mision', 'el-festin-de-rolca'],
        ['mision', 'las-fauces-del-lobo'],
        ['escena', 'los-hijos-de-durotan'],
        ['mision', 'tierra-extrana'],
        ['mision', 'los-escudos'],
        ['mision', 'los-teletransportadores'],
        ['mision', 'la-colonia'],
        ['mision', 'el-observatorio'],
        ['mision', 'la-costa-del-oeste'],
        ['mision', 'la-costa-del-este'],
        ['mision', 'los-campos-tomados'],
        ['mision', 'el-paso-de-las-torres'],
        ['mision', 'el-encargo'],
        ['mision', 'demasiado-facil'],
        ['mision', 'el-campamento-base'],
        ['mision', 'el-asedio-de-gonzard'],
        ['mision', 'desde-el-sur'],
        ['mision', 'la-manada-unida'],
        ['mision', 'la-capital'],
      ]);
      // Al ganar las minas de Surtur nace la aldea de Durotan: la campaña pasa por ella.
      expect(
        campaign.nodes.filter((n) => n.type === 'mision' && n.aldea).map((n) => n.map),
      ).toEqual(['las-minas-de-surtur']);
    });
  });

  it('cada línea trae su nombre de voz fijo, y ninguno es de dos frases (lo grabado sigue enganchado)', () => {
    // No tiene por qué ser el de su número: al meter una línea en medio, las demás conservan el suyo.
    const maps = Object.values(durotan.maps).map((raw) => parseMap(raw));
    for (const map of maps) expect(fillAudioNames(map), map.name).toEqual(map);
    expect(sharedVoice(maps)).toBeNull();
  });

  mission('lecciones-en-la-granja', 'Lecciones en la granja (M01, misión P1)', () => {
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

  mission('la-aldea-tomada', 'La aldea tomada (M02, misión P2)', () => {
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
  mission('el-puente-del-cachorrillo', 'El Puente del Cachorrillo (M03, acto 1, misión 1)', () => {
    const map = parseMap(durotan.maps['el-puente-del-cachorrillo']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const count = (world: World, owner: number, kind: string | null, where?: string) =>
      world.units.filter(
        (u) =>
          u.owner === owner &&
          (kind === null || u.kind === kind) &&
          (where === undefined || inRegion(region(where), u.x, u.y)),
      ).length;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const bridgeTiles = (terrain: readonly string[]) => {
      const r = region('puente');
      let n = 0;
      for (let y = r.y; y < r.y + r.height; y++) {
        for (let x = r.x; x < r.x + r.width; x++) if (terrain[y]![x] === 'b') n++;
      }
      return n;
    };

    it('96 x 64: Durotan en la boca del puente, la ciudadela al fondo y los Querberos al norte, sin IA', () => {
      expect([map.width, map.height]).toEqual([96, 64]);
      expect(map.players.map((p) => [p.race, p.ai])).toEqual([
        ['sergones', null],
        ['querberos', null],
      ]);
      const durotanUnit = map.units.filter((u) => u.kind === 'durotan');
      expect(durotanUnit).toHaveLength(1);
      expect(inRegion(region('cabeza-de-puente'), durotanUnit[0]!.x, durotanUnit[0]!.y)).toBe(true);
      // La ciudadela, amurallada y con su centro urbano dentro.
      const walls = map.buildings.filter((b) => b.owner === 1 && b.kind === 'muralla');
      expect(walls.length).toBeGreaterThan(60);
      const centro = map.buildings.find((b) => b.owner === 1 && b.kind === 'centro-urbano')!;
      expect(inRegion(region('ciudadela'), centro.x, centro.y)).toBe(true);
      // Se ven aguantar y la torre (secundaria): la huida y la ciudadela las enseña el giro.
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual([
        'aguantar',
        'torre',
      ]);
      expect(map.objectives.filter((o) => o.optional).map((o) => o.id)).toEqual(['torre']);
      expect(bridgeTiles(map.terrain)).toBeGreaterThan(20);
    });

    it('el barranco solo se cruza por el puente', () => {
      const zones = (terrain: string[]) => {
        const world = createWorld(mapToWorldOptions({ ...map, terrain }, 1), rules);
        const grid = navGrid(world, rules, 'land');
        const durotanUnit = world.units.find((u) => u.kind === 'durotan')!;
        const camp = world.buildings.find((b) => b.owner === 2 && b.kind === 'cuartel')!;
        return [
          zoneAt(grid, Math.floor(durotanUnit.x), Math.floor(durotanUnit.y)),
          zoneAt(grid, camp.x - 1, camp.y - 1),
        ];
      };
      const [south, north] = zones(map.terrain);
      expect(south).toBeGreaterThan(0);
      expect(north).toBe(south);
      // Sin el puente (agua profunda), las dos orillas quedan separadas.
      const [southDry, northDry] = zones(map.terrain.map((row) => row.replaceAll('b', 'p')));
      expect(southDry).toBeGreaterThan(0);
      expect(northDry).not.toBe(southDry);
    });

    it('las oleadas salen del norte y la gente del puente se va a la ciudadela', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const enemies = count(world, 2, null);
      run(world, 3);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada']);
      expect(world.script!.said.map((s) => s.dialog)).toEqual(['objetivos']);
      expect(count(world, 1, 'aldeano', 'aldea-cerca')).toBe(3);
      run(world, 43);
      // A los 45 s, tres acólitos y un sangriento; la gente del puente ya ha salido.
      expect(count(world, 2, null)).toBe(enemies + 4);
      expect(count(world, 1, 'aldeano', 'aldea-cerca')).toBe(0);
      expect(world.script!.said.map((s) => s.dialog)).toEqual([
        'objetivos',
        'torre',
        'evacua-cerca',
      ]);
    });

    it('a Durotan le da para la torre de la boca del puente: dos canteros, la edad y lo que cuesta', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      expect(count(world, 1, 'aldeano', 'cabeza-de-puente')).toBe(2);
      const torre = rules.buildings!['torre']!;
      expect(reachedAge(world, rules, 1, torre.age)).toBe(true);
      const player = world.players.find((p) => p.id === 1)!;
      for (const [resource, amount] of Object.entries(torre.cost ?? {})) {
        expect(player.resources[resource], resource).toBeGreaterThanOrEqual(amount);
      }
    });

    it('cada dos minutos llegan refuerzos de la ciudadela a la boca del puente', () => {
      const quiet = { ...map, triggers: map.triggers.filter((t) => t.id !== 'oleada') };
      const world = createWorld(mapToWorldOptions(quiet, 1), rules);
      const soldiers = count(world, 1, 'soldado');
      const archers = count(world, 1, 'arquero');
      run(world, 122);
      expect(count(world, 1, 'soldado')).toBe(soldiers + 2);
      expect(count(world, 1, 'arquero')).toBe(archers + 1);
      expect(world.script!.said.map((s) => s.dialog)).toContain('ayuda');
      run(world, 20);
      expect(count(world, 1, null, 'cabeza-de-puente')).toBeGreaterThanOrEqual(
        soldiers + archers + 3,
      );
    });

    /** Sin las oleadas del puente, para mirar solo el giro y la ciudadela. */
    const bridgeWaves = [
      'oleada',
      'endurecer',
      'oleada-dura',
      'carga',
      'ayuda',
      'ariete',
      'guardia',
      'ultima-carga',
    ];
    const withoutTriggers = (ids: string[]) => ({
      ...map,
      triggers: map.triggers.filter((t) => !ids.includes(t.id)),
    });
    const intoCitadel = (world: World) => {
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      hero.x = hero.px = 48.5;
      hero.y = hero.py = 52.5;
    };

    it('a las 8:00 cruza un ariete con escolta y, a los 10 s, llega la guardia de la ciudadela', () => {
      const world = createWorld(
        mapToWorldOptions(
          withoutTriggers(bridgeWaves.filter((id) => id !== 'ariete' && id !== 'guardia')),
          1,
        ),
        rules,
      );
      run(world, 479);
      const before = {
        soldado: count(world, 1, 'soldado'),
        lancero: count(world, 1, 'lancero'),
        arquero: count(world, 1, 'arquero'),
      };
      run(world, 1.5);
      expect(count(world, 2, 'ariete', 'refuerzos')).toBe(1);
      expect(count(world, 2, 'acolito-despertado', 'refuerzos')).toBe(2);
      expect(world.script!.said.map((s) => s.dialog)).toContain('ariete');
      run(world, 10);
      expect(count(world, 1, 'soldado')).toBe(before.soldado + 3);
      expect(count(world, 1, 'lancero')).toBe(before.lancero + 2);
      expect(count(world, 1, 'arquero')).toBe(before.arquero + 2);
      expect(world.script!.said.map((s) => s.dialog)).toContain('guardia');
    });

    it('a las 11:50 salen las puertas malditas, cae el puente y salen la huida y la ciudadela sin ganar antes de tiempo', () => {
      const world = createWorld(mapToWorldOptions(withoutTriggers(bridgeWaves), 1), rules);
      run(world, 710.5);
      const gates = world.buildings.filter((b) => b.kind === 'puertas-malditas');
      expect(gates).toHaveLength(1);
      expect(gates[0]!.owner).toBe(2);
      expect(inRegion(region('puertas'), gates[0]!.x, gates[0]!.y)).toBe(true);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'giro']);
      // El puente sigue en pie mientras dura la cinemática...
      expect(bridgeTiles(world.map.terrain)).toBeGreaterThan(0);
      expect(objective(world, 'huida').hidden).toBe(true);
      expect(objective(world, 'ciudadela').hidden).toBe(true);

      // ...y cae justo después; salen la huida y la ciudadela antes de cumplirse los 12 minutos.
      run(world, 1);
      expect(bridgeTiles(world.map.terrain)).toBe(0);
      expect(objective(world, 'huida').hidden).toBe(false);
      expect(objective(world, 'ciudadela').hidden).toBe(false);
      expect(world.script!.said.map((s) => s.dialog)).toContain('huida');
      expect(missionResult(world, rules)).toBeNull();

      // A los 12 minutos se ha aguantado, pero sin la huida no se gana; suben por el barranco.
      const enemies = count(world, 2, null);
      run(world, 10);
      expect(world.mission!.done).toContain('aguantar');
      expect(missionResult(world, rules)).toBeNull();
      expect(count(world, 2, null)).toBeGreaterThan(enemies);
      expect(count(world, 2, null, 'barranco-oeste')).toBeGreaterThan(0);
      expect(count(world, 2, null, 'barranco-este')).toBeGreaterThan(0);

      // Con Durotan en la ciudadela se cumple la huida, pero aún queda aguantar el asalto.
      world.units = world.units.filter((u) => u.owner !== 2);
      intoCitadel(world);
      run(world, 1);
      expect(world.mission!.done).toContain('huida');
      expect(missionResult(world, rules)).toBeNull();
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'giro']);
    });

    it('en la ciudadela, el asalto llega por los dos lados, con un ariete contra la puerta, y a los 3 minutos se retiran y se gana', () => {
      const world = createWorld(mapToWorldOptions(withoutTriggers(bridgeWaves), 1), rules);
      run(world, 712);
      world.units = world.units.filter((u) => u.owner !== 2);
      intoCitadel(world);
      // El reloj cuenta cada 10 s con Durotan dentro: a las 12:00 empieza el asalto.
      run(world, 8.5);
      expect(world.script!.variables['asedio']).toBe(1);
      const said = () => world.script!.said.map((s) => s.dialog);
      expect(said()).toContain('asedio');
      // Ya no suben a cortar el camino (los de ese mismo segundo se quitan)...
      world.units = world.units.filter((u) => u.owner !== 2);
      run(world, 24);
      expect(count(world, 2, null)).toBe(0);
      // ...sino a asaltar la ciudadela, cada 30 s, por el oeste y por el este.
      run(world, 6);
      expect(count(world, 2, 'acolito-despertado', 'barranco-oeste')).toBe(3);
      expect(count(world, 2, 'blodpum', 'barranco-oeste')).toBe(1);
      expect(count(world, 2, 'acolito-despertado', 'barranco-este')).toBe(3);
      expect(count(world, 2, 'sangriento', 'barranco-este')).toBe(1);
      expect(count(world, 2, 'ariete')).toBe(0);

      // Para mirar solo el reloj, los asaltantes se van quitando.
      const hold = (seconds: number) => {
        for (let k = 0; k < seconds; k++) {
          run(world, 1);
          if (count(world, 2, 'ariete') > 0) rams++;
          world.units = world.units.filter((u) => u.owner !== 2);
        }
      };
      let rams = 0;
      hold(20);
      // A los 6 pasos (1 minuto), el ariete con su escolta.
      expect(world.script!.variables['asedio']).toBe(6);
      expect(rams).toBeGreaterThan(0);
      expect(said()).toContain('ariete-puerta');
      expect(said()).not.toContain('un-minuto');
      hold(60);
      expect(said()).toContain('un-minuto');
      expect(missionResult(world, rules)).toBeNull();
      hold(60);
      expect(world.script!.variables['asedio']).toBe(18);
      expect(said()).toContain('retirada');
      // Los objetivos se miran una vez por segundo.
      hold(1);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'giro', 'final']);
      // Y ya no llegan más.
      run(world, 40);
      expect(count(world, 2, null)).toBe(0);
    });

    it('el reloj del asalto solo cuenta con Durotan dentro de la ciudadela', () => {
      const world = createWorld(
        mapToWorldOptions(withoutTriggers([...bridgeWaves, 'cerco']), 1),
        rules,
      );
      run(world, 760);
      expect(world.script!.variables['asedio']).toBe(0);
      expect(world.script!.said.map((s) => s.dialog)).not.toContain('asedio');
      intoCitadel(world);
      run(world, 10);
      expect(world.script!.variables['asedio']).toBe(1);
    });

    it('si cae el centro urbano de la ciudadela, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.buildings = world.buildings.filter((b) => b.kind !== 'centro-urbano' || b.owner !== 1);
      expect(missionResult(world, rules)).toMatchObject({
        outcome: 'derrota',
        kind: 'centro-urbano',
      });
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission('aguas-hirvientes', 'Aguas hirvientes (M04, acto 1, misión 2)', () => {
    const map = parseMap(durotan.maps['aguas-hirvientes']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const count = (world: World, owner: number, kind: string | null, where?: string) =>
      world.units.filter(
        (u) =>
          u.owner === owner &&
          (kind === null || u.kind === kind) &&
          (where === undefined || inRegion(region(where), u.x, u.y)),
      ).length;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const gonzard = (world: World) => world.players.find((p) => p.id === 1)!;
    const settlement = map.nodes.find(
      (n) => n.kind === 'asentamiento' && inRegion(region('asentamiento'), n.x, n.y),
    )!;
    const start = (...without: string[]) =>
      createWorld(
        mapToWorldOptions(
          { ...map, triggers: map.triggers.filter((t) => !without.includes(t.id)) },
          1,
        ),
        rules,
      );
    /** El centro urbano, ya en pie sobre el asentamiento. */
    const found = (world: World) => {
      gonzard(world).resources = { comida: 0, madera: 300, oro: 200 };
      const workers = world.units.filter((u) => u.owner === 1 && u.kind === 'aldeano');
      step(world, rules, [
        {
          type: 'build',
          player: 1,
          units: workers.map((u) => u.id),
          kind: 'centro-urbano',
          x: settlement.x,
          y: settlement.y,
        },
      ]);
      run(world, 60);
    };

    it('96 x 96: en la playa sin centro urbano, con lo justo para un almacén y una fila de tropa', () => {
      expect([map.width, map.height]).toEqual([96, 96]);
      expect(map.players.map((p) => [p.race, p.ai])).toEqual([
        ['sergones', null],
        ['querberos', null],
      ]);
      expect(map.buildings.filter((b) => b.owner === 1)).toEqual([]);
      const wood = map.players[0]!.resources!['madera']!;
      expect(wood).toBeGreaterThanOrEqual(rules.buildings!['almacen']!.cost!['madera']!);
      expect(wood).toBeLessThan(rules.buildings!['centro-urbano']!.cost!['madera']!);
      expect(map.units.filter((u) => u.owner === 1 && u.kind === 'aldeano')).toHaveLength(7);
      expect(settlement).toBeDefined();
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['centro', 'valle']);
      // En el mapa del hermano hay agua hirviendo: los barcos no llegan a la playa.
      expect(map.terrain.join('')).toContain('v');
    });

    it('por tierra, al campamento solo se entra por el desfiladero', () => {
      const zones = (terrain: string[]) => {
        const world = createWorld(mapToWorldOptions({ ...map, terrain }, 1), rules);
        const grid = navGrid(world, rules, 'land');
        const hero = world.units.find((u) => u.kind === 'durotan')!;
        const camp = world.buildings.find((b) => b.owner === 2 && b.kind === 'cuartel')!;
        return [
          zoneAt(grid, Math.floor(hero.x), Math.floor(hero.y)),
          zoneAt(grid, camp.x - 1, camp.y - 1),
        ];
      };
      const [beach, camp] = zones(map.terrain);
      expect(beach).toBeGreaterThan(0);
      expect(camp).toBe(beach);
      // Con el desfiladero cerrado de lado a lado, no hay otro camino.
      const gorge = region('desfiladero');
      const closed = map.terrain.map((row, y) =>
        [...row]
          .map((c, x) => (x === gorge.x + 3 && y >= gorge.y - 6 && y < gorge.y + 10 ? 'r' : c))
          .join(''),
      );
      const [beachShut, campShut] = zones(closed);
      expect(beachShut).toBeGreaterThan(0);
      expect(campShut).not.toBe(beachShut);
    });

    it('el centro urbano enseña el oro, y el oro arma a los marineros', () => {
      const world = start();
      run(world, 3);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada']);
      expect(objective(world, 'oro').hidden).toBe(true);
      found(world);
      expect(world.mission!.done).toContain('centro');
      expect(objective(world, 'oro').hidden).toBe(false);
      expect(missionResult(world, rules)).toBeNull();
      const troops = count(world, 1, 'soldado') + count(world, 1, 'pistolero');
      gonzard(world).resources['oro'] = 310;
      run(world, 2);
      expect(world.mission!.done).toContain('oro');
      expect(objective(world, 'patrulla').hidden).toBe(false);
      // Los 300 se gastan en armarlos: cinco soldados y cuatro pistoleros.
      expect(gonzard(world).resources['oro']).toBeLessThan(100);
      expect(count(world, 1, 'soldado') + count(world, 1, 'pistolero')).toBe(troops + 9);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('la patrulla sale en el minuto 9; en el 10, sin los marineros armados, se pierde', () => {
      const world = start('exploradores-1', 'exploradores-2');
      world.tick = 9 * 60 * SIM_TICKS_PER_SECOND - 2;
      run(world, 2);
      expect(count(world, 2, null)).toBe(13);
      expect(world.script!.played.map((p) => p.cinematic)).toContain('sale-la-patrulla');
      world.tick = 10 * 60 * SIM_TICKS_PER_SECOND - 2;
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('derrota');
      expect(world.script!.played.map((p) => p.cinematic)).toContain('tarde');
    });

    it('la patrulla llega al campamento y, al caer entera, se gana', () => {
      const world = start('exploradores-1', 'exploradores-2');
      found(world);
      gonzard(world).resources['oro'] = 310;
      run(world, 2);
      // Durotan y los demás, lejos del camino: aquí se mira solo que la patrulla llega.
      world.units = world.units.filter((u) => u.owner !== 1 || u.kind === 'durotan');
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      Object.assign(hero, { x: 2.5, y: 45.5 });
      world.tick = 9 * 60 * SIM_TICKS_PER_SECOND - 2;
      run(world, 80);
      expect(count(world, 2, null, 'asentamiento')).toBeGreaterThan(5);
      expect(missionResult(world, rules)).toBeNull();
      world.units = world.units.filter((u) => u.owner !== 2);
      run(world, 2);
      expect(world.mission!.done).toContain('patrulla');
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      run(world, 1);
      expect(world.script!.played.map((p) => p.cinematic)).toContain('final');
    });

    it('quien se gasta la madera sin hacer el almacén recibe más tablones, una sola vez', () => {
      const world = start('exploradores-1', 'exploradores-2');
      gonzard(world).resources['madera'] = 20;
      run(world, 152);
      expect(gonzard(world).resources['madera']).toBe(120);
      gonzard(world).resources['madera'] = 20;
      run(world, 5);
      expect(gonzard(world).resources['madera']).toBe(20);
    });

    it('el valle verde (secundario) se encuentra a pie, y sus cabras son de la naturaleza', () => {
      const world = start();
      const goats = map.units.filter(
        (u) => u.kind === 'cabra' && inRegion(region('valle'), u.x, u.y),
      );
      expect(goats.length).toBeGreaterThan(3);
      expect(goats.every((g) => g.owner === 0)).toBe(true);
      const valley = region('valle');
      spawnUnit(world, rules, { kind: 'soldado', owner: 1, x: valley.x + 3.5, y: valley.y + 4.5 });
      run(world, 1);
      expect(world.mission!.done).toContain('valle');
      expect(missionResult(world, rules)).toBeNull();
    });
  });

  mission('la-aldea-de-ceniza', 'La aldea de ceniza (M05, acto 1, misión 3)', () => {
    const map = parseMap(durotan.maps['la-aldea-de-ceniza']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const count = (world: World, owner: number, kind: string | null, where?: string) =>
      world.units.filter(
        (u) =>
          u.owner === owner &&
          (kind === null || u.kind === kind) &&
          (where === undefined || inRegion(region(where), u.x, u.y)),
      ).length;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const variable = (world: World, name: string) => world.script!.variables[name];
    const start = (...without: string[]) =>
      createWorld(
        mapToWorldOptions(
          { ...map, triggers: map.triggers.filter((t) => !without.includes(t.id)) },
          1,
        ),
        rules,
      );
    /** La guarnición cae y Durotan está en la plaza. */
    const free = (world: World) => {
      world.units = world.units.filter((u) => u.owner !== 2 || u.x > 74);
      const square = region('plaza');
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      Object.assign(hero, { x: square.x + 0.5, y: square.y + 2.5 });
      run(world, 2);
    };

    it('96 x 96: un campamento en marcha al suroeste y la aldea con su torre y su guarnición', () => {
      expect([map.width, map.height]).toEqual([96, 96]);
      expect(map.players.map((p) => [p.race, p.ai])).toEqual([
        ['sergones', null],
        ['querberos', null],
      ]);
      const mine = map.buildings.filter((b) => b.owner === 1).map((b) => b.kind);
      expect(mine).toContain('centro-urbano');
      expect(mine).toContain('cuartel');
      const world = start();
      expect(count(world, 2, null, 'aldea')).toBe(10);
      const village = world.buildings.filter(
        (b) => b.owner === 2 && inRegion(region('aldea'), b.x + 1, b.y + 1),
      );
      expect(village.map((b) => b.kind)).toContain('torre');
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['aldea', 'valle']);
    });

    it('del campamento se llega a la aldea, a sus minas, al valle escondido y al puesto del capataz', () => {
      const world = start();
      const grid = navGrid(world, rules, 'land');
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      const home = zoneAt(grid, Math.floor(hero.x), Math.floor(hero.y));
      expect(home).toBeGreaterThan(0);
      for (const [name, x, y] of [
        ['la plaza', 56, 36],
        ['la rampa', 56, 43],
        ['la mina', 56, 47],
        ['el valle escondido', 83, 83],
        ['el puesto del capataz', 83, 9],
      ] as const)
        expect(zoneAt(grid, x, y), name).toBe(home);
    });

    it('al caer la guarnición, la aldea y sus mineros pasan a Durotan y toca aguantar', () => {
      const world = start();
      run(world, 2);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada']);
      const villagers = count(world, 1, 'aldeano');
      free(world);
      expect(world.mission!.done).toContain('aldea');
      expect(objective(world, 'capataz').hidden).toBe(false);
      expect(objective(world, 'cuartel').hidden).toBe(false);
      expect(count(world, 1, 'aldeano')).toBe(villagers + 8);
      const village = world.buildings.filter((b) => inRegion(region('aldea'), b.x + 1, b.y + 1));
      expect(village.length).toBeGreaterThan(8);
      expect(village.every((b) => b.owner === 1)).toBe(true);
      expect(world.script!.played.map((p) => p.cinematic)).toContain('liberada');
      expect(missionResult(world, rules)).toBeNull();
    });

    it('vienen tres oleadas y el capataz; sin su cuartel, la segunda no sale', () => {
      for (const burnt of [false, true]) {
        const world = start('siguen', 'bajan-1', 'bajan-2', 'bajan-3');
        free(world);
        if (burnt) {
          world.buildings.find((b) => b.owner === 2 && b.kind === 'cuartel')!.damage = 1e9;
          removeDestroyed(world, rules);
        }
        const guards = count(world, 2, null);
        // La tropa que va saliendo se quita, para contar cada oleada por separado.
        const wave = (seconds: number) => {
          world.script!.variables['reloj'] = seconds - 2;
          run(world, 4);
          const n = count(world, 2, null) - guards;
          world.units = world.units.filter((u) => u.owner !== 2 || u.x > 83);
          return n;
        };
        expect(wave(100)).toBe(9);
        expect(wave(190)).toBe(burnt ? 0 : 12);
        expect(wave(280)).toBe(15);
        world.script!.variables['reloj'] = 286;
        run(world, 4);
        expect(count(world, 2, 'portaplagas')).toBe(1);
        expect(world.mission!.done.includes('cuartel')).toBe(burnt);
      }
    });

    it('al morir el capataz los suyos se van y, unos segundos después, se gana', () => {
      const world = start();
      free(world);
      world.script!.variables['reloj'] = 290;
      run(world, 3);
      const boss = world.units.find((u) => u.owner === 2 && u.kind === 'portaplagas')!;
      boss.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 1);
      expect(variable(world, 'fase')).toBe(2);
      expect(missionResult(world, rules)).toBeNull();
      run(world, 5);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      run(world, 1);
      expect(world.script!.played.map((p) => p.cinematic)).toContain('final');
    });

    it('la aldea cae si se queda 40 segundos sin nadie y con querberos dentro; si vuelve alguien, no', () => {
      const world = start('siguen');
      free(world);
      world.units = world.units.filter(
        (u) => u.owner !== 1 || u.kind === 'durotan' || !inRegion(region('aldea'), u.x, u.y),
      );
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      Object.assign(hero, { x: 15.5, y: 82.5 });
      // La torre de la aldea acabaría sola con uno: aquí ya ha caído.
      world.buildings = world.buildings.filter((b) => b.kind !== 'torre');
      const square = region('plaza');
      spawnUnit(world, rules, {
        kind: 'acolito-despertado',
        owner: 2,
        x: square.x + 1.5,
        y: square.y + 1.5,
      });
      run(world, 15);
      expect(variable(world, 'caida')).toBeGreaterThan(10);
      expect(world.script!.said.map((x) => x.dialog)).toContain('peligro');
      spawnUnit(world, rules, { kind: 'aldeano', owner: 1, x: 70.5, y: 31.5 });
      const guard = world.units.at(-1)!;
      run(world, 2);
      expect(variable(world, 'caida')).toBe(0);
      world.units = world.units.filter((u) => u.id !== guard.id);
      run(world, 42);
      expect(missionResult(world, rules)?.outcome).toBe('derrota');
      run(world, 1);
      expect(world.script!.played.map((p) => p.cinematic)).toContain('cae');
    });
  });

  mission('el-gran-lanzallamas', 'El gran lanzallamas (M06, acto 1, misión 4)', () => {
    const map = parseMap(durotan.maps['el-gran-lanzallamas']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const count = (world: World, owner: number, kind: string | null, where?: string) =>
      world.units.filter(
        (u) =>
          u.owner === owner &&
          (kind === null || u.kind === kind) &&
          (where === undefined || inRegion(region(where), u.x, u.y)),
      ).length;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const gonzard = (world: World) => world.players.find((p) => p.id === 1)!;
    const trees = (world: World) =>
      world.nodes.filter((n) => n.kind === 'arbol-seco' && inRegion(region('bosque'), n.x, n.y))
        .length;
    const sides = (world: World) => {
      const grid = navGrid(world, rules, 'land');
      const base = world.buildings.find((b) => b.owner === 1 && b.kind === 'centro-urbano')!;
      // Delante de la puerta del puesto (dentro, la muralla también cierra).
      const gate = region('salida');
      return [zoneAt(grid, base.x, base.y - 1), zoneAt(grid, gate.x + 2, gate.y + 2)];
    };
    // Sin los asaltos, para mirar solo el lanzallamas.
    const waves = ['asalto', 'endurecer', 'asalto-duro', 'fortalecer', 'asalto-fuerte'];
    const quiet = { ...map, triggers: map.triggers.filter((t) => !waves.includes(t.id)) };

    it('96 x 96: la base delante del bosque, el puesto detrás con dos cuarteles, sin IA', () => {
      expect([map.width, map.height]).toEqual([96, 96]);
      expect(map.players.map((p) => [p.race, p.ai])).toEqual([
        ['sergones', null],
        ['querberos', null],
      ]);
      const hero = map.units.filter((u) => u.kind === 'durotan');
      expect(hero).toHaveLength(1);
      expect(inRegion(region('base'), hero[0]!.x, hero[0]!.y)).toBe(true);
      const barracks = map.buildings.filter((b) => b.owner === 2 && b.kind === 'cuartel');
      expect(barracks).toHaveLength(2);
      for (const b of barracks) expect(inRegion(region('puesto'), b.x, b.y)).toBe(true);
      // El oro abunda: tres minas.
      expect(map.nodes.filter((n) => n.kind === 'mina-oro')).toHaveLength(3);
      // Solo se ve el lanzallamas: el puesto lo enseña el giro.
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['lanzallamas']);
    });

    it('el bosque cierra el paso de lado a lado', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      expect(trees(world)).toBeGreaterThan(700);
      const [base, post] = sides(world);
      expect(base).toBeGreaterThan(0);
      expect(post).toBeGreaterThan(0);
      expect(post).not.toBe(base);
    });

    it('cada 3 minutos asaltan por los dos flancos', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada']);
      expect(world.script!.said.map((s) => s.dialog)).toEqual(['objetivos']);
      const enemies = count(world, 2, null);
      run(world, 178.5);
      // Dos acólitos y un sangriento por cada lado.
      expect(count(world, 2, null)).toBe(enemies + 6);
      expect(world.script!.said.map((s) => s.dialog)).toEqual(['objetivos', 'asalto']);
    });

    it('con 800 de oro y 500 de madera a la vez sale el lanzallamas, arde el bosque y sale el puesto', () => {
      const world = createWorld(mapToWorldOptions(quiet, 1), rules);
      run(world, 3);
      // Solo el oro no basta.
      gonzard(world).resources.oro = 850;
      gonzard(world).resources.madera = 499;
      run(world, 2);
      expect(world.buildings.some((b) => b.kind === 'gran-lanzallamas')).toBe(false);

      // Con los dos: se gastan, sale el lanzallamas en el claro y su cinemática.
      gonzard(world).resources.madera = 520;
      run(world, 1);
      expect(gonzard(world).resources).toMatchObject({ oro: 50, madera: 20 });
      const machine = world.buildings.filter((b) => b.kind === 'gran-lanzallamas');
      expect(machine).toHaveLength(1);
      expect(machine[0]!.owner).toBe(1);
      expect(inRegion(region('lanzallamas'), machine[0]!.x, machine[0]!.y)).toBe(true);
      expect(objective(world, 'puesto').hidden).toBe(false);

      // Tras el montaje, arde el bosque: sin árboles y en ceniza; y tras el fuego, al puesto.
      run(world, 0.2);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'montaje', 'arde']);
      expect(trees(world)).toBe(0);
      // Las arboledas de detrás de la base no arden: son la madera que queda.
      expect(world.nodes.filter((n) => n.kind === 'arbol-seco').length).toBeGreaterThan(40);
      const r = region('bosque');
      for (let y = r.y; y < r.y + r.height; y++) {
        expect(world.map.terrain[y]!.slice(r.x, r.x + r.width)).not.toContain('t');
      }
      const [base, post] = sides(world);
      expect(post).toBe(base);
      expect(world.script!.said.map((s) => s.dialog)).toContain('puesto');
      expect(count(world, 2, null, 'salida')).toBeGreaterThanOrEqual(4);
      // Montado el lanzallamas, aún falta el puesto: no se gana.
      run(world, 1);
      expect(world.mission!.done).toContain('lanzallamas');
      expect(missionResult(world, rules)).toBeNull();

      // Mientras le quede un cuartel, el puesto repone a sus defensores: con
      // seis o más dentro no hace falta...
      const fresh = (since: number) =>
        world.units.filter((u) => u.owner === 2 && u.id >= since).map((u) => u.kind);
      expect(count(world, 2, null, 'puesto')).toBeGreaterThanOrEqual(6);
      let before = world.nextId;
      run(world, 53.5); // hasta pasado el minuto 1
      expect(fresh(before)).toEqual([]);
      // ...y con menos, entran dos acólitos al patio cada minuto.
      world.units = world.units.filter(
        (u) => u.owner !== 2 || !inRegion(region('puesto'), u.x, u.y),
      );
      before = world.nextId;
      run(world, 60);
      expect(fresh(before)).toEqual(['acolito-despertado', 'acolito-despertado']);
      expect(count(world, 2, null, 'patio')).toBe(2);
      // Cada 3 minutos, además, sale una partida contra la base.
      before = world.nextId;
      run(world, 60);
      expect(fresh(before).sort()).toEqual([
        'acolito-despertado',
        'acolito-despertado',
        'acolito-despertado',
        'acolito-despertado',
        'sangriento',
      ]);
      expect(count(world, 2, null, 'salida')).toBe(3);

      // Sin cuarteles: victoria y el camino de las minas.
      world.buildings = world.buildings.filter((b) => !(b.owner === 2 && b.kind === 'cuartel'));
      run(world, 1);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.script!.played.map((p) => p.cinematic)).toEqual([
        'entrada',
        'montaje',
        'arde',
        'final',
      ]);
    });

    it('si el lanzallamas llega pronto, ya no hay asaltos', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      gonzard(world).resources.oro = 800;
      gonzard(world).resources.madera = 500;
      run(world, 2);
      expect(world.buildings.some((b) => b.kind === 'gran-lanzallamas')).toBe(true);
      // Ni el de los 3 minutos ni los blodpums de después.
      world.units = world.units.filter(
        (u) => u.owner !== 2 || inRegion(region('puesto'), u.x, u.y),
      );
      const flanks = () =>
        count(world, 2, null, 'flanco-oeste') + count(world, 2, null, 'flanco-este');
      run(world, 560);
      expect(flanks()).toBe(0);
      expect(world.script!.said.map((s) => s.dialog)).not.toContain('blodpums');
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission('los-miradores-del-volcan', 'Los miradores del volcán (M07, acto 1, misión 5)', () => {
    const map = parseMap(durotan.maps['los-miradores-del-volcan']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const miradores = ['mirador-1', 'mirador-2', 'mirador-3'];
    const count = (world: World, owner: number, kind: string | null, where?: string) =>
      world.units.filter(
        (u) =>
          u.owner === owner &&
          (kind === null || u.kind === kind) &&
          (where === undefined || inRegion(region(where), u.x, u.y)),
      ).length;
    const clock = (world: World) => world.script!.variables['reloj'];
    const texts = (world: World) => world.script!.messages.map((m) => m.text);
    const middle = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    /** Un soldado tuyo en un mirador. */
    const hold = (world: World, id: string) => {
      const { x, y } = middle(id);
      return spawnUnit(world, rules, { owner: 1, kind: 'soldado', x, y });
    };
    // Sin las tropas que suben ni la guardia de los miradores, para mirar solo el reloj.
    const attacks = [
      'oeste',
      'este',
      'endurecer',
      'norte',
      'contraataque-norte',
      'contraataque-lados',
      'contraataque-norte-fuerte',
      'contraataque-lados-fuerte',
      'ultima-carga',
    ];
    const quiet = { ...map, triggers: map.triggers.filter((t) => !attacks.includes(t.id)) };
    const calm = (world: World) => {
      world.units = world.units.filter(
        (u) => u.owner !== 2 || !miradores.some((m) => inRegion(region(m), u.x, u.y)),
      );
    };

    it('96 x 96: tu base abajo, un campamento con cuartel a cada lado y tres miradores con guardia', () => {
      expect([map.width, map.height]).toEqual([96, 96]);
      expect(map.players.map((p) => [p.race, p.ai])).toEqual([
        ['sergones', null],
        ['querberos', null],
      ]);
      const hero = map.units.filter((u) => u.kind === 'durotan');
      expect(hero).toHaveLength(1);
      expect(inRegion(region('base'), hero[0]!.x, hero[0]!.y)).toBe(true);
      for (const side of ['campamento-oeste', 'campamento-este']) {
        const barracks = map.buildings.filter(
          (b) => b.owner === 2 && b.kind === 'cuartel' && inRegion(region(side), b.x, b.y),
        );
        expect(barracks, side).toHaveLength(1);
      }
      expect(map.buildings.filter((b) => b.owner === 2 && b.kind === 'cuartel')).toHaveLength(2);
      for (const m of miradores) {
        expect(
          map.units.filter((u) => u.owner === 2 && inRegion(region(m), u.x, u.y)).length,
          m,
        ).toBeGreaterThanOrEqual(3);
      }
      // Lo que hay que hacer: el reloj; los campamentos, de secundario.
      expect(map.objectives.map((o) => [o.id, o.type, o.optional, o.hidden])).toEqual([
        ['miradores', 'variable', false, false],
        ['campamentos', 'destroy', true, false],
      ]);
    });

    it('a cada mirador se sube por caminos; las minas del norte, al otro lado de la lava, no se alcanzan', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land');
      const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
      const base = world.buildings.find((b) => b.owner === 1 && b.kind === 'centro-urbano')!;
      const home = zoneAt(grid, base.x, base.y - 1);
      expect(home).toBeGreaterThan(0);
      for (const id of [...miradores, 'salida-oeste', 'salida-este', 'norte', 'norte-oeste']) {
        const { x, y } = middle(id);
        expect(zone(x, y), id).toBe(home);
      }
      const mine = world.nodes.find((n) => n.kind === 'mina-oro' && n.y < 5)!;
      expect(zone(mine.x + 2.5, mine.y + 0.5)).not.toBe(home);
      // Las laderas son de roca: los miradores no se tocan entre sí si no es por el borde del cráter.
      const m1 = region('mirador-1');
      expect(world.map.terrain[m1.y - 3]!.slice(m1.x - 6, m1.x - 2)).toMatch(/r/);
    });

    it('el reloj cuenta con los tres tuyos; con un enemigo dentro se para y sin nadie tuyo vuelve a 0', () => {
      const world = createWorld(mapToWorldOptions(quiet, 1), rules);
      calm(world);
      run(world, 3);
      expect(world.script!.said.map((s) => s.dialog)).toEqual(['objetivos']);
      // Con dos no cuenta.
      hold(world, 'mirador-1');
      hold(world, 'mirador-3');
      run(world, 5);
      expect(clock(world)).toBe(0);
      const top = hold(world, 'mirador-2');
      run(world, 61);
      expect(clock(world)).toBeGreaterThanOrEqual(60);
      expect(texts(world)).toEqual([
        '¡Los tres miradores son nuestros! Aguantadlos cinco minutos.',
        'Quedan cuatro minutos.',
      ]);
      // Un acólito en el mirador alto: se para (sin volver a 0).
      const { x, y } = middle('mirador-2');
      const intruder = spawnUnit(world, rules, {
        owner: 2,
        kind: 'acolito-despertado',
        x: x + 1,
        y,
      });
      run(world, 1);
      const paused = clock(world);
      run(world, 1);
      expect(clock(world)).toBe(paused);
      expect(paused).toBeGreaterThan(0);
      // Sin nadie tuyo en el alto: vuelta a empezar, con aviso.
      world.units = world.units.filter((u) => u.id !== top.id && u.id !== intruder.id);
      run(world, 1);
      expect(clock(world)).toBe(0);
      expect(texts(world)).toContain('Se ha perdido el mirador 2: el tiempo vuelve a empezar.');
      expect(missionResult(world, rules)).toBeNull();
    });

    it('cinco minutos seguidos con los tres: victoria y se ven las minas', () => {
      const world = createWorld(mapToWorldOptions(quiet, 1), rules);
      calm(world);
      for (const m of miradores) hold(world, m);
      run(world, 299);
      expect(missionResult(world, rules)).toBeNull();
      run(world, 3);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(texts(world)).toEqual([
        '¡Los tres miradores son nuestros! Aguantadlos cinco minutos.',
        'Quedan cuatro minutos.',
        'Quedan tres minutos.',
        'Quedan dos minutos.',
        'Queda un minuto.',
        '¡Diez segundos!',
      ]);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'final']);
      // Con el reloj en marcha, avisan de los contraataques.
      expect(world.script!.said.map((s) => s.dialog)).toEqual([
        'objetivos',
        'norte',
        'lados',
        'norte-fuerte',
        'ultima',
      ]);
    });

    it('con el reloj en marcha contraatacan cinco veces, cada una solo la primera vez', () => {
      const periodic = ['oeste', 'este', 'endurecer', 'norte'];
      const world = createWorld(
        mapToWorldOptions(
          { ...map, triggers: map.triggers.filter((t) => !periodic.includes(t.id)) },
          1,
        ),
        rules,
      );
      calm(world);
      const guards = miradores.map((m) => hold(world, m));
      const until = (n: number) => {
        for (let k = 0; k < 400 && (clock(world) ?? 0) < n; k++) run(world, 1);
        run(world, 0.5);
      };
      let since = world.nextId;
      /** Lo que ha salido desde la última vez (y se quita, para que no estorbe). */
      const wave = () => {
        const kinds = world.units
          .filter((u) => u.owner === 2 && u.id >= since)
          .map((u) => u.kind)
          .sort();
        world.units = world.units.filter((u) => u.owner !== 2 || u.id < since);
        since = world.nextId;
        return kinds;
      };
      const acolytes = (n: number) => Array<string>(n).fill('acolito-despertado');
      until(30);
      expect(wave()).toEqual([...acolytes(2), 'portaplagas']);
      until(100);
      expect(wave()).toEqual([...acolytes(4), 'blodpum', 'blodpum']);
      until(160);
      expect(wave()).toEqual([...acolytes(2), 'sangriento']);
      until(220);
      expect(wave()).toEqual([...acolytes(4), 'sangriento', 'sangriento']);
      until(270);
      expect(wave()).toEqual([...acolytes(6), 'blodpum']);
      // Se pierde el alto y el reloj vuelve a 0: al volver a contar, ya no se repiten.
      world.units = world.units.filter((u) => u.id !== guards[1]!.id);
      run(world, 1);
      expect(clock(world)).toBe(0);
      hold(world, 'mirador-2');
      until(120);
      expect(wave()).toEqual([]);
    });

    it('los campamentos suben cada 90 segundos y el norte cada 2 minutos y medio; sin cuartel, ese campamento para', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      calm(world);
      run(world, 3);
      const before = world.nextId;
      run(world, 88);
      const fresh = () => world.units.filter((u) => u.owner === 2 && u.id >= before);
      // Dos acólitos y un sangriento por cada lado.
      expect(
        fresh()
          .map((u) => u.kind)
          .sort(),
      ).toEqual([
        'acolito-despertado',
        'acolito-despertado',
        'acolito-despertado',
        'acolito-despertado',
        'sangriento',
        'sangriento',
      ]);
      run(world, 60);
      // Y del norte, dos acólitos y un blodpum.
      expect(fresh()).toHaveLength(9);
      expect(fresh().filter((u) => u.kind === 'blodpum')).toHaveLength(1);

      // Sin el cuartel del oeste: aviso y solo sube el del este.
      world.buildings = world.buildings.filter(
        (b) =>
          !(
            b.owner === 2 &&
            b.kind === 'cuartel' &&
            inRegion(region('campamento-oeste'), b.x, b.y)
          ),
      );
      run(world, 2);
      expect(texts(world)).toContain('El campamento oeste ya no manda tropas.');
      const later = world.nextId;
      run(world, 30); // hasta pasado el minuto 3
      const wave = world.units.filter((u) => u.owner === 2 && u.id >= later);
      expect(wave).toHaveLength(3);
      // Salen del campamento este (ya van subiendo).
      for (const u of wave) expect(u.x).toBeGreaterThan(70);
    });

    it('si nadie les planta cara, no se amontonan en los miradores', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      // Sin tus tropas: los Querberos suben y se quedan arriba.
      world.units = world.units.filter((u) => u.owner !== 1 || u.kind === 'durotan');
      run(world, 15 * 60);
      for (const m of miradores) expect(count(world, 2, null, m), m).toBeLessThanOrEqual(8);
      expect(count(world, 2, null)).toBeLessThan(45);
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission('la-mina-aislada', 'La mina aislada (M08, acto 1, misión 6)', () => {
    const map = parseMap(durotan.maps['la-mina-aislada']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const middle = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const count = (world: World, owner: number, kind: string | null, where?: string) =>
      world.units.filter(
        (u) =>
          u.owner === owner &&
          (kind === null || u.kind === kind) &&
          (where === undefined || inRegion(region(where), u.x, u.y)),
      ).length;
    const gates = (world: World, where: string) =>
      world.buildings.filter(
        (b) => b.owner === 2 && b.kind === 'puerta' && inRegion(region(where), b.x, b.y),
      );
    /** Rompe las puertas de una región (como si las hubieran tirado a golpes). */
    const breakGates = (world: World, where: string) => {
      const gone = new Set(gates(world, where).map((b) => b.id));
      world.buildings = world.buildings.filter((b) => !gone.has(b.id));
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const variable = (world: World, name: string) => world.script!.variables[name];

    it('80 x 80: Durotan y 12 soldados sin base; la mina en lo alto, con muralla, dos puertas y el patio', () => {
      expect([map.width, map.height]).toEqual([80, 80]);
      expect(map.players.map((p) => [p.race, p.ai])).toEqual([
        ['sergones', null],
        ['querberos', null],
      ]);
      const mine = map.units.filter((u) => u.owner === 1);
      expect(mine.map((u) => u.kind).sort()).toEqual([
        'durotan',
        ...Array<string>(12).fill('soldado'),
      ]);
      for (const u of mine) expect(inRegion(region('inicio'), u.x, u.y)).toBe(true);
      expect(map.buildings.filter((b) => b.owner === 1)).toEqual([]);
      // Una puerta en cada camino, la del corral y la del patio.
      for (const where of ['puerta-sur', 'puerta-este', 'presos', 'puerta-patio']) {
        expect(
          map.buildings.filter(
            (b) => b.owner === 2 && b.kind === 'puerta' && inRegion(region(where), b.x, b.y),
          ),
          where,
        ).toHaveLength(1);
      }
      // El capataz es el único PortaPlagas, y está en el patio.
      const boss = map.units.filter((u) => u.kind === 'portaplagas');
      expect(boss).toHaveLength(1);
      expect(inRegion(region('mina'), boss[0]!.x, boss[0]!.y)).toBe(true);
      expect(map.objectives.map((o) => [o.id, o.type, o.optional])).toEqual([
        ['brecha', 'variable', false],
        ['capataz', 'destroy', false],
        ['presos', 'variable', true],
      ]);
    });

    it('a las dos puertas se sube por sus caminos; la fortaleza de VINAGRE, tras la lava, no se alcanza', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land');
      const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
      const home = zone(middle('inicio').x, middle('inicio').y);
      expect(home).toBeGreaterThan(0);
      // Delante de cada puerta (por fuera de la muralla).
      expect(zone(34.5, 41.5)).toBe(home);
      expect(zone(51.5, 26.5)).toBe(home);
      expect(zone(middle('llegada-este').x, middle('llegada-este').y)).toBe(home);
      expect(zone(middle('detras').x, middle('detras').y)).toBe(home);
      const fortress = world.nodes.filter((n) => n.kind === 'mina-oro' && n.x > 66);
      expect(fortress).toHaveLength(2);
      for (const n of fortress) expect(zone(n.x - 1.5, n.y + 0.5)).not.toBe(home);
      // La meseta es de roca alrededor: entre los dos caminos no se sube.
      expect(world.map.terrain[44]!.slice(40, 48)).toMatch(/^r+$/);
    });

    it('al caer una puerta llegan refuerzos de Gonzard y querberos de la fortaleza; al rato, más por detrás', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 30);
      expect(variable(world, 'brecha')).toBe(0);
      expect(count(world, 2, null, 'llegada-este')).toBe(0);
      breakGates(world, 'puerta-este');
      run(world, 2);
      expect(variable(world, 'brecha')).toBe(1);
      expect(said(world)).toEqual(['objetivos', 'brecha']);
      expect(count(world, 1, 'soldado', 'refuerzos')).toBe(4);
      expect(count(world, 1, 'arquero', 'refuerzos')).toBe(2);
      expect(world.script!.messages.map((m) => m.text)).toEqual([
        'Han llegado refuerzos de Gonzard: 4 soldados y 2 arqueros, abajo.',
      ]);
      expect(world.units.filter((u) => u.owner === 2 && u.x > 60 && u.y > 30)).toHaveLength(3);
      // Romper la otra no trae más.
      breakGates(world, 'puerta-sur');
      run(world, 5);
      expect(count(world, 1, 'arquero')).toBe(2);
      // Al minuto y cuarto, por el camino del sur.
      run(world, 70);
      expect(said(world)).toEqual(['objetivos', 'brecha', 'detras']);
      expect(count(world, 2, null, 'detras')).toBeGreaterThanOrEqual(1);
    });

    it('al romper la puerta del corral, los mineros presos salen y se unen a Durotan', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      expect(count(world, 1, 'aldeano')).toBe(0);
      breakGates(world, 'presos');
      run(world, 2);
      expect(count(world, 1, 'aldeano', 'presos')).toBe(5);
      const shed = world.buildings.find(
        (b) => b.kind === 'casa' && inRegion(region('presos'), b.x, b.y),
      )!;
      expect(shed.owner).toBe(1);
      expect(said(world)).toContain('presos');
      run(world, 1);
      expect(world.mission!.done).toContain('presos');
    });

    it('con la brecha y sin capataz: victoria y se ven las dos minas de VINAGRE', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      // Sin brecha no se gana aunque falte el capataz.
      world.units = world.units.filter((u) => u.kind !== 'portaplagas');
      run(world, 3);
      expect(missionResult(world, rules)).toBeNull();
      breakGates(world, 'puerta-sur');
      // El capataz os ve al llegar a la puerta del patio.
      const { x, y } = middle('puerta-patio');
      spawnUnit(world, rules, { owner: 1, kind: 'soldado', x, y: y + 1 });
      run(world, 3);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(said(world)).toEqual(['objetivos', 'brecha', 'capataz']);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'final']);
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });
  mission('las-minas-de-surtur', 'Las minas de Surtur (M09, acto 1, misión 7)', () => {
    const map = parseMap(durotan.maps['las-minas-de-surtur']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const count = (world: World, owner: number, kind: string | null, where?: string) =>
      world.units.filter(
        (u) =>
          u.owner === owner &&
          (kind === null || u.kind === kind) &&
          (where === undefined || inRegion(region(where), u.x, u.y)),
      ).length;
    /** Quita el centro urbano de VINAGRE de una mina (como si lo hubieran quemado). */
    const burnTown = (world: World, where: string) => {
      world.buildings = world.buildings.filter(
        (b) => !(b.kind === 'centro-urbano' && b.owner === 2 && inRegion(region(where), b.x, b.y)),
      );
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);

    it('160 x 160: Gonzard con su campamento en la Nueva Era contra VINAGRE (IA normal) y su guarnición', () => {
      expect([map.width, map.height]).toEqual([160, 160]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['querberos', 2, 'normal', 'nueva-era'],
        ['querberos', 2, null, 'nueva-era'],
      ]);
      // El campamento: centro urbano, cuartel y casas, con Durotan, aldeanos y tropa.
      const camp = map.buildings.filter((b) => b.owner === 1);
      expect(camp.map((b) => b.kind)).toContain('centro-urbano');
      expect(camp.map((b) => b.kind)).toContain('cuartel');
      for (const b of camp) expect(inRegion(region('campamento'), b.x, b.y)).toBe(true);
      expect(map.units.filter((u) => u.owner === 1 && u.kind === 'durotan')).toHaveLength(1);
      // Un centro urbano de VINAGRE en cada mina; VINAGRE, en la del oeste.
      for (const where of ['mina-oeste', 'mina-este']) {
        const towns = map.buildings.filter(
          (b) => b.owner === 2 && b.kind === 'centro-urbano' && inRegion(region(where), b.x, b.y),
        );
        expect(towns, where).toHaveLength(1);
      }
      const vinagre = map.units.filter((u) => u.kind === 'vinagre');
      expect(vinagre).toHaveLength(1);
      expect(inRegion(region('mina-oeste'), vinagre[0]!.x, vinagre[0]!.y)).toBe(true);
      // Una sola fortaleza, de la guarnición, junto al centro urbano de la mina del este:
      // sin arietes no se llega a él.
      const forts = map.buildings.filter((b) => b.kind === 'fortaleza');
      expect(forts.map((b) => b.owner)).toEqual([3]);
      expect(inRegion(region('mina-este'), forts[0]!.x, forts[0]!.y)).toBe(true);
      const eastTown = map.buildings.find(
        (b) =>
          b.owner === 2 && b.kind === 'centro-urbano' && inRegion(region('mina-este'), b.x, b.y),
      )!;
      expect(Math.hypot(forts[0]!.x - eastTown.x, forts[0]!.y - eastTown.y)).toBeLessThan(
        CATALOG.buildings.fortaleza!.attack!.range,
      );
      // Las murallas y las puertas son de la guarnición (sin IA: no se mueve de su sitio).
      expect(
        new Set(
          map.buildings.filter((b) => ['muralla', 'puerta'].includes(b.kind)).map((b) => b.owner),
        ),
      ).toEqual(new Set([3]));
      expect(map.objectives.map((o) => [o.id, o.type, o.optional])).toEqual([
        ['oeste', 'variable', false],
        ['este', 'variable', false],
        ['vinagre', 'destroy', true],
      ]);
      // Mucho oro y poca madera.
      const amount = (resource: string) =>
        map.nodes
          .filter((n) => CATALOG.nodes[n.kind]?.resource === resource)
          .reduce((sum, n) => sum + (n.amount ?? CATALOG.nodes[n.kind]!.amount), 0);
      expect(amount('oro')).toBeGreaterThan(2 * amount('madera'));
    });

    it('los puntos débiles del M07: la puerta pequeña de poniente, poco guardada, y el arroyo sin muralla', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      // Con las puertas de la guarnición cerradas para Gonzard.
      const grid = navGrid(world, rules, 'land', 1);
      const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
      const durotanUnit = world.units.find((u) => u.kind === 'durotan')!;
      const camp = zone(durotanUnit.x, durotanUnit.y);
      expect(camp).toBeGreaterThan(0);
      const west = world.buildings.find(
        (b) => b.kind === 'centro-urbano' && b.owner === 2 && b.x < 79,
      )!;
      const east = world.buildings.find(
        (b) => b.kind === 'centro-urbano' && b.owner === 2 && b.x > 79,
      )!;
      // A la mina del oeste no se entra sin romper una puerta; la pequeña está en poniente.
      expect(zone(west.x + 1.5, west.y + 4.5)).not.toBe(camp);
      const small = world.buildings.filter(
        (b) => b.kind === 'puerta' && inRegion(region('puerta-pequena'), b.x, b.y),
      );
      expect(small).toHaveLength(1);
      expect(small[0]!.x).toBe(
        Math.min(...world.buildings.filter((b) => b.kind === 'muralla').map((b) => b.x)),
      );
      expect(count(world, 3, null, 'puerta-pequena')).toBeLessThanOrEqual(2);
      expect(count(world, 3, null, 'puerta-oeste')).toBeGreaterThanOrEqual(6);
      // A la del este se llega andando por el arroyo, sin romper nada (hasta el lado de
      // poniente de su centro urbano: al sur tiene la fortaleza).
      const besideEast = zone(east.x - 0.5, east.y + 1.5);
      expect(besideEast).toBe(camp);
      expect(count(world, 3, null, 'arroyo')).toBeLessThanOrEqual(1);
      expect(count(world, 3, null, 'puerta-este')).toBeGreaterThanOrEqual(6);
      // Entre las dos minas hay un muro: desde la del este no se pasa a la del oeste.
      expect(zone(west.x + 1.5, west.y + 4.5)).not.toBe(besideEast);
    });

    it('VINAGRE juega: junta aldeanos y tropa en sus minas', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const villagers = count(world, 2, 'aldeano');
      run(world, 180);
      expect(count(world, 2, 'aldeano')).toBeGreaterThan(villagers);
      expect(
        world.units.filter(
          (u) => u.owner === 2 && rules.units[u.kind]?.attack && !rules.units[u.kind]?.gatherer,
        ).length,
      ).toBeGreaterThan(1);
      // La guarnición sigue en su sitio.
      expect(count(world, 3, null, 'puerta-oeste')).toBeGreaterThanOrEqual(6);
    });

    it('al caer una mina, salen de la otra a recuperarla', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 5);
      expect(count(world, 2, 'portaplagas', 'sale-este')).toBe(0);
      burnTown(world, 'mina-oeste');
      run(world, 2);
      expect(world.script!.variables.oeste).toBe(1);
      expect(world.script!.variables.este).toBe(0);
      expect(said(world)).toEqual(['objetivos', 'oeste']);
      // Desde la del este, camino de la del oeste.
      expect(count(world, 2, 'portaplagas', 'mina-este')).toBe(1);
      expect(count(world, 2, 'blodpum', 'mina-este')).toBeGreaterThanOrEqual(2);
      const out = world.units.filter((u) => u.owner === 2 && u.kind === 'portaplagas')[0]!;
      expect(out.target).not.toBeNull();
    });

    it('sin los dos centros urbanos: victoria, y Durotan funda su aldea', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      burnTown(world, 'mina-este');
      run(world, 3);
      expect(missionResult(world, rules)).toBeNull();
      expect(world.mission!.done).toContain('este');
      burnTown(world, 'mina-oeste');
      run(world, 3);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      // La segunda en caer ya no trae a nadie de la otra.
      expect(said(world)).toEqual(['objetivos', 'este', 'oeste']);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'final']);
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission(
    'emboscada-en-el-yacimiento',
    'Emboscada en el Yacimiento (M10, acto 2, misión 8)',
    () => {
      const map = parseMap(durotan.maps['emboscada-en-el-yacimiento']);
      const region = (id: string) => map.regions.find((r) => r.id === id)!;
      const SIDES = ['norte', 'este', 'sur'] as const;
      const said = (world: World) => world.script!.said.map((s) => s.dialog);
      /** Lo que ha salido desde `since`, por tipo; y lo quita (para que no se pelee). */
      const takeWave = (world: World, since: number) => {
        const fresh = world.units.filter((u) => u.owner === 2 && u.id >= since);
        world.units = world.units.filter((u) => !fresh.includes(u));
        const out: Record<string, number> = {};
        for (const u of fresh) out[u.kind] = (out[u.kind] ?? 0) + 1;
        return { total: fresh.length, kinds: out, units: fresh };
      };
      const dropBarracks = (world: World, side: string) => {
        world.buildings = world.buildings.filter(
          (b) =>
            !(
              b.owner === 2 &&
              b.kind === 'cuartel' &&
              inRegion(region(`campamento-${side}`), b.x, b.y)
            ),
        );
      };

      it('80 x 80: el Carterista en su loma, en la Nueva Era, y un campamento querbero sin IA delante de cada paso', () => {
        expect([map.width, map.height]).toEqual([80, 80]);
        expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
          ['sergones', 1, null, 'nueva-era'],
          ['querberos', 2, null, 'nueva-era'],
        ]);
        // La base, arriba en la loma; el muelle, en la orilla.
        const base = map.buildings.filter((b) => b.owner === 1);
        expect(base.map((b) => b.kind)).toEqual(
          expect.arrayContaining(['centro-urbano', 'cuartel', 'almacen', 'muelle']),
        );
        for (const b of base) {
          const where = b.kind === 'muelle' ? 'muelle' : 'loma';
          expect(inRegion(region(where), b.x, b.y), `${b.kind} ${b.x},${b.y}`).toBe(true);
        }
        const carterista = map.units.filter((u) => u.kind === 'carterista');
        expect(carterista).toHaveLength(1);
        expect(inRegion(region('loma'), carterista[0]!.x, carterista[0]!.y)).toBe(true);
        // Oro y comida en la loma; peces en el mar.
        const inside = (kind: string) =>
          map.nodes.filter((n) => n.kind === kind && inRegion(region('loma'), n.x, n.y)).length;
        expect(inside('mina-oro')).toBe(2);
        expect(inside('arbusto-bayas')).toBeGreaterThan(0);
        expect(map.nodes.filter((n) => n.kind === 'pez').length).toBeGreaterThan(0);
        // Los cristales del Yacimiento, de adorno.
        expect(map.nodes.filter((n) => n.kind === 'cristales').length).toBeGreaterThanOrEqual(20);
        // Un cuartel querbero con su guardia en cada campamento.
        for (const side of SIDES) {
          const camp = region(`campamento-${side}`);
          expect(
            map.buildings.filter(
              (b) => b.owner === 2 && b.kind === 'cuartel' && inRegion(camp, b.x, b.y),
            ),
            side,
          ).toHaveLength(1);
          expect(map.units.filter((u) => u.owner === 2 && inRegion(camp, u.x, u.y)).length).toBe(6);
        }
        expect(map.objectives.map((o) => [o.id, o.type, o.optional])).toEqual([
          ['aguantar', 'survive', false],
          ['campamentos', 'destroy', true],
        ]);
        expect(map.defeat).toEqual([{ type: 'lose', kind: 'carterista' }]);
      });

      it('a la loma solo se sube por los tres pasos (ni rodeando por la orilla)', () => {
        const zones = (terrain: string[]) => {
          const world = createWorld(mapToWorldOptions({ ...map, terrain }, 1), rules);
          const grid = navGrid(world, rules, 'land');
          const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
          const carterista = world.units.find((u) => u.kind === 'carterista')!;
          return {
            hill: zone(carterista.x, carterista.y),
            camps: SIDES.map((side) => {
              const r = region(`sale-${side}`);
              return zone(r.x + r.width / 2, r.y + r.height / 2);
            }),
          };
        };
        /** El mapa con esos pasos tapados de roca. */
        const closed = (...passes: string[]) =>
          map.terrain.map((row, y) =>
            [...row]
              .map((c, x) =>
                passes.some((p) => inRegion(region(`paso-${p}`), x + 0.5, y + 0.5)) ? 'r' : c,
              )
              .join(''),
          );
        const open = zones(map.terrain);
        expect(open.hill).toBeGreaterThan(0);
        for (const camp of open.camps) expect(camp).toBe(open.hill);
        // Con los tres pasos cerrados, desde fuera no se llega.
        const shut = zones(closed(...SIDES));
        expect(shut.hill).toBeGreaterThan(0);
        for (const camp of shut.camps) expect(camp).not.toBe(shut.hill);
        // Con uno solo abierto, todos llegan por él.
        const north = zones(closed('este', 'sur'));
        for (const camp of north.camps) expect(camp).toBe(north.hill);
      });

      it('las oleadas suben por un paso, luego por dos y al final por los tres, cada vez más grandes', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 3);
        expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada']);
        expect(said(world)).toEqual(['objetivos']);
        let since = world.nextId;
        let now = 3;
        const until = (seconds: number) => {
          run(world, seconds - now);
          now = seconds;
          const wave = takeWave(world, since);
          since = world.nextId;
          return wave;
        };
        // A los 2:00, por el norte: tres acólitos. Luego una cada 1:47 más o menos.
        const first = until(121);
        expect(first.kinds).toEqual({ 'acolito-despertado': 3 });
        for (const u of first.units) expect(u.y).toBeLessThan(10);
        // Por el este y por el sur.
        expect(until(226).total).toBe(0);
        const second = until(228);
        expect(second.kinds).toEqual({ 'acolito-despertado': 4 });
        for (const u of second.units) expect(u.x).toBeGreaterThan(70);
        const third = until(334);
        expect(third.kinds).toEqual({ 'acolito-despertado': 4, sangriento: 1 });
        for (const u of third.units) expect(u.y).toBeGreaterThan(70);
        // Desde la cuarta (7:20), por dos pasos y con blodpums.
        expect(until(441).kinds).toEqual({ 'acolito-despertado': 6, sangriento: 2, blodpum: 2 });
        expect(until(548).total).toBe(12);
        expect(until(654).total).toBe(14);
        // Desde la séptima (12:40), por los tres y con portaplagas.
        expect(until(761).kinds).toEqual({
          'acolito-despertado': 9,
          sangriento: 3,
          blodpum: 3,
          portaplagas: 3,
        });
        expect(until(868).total).toBe(21);
        // Hacia las 16:13, arietes por el norte y el sur (por el este, más blodpums).
        const rams = until(974);
        expect(rams.kinds).toEqual({
          'acolito-despertado': 9,
          sangriento: 6,
          blodpum: 4,
          portaplagas: 3,
          ariete: 2,
        });
        for (const u of rams.units.filter((u) => u.kind === 'ariete')) {
          expect(u.y < 10 || u.y > 70, `ariete en ${u.x},${u.y}`).toBe(true);
        }
        // La última, a las 18:00: por los tres pasos, con un ariete en cada uno.
        const last = until(1081);
        expect(last.total).toBe(30);
        expect(last.kinds.ariete).toBe(3);
        // Y ya no sale nadie más.
        expect(until(19 * 60 + 50).total).toBe(0);
        expect(said(world)).toEqual([
          'objetivos',
          'primera',
          'blodpums',
          'portaplagas',
          'tres',
          'arietes',
          'ultima',
        ]);
        expect(missionResult(world, rules)).toBeNull();
      });

      it('un campamento sin su cuartel ya no manda a nadie por su paso', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 3);
        dropBarracks(world, 'norte');
        run(world, 2);
        expect(said(world)).toEqual(['objetivos', 'campamento']);
        let since = world.nextId;
        let now = 5;
        const until = (seconds: number) => {
          run(world, seconds - now);
          now = seconds;
          const wave = takeWave(world, since);
          since = world.nextId;
          return wave;
        };
        // Ni la primera (por el norte) ni la mitad norte de la cuarta; el este y el sur, sí.
        expect(until(121).total).toBe(0);
        expect(until(228).total).toBe(4);
        expect(until(334).total).toBe(5);
        const fourth = until(441);
        expect(fourth.total).toBe(5);
        for (const u of fourth.units) expect(u.x).toBeGreaterThan(70);
        // Cada campamento que cae avisa una vez; sin los tres, el secundario está hecho.
        dropBarracks(world, 'este');
        dropBarracks(world, 'sur');
        run(world, 3);
        expect(said(world).filter((d) => d === 'campamento')).toHaveLength(3);
        expect(world.mission!.done).toContain('campamentos');
        expect(missionResult(world, rules)).toBeNull();
      });

      it('a los 20 minutos llegan los barcos: victoria, y en el final los barcos explotan en el mar', () => {
        const quiet = { ...map, triggers: map.triggers.filter((t) => !t.id.startsWith('oleada-')) };
        const world = createWorld(mapToWorldOptions(quiet, 1), rules);
        run(world, 20 * 60 - 2);
        expect(missionResult(world, rules)).toBeNull();
        run(world, 3);
        expect(missionResult(world, rules)?.outcome).toBe('victoria');
        expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'final']);
        // Cada barco desaparece justo al explotar, mar adentro.
        const final = map.cinematics.find((c) => c.id === 'final')!;
        const blasts = final.events.filter((e) => e.type === 'explosion');
        expect(blasts).toHaveLength(3);
        for (const blast of blasts) {
          expect(map.terrain[Math.floor(blast.y)]![Math.floor(blast.x)]).toBe('p');
          const gone = final.events.find(
            (e) => e.type === 'hide' && e.at > blast.at && e.at - blast.at < 0.5,
          );
          expect(gone).toBeDefined();
        }
      });

      it('si cae el Carterista, se pierde', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        world.units = world.units.filter((u) => u.kind !== 'carterista');
        expect(missionResult(world, rules)).toMatchObject({
          outcome: 'derrota',
          kind: 'carterista',
        });
      });
    },
  );
  mission('la-linde-del-khan', 'La linde del Khan (M11, acto 2, misión 9)', () => {
    const map = parseMap(durotan.maps['la-linde-del-khan']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const owned = (world: World, owner: number) => ({
      units: world.units.filter((u) => u.owner === owner).length,
      buildings: world.buildings.filter((b) => b.owner === owner).length,
    });
    const BETRAYAL = 8 * 60;
    /** El mapa sin IA para los Lohloboh (más rápido, cuando no hace falta que jueguen). */
    const still = {
      ...map,
      players: map.players.map((p) => (p.ai ? { ...p, ai: null } : p)),
    };

    it('96 x 96: Gonzard acampa al lado de los Lohloboh (aliados, IA fácil); los lobos de LaYahYah empiezan sin nada', () => {
      expect([map.width, map.height]).toEqual([96, 96]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['querberos', 2, null, 'nueva-era'],
        ['lohloboh', 1, 'facil', 'nueva-era'],
        ['lohloboh', 2, 'facil', 'nueva-era'],
      ]);
      // La IA fácil no entrena héroes: ningún Lohloboh con nombre se pasa al otro bando.
      expect(map.units.filter((u) => u.owner === 4)).toHaveLength(0);
      expect(map.buildings.filter((b) => b.owner === 4)).toHaveLength(0);
      for (const b of map.buildings) {
        const where = b.owner === 1 ? 'campamento' : 'campamento-lobo';
        expect(inRegion(region(where), b.x, b.y), `${b.owner} ${b.kind}`).toBe(true);
      }
      const wolves = map.buildings.filter((b) => b.owner === 3).map((b) => b.kind);
      expect(wolves.filter((k) => k === 'centro-urbano')).toHaveLength(1);
      expect(map.units.filter((u) => u.kind === 'durotan' && u.owner === 1)).toHaveLength(1);
      expect(
        map.units.filter(
          (u) => u.owner === 3 && rules.units[u.kind]?.attack && !rules.units[u.kind]?.gatherer,
        ).length,
      ).toBeGreaterThanOrEqual(15);
      expect(map.objectives.map((o) => [o.id, o.type, o.optional, o.hidden])).toEqual([
        ['soldados', 'units', true, false],
        ['campamento', 'variable', false, true],
      ]);
      expect(map.defeat).toEqual([{ type: 'lose', kind: 'durotan' }]);
    });

    it('el bosque profundo solo se cruza por las dos sendas', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land');
      const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
      const durotanUnit = world.units.find((u) => u.kind === 'durotan')!;
      const camp = zone(durotanUnit.x, durotanUnit.y);
      expect(camp).toBeGreaterThan(0);
      // Desde lo alto de cada senda se llega al campamento.
      for (const id of ['senda-oeste', 'senda-este']) {
        const r = region(id);
        const open = [];
        for (let x = r.x; x < r.x + r.width; x++) if (zone(x, 2) > 0) open.push(zone(x, 2));
        expect(open.length, id).toBeGreaterThan(0);
        for (const z of open) expect(z, id).toBe(camp);
      }
      // Y por el resto del bosque no se pasa.
      const sendas = ['senda-oeste', 'senda-este'].map(region);
      for (let x = 0; x < map.width; x++) {
        if (sendas.some((r) => inRegion(r, x + 0.5, 2.5))) continue;
        expect(zone(x, 2), `${x},2`).toBeLessThanOrEqual(0);
      }
    });

    it('hasta entonces, los Lohloboh crecen a su lado como aliados (IA fácil)', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const start = owned(world, 3);
      run(world, 180);
      // Levantan edificios y recogen comida.
      expect(owned(world, 3).buildings).toBeGreaterThan(start.buildings);
      const gathering = world.units.filter(
        (u) => u.owner === 3 && u.task?.type === 'gather' && u.task.resource === 'comida',
      );
      expect(gathering.length).toBeGreaterThan(0);
      // Y nadie se pelea.
      expect(world.units.filter((u) => u.owner === 1 && u.damage > 0)).toHaveLength(0);
      expect(world.units.filter((u) => u.owner === 3 && u.damage > 0)).toHaveLength(0);
    });

    it('a los 8 minutos se les ponen los ojos rojos: todo lo de los Lohloboh pasa a los lobos de LaYahYah', () => {
      const world = createWorld(mapToWorldOptions(still, 1), rules);
      run(world, 3);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada']);
      expect(said(world)).toEqual(['objetivos']);
      run(world, BETRAYAL - 3 - 1);
      expect(said(world)).toEqual(['objetivos', 'voces', 'quietos']);
      const before = [...world.units, ...world.buildings].filter((x) => x.owner === 3);
      expect(owned(world, 3).buildings).toBeGreaterThanOrEqual(10);
      expect(owned(world, 4)).toEqual({ units: 0, buildings: 0 });
      run(world, 3);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'giro']);
      expect(owned(world, 3)).toEqual({ units: 0, buildings: 0 });
      // Los mismos: cada unidad y cada edificio.
      for (const x of before) expect(x.owner, `${x.kind} ${x.id}`).toBe(4);
      expect(owned(world, 4).units).toBe(world.units.filter((u) => before.includes(u)).length);
      expect(world.script!.variables.traicion).toBe(1);
      expect(said(world)).toContain('traicion');
      // Ya se ve el objetivo; y con algo de recursos para seguir.
      expect(world.mission!.objectives.find((o) => o.id === 'campamento')!.hidden).toBe(false);
      expect(world.players.find((p) => p.id === 4)!.resources.comida).toBeGreaterThan(0);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('después bajan querberos por las dos sendas, seis veces y cada vez más, mientras los lobos tengan su centro urbano', () => {
      const world = createWorld(mapToWorldOptions(still, 1), rules);
      run(world, BETRAYAL + 2);
      // Sin las tropas de los lobos (para que no se pelee nadie): solo cuentan sus edificios.
      world.units = world.units.filter((u) => u.owner !== 4);
      let since = world.nextId;
      let now = BETRAYAL + 2;
      const until = (seconds: number) => {
        run(world, seconds - now);
        now = seconds;
        const fresh = world.units.filter((u) => u.owner === 2 && u.id >= since);
        world.units = world.units.filter((u) => !fresh.includes(u));
        since = world.nextId;
        const kinds: Record<string, number> = {};
        for (const u of fresh) kinds[u.kind] = (kinds[u.kind] ?? 0) + 1;
        return { kinds, units: fresh };
      };
      expect(until(BETRAYAL + 140).units).toHaveLength(0);
      const first = until(BETRAYAL + 151);
      expect(first.kinds).toEqual({ 'acolito-despertado': 6, sangriento: 2 });
      // Mitad por cada senda, en lo alto del bosque.
      expect(first.units.filter((u) => u.x < 48)).toHaveLength(4);
      for (const u of first.units) expect(u.y).toBeLessThan(8);
      run(world, 2);
      now += 2;
      expect(said(world)).toContain('querberos');
      expect(until(BETRAYAL + 305).kinds).toEqual({
        'acolito-despertado': 8,
        sangriento: 2,
        blodpum: 2,
      });
      // Cada 2 minutos y medio, más: en la quinta, portaplagas (con aviso).
      expect(until(BETRAYAL + 455).units).toHaveLength(14);
      expect(until(BETRAYAL + 605).units).toHaveLength(16);
      expect(said(world)).not.toContain('mas-querberos');
      expect(until(BETRAYAL + 755).kinds).toEqual({
        'acolito-despertado': 10,
        sangriento: 4,
        blodpum: 4,
        portaplagas: 2,
      });
      run(world, 2);
      now += 2;
      expect(said(world)).toContain('mas-querberos');
      expect(until(BETRAYAL + 905).units).toHaveLength(22);
      // Y ya no baja nadie más.
      expect(until(BETRAYAL + 1200).units).toHaveLength(0);
    });

    it('si cae el centro urbano de los lobos, ya no bajan más querberos', () => {
      const world = createWorld(mapToWorldOptions(still, 1), rules);
      run(world, BETRAYAL + 152);
      world.units = world.units.filter((u) => u.owner !== 4 && u.owner !== 2);
      const since = world.nextId;
      world.buildings = world.buildings.filter(
        (b) => !(b.owner === 4 && b.kind === 'centro-urbano'),
      );
      run(world, 900);
      expect(world.units.filter((u) => u.owner === 2 && u.id >= since)).toHaveLength(0);
      expect(said(world)).not.toContain('mas-querberos');
    });

    it('al caer el centro urbano de los lobos: victoria, y los que quedan vuelven a ser Lohloboh', () => {
      const world = createWorld(mapToWorldOptions(still, 1), rules);
      run(world, BETRAYAL + 2);
      expect(missionResult(world, rules)).toBeNull();
      world.buildings = world.buildings.filter(
        (b) => !(b.owner === 4 && b.kind === 'centro-urbano'),
      );
      run(world, 3);
      expect(world.script!.variables.libres).toBe(1);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      run(world, 1);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['entrada', 'giro', 'final']);
      expect(owned(world, 4)).toEqual({ units: 0, buildings: 0 });
      expect(owned(world, 3).buildings).toBeGreaterThan(0);
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission('los-totems-de-rolca', 'Los tótems de RolCa (M12, acto 2, misión 10)', () => {
    const map = parseMap(durotan.maps['los-totems-de-rolca']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const CLAROS = ['claro-1', 'claro-2', 'claro-3'];
    const rolca = (world: World) => world.units.find((u) => u.kind === 'rolca');
    const where = (world: World) => {
      const r = rolca(world);
      return r ? (CLAROS.find((c) => inRegion(region(c), r.x, r.y)) ?? 'camino') : 'nadie';
    };
    const totem = (world: World, claro: string) =>
      world.buildings.find(
        (b) => b.kind === 'totem-del-culto' && inRegion(region(claro), b.x + 1, b.y + 1),
      );
    const breakTotem = (world: World, claro: string) => {
      totem(world, claro)!.damage = 1e9;
      removeDestroyed(world, rules);
    };
    const knockDown = (world: World) => {
      rolca(world)!.damage = 1e9;
      removeDestroyed(world, rules);
    };
    /** Sin la guardia de los claros, para que RolCa vaya a lo suyo sin pelearse con nadie. */
    const alone = () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      world.units = world.units.filter((u) => u.owner !== 2 || u.kind === 'rolca');
      return world;
    };

    it('128 x 128: Gonzard acampa en el sur; el culto tiene un tótem y su guardia en cada claro del norte, y a RolCa', () => {
      expect([map.width, map.height]).toEqual([128, 128]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['querberos', 2, null, 'nueva-era'],
      ]);
      for (const claro of CLAROS) {
        const inside = (o: { x: number; y: number }) => inRegion(region(claro), o.x, o.y);
        expect(
          map.buildings.filter((b) => b.kind === 'totem-del-culto' && inside(b)),
          claro,
        ).toHaveLength(1);
        expect(
          map.units.filter((u) => u.owner === 2 && inside(u)).length,
          claro,
        ).toBeGreaterThanOrEqual(10);
      }
      expect(map.buildings.filter((b) => b.kind === 'totem-del-culto')).toHaveLength(3);
      // La guardia crece de oeste a este.
      const guards = CLAROS.map(
        (c) =>
          map.units.filter(
            (u) => u.owner === 2 && u.kind !== 'rolca' && inRegion(region(c), u.x, u.y),
          ).length,
      );
      expect(guards[0]).toBeLessThan(guards[2]!);
      const r = map.units.filter((u) => u.kind === 'rolca');
      expect(r).toHaveLength(1);
      expect(r[0]!.owner).toBe(2);
      expect(inRegion(region('claro-2'), r[0]!.x, r[0]!.y)).toBe(true);
      for (const b of map.buildings.filter((b) => b.owner === 1))
        expect(inRegion(region('campamento'), b.x, b.y), b.kind).toBe(true);
      expect(map.units.filter((u) => u.kind === 'durotan' && u.owner === 1)).toHaveLength(1);
      expect(map.objectives).toMatchObject([
        { id: 'totems', type: 'destroy', player: 2, kind: 'totem-del-culto' },
      ]);
      expect(map.defeat).toEqual([{ type: 'lose', kind: 'durotan' }]);
      // Bosque cerrado, pero con un tope de árboles (el render no recorta los que no se ven).
      expect(map.nodes.length).toBeLessThanOrEqual(4600);
    });

    it('del campamento se llega por los caminos al cruce y a los tres claros; el resto es bosque', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land');
      const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      const camp = zone(hero.x, hero.y);
      expect(camp).toBeGreaterThan(0);
      const cruce = region('cruce');
      expect(zone(cruce.x + cruce.width / 2 - 2, cruce.y + cruce.height / 2)).toBe(camp);
      for (const claro of CLAROS) {
        const guard = world.units.find((u) => u.owner === 2 && inRegion(region(claro), u.x, u.y))!;
        expect(zone(guard.x, guard.y), claro).toBe(camp);
        const exit = region(`sale-${claro}`);
        expect(zone(exit.x + exit.width / 2, exit.y + exit.height / 2), `sale-${claro}`).toBe(camp);
      }
      // El borde del mapa es bosque cerrado.
      for (let k = 0; k < map.width; k++) {
        expect(zone(k, 0), `${k},0`).toBeLessThanOrEqual(0);
        expect(zone(0, k), `0,${k}`).toBeLessThanOrEqual(0);
      }
    });

    it('RolCa hace la ronda: monta guardia en el claro del norte, luego en el del este y luego en el del oeste', () => {
      const world = alone();
      const seen: string[] = [];
      for (let s = 0; s < 400; s += 5) {
        run(world, 5);
        const at = where(world);
        if (at !== 'camino' && seen.at(-1) !== at) seen.push(at);
      }
      expect(seen.slice(0, 4)).toEqual(['claro-2', 'claro-3', 'claro-1', 'claro-2']);
      // (Sin su guardia, los tótems la llaman al minuto.)
      expect(said(world)).toEqual(['objetivos', 'llama', 'querberos']);
    });

    it('si entran tropas de Durotan en un claro con tótem, RolCa corre a defenderlo y grita', () => {
      const world = alone();
      run(world, 3);
      expect(where(world)).toBe('claro-2');
      const scout = world.units.find((u) => u.kind === 'soldado')!;
      const c1 = region('claro-1');
      scout.x = c1.x + 2.5;
      scout.y = c1.y + c1.height / 2;
      run(world, 1);
      expect(world.script!.variables.ronda).toBe(1);
      expect(said(world)).toContain('rolca');
      // Y no se va mientras el soldado siga allí.
      run(world, 100);
      expect(rolca(world)).toBeDefined();
    });

    it('si cae RolCa, el tótem lo levanta a los 25 segundos en otro claro con tótem', () => {
      const world = alone();
      run(world, 3);
      breakTotem(world, 'claro-2');
      knockDown(world);
      run(world, 2);
      expect(rolca(world)).toBeUndefined();
      expect(said(world)).toContain('tumbado');
      run(world, 20);
      expect(rolca(world)).toBeUndefined();
      run(world, 6);
      // El del norte ya no está: lo levanta el del oeste.
      expect(where(world)).toBe('claro-1');
      expect(rolca(world)!.owner).toBe(2);
      expect(world.script!.variables.ronda).toBe(1);
      expect(said(world)).toContain('levanta');
      // Sin tótems no se levanta.
      breakTotem(world, 'claro-1');
      breakTotem(world, 'claro-3');
      knockDown(world);
      run(world, 40);
      expect(rolca(world)?.owner).not.toBe(2);
    });

    it('cada claro con tótem manda querberos al campamento cada dos minutos y medio; con blodpums desde el minuto 10 y portaplagas desde el 20', () => {
      const world = alone();
      let since = world.nextId;
      let now = 0;
      const until = (seconds: number) => {
        run(world, seconds - now);
        now = seconds;
        // (Los que llama cada tótem no cuentan: bajan junto a él y se quedan allí.)
        const fresh = world.units.filter(
          (u) =>
            u.owner === 2 &&
            u.id >= since &&
            u.kind !== 'rolca' &&
            !CLAROS.some((c) => {
              const t = totem(world, c);
              return t !== undefined && Math.hypot(u.x - t.x - 1, u.y - t.y - 1) < 6;
            }),
        );
        world.units = world.units.filter((u) => !fresh.includes(u));
        since = world.nextId;
        const kinds: Record<string, number> = {};
        for (const u of fresh) kinds[u.kind] = (kinds[u.kind] ?? 0) + 1;
        return { kinds, units: fresh };
      };
      expect(until(149).units).toHaveLength(0);
      const first = until(151);
      expect(first.kinds).toEqual({ 'acolito-despertado': 6, sangriento: 3 });
      for (const claro of CLAROS) {
        const exit = region(`sale-${claro}`);
        const near = first.units.filter(
          (u) => Math.hypot(u.x - (exit.x + exit.width / 2), u.y - (exit.y + exit.height / 2)) < 4,
        );
        expect(near, claro).toHaveLength(3);
      }
      // Sin el tótem del oeste, de allí ya no sale nadie.
      breakTotem(world, 'claro-1');
      expect(until(301).kinds).toEqual({ 'acolito-despertado': 4, sangriento: 2 });
      until(599);
      run(world, 2);
      now += 2;
      expect(world.script!.variables.tarde).toBe(1);
      expect(said(world)).toContain('tarde');
      expect(until(751).kinds).toEqual({ 'acolito-despertado': 4, sangriento: 2, blodpum: 2 });
      until(1199);
      expect(said(world)).not.toContain('muy-tarde');
      until(1201);
      expect(world.script!.variables['muy-tarde']).toBe(1);
      expect(said(world)).toContain('muy-tarde');
      expect(until(1351).kinds).toEqual({
        'acolito-despertado': 4,
        sangriento: 2,
        blodpum: 2,
        portaplagas: 2,
      });
    });

    it('cada tótem llama a su guardia: si le faltan, cada minuto bajan dos acólitos hasta su número de salida', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const guardIn = (claro: string) =>
        world.units.filter(
          (u) => u.owner === 2 && u.kind !== 'rolca' && inRegion(region(claro), u.x, u.y),
        );
      const full = guardIn('claro-1').length;
      expect(full).toBe(18);
      // Caen seis de la guardia del oeste.
      const fallen = new Set(
        guardIn('claro-1')
          .slice(0, 6)
          .map((u) => u.id),
      );
      world.units = world.units.filter((u) => !fallen.has(u.id));
      run(world, 59);
      expect(guardIn('claro-1')).toHaveLength(full - 6);
      run(world, 2);
      expect(guardIn('claro-1')).toHaveLength(full - 4);
      expect(
        guardIn('claro-1').filter((u) => !fallen.has(u.id) && u.id >= world.nextId - 2),
      ).toHaveLength(2);
      expect(said(world)).toContain('llama');
      // Los otros dos claros están completos: allí no baja nadie.
      expect(guardIn('claro-3')).toHaveLength(26);
      run(world, 120);
      expect(guardIn('claro-1')).toHaveLength(full);
      // Ya completa, no baja nadie más.
      run(world, 120);
      expect(guardIn('claro-1')).toHaveLength(full);
      // Sin tótem, nadie la repone.
      world.units = world.units.filter(
        (u) => !(u.owner === 2 && inRegion(region('claro-1'), u.x, u.y)),
      );
      breakTotem(world, 'claro-1');
      run(world, 130);
      expect(guardIn('claro-1')).toHaveLength(0);
    });

    it('cada tótem roto despierta un poco a RolCa; al romper los tres, victoria y se une a Durotan', () => {
      const world = alone();
      run(world, 3);
      breakTotem(world, 'claro-1');
      run(world, 2);
      expect(world.script!.variables.rotos).toBe(1);
      expect(said(world)).toContain('primero');
      breakTotem(world, 'claro-3');
      run(world, 2);
      expect(said(world)).toContain('segundo');
      expect(missionResult(world, rules)).toBeNull();
      breakTotem(world, 'claro-2');
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['giro']);
      expect(rolca(world)!.owner).toBe(1);
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission('los-claros-de-la-manada', 'Los claros de la manada (M13, acto 2, misión 11)', () => {
    const map = parseMap(durotan.maps['los-claros-de-la-manada']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const vars = (world: World) => world.script!.variables;
    const CLAROS = ['claro-1', 'claro-2', 'claro-3'];
    /** Sin lobos en los claros: las pruebas ponen y quitan tropas a mano. */
    const empty = () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      world.units = world.units.filter((u) => u.owner !== 2);
      return world;
    };
    /** Lleva `count` soldados del campamento al centro de un claro. */
    const send = (world: World, claro: string, count = 2) => {
      const { x, y } = centre(claro);
      const free = world.units.filter(
        (u) => u.kind === 'soldado' && !CLAROS.some((c) => inRegion(region(c), u.x, u.y)),
      );
      return free.slice(0, count).map((u, k) => {
        u.x = x + k * 0.6;
        u.y = y;
        return u;
      });
    };
    const home = (world: World, claro: string) => {
      const { x, y } = centre('campamento');
      for (const u of world.units)
        if (u.owner === 1 && inRegion(region(claro), u.x, u.y)) {
          u.x = x;
          u.y = y;
        }
    };
    /** Avanza segundo a segundo quitando las manadas que salgan. */
    const calm = (world: World, seconds: number) => {
      for (let k = 0; k < seconds; k++) {
        run(world, 1);
        world.units = world.units.filter((u) => u.owner !== 2);
      }
    };

    it('96 x 96: Durotan y RolCa acampan en el sur; cada claro tiene su manada y detrás una guarida', () => {
      expect([map.width, map.height]).toEqual([96, 96]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['lohloboh', 2, null, 'etapa-serrana'],
      ]);
      for (const claro of CLAROS) {
        const wolves = map.units.filter((u) => u.owner === 2 && inRegion(region(claro), u.x, u.y));
        expect(wolves.length, claro).toBeGreaterThanOrEqual(6);
        expect(region(`guarida-${claro}`), claro).toBeDefined();
      }
      // El del norte, el que queda entre los otros dos, es el más fuerte.
      const pack = (claro: string) =>
        map.units.filter((u) => u.owner === 2 && inRegion(region(claro), u.x, u.y)).length;
      expect(pack('claro-2')).toBeGreaterThan(pack('claro-1'));
      expect(pack('claro-2')).toBeGreaterThan(pack('claro-3'));
      for (const b of map.buildings.filter((b) => b.owner === 1))
        expect(inRegion(region('campamento'), b.x, b.y), b.kind).toBe(true);
      for (const hero of ['durotan', 'rolca'])
        expect(
          map.units.filter((u) => u.kind === hero && u.owner === 1),
          hero,
        ).toHaveLength(1);
      expect(map.objectives).toMatchObject([
        { id: 'claros', type: 'variable', name: 'aguante', op: '>=', value: 420 },
      ]);
      expect(map.defeat).toEqual([{ type: 'lose', kind: 'durotan' }]);
      expect(map.nodes.length).toBeLessThanOrEqual(3000);
    });

    it('del campamento se llega por los caminos a los tres claros y a sus guaridas; el resto es bosque', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land');
      const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      const camp = zone(hero.x, hero.y);
      expect(camp).toBeGreaterThan(0);
      for (const id of [...CLAROS, ...CLAROS.map((c) => `guarida-${c}`)]) {
        const { x, y } = centre(id);
        expect(zone(x, y), id).toBe(camp);
      }
      for (let k = 0; k < map.width; k++) {
        expect(zone(k, map.height - 1), `${k},${map.height - 1}`).toBeLessThanOrEqual(0);
        expect(zone(map.width - 1, k), `${map.width - 1},${k}`).toBeLessThanOrEqual(0);
      }
    });

    it('el tiempo corre con tropas en dos claros sin lobos y se para mientras queda alguno', () => {
      const world = empty();
      run(world, 3);
      expect(said(world)).toEqual(['objetivos']);
      send(world, 'claro-1');
      calm(world, 2);
      expect(said(world)).toContain('dentro');
      expect(vars(world).aguante).toBe(0);
      send(world, 'claro-2');
      calm(world, 10);
      expect(vars(world).aguante).toBeGreaterThanOrEqual(9);
      expect(said(world)).toContain('dos');
      // Un lobo en un claro: el tiempo se para (no se pierde nada mientras sigáis dentro).
      const now = vars(world).aguante!;
      const { x, y } = centre('claro-1');
      const wolf = spawnUnit(world, rules, { owner: 2, kind: 'can', x: x + 6, y: y + 6 });
      wolf.damage = -1e6;
      run(world, 3);
      expect(vars(world).aguante).toBe(now);
      expect(vars(world).presentes).toBe(2);
      world.units = world.units.filter((u) => u !== wolf);
      calm(world, 3);
      expect(vars(world).aguante).toBeGreaterThan(now);
    });

    it('si os echan de un claro, el tiempo vuelve al último minuto entero que llevabais', () => {
      const world = empty();
      run(world, 3);
      send(world, 'claro-1');
      send(world, 'claro-3');
      calm(world, 2);
      // Con menos de 10 segundos no pasa nada.
      home(world, 'claro-3');
      calm(world, 2);
      expect(said(world)).not.toContain('echados');
      send(world, 'claro-3');
      world.script!.variables.aguante = 58;
      calm(world, 3);
      expect(vars(world).marca).toBe(1);
      const minute = world.script!.messages.filter((m) => m.text.startsWith('1 de 7 minutos'));
      expect(minute).toHaveLength(1);
      calm(world, 20);
      expect(vars(world).aguante).toBeGreaterThanOrEqual(75);
      home(world, 'claro-3');
      calm(world, 2);
      expect(vars(world).aguante).toBe(60);
      expect(said(world)).toContain('echados');
      // Al volver sigue desde ahí, sin repetir el aviso del minuto.
      send(world, 'claro-3');
      calm(world, 5);
      expect(vars(world).aguante).toBeGreaterThan(60);
      expect(
        world.script!.messages.filter((m) => m.text.startsWith('1 de 7 minutos')),
      ).toHaveLength(1);
    });

    it('cada minuto sale una manada de la guarida de cada claro con tropas, más grande cuanto más lleváis', () => {
      const world = empty();
      send(world, 'claro-1');
      let since = world.nextId;
      const fresh = () => {
        const units = world.units.filter((u) => u.owner === 2 && u.id >= since);
        world.units = world.units.filter((u) => !units.includes(u));
        since = world.nextId;
        const kinds: Record<string, number> = {};
        for (const u of units) kinds[u.kind] = (kinds[u.kind] ?? 0) + 1;
        return { kinds, units };
      };
      run(world, 59);
      expect(fresh().units).toHaveLength(0);
      run(world, 2);
      const first = fresh();
      expect(first.kinds).toEqual({ can: 3, colmillar: 1 });
      const den = centre('guarida-claro-1');
      for (const u of first.units) expect(Math.hypot(u.x - den.x, u.y - den.y)).toBeLessThan(5);
      expect(vars(world).aullido).toBe(1);
      expect(said(world)).toContain('manada');
      // Crece poco a poco: un colmillo alto al minuto y medio, otro a los dos y
      // medio, un jinete del caos a los tres y medio y dos canes a los cuatro y medio.
      const after = (aguante: number) => {
        world.script!.variables.aguante = aguante;
        // (Con tropas en un solo claro, una marca fuera de 0–6 hace que no os echen.)
        world.script!.variables.marca = 7;
        run(world, 60);
        return fresh().kinds;
      };
      expect(after(89)).toEqual({ can: 3, colmillar: 1 });
      expect(after(90)).toEqual({ can: 3, colmillar: 1, 'colmillo-alto': 1 });
      expect(after(150)).toEqual({ can: 3, colmillar: 1, 'colmillo-alto': 2 });
      expect(after(210)).toEqual({ can: 3, colmillar: 1, 'colmillo-alto': 2, 'jinete-de-caos': 1 });
      const full = { can: 5, colmillar: 1, 'colmillo-alto': 2, 'jinete-de-caos': 1 };
      expect(after(270)).toEqual(full);
      // Y ya no crece más: nueve lobos hasta el final.
      expect(after(400)).toEqual(full);
      // Sin tropas en el claro, de su guarida no sale nadie.
      home(world, 'claro-1');
      run(world, 60);
      expect(fresh().units).toHaveLength(0);
    });

    it('la manada que sale va a por el claro', () => {
      const world = empty();
      send(world, 'claro-3');
      run(world, 61);
      const pack = world.units.filter((u) => u.owner === 2);
      expect(pack.length).toBeGreaterThan(0);
      const target = centre('claro-3');
      const before = pack.map((u) => Math.hypot(u.x - target.x, u.y - target.y));
      run(world, 8);
      pack.forEach((u, k) =>
        expect(Math.hypot(u.x - target.x, u.y - target.y), u.kind).toBeLessThan(before[k]! - 3),
      );
    });

    it('a los 7 minutos con dos claros se gana y el rastro lleva a la guarida de Elma', () => {
      const world = empty();
      run(world, 3);
      send(world, 'claro-1');
      send(world, 'claro-2');
      world.script!.variables.aguante = 410;
      world.script!.variables.marca = 6;
      calm(world, 5);
      expect(missionResult(world, rules)).toBeNull();
      calm(world, 8);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['rastro']);
      const rastro = map.cinematics.find((c) => c.id === 'rastro')!;
      expect(rastro.actors.map((a) => a.kind)).toContain('elma');
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission('la-guarida-de-elma', 'La guarida de Elma (M14, acto 2, misión 12)', () => {
    const map = parseMap(durotan.maps['la-guarida-de-elma']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    /** El centro de una región; en la guarida, delante del tótem (que ocupa el centro). */
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 + (id === 'guarida' ? 3.5 : 0) };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const SALAS = ['sala-1', 'sala-2', 'sala-3', 'sala-4'];
    const elma = (world: World) => world.units.find((u) => u.kind === 'elma');
    const totem = (world: World) => world.buildings.find((b) => b.kind === 'totem-del-culto');
    /** Solo los héroes, Elma y el tótem: las pruebas mueven a Durotan a mano. */
    const alone = () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      world.units = world.units.filter((u) => u.owner !== 2 || u.kind === 'elma');
      return world;
    };
    const go = (world: World, id: string) => {
      const { x, y } = centre(id);
      for (const u of world.units.filter((u) => u.owner === 1)) {
        u.x = x;
        u.y = y;
      }
    };
    const fresh = (world: World, since: number) =>
      world.units.filter((u) => u.owner === 2 && u.id >= since && u.kind !== 'elma');

    it('64 x 64: solo Durotan y RolCa, sin base; en la guarida, el tótem con Elma y su guardia', () => {
      expect([map.width, map.height]).toEqual([64, 64]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['lohloboh', 2, null, 'etapa-serrana'],
      ]);
      expect(map.units.filter((u) => u.owner === 1).map((u) => u.kind)).toEqual([
        'durotan',
        'rolca',
      ]);
      expect(map.buildings.filter((b) => b.owner === 1)).toEqual([]);
      const den = map.buildings.filter((b) => b.kind === 'totem-del-culto');
      expect(den).toHaveLength(1);
      expect(inRegion(region('guarida'), den[0]!.x + 1, den[0]!.y + 1)).toBe(true);
      const e = map.units.filter((u) => u.kind === 'elma');
      expect(e).toHaveLength(1);
      expect(e[0]!.owner).toBe(2);
      expect(inRegion(region('guarida'), e[0]!.x, e[0]!.y)).toBe(true);
      // Guardia en la boca, la cornisa (y su repisa) y la antesala; el paso de los huesos, vacío.
      const inside = (id: string) =>
        map.units.filter((u) => u.owner === 2 && inRegion(region(id), u.x, u.y)).length;
      expect(inside('sala-1')).toBe(2);
      expect(inside('sala-2')).toBe(0);
      expect(inside('sala-3') + inside('repisa')).toBe(4);
      expect(inside('sala-4')).toBe(4);
      expect(map.objectives).toMatchObject([
        { id: 'totem', type: 'destroy', player: 2, kind: 'totem-del-culto' },
      ]);
      expect(map.defeat).toEqual([{ type: 'lose', kind: 'durotan' }]);
    });

    it('un solo camino sube de la entrada a la guarida por las cuatro salas; lo demás es roca', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land');
      const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      const start = zone(hero.x, hero.y);
      expect(start).toBeGreaterThan(0);
      for (const id of [...SALAS, 'escondrijo', 'repisa', 'bajada', 'guarida']) {
        const { x, y } = centre(id);
        expect(zone(x, y), id).toBe(start);
      }
      for (const [x, y] of [
        [0, 0],
        [63, 0],
        [63, 40],
        [5, 30],
      ] as const)
        expect(zone(x, y), `${x},${y}`).toBeLessThanOrEqual(0);
    });

    it('al llegar al paso de los huesos salen tres lobos del escondrijo; en la antesala, sin guardia, bajan dos de la guarida', () => {
      const world = alone();
      run(world, 3);
      expect(said(world)).toEqual(['objetivos']);
      go(world, 'sala-1');
      run(world, 1);
      expect(said(world)).toContain('boca');
      let since = world.nextId;
      go(world, 'sala-2');
      run(world, 1);
      const ambush = fresh(world, since);
      expect(ambush.map((u) => u.kind)).toEqual(['can', 'can', 'can']);
      const hideout = centre('escondrijo');
      for (const u of ambush) expect(Math.hypot(u.x - hideout.x, u.y - hideout.y)).toBeLessThan(3);
      expect(said(world)).toContain('huesos');
      run(world, 6);
      const target = centre('sala-2');
      for (const u of ambush) expect(Math.hypot(u.x - target.x, u.y - target.y)).toBeLessThan(7);
      go(world, 'sala-3');
      run(world, 1);
      expect(said(world)).toContain('cornisa');
      since = world.nextId;
      go(world, 'sala-4');
      run(world, 1);
      expect(fresh(world, since).map((u) => u.kind)).toEqual(['can', 'can']);
      expect(said(world)).toContain('antesala');
    });

    it('en la antesala, Elma aúlla y bajan los dos lobos cuando a su guardia le queda uno en pie', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      go(world, 'sala-4');
      run(world, 1);
      expect(said(world)).not.toContain('antesala');
      const guard = world.units.filter(
        (u) => u.owner === 2 && inRegion(region('sala-4'), u.x, u.y),
      );
      expect(guard).toHaveLength(4);
      for (const u of guard.slice(0, 3)) u.damage = 1e9;
      removeDestroyed(world, rules);
      const since = world.nextId;
      run(world, 2);
      expect(said(world)).toContain('antesala');
      expect(fresh(world, since).map((u) => u.kind)).toEqual(['can', 'can']);
    });

    it('desde que entran en la guarida, el tótem llama a dos lobos cada 20 segundos', () => {
      const world = alone();
      run(world, 1);
      go(world, 'guarida');
      run(world, 1);
      expect(said(world)).toContain('guarida');
      expect(world.script!.variables.dentro).toBe(1);
      const since = world.nextId;
      run(world, 18);
      expect(fresh(world, since)).toEqual([]);
      run(world, 2);
      const called = fresh(world, since);
      expect(called.map((u) => u.kind)).toEqual(['can', 'can']);
      const exit = centre('bajada');
      for (const u of called) expect(Math.hypot(u.x - exit.x, u.y - exit.y)).toBeLessThan(4);
      expect(said(world)).toContain('llamada');
      // (Los primeros ya han caído a manos de los héroes: se cuentan las llamadas.)
      run(world, 20);
      expect(world.script!.variables.llamadas).toBe(2);
    });

    it('si cae Elma, el tótem lo levanta a los 20 segundos', () => {
      const world = alone();
      run(world, 3);
      elma(world)!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      expect(elma(world)).toBeUndefined();
      expect(said(world)).toContain('tumbado');
      run(world, 16);
      expect(elma(world)).toBeUndefined();
      run(world, 4);
      const back = elma(world)!;
      expect(back.owner).toBe(2);
      expect(inRegion(region('guarida'), back.x, back.y)).toBe(true);
      expect(said(world)).toContain('levanta');
    });

    it('al romper el tótem se gana: Elma vuelve en sí, se une a Durotan y pide que liberen a Ledal', () => {
      const world = alone();
      run(world, 3);
      totem(world)!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['libre']);
      expect(elma(world)!.owner).toBe(1);
      const libre = map.cinematics.find((c) => c.id === 'libre')!;
      const lines = libre.events.flatMap((e) => (e.type === 'line' ? [e.text] : []));
      expect(lines.some((t) => t.includes('Ledal'))).toBe(true);
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission('el-rio-de-ledal', 'El río de Ledal (M15, acto 2, misión 13)', () => {
    const map = parseMap(durotan.maps['el-rio-de-ledal']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const cart = (world: World) => world.units.find((u) => u.kind === 'carro-del-totem');
    const cartIn = (world: World, id: string) => {
      const c = cart(world);
      return !!c && inRegion(region(id), c.x, c.y);
    };
    const STOPS = ['parada-1', 'parada-2', 'parada-3'];
    const FORDS = ['vado-oeste', 'vado-centro', 'vado-este'];
    /** Durotan solo, en un punto; del culto, solo el carro. */
    const alone = (x: number, y: number) => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      world.units = world.units.filter((u) => u.kind === 'durotan' || u.kind === 'carro-del-totem');
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      hero.x = x;
      hero.y = y;
      return world;
    };

    it('128 x 64: Durotan con RolCa, Elma y una tropa pequeña, sin base; el convoy, en la primera parada', () => {
      expect([map.width, map.height]).toEqual([128, 64]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['querberos', 2, null, 'nueva-era'],
      ]);
      const mine = map.units.filter((u) => u.owner === 1).map((u) => u.kind);
      expect(mine.slice(0, 3)).toEqual(['durotan', 'rolca', 'elma']);
      expect(mine.filter((k) => k === 'soldado')).toHaveLength(5);
      expect(mine.filter((k) => k === 'arquero')).toHaveLength(3);
      expect(mine.filter((k) => k === 'jinete')).toHaveLength(4);
      expect(mine).not.toContain('ledal');
      expect(map.buildings).toEqual([]);
      const carts = map.units.filter((u) => u.kind === 'carro-del-totem');
      expect(carts).toHaveLength(1);
      expect(carts[0]!.owner).toBe(2);
      expect(inRegion(region('parada-1'), carts[0]!.x, carts[0]!.y)).toBe(true);
      // La escolta va con el carro; la guardia de cada campamento, fuera de la parada.
      const inside = (id: string) =>
        map.units.filter(
          (u) => u.owner === 2 && u.kind !== 'carro-del-totem' && inRegion(region(id), u.x, u.y),
        ).length;
      expect(inside('parada-1')).toBe(13);
      expect(inside('parada-2')).toBe(0);
      expect(inside('parada-3')).toBe(0);
      const near = (id: string) =>
        map.units.filter((u) => u.owner === 2 && inRegion(region(id), u.x, u.y)).length;
      expect(near('cerca-parada-1')).toBe(17);
      expect(near('cerca-parada-2')).toBe(4);
      expect(near('cerca-parada-3')).toBe(7);
      expect(map.objectives).toMatchObject([
        { id: 'carro', type: 'destroy', player: 2, kind: 'carro-del-totem' },
      ]);
      expect(map.defeat).toEqual([
        { type: 'lose', kind: 'durotan' },
        { type: 'timeLimit', minutes: 12 },
      ]);
    });

    it('el río solo se cruza por los tres vados', () => {
      const zones = (terrain: string[]) => {
        const world = createWorld(mapToWorldOptions({ ...map, terrain }, 1), rules);
        const grid = navGrid(world, rules, 'land');
        return (id: string) => {
          const { x, y } = centre(id);
          return zoneAt(grid, Math.floor(x), Math.floor(y));
        };
      };
      const open = zones(map.terrain);
      const south = open('inicio');
      expect(south).toBeGreaterThan(0);
      for (const id of [...STOPS, ...FORDS, 'fauces']) expect(open(id), id).toBe(south);
      // Sin los vados (su agua somera, hecha profunda), el sur queda aislado.
      const fords = FORDS.map((id) => centre(id));
      const closed = zones(
        map.terrain.map((row, y) =>
          [...row]
            .map((c, x) =>
              c === 's' &&
              fords.some((f) => Math.abs(x + 0.5 - f.x) <= 3.5 && Math.abs(y + 0.5 - f.y) <= 6)
                ? 'p'
                : c,
            )
            .join(''),
        ),
      );
      const isolated = closed('inicio');
      for (const id of STOPS) expect(closed(id), id).not.toBe(isolated);
    });

    it('sin nadie cerca, el convoy sale de cada parada a su hora con su escolta y entra en las Fauces al minuto 12', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 149);
      expect(cartIn(world, 'parada-1')).toBe(true);
      run(world, 60);
      expect(world.script!.messages.map((m) => m.text)).toContain(
        'El convoy sale hacia la segunda parada.',
      );
      expect(cartIn(world, 'parada-2')).toBe(true);
      const escort = world.units.filter(
        (u) =>
          u.owner === 2 &&
          u.kind !== 'carro-del-totem' &&
          inRegion(region('cerca-parada-2'), u.x, u.y),
      );
      expect(escort.length).toBeGreaterThanOrEqual(13 + 4);
      run(world, 330 - 209 + 60);
      expect(cartIn(world, 'parada-3')).toBe(true);
      expect(missionResult(world, rules)).toBeNull();
      run(world, 690 - 390 + 2);
      expect(said(world)).toContain('prisa');
      expect(world.script!.messages.map((m) => m.text)).toContain(
        '¡Queda un minuto para que el convoy entre en las Fauces!',
      );
      run(world, 720 - 692 - 1);
      expect(cartIn(world, 'fauces')).toBe(true);
      expect(missionResult(world, rules)).toBeNull();
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('derrota');
    }, 60_000);

    it('si llegas por detrás a una parada, el carro huye a la siguiente; en la última se queda', () => {
      const p1 = centre('parada-1');
      const world = alone(p1.x - 10, p1.y);
      expect(inRegion(region('alerta-parada-1'), p1.x - 10, p1.y)).toBe(true);
      expect(inRegion(region('cerca-parada-1'), p1.x - 10, p1.y)).toBe(false);
      run(world, 2);
      expect(world.script!.variables.huidas).toBe(1);
      expect(said(world)).toContain('huye');
      run(world, 45);
      expect(cartIn(world, 'parada-2')).toBe(true);
      const p2 = centre('parada-2');
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      hero.x = p2.x - 10;
      hero.y = p2.y;
      run(world, 2);
      expect(world.script!.variables.huidas).toBe(2);
      run(world, 50);
      expect(cartIn(world, 'parada-3')).toBe(true);
      const p3 = centre('parada-3');
      hero.x = p3.x - 7;
      hero.y = p3.y;
      run(world, 10);
      expect(cartIn(world, 'parada-3')).toBe(true);
      expect(said(world)).toContain('ultima');
      expect(world.script!.variables.huidas).toBe(2);
    });

    it('si llegas por delante, el carro se queda y la escolta y la guardia salen juntas a defenderlo', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const p1 = centre('parada-1');
      const hero = world.units.find((u) => u.kind === 'durotan')!;
      hero.x = p1.x + 7;
      hero.y = p1.y + 5;
      expect(inRegion(region('cerca-parada-1'), hero.x, hero.y)).toBe(true);
      const guards = world.units.filter(
        (u) =>
          u.owner === 2 &&
          inRegion(region('cerca-parada-1'), u.x, u.y) &&
          !inRegion(region('parada-1'), u.x, u.y),
      );
      expect(guards).toHaveLength(3);
      run(world, 2);
      for (const g of guards) expect(g.task?.type, g.kind).toBe('attack');
      expect(world.script!.variables.huidas).toBe(0);
      expect(cartIn(world, 'parada-1')).toBe(true);
    });

    it('al romper el carro se gana: Ledal sale libre donde iba el carro y los gemelos se juntan', () => {
      const world = alone(10, 55);
      run(world, 2);
      cart(world)!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      const ledal = world.units.filter((u) => u.kind === 'ledal');
      expect(ledal).toHaveLength(1);
      expect(ledal[0]!.owner).toBe(1);
      expect(inRegion(region('parada-1'), ledal[0]!.x, ledal[0]!.y)).toBe(true);
      expect(world.script!.played.map((p) => p.cinematic)).toEqual(['gemelos']);
      const gemelos = map.cinematics.find((c) => c.id === 'gemelos')!;
      const lines = gemelos.events.flatMap((e) => (e.type === 'line' ? [e.text] : []));
      // El guiño: son familia de Durotan, pero él no lo sabe.
      expect(lines.some((t) => t.includes('familiar'))).toBe(true);
      expect(lines.some((t) => t.includes('aúlla'))).toBe(true);
    });

    it('si el carro cae cerca de la última parada, Ledal sale allí', () => {
      const world = alone(10, 55);
      const p3 = centre('parada-3');
      const c = cart(world)!;
      c.x = p3.x;
      c.y = p3.y;
      run(world, 2);
      expect(world.script!.variables.tramo).toBe(3);
      c.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      const ledal = world.units.find((u) => u.kind === 'ledal')!;
      expect(inRegion(region('parada-3'), ledal.x, ledal.y)).toBe(true);
    });

    it('si cae Durotan, se pierde', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      world.units = world.units.filter((u) => u.kind !== 'durotan');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
    });
  });

  mission(
    'el-festin-de-rolca',
    'El festín de RolCa (misión 14, acto 2, en el bosque del M12)',
    () => {
      const map = parseMap(durotan.maps['el-festin-de-rolca']);
      const region = (id: string) => map.regions.find((r) => r.id === id)!;
      const centre = (id: string) => {
        const r = region(id);
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      };
      const said = (world: World) => world.script!.said.map((s) => s.dialog);
      const DESPENSAS = [1, 2, 3, 4, 5].map((k) => `despensa-${k}`);
      const hero = (world: World, kind: string) =>
        world.units.find((u) => u.owner === 1 && u.kind === kind)!;
      const put = (world: World, kind: string, id: string) => {
        const { x, y } = centre(id);
        Object.assign(hero(world, kind), { x, y, target: null, path: [] });
      };
      const fresh = (world: World, since: number) =>
        world.units.filter((u) => u.owner === 2 && u.id >= since);
      const stock = (world: World) => ({ ...world.players.find((p) => p.id === 1)!.resources });

      it('128 x 128: Durotan y RolCa con su campamento; cinco despensas; se gana con las cinco', () => {
        expect([map.width, map.height]).toEqual([128, 128]);
        expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
          ['sergones', 1, null, 'nueva-era'],
          ['lohloboh', 2, null, 'etapa-serrana'],
        ]);
        const mine = map.units.filter((u) => u.owner === 1).map((u) => u.kind);
        expect(mine).toContain('durotan');
        expect(mine).toContain('rolca');
        expect(map.buildings.filter((b) => b.owner === 1).map((b) => b.kind)).toContain(
          'centro-urbano',
        );
        for (const id of DESPENSAS) expect(region(id).name).toBe(`Despensa ${id.slice(-1)}`);
        expect(map.objectives).toMatchObject([
          { id: 'despensas', type: 'variable', name: 'despensas', op: '>=', value: 5 },
        ]);
        expect(map.defeat).toEqual([
          { type: 'lose', kind: 'rolca' },
          { type: 'lose', kind: 'durotan' },
          { type: 'timeLimit', minutes: 10 },
        ]);
      });

      it('desde el campamento se llega a pie a las cinco despensas', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        const grid = navGrid(world, rules, 'land');
        const zone = (x: number, y: number) => zoneAt(grid, Math.floor(x), Math.floor(y));
        const rolca = hero(world, 'rolca');
        const start = zone(rolca.x, rolca.y);
        expect(start).toBeGreaterThan(0);
        for (const id of [...DESPENSAS, 'cruce']) {
          const { x, y } = centre(id);
          expect(zone(x, y), id).toBe(start);
        }
      });

      it('una despensa solo cuenta si llega RolCa: da lo suyo y trae una manada por la vereda', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 3);
        expect(said(world)).toEqual(['objetivos']);
        put(world, 'durotan', 'despensa-1');
        run(world, 1);
        expect(world.script!.variables.despensas).toBe(0);
        const before = stock(world);
        const since = world.nextId;
        put(world, 'rolca', 'despensa-1');
        run(world, 1);
        expect(world.script!.variables.despensas).toBe(1);
        expect(said(world)).toContain('despensa-1');
        expect(stock(world).comida).toBe(before.comida! + 400);
        const pack = fresh(world, since);
        expect(pack.map((u) => u.kind)).toEqual(['can', 'can', 'can', 'can']);
        const trail = centre('vereda-1');
        for (const u of pack) expect(Math.hypot(u.x - trail.x, u.y - trail.y)).toBeLessThan(4);
      });

      it('la despensa de la cueva es una trampa del culto', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        const before = stock(world);
        const since = world.nextId;
        put(world, 'rolca', 'despensa-4');
        run(world, 1);
        expect(said(world)).toContain('despensa-4');
        expect(stock(world).oro).toBe(before.oro! + 200);
        expect(fresh(world, since).map((u) => u.kind)).toEqual([
          'acolito-despertado',
          'acolito-despertado',
          'acolito-despertado',
          'sangriento',
          'blodpum',
        ]);
      });

      it('con las cinco despensas se gana y sale el festín', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        for (const id of DESPENSAS) {
          put(world, 'rolca', id);
          run(world, 1);
        }
        expect(world.script!.variables.despensas).toBe(5);
        expect(said(world)).toContain('cuatro');
        run(world, 1);
        expect(missionResult(world, rules)?.outcome).toBe('victoria');
        expect(world.script!.played.map((p) => p.cinematic)).toEqual(['festin']);
      });

      it('a los dos minutos y medio baja la primera cacería por el cruce, camino del campamento', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 149);
        const since = world.nextId;
        run(world, 2);
        const hunt = fresh(world, since);
        expect(hunt.map((u) => u.kind)).toEqual(['can', 'can', 'can']);
        const cruce = centre('cruce');
        for (const u of hunt) expect(Math.hypot(u.x - cruce.x, u.y - cruce.y)).toBeLessThan(8);
        const camp = centre('campamento');
        run(world, 20);
        expect(said(world)).toContain('caza');
        for (const u of hunt) expect(Math.hypot(u.x - camp.x, u.y - camp.y)).toBeLessThan(30);
      });

      it('la cacería sigue el rastro de RolCa: va a la última despensa que ha vaciado', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        put(world, 'rolca', 'despensa-3');
        run(world, 1);
        expect(world.script!.variables.rastro).toBe(3);
        // RolCa vuelve al campamento (y lo que trae la despensa se queda sin presa).
        put(world, 'rolca', 'campamento');
        run(world, 147);
        const since = world.nextId;
        run(world, 4);
        const hunt = fresh(world, since);
        expect(hunt).toHaveLength(3);
        const pantry = centre('despensa-3');
        const cruce = centre('cruce');
        const start = Math.hypot(pantry.x - cruce.x, pantry.y - cruce.y);
        run(world, 20);
        for (const u of hunt)
          expect(Math.hypot(u.x - pantry.x, u.y - pantry.y)).toBeLessThan(start - 15);
      });

      it('se pierde si cae RolCa, si cae Durotan o al llegar el minuto 10', () => {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        expect(missionResult(world, rules)).toBeNull();
        world.units = world.units.filter((u) => u.kind !== 'rolca');
        expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'rolca' });
        const other = createWorld(mapToWorldOptions(map, 1), rules);
        run(other, 1);
        other.units = other.units.filter((u) => u.kind !== 'durotan');
        expect(missionResult(other, rules)).toMatchObject({ outcome: 'derrota', kind: 'durotan' });
        const late = createWorld(mapToWorldOptions(map, 1), rules);
        late.tick = 10 * 60 * SIM_TICKS_PER_SECOND;
        expect(missionResult(late, rules)).toMatchObject({ outcome: 'derrota', end: 'timeLimit' });
      });
    },
  );
  mission('las-fauces-del-lobo', 'Las Fauces del Lobo (M16, acto 2, misión 15)', () => {
    const map = parseMap(durotan.maps['las-fauces-del-lobo']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const shown = (world: World) =>
      world.mission!.objectives.filter((o) => !o.hidden).map((o) => o.id);
    const unit = (world: World, owner: number, kind: string) =>
      world.units.find((u) => u.owner === owner && u.kind === kind);
    const put = (world: World, kind: string, x: number, y: number) =>
      Object.assign(unit(world, 1, kind)!, { x, y, target: null, path: [] });
    const gatesIn = (world: World, owner: number, id: string) =>
      world.buildings.filter(
        (b) =>
          b.owner === owner && b.kind === 'puerta' && inRegion(region(id), b.x + 0.5, b.y + 0.5),
      );
    const breakGate = (world: World, owner: number, id: string) => {
      gatesIn(world, owner, id)[0]!.damage = 1e9;
      removeDestroyed(world, rules);
    };
    const fresh = (world: World, owner: number, since: number) =>
      world.units.filter((u) => u.owner === owner && u.id >= since);
    const near = (u: { x: number; y: number }, id: string, r: number) => {
      const c = centre(id);
      return Math.hypot(u.x - c.x, u.y - c.y) < r;
    };
    const defenses = (world: World, owner: number, id: string, kind = 'torre') =>
      world.buildings.filter((b) => {
        const [w, h] = rules.buildings?.[b.kind]?.size ?? [1, 1];
        return (
          b.owner === owner && b.kind === kind && inRegion(region(id), b.x + w / 2, b.y + h / 2)
        );
      });
    const inside = (world: World, owner: number, id: string, kind?: string) =>
      world.units.filter(
        (u) => u.owner === owner && (!kind || u.kind === kind) && inRegion(region(id), u.x, u.y),
      );
    const kill = (world: World, units: readonly { damage: number }[]) => {
      for (const u of units) u.damage = 1e9;
      removeDestroyed(world, rules);
    };
    const at = (world: World, seconds: number) => {
      world.tick = seconds * SIM_TICKS_PER_SECOND;
    };

    it('192 x 192: Durotan, RolCa, Elma y Ledal con su campamento en la Etapa Serrana; tres murallas', () => {
      expect([map.width, map.height]).toEqual([192, 192]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'etapa-serrana'],
        ['querberos', 2, 'facil', 'etapa-serrana'],
        ['lohloboh', 2, null, 'nueva-era'],
      ]);
      const mine = map.units.filter((u) => u.owner === 1).map((u) => u.kind);
      for (const hero of ['durotan', 'rolca', 'elma', 'ledal']) expect(mine).toContain(hero);
      // Poca tropa: el ejército para el asedio hay que hacerlo.
      const start = (kind: string) => mine.filter((k) => k === kind).length;
      expect(['soldado', 'lancero', 'arquero', 'jinete'].map(start)).toEqual([4, 2, 2, 2]);
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      expect(gatesIn(world, 3, 'muralla-1')).toHaveLength(3);
      expect(gatesIn(world, 3, 'muralla-2')).toHaveLength(2);
      expect(gatesIn(world, 2, 'puerta-capital')).toHaveLength(1);
      // Torres detrás de las puertas, y en la capital, la fortaleza de Titoh.
      expect(defenses(world, 3, 'guardia-1')).toHaveLength(4);
      expect(defenses(world, 3, 'guardia-2')).toHaveLength(2);
      expect(defenses(world, 2, 'capital')).toHaveLength(2);
      expect(defenses(world, 3, 'capital', 'fortaleza')).toHaveLength(1);
      const titoh = unit(world, 3, 'titoh')!;
      expect(inRegion(region('capital'), titoh.x, titoh.y)).toBe(true);
      const town = world.buildings.find((b) => b.owner === 2 && b.kind === 'centro-urbano')!;
      expect(inRegion(region('capital'), town.x, town.y)).toBe(true);
      expect(shown(world)).toEqual(['muralla-1']);
      expect(map.objectives.map((o) => o.id)).toEqual([
        'muralla-1',
        'muralla-2',
        'capital',
        'titoh',
        'guarnicion',
      ]);
      expect(map.defeat).toEqual([{ type: 'lose', kind: 'durotan' }]);
    });

    it('las murallas cierran el valle: solo se pasa rompiendo una puerta de cada una', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const zone = (id: string) => {
        const { x, y } = centre(id);
        return zoneAt(navGrid(world, rules, 'land', 1), x, y);
      };
      const camp = zone('campamento');
      expect(camp).toBeGreaterThan(0);
      // Los dos claros de oro de fuera de las fauces sí se alcanzan desde el campamento.
      for (const [x, y] of [
        [24, 114],
        [168, 114],
      ] as const) {
        expect(zoneAt(navGrid(world, rules, 'land', 1), x, y)).toBe(camp);
      }
      expect(zone('madrigueras')).not.toBe(zone('campamento'));
      breakGate(world, 3, 'muralla-1');
      expect(zone('madrigueras')).toBe(zone('campamento'));
      expect(zone('ciudad')).not.toBe(zone('campamento'));
      breakGate(world, 3, 'muralla-2');
      expect(zone('ciudad')).toBe(zone('campamento'));
      expect(zone('capital')).not.toBe(zone('campamento'));
      breakGate(world, 2, 'puerta-capital');
      expect(zone('capital')).toBe(zone('campamento'));
    });

    it('cada muralla abre el objetivo de la siguiente, y al caer salen de la siguiente a recuperarla', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      expect(played(world)).toEqual(['entrada']);
      expect(said(world)).toEqual(['objetivos']);

      let since = world.nextId;
      breakGate(world, 3, 'muralla-1');
      run(world, 2);
      expect(world.script!.variables.muralla1).toBe(1);
      expect(said(world)).toContain('muralla-1');
      expect(shown(world)).toEqual(['muralla-1', 'muralla-2']);
      expect(world.mission!.done).toContain('muralla-1');
      const wolves = fresh(world, 3, since);
      expect(wolves).toHaveLength(8);
      for (const u of wolves) expect(near(u, 'ciudad', 10)).toBe(true);
      run(world, 15);
      for (const u of fresh(world, 3, since)) expect(near(u, 'ciudad', 10)).toBe(false);

      since = world.nextId;
      breakGate(world, 3, 'muralla-2');
      run(world, 2);
      expect(said(world)).toContain('muralla-2');
      expect(shown(world)).toEqual(['muralla-1', 'muralla-2', 'capital']);
      const cult = fresh(world, 2, since).filter((u) => u.kind !== 'aldeano');
      expect(cult.map((u) => u.kind).sort()).toEqual([
        'acolito-despertado',
        'acolito-despertado',
        'acolito-despertado',
        'blodpum',
        'blodpum',
        'flagelante',
        'flagelante',
        'flagelante',
        'portaplagas',
      ]);

      breakGate(world, 2, 'puerta-capital');
      run(world, 2);
      expect(said(world)).toContain('capital');
      expect(shown(world)).toEqual(['muralla-1', 'muralla-2', 'capital', 'titoh']);
    });

    it('con los tres dentro de la capital le aúllan a Titoh: vuelve en sí con sus lobos y su ciudad', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      const { x, y } = centre('capital');
      put(world, 'rolca', x - 1, y + 6);
      put(world, 'elma', x, y + 6);
      run(world, 2);
      expect(world.script!.variables.titoh).toBe(0);
      put(world, 'ledal', x + 1, y + 6);
      run(world, 2);
      expect(world.script!.variables.titoh).toBe(1);
      expect(played(world)).toEqual(['entrada', 'aullido']);
      expect(said(world)).toContain('titoh');
      expect(unit(world, 1, 'titoh')).toBeDefined();
      expect(world.units.filter((u) => u.owner === 3)).toHaveLength(0);
      expect(world.buildings.filter((b) => b.owner === 3)).toHaveLength(0);
      // Las murallas de los lobos y la fortaleza ya son de Durotan; la de la capital sigue siendo querbera.
      expect(gatesIn(world, 1, 'muralla-1')).toHaveLength(3);
      expect(defenses(world, 1, 'capital', 'fortaleza')).toHaveLength(1);
      expect(gatesIn(world, 2, 'puerta-capital')).toHaveLength(1);
      expect(shown(world)).toContain('guarnicion');
    });

    it('si cae RolCa, Elma o Ledal, los lobos se lo llevan y vuelve al campamento al minuto', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      for (const kind of ['rolca', 'elma']) unit(world, 1, kind)!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 30);
      expect(unit(world, 1, 'rolca')).toBeUndefined();
      expect(unit(world, 1, 'elma')).toBeUndefined();
      expect(missionResult(world, rules)).toBeNull();
      run(world, 33);
      for (const kind of ['rolca', 'elma']) {
        const back = unit(world, 1, kind)!;
        expect(back, kind).toBeDefined();
        expect(back.damage).toBe(0);
        expect(near(back, 'campamento', 20)).toBe(true);
      }
      expect(world.script!.variables['herido-rolca']).toBe(0);
      // Y si vuelve a caer, vuelve otra vez.
      unit(world, 1, 'rolca')!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 63);
      expect(unit(world, 1, 'rolca')).toBeDefined();
      expect(missionResult(world, rules)).toBeNull();
    });

    it('cada cuatro minutos baja una manada al campamento desde la muralla que aguante', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      at(world, 239);
      let since = world.nextId;
      run(world, 2);
      const raid = fresh(world, 3, since);
      expect(raid.map((u) => u.kind)).toEqual(['can', 'can', 'can', 'colmillar', 'jinete-de-caos']);
      for (const u of raid) expect(near(u, 'madrigueras', 8)).toBe(true);
      run(world, 20);
      // Va a por el campamento.
      const camp = centre('campamento');
      for (const u of fresh(world, 3, since)) {
        expect(Math.hypot(u.x - camp.x, u.y - camp.y)).toBeLessThan(
          Math.hypot(centre('madrigueras').x - camp.x, centre('madrigueras').y - camp.y) - 5,
        );
      }
      breakGate(world, 3, 'muralla-1');
      run(world, 2);
      at(world, 479);
      since = world.nextId;
      run(world, 3);
      const next = fresh(world, 3, since).filter((u) => u.kind === 'jinete-de-caos');
      expect(next).toHaveLength(1);
      expect(near(next[0]!, 'ciudad', 8)).toBe(true);
    });

    it('a los 15 y a los 30 minutos las manadas crecen, con su aviso', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      at(world, 899);
      run(world, 2);
      expect(world.script!.variables.tarde).toBe(1);
      expect(said(world)).toContain('manadas');
      at(world, 959);
      let since = world.nextId;
      run(world, 2);
      expect(fresh(world, 3, since)).toHaveLength(9);
      at(world, 1799);
      run(world, 2);
      expect(world.script!.variables.tarde).toBe(2);
      expect(said(world)).toContain('manadas-2');
      at(world, 1919);
      since = world.nextId;
      run(world, 2);
      expect(fresh(world, 3, since)).toHaveLength(13);
    });

    it('cada muralla llama a su guardia mientras aguantan sus puertas', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      expect(inside(world, 3, 'guardia-1')).toHaveLength(21);
      expect(inside(world, 3, 'guardia-2')).toHaveLength(10);
      kill(world, inside(world, 3, 'guardia-1').slice(0, 6));
      run(world, 58);
      expect(inside(world, 3, 'guardia-1')).toHaveLength(15);
      expect(said(world)).not.toContain('llama');
      run(world, 2);
      expect(inside(world, 3, 'guardia-1')).toHaveLength(17);
      expect(inside(world, 3, 'guardia-2')).toHaveLength(10);
      expect(said(world)).toContain('llama');
      // Dos llamadas más y vuelve a estar entera; después, ya no llama.
      run(world, 120);
      expect(inside(world, 3, 'guardia-1')).toHaveLength(21);
      run(world, 50);
      expect(world.script!.variables['llamadas-1']).toBe(3);
      // Con una puerta rota, deja de llamar.
      breakGate(world, 3, 'muralla-1');
      kill(world, inside(world, 3, 'guardia-1'));
      run(world, 70);
      expect(world.script!.variables['llamadas-1']).toBe(3);
    });

    it('la capital llama a su guardia hasta 15 veces, y no después del aullido', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      const cult = (kind: string) => inside(world, 2, 'capital', kind);
      expect(cult('acolito-despertado')).toHaveLength(7);
      expect(cult('blodpum')).toHaveLength(4);
      run(world, 60);
      expect(world.script!.variables['llamadas-capital']).toBe(0);
      kill(world, cult('acolito-despertado').slice(0, 3));
      kill(world, cult('blodpum').slice(0, 1));
      run(world, 60);
      expect(cult('acolito-despertado')).toHaveLength(6);
      expect(cult('blodpum')).toHaveLength(4);
      expect(said(world)).toContain('llama-capital');
      expect(world.script!.variables['llamadas-capital']).toBe(2);
      // Gastadas sus 15 llamadas, ya no repone.
      world.script!.variables['llamadas-capital'] = 15;
      kill(world, cult('acolito-despertado'));
      run(world, 61);
      expect(world.script!.variables['llamadas-capital']).toBe(15);
      // Y tras el aullido tampoco.
      world.script!.variables['llamadas-capital'] = 0;
      const { x, y } = centre('capital');
      for (const [k, kind] of ['rolca', 'elma', 'ledal'].entries())
        put(world, kind, x - 1 + k, y + 6);
      run(world, 2);
      expect(world.script!.variables.titoh).toBe(1);
      run(world, 61);
      expect(world.script!.variables['llamadas-capital']).toBe(0);
    });

    it('el campamento tiene oro y madera para una partida larga', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const town = world.buildings.find((b) => b.owner === 1 && b.kind === 'centro-urbano')!;
      const [cx, cy] = [town.x + 1.5, town.y + 1.5];
      const gold = world.nodes.filter(
        (n) => n.kind === 'mina-oro' && inRegion(region('campamento'), n.x, n.y),
      );
      expect(gold.map((n) => n.amount)).toEqual([4000, 4000, 4000]);
      // Bosque a 22 casillas o menos del centro urbano (lo que mira la IA al recoger).
      const trees = world.nodes.filter((n) => {
        const dx = Math.max(n.x - cx, 0, cx - (n.x + 1));
        const dy = Math.max(n.y - cy, 0, cy - (n.y + 1));
        return n.kind === 'arbol' && Math.hypot(dx, dy) <= 22;
      });
      expect(trees.length).toBeGreaterThan(30);
    });

    it('se gana al destruir el centro urbano querbero después del aullido; LaYahYah huye', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      breakGate(world, 3, 'muralla-1');
      breakGate(world, 3, 'muralla-2');
      breakGate(world, 2, 'puerta-capital');
      run(world, 2);
      const { x, y } = centre('capital');
      for (const [k, kind] of ['rolca', 'elma', 'ledal'].entries())
        put(world, kind, x - 1 + k, y + 6);
      run(world, 2);
      expect(missionResult(world, rules)).toBeNull();
      world.buildings.find((b) => b.owner === 2 && b.kind === 'centro-urbano')!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria' });
      expect(played(world)).toEqual(['entrada', 'aullido', 'huida']);
    });

    it('se pierde si cae Durotan', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      unit(world, 1, 'durotan')!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 1);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', end: 'lose' });
    });
  });
  mission(
    'los-hijos-de-durotan',
    'Los hijos de Durotan (escena del salto de años, entre la misión 15 y la 16)',
    () => {
      const map = parseMap(durotan.maps['los-hijos-de-durotan']);

      it('es una escena de la campaña, justo después de las Fauces del Lobo', () => {
        const { campaign } = parseCampaign(durotan.campaign, durotan.maps);
        const k = campaign.nodes.findIndex((n) => n.map === 'los-hijos-de-durotan');
        expect(campaign.nodes[k]).toEqual({ type: 'escena', map: 'los-hijos-de-durotan' });
        expect(campaign.nodes[k - 1]!.map).toBe('las-fauces-del-lobo');
      });

      it('su cinemática: la paz en los bosques del Khan, los hijos de Durotan y el Carterista con la noticia de los Sevix', () => {
        expect(map.cinematics).toHaveLength(1);
        const [scene] = map.cinematics;
        expect(scene!.actors.map((a) => a.kind)).toEqual([
          'durotan',
          'milo',
          'gominolo',
          'trofollo',
          'carterista',
        ]);
        const lines = scene!.events.filter((e) => e.type === 'line');
        const said = lines.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
        for (const word of ['Gominolo', 'Trofollo', 'Yacimiento del 4', 'Sevix']) {
          expect(said).toContain(word);
        }
        // Lo que se libera al acabar el acto de los lobos son los bosques del Khan; Gonzard
        // sigue en manos de los Querberos hasta el último acto.
        expect(said).toContain('liberó los bosques del Khan');
        expect(said).toContain('Gonzard seguía siendo de los Querberos');
        expect(said).not.toContain('península');
        // Ninguna línea se pisa con la siguiente.
        for (let k = 1; k < lines.length; k++) {
          const prev = lines[k - 1]!;
          expect(lines[k]!.at).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
        }
      });
    },
  );

  mission('tierra-extrana', 'Tierra extraña (M17, acto 2, misión 16)', () => {
    const map = parseMap(durotan.maps['tierra-extrana']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const shown = (world: World) =>
      world.mission!.objectives.filter((o) => !o.hidden).map((o) => o.id);
    const unit = (world: World, owner: number, kind: string) =>
      world.units.find((u) => u.owner === owner && u.kind === kind);
    const fresh = (world: World, owner: number, since: number) =>
      world.units.filter((u) => u.owner === owner && u.id >= since);
    /** Lleva a uno de los suyos al centro de una región (a una casilla libre, sin que ande). */
    const bring = (world: World, kind: string, id: string) => {
      const { x, y } = centre(id);
      const grid = navGrid(world, rules, 'land', 1);
      const dy = [0, 1, -1, 2, -2, 3, -3].find((d) => zoneAt(grid, x, y + d) > 0)!;
      Object.assign(unit(world, 1, kind)!, { x, y: y + dy, target: null, path: [], task: null });
    };
    /** Acaba con los querberos que hay dentro de una región. */
    const clear = (world: World, id: string) => {
      for (const u of world.units)
        if (u.owner === 2 && inRegion(region(id), u.x, u.y)) u.damage = 1e9;
      removeDestroyed(world, rules);
    };
    const settlement = map.nodes.find((n) => n.kind === 'asentamiento')!;

    it('128 x 128: Gominolo y Trofollo con una avanzadilla en la Nueva Era, sin base; el asentamiento al lado', () => {
      expect([map.width, map.height]).toEqual([128, 128]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['querberos', 2, null, 'nueva-era'],
      ]);
      const mine = map.units.filter((u) => u.owner === 1).map((u) => u.kind);
      expect(mine).toContain('gominolo');
      expect(mine).toContain('trofollo');
      expect(mine).not.toContain('durotan');
      expect(mine.filter((k) => k === 'aldeano')).toHaveLength(6);
      expect(map.buildings.filter((b) => b.owner === 1)).toHaveLength(0);
      // Con lo que traen les llega para el centro urbano.
      const cost = rules.buildings!['centro-urbano']!.cost ?? {};
      const start = map.players[0]!.resources!;
      for (const [res, amount] of Object.entries(cost))
        expect(start[res]).toBeGreaterThanOrEqual(amount);
      expect(inRegion(region('asentamiento'), settlement.x + 1.5, settlement.y + 1.5)).toBe(true);
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      expect(shown(world)).toEqual(['fundar', 'lugar-1']);
      expect(map.objectives.find((o) => o.id === 'fundar')!.optional).toBe(true);
      expect(map.defeat).toEqual([
        { type: 'lose', kind: 'gominolo' },
        { type: 'lose', kind: 'trofollo' },
      ]);
    });

    it('desde la avanzadilla se llega a pie al asentamiento y a los cuatro lugares', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land', 1);
      const start = unit(world, 1, 'gominolo')!;
      const home = zoneAt(grid, start.x, start.y);
      expect(home).toBeGreaterThan(0);
      // En cada lugar, la casilla de en medio (o una al lado, si hay cristales).
      for (const id of ['asentamiento', 'crater', 'piedras', 'cristal', 'pozo']) {
        const { x, y } = centre(id);
        const spots = [0, 1, -1, 2, -2].map((d) => zoneAt(grid, x, y + d));
        expect(
          spots.find((z) => z > 0),
          id,
        ).toBe(home);
      }
      // La Sierra parte el sur: del asentamiento al pozo no se va en línea recta.
      for (const row of map.terrain.slice(50)) expect(row.slice(58, 80)).toContain('r');
    });

    it('se puede fundar el asentamiento: los aldeanos levantan encima un centro urbano', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      const villagers = world.units.filter((u) => u.owner === 1 && u.kind === 'aldeano');
      for (const [k, v] of villagers.entries())
        Object.assign(v, { x: settlement.x + k * 0.6, y: settlement.y + 4.5, path: [] });
      run(world, 2);
      step(world, rules, [
        {
          type: 'build',
          player: 1,
          units: villagers.map((v) => v.id),
          kind: 'centro-urbano',
          x: settlement.x,
          y: settlement.y,
        },
      ]);
      const town = world.buildings.find((b) => b.owner === 1 && b.kind === 'centro-urbano');
      expect(town).toMatchObject({ x: settlement.x, y: settlement.y, built: false });
      for (let t = 0; t < 120 && !town!.built; t += 5) run(world, 5);
      expect(town!.built).toBe(true);
      run(world, 1);
      expect(said(world)).toContain('fundado');
      expect(world.mission!.done).toContain('fundar');
      expect(missionResult(world, rules)).toBeNull();
    });

    it('cada lugar descubre el siguiente: tiene que verlo Gominolo o Trofollo, sin querberos dentro', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      expect(played(world)).toEqual(['llegada']);
      expect(said(world)).toEqual(['objetivos']);
      // Al pozo antes de tiempo: no pasa nada.
      clear(world, 'pozo');
      bring(world, 'gominolo', 'pozo');
      run(world, 2);
      expect(world.script!.variables.lugares).toBe(0);
      // Al cráter, con los querberos dentro o sin ninguno de los dos hermanos: tampoco.
      bring(world, 'gominolo', 'crater');
      run(world, 2);
      expect(world.script!.variables.lugares).toBe(0);
      bring(world, 'gominolo', 'asentamiento');
      clear(world, 'crater');
      bring(world, 'jinete', 'crater');
      run(world, 2);
      expect(world.script!.variables.lugares).toBe(0);

      bring(world, 'gominolo', 'crater');
      run(world, 2);
      expect(world.script!.variables.lugares).toBe(1);
      expect(said(world)).toContain('lugar-1');
      expect(shown(world)).toEqual(['fundar', 'lugar-1', 'lugar-2']);

      let since = world.nextId;
      clear(world, 'piedras');
      bring(world, 'trofollo', 'piedras');
      run(world, 2);
      expect(world.script!.variables.lugares).toBe(2);
      expect(said(world)).toContain('lugar-2');
      expect(shown(world)).toContain('lugar-3');
      const raid = fresh(world, 2, since);
      expect(raid.map((u) => u.kind).sort()).toEqual([
        'acolito-despertado',
        'acolito-despertado',
        'acolito-despertado',
        'sangriento',
        'sangriento',
      ]);
      // Llega por el oeste y va a por el asentamiento.
      const home = centre('asentamiento');
      const away = (u: { x: number; y: number }) => Math.hypot(u.x - home.x, u.y - home.y);
      for (const u of raid) expect(inRegion(region('oeste'), u.x, u.y)).toBe(true);
      const before = raid.map(away);
      run(world, 10);
      for (const [k, u] of raid.entries()) expect(away(u)).toBeLessThan(before[k]! - 5);

      since = world.nextId;
      clear(world, 'cristal');
      bring(world, 'gominolo', 'cristal');
      run(world, 2);
      expect(world.script!.variables.lugares).toBe(3);
      expect(said(world)).toContain('lugar-3');
      expect(shown(world)).toContain('lugar-4');
      const second = fresh(world, 2, since);
      for (const u of second) expect(inRegion(region('sur'), u.x, u.y)).toBe(true);
      expect(second.map((u) => u.kind).sort()).toEqual([
        'acolito-despertado',
        'acolito-despertado',
        'acolito-despertado',
        'blodpum',
        'blodpum',
        'sangriento',
        'sangriento',
      ]);
      expect(missionResult(world, rules)).toBeNull();

      clear(world, 'pozo');
      bring(world, 'trofollo', 'pozo');
      run(world, 2);
      expect(world.script!.variables.lugares).toBe(4);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria' });
      expect(played(world)).toEqual(['llegada', 'primer-sevix']);
    });

    it('en cada lugar cavan querberos', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      for (const id of ['crater', 'piedras', 'cristal', 'pozo']) {
        const there = world.units.filter((u) => u.owner === 2 && inRegion(region(id), u.x, u.y));
        expect(there.length, id).toBeGreaterThanOrEqual(3);
      }
    });

    it('el primer Sevix aparece en el pozo y se esfuma', () => {
      const scene = map.cinematics.find((c) => c.id === 'primer-sevix')!;
      const sevix = scene.actors.find((a) => a.kind === 'sixseven')!;
      expect(inRegion(region('pozo'), sevix.x, sevix.y)).toBe(true);
      const own = scene.events.filter((e) => 'actor' in e && e.actor === sevix.id);
      expect(own.map((e) => e.type)).toEqual(['show', 'move', 'animate', 'hide']);
      const lines = scene.events.filter((e) => e.type === 'line');
      for (let k = 1; k < lines.length; k++) {
        const prev = lines[k - 1]!;
        expect(lines[k]!.at).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
      }
    });

    it('se pierde si cae Gominolo o Trofollo', () => {
      for (const kind of ['gominolo', 'trofollo']) {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        unit(world, 1, kind)!.damage = 1e9;
        removeDestroyed(world, rules);
        run(world, 1);
        expect(missionResult(world, rules), kind).toMatchObject({
          outcome: 'derrota',
          end: 'lose',
        });
      }
    });
  });

  mission('los-escudos', 'Los escudos (M17, acto 2, misión 17)', () => {
    const map = parseMap(durotan.maps['los-escudos']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const unit = (world: World, owner: number, kind: string) =>
      world.units.find((u) => u.owner === owner && u.kind === kind);
    const fresh = (world: World, owner: number, since: number) =>
      world.units.filter((u) => u.owner === owner && u.id >= since);
    const barracks = (world: World) =>
      world.buildings.filter((b) => b.owner === 2 && b.kind === 'cuartel');
    const breakBarracks = (world: World) => {
      for (const b of barracks(world)) b.damage = 1e9;
      removeDestroyed(world, rules);
    };
    /** Salta hasta un segundo antes de `seconds` y deja pasar dos. */
    const reach = (world: World, seconds: number) => {
      world.tick = (seconds - 1) * SIM_TICKS_PER_SECOND;
      run(world, 2);
    };

    it('128 x 128: el campamento de Gominolo y Trofollo ya montado, y la avanzada sevix en el cráter', () => {
      expect([map.width, map.height]).toEqual([128, 128]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['sevix', 2, null, 'nueva-era'],
      ]);
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const camp = region('campamento');
      const mine = world.buildings.filter((b) => b.owner === 1);
      for (const kind of ['centro-urbano', 'cuartel', 'casa', 'granja'])
        expect(mine.map((b) => b.kind)).toContain(kind);
      for (const b of mine) expect(inRegion(camp, b.x, b.y), b.kind).toBe(true);
      for (const kind of ['gominolo', 'trofollo']) {
        const hero = unit(world, 1, kind)!;
        expect(inRegion(camp, hero.x, hero.y)).toBe(true);
      }
      expect(barracks(world)).toHaveLength(2);
      for (const b of barracks(world)) expect(inRegion(region('avanzada'), b.x, b.y)).toBe(true);
      // Dos torres en el borde del cráter, del lado del campamento.
      const towers = world.buildings.filter((b) => b.owner === 2 && b.kind === 'torre');
      expect(towers).toHaveLength(2);
      const crater = centre('avanzada');
      for (const t of towers)
        expect(Math.hypot(t.x + 1 - crater.x, t.y + 1 - crater.y)).toBeLessThan(12);
      expect(
        map.objectives.map((o) => [o.id, o.type, o.type === 'survive' ? o.minutes : null]),
      ).toEqual([
        ['aguantar', 'survive', 18],
        ['avanzada', 'destroy', null],
      ]);
      expect(map.defeat).toEqual([
        { type: 'lose', kind: 'gominolo' },
        { type: 'lose', kind: 'trofollo' },
      ]);
      // Los escudos son el rasgo de la raza: todas sus tropas los llevan.
      const sevix = rules.races!.find((r) => r.id === 'sevix')!;
      const effects = sevix.traits!.flatMap((t) => t.effects.map((e) => e.type));
      expect(effects).toContain('shield');
    });

    it('del cráter al campamento se va a pie: por ahí bajan las oleadas y por ahí se contraataca', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land', 1);
      const zone = (id: string) => {
        const { x, y } = centre(id);
        return [0, 1, -1, 2, -2].map((d) => zoneAt(grid, x, y + d)).find((z) => z > 0);
      };
      const home = zone('campamento');
      expect(home).toBeGreaterThan(0);
      for (const id of ['salida', 'avanzada', 'llegada']) expect(zone(id), id).toBe(home);
    });

    it('cada 95 segundos sale una oleada del pie del cráter hacia el campamento, cada vez más grande', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      expect(played(world)).toEqual(['llegan']);
      expect(said(world)).toEqual(['objetivos']);
      const home = centre('campamento');
      const away = (u: { x: number; y: number }) => Math.hypot(u.x - home.x, u.y - home.y);
      const sizes: number[] = [];
      for (const k of [1, 2, 3, 4, 5]) {
        const minute = k;
        const since = world.nextId;
        reach(world, k * 95);
        const wave = fresh(world, 2, since).filter((u) => !inRegion(region('avanzada'), u.x, u.y));
        for (const u of wave) expect(inRegion(region('salida'), u.x, u.y)).toBe(true);
        sizes.push(wave.length);
        // Y va a por el campamento (que está al lado: llega en unos segundos y se pone a pegar).
        const before = wave.map(away);
        run(world, 10);
        for (const [k, u] of wave.entries()) {
          expect(away(u), `${minute}: ${u.kind}`).toBeLessThan(before[k]!);
          expect(u.task?.type).toBe('attack');
        }
        for (const u of wave) u.damage = 1e9;
        removeDestroyed(world, rules);
      }
      expect(sizes[0]).toBe(3);
      for (let k = 1; k < sizes.length; k++) expect(sizes[k]).toBeGreaterThanOrEqual(sizes[k - 1]!);
      // La última sale pasado el minuto 17, antes de los refuerzos; luego, nada hasta ellos.
      const triggers = map.triggers.filter((t) => t.id.startsWith('oleada-'));
      const times = triggers.map((t) => (t.event.type === 'time' ? t.event.seconds : -1));
      expect(times).toHaveLength(11);
      expect(times.at(-1)).toBe(11 * 95);
    });

    it('con la sexta oleada, hacia el minuto 9 y medio, llegan sus héroes, Yeti y Perla, con su cinemática', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      reach(world, 5 * 95);
      expect(unit(world, 2, 'yeti')).toBeUndefined();
      const since = world.nextId;
      reach(world, 6 * 95);
      const kinds = fresh(world, 2, since).map((u) => u.kind);
      expect(kinds).toContain('yeti');
      expect(kinds).toContain('perla');
      expect(played(world)).toEqual(['llegan', 'heroes']);
      const scene = map.cinematics.find((c) => c.id === 'heroes')!;
      const text = scene.events.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
      expect(text).toContain('escudo');
    });

    it('sin cuarteles en el cráter no salen más oleadas', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      breakBarracks(world);
      run(world, 2);
      expect(said(world)).toContain('avanzada');
      expect(world.mission!.done).toContain('avanzada');
      for (const seconds of [95, 6 * 95, 11 * 95]) {
        const since = world.nextId;
        reach(world, seconds);
        expect(fresh(world, 2, since), `segundo ${seconds}`).toHaveLength(0);
      }
      expect(played(world)).toEqual(['llegan']);
    });

    it('a los 18 minutos llegan los refuerzos de Gonzard por el camino del sur', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      const since = world.nextId;
      reach(world, 18 * 60);
      const help = fresh(world, 1, since);
      expect(help.map((u) => u.kind).sort()).toEqual([
        ...Array<string>(4).fill('arquero'),
        ...Array<string>(3).fill('escudero'),
        ...Array<string>(2).fill('jinete'),
        ...Array<string>(3).fill('soldado'),
      ]);
      for (const u of help) expect(inRegion(region('llegada'), u.x, u.y)).toBe(true);
      expect(said(world)).toContain('refuerzos');
    });

    it('mientras le quede un cuartel, la avanzada repone su guardia cada minuto hasta 10', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const guard = () =>
        world.units.filter((u) => u.owner === 2 && inRegion(region('avanzada'), u.x, u.y));
      run(world, 3);
      expect(guard()).toHaveLength(8);
      reach(world, 60);
      expect(guard()).toHaveLength(10);
      reach(world, 120);
      expect(guard()).toHaveLength(10);
      for (const u of guard().slice(0, 5)) u.damage = 1e9;
      removeDestroyed(world, rules);
      reach(world, 180);
      expect(guard()).toHaveLength(7);
      // Sin cuarteles, ya no.
      breakBarracks(world);
      reach(world, 240);
      expect(guard()).toHaveLength(7);
    });

    it('llegados los refuerzos, contraatacan cada dos minutos mientras les quede un cuartel', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      const salida = (since: number) =>
        fresh(world, 2, since).filter((u) => inRegion(region('salida'), u.x, u.y));
      // Antes de los refuerzos, a los dos minutos justos no sale nada (la oleada es a los 95 s).
      let since = world.nextId;
      reach(world, 16 * 60);
      expect(salida(since)).toHaveLength(0);
      since = world.nextId;
      reach(world, 18 * 60);
      expect(salida(since)).toHaveLength(0);
      since = world.nextId;
      reach(world, 20 * 60);
      expect(
        salida(since)
          .map((u) => u.kind)
          .sort(),
      ).toEqual(['ocno', 'orbital', 'sixseven', 'sixseven', 'sixseven']);
      breakBarracks(world);
      since = world.nextId;
      reach(world, 22 * 60);
      expect(salida(since)).toHaveLength(0);
    });

    it('se gana con los 18 minutos aguantados y la avanzada destruida; los héroes sevix anuncian su flota', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      breakBarracks(world);
      run(world, 2);
      // Sin aguantar los 18 minutos, todavía no.
      expect(missionResult(world, rules)).toBeNull();
      reach(world, 18 * 60);
      run(world, 1);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria' });
      expect(played(world)).toEqual(['llegan', 'retirada']);
      const scene = map.cinematics.find((c) => c.id === 'retirada')!;
      const lines = scene.events.filter((e) => e.type === 'line');
      const text = lines.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
      for (const word of ['flota', 'Tres puertas']) expect(text).toContain(word);
      for (const c of map.cinematics) {
        const own = c.events.filter((e) => e.type === 'line');
        for (let k = 1; k < own.length; k++) {
          const prev = own[k - 1]!;
          expect(own[k]!.at, c.id).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
        }
      }
    });

    it('se pierde si cae Gominolo o Trofollo', () => {
      for (const kind of ['gominolo', 'trofollo']) {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        unit(world, 1, kind)!.damage = 1e9;
        removeDestroyed(world, rules);
        run(world, 1);
        expect(missionResult(world, rules), kind).toMatchObject({
          outcome: 'derrota',
          end: 'lose',
        });
      }
    });
  });
  mission('los-teletransportadores', 'Los teletransportadores (M18, acto 2, misión 18)', () => {
    const map = parseMap(durotan.maps['los-teletransportadores']);
    const GATES = ['oeste', 'norte', 'este'] as const;
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const unit = (world: World, owner: number, kind: string) =>
      world.units.find((u) => u.owner === owner && u.kind === kind);
    const fresh = (world: World, owner: number, since: number) =>
      world.units.filter((u) => u.owner === owner && u.id >= since);
    const gate = (world: World, g: (typeof GATES)[number]) =>
      world.buildings.find(
        (b) =>
          b.owner === 2 &&
          b.kind === 'teletransportador' &&
          inRegion(region(`puerta-${g}`), b.x + 1.5, b.y + 1.5),
      );
    const breakGate = (world: World, g: (typeof GATES)[number]) => {
      gate(world, g)!.damage = 1e9;
      removeDestroyed(world, rules);
    };
    /** Quita a los Sevix de salida (sus guardias), para ver solo lo que llega luego. */
    const clearGuards = (world: World) => {
      world.units = world.units.filter((u) => u.owner !== 2);
    };
    /** Salta hasta un segundo antes de `seconds` y deja pasar dos. */
    const reach = (world: World, seconds: number) => {
      world.tick = (seconds - 1) * SIM_TICKS_PER_SECOND;
      run(world, 2);
    };

    it('96 x 96: el campamento al sur y las tres puertas sevix, cada una con su guardia', () => {
      expect([map.width, map.height]).toEqual([96, 96]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'nueva-era'],
        ['sevix', 2, null, 'nueva-era'],
      ]);
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const camp = region('campamento');
      const mine = world.buildings.filter((b) => b.owner === 1);
      for (const kind of ['centro-urbano', 'cuartel', 'casa', 'almacen'])
        expect(mine.map((b) => b.kind)).toContain(kind);
      for (const b of mine) expect(inRegion(camp, b.x, b.y), b.kind).toBe(true);
      for (const kind of ['gominolo', 'trofollo']) {
        const hero = unit(world, 1, kind)!;
        expect(inRegion(camp, hero.x, hero.y)).toBe(true);
      }
      // Tres teletransportadores, uno en cada puerta, y una guardia en cada una.
      expect(world.buildings.filter((b) => b.kind === 'teletransportador')).toHaveLength(3);
      for (const g of GATES) {
        expect(gate(world, g), g).toBeDefined();
        const guard = world.units.filter(
          (u) => u.owner === 2 && inRegion(region(`puerta-${g}`), u.x, u.y),
        );
        expect(guard.length, g).toBeGreaterThanOrEqual(8);
      }
      expect(world.units.filter((u) => u.owner === 2)).toHaveLength(
        world.units.filter(
          (u) => u.owner === 2 && GATES.some((g) => inRegion(region(`puerta-${g}`), u.x, u.y)),
        ).length,
      );
      expect(map.objectives.map((o) => [o.id, o.type])).toEqual([['puertas', 'destroy']]);
      expect(map.objectives[0]).toMatchObject({ player: 2, kind: 'teletransportador' });
      expect(map.defeat).toEqual([
        { type: 'lose', kind: 'gominolo' },
        { type: 'lose', kind: 'trofollo' },
        { type: 'timeLimit', minutes: 15 },
      ]);
    });

    it('Perla guarda la puerta del norte y Yeti la del este, y hablan cuando llegas', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const perla = unit(world, 2, 'perla')!;
      const yeti = unit(world, 2, 'yeti')!;
      expect(inRegion(region('puerta-norte'), perla.x, perla.y)).toBe(true);
      expect(inRegion(region('puerta-este'), yeti.x, yeti.y)).toBe(true);
      run(world, 3);
      for (const [g, who] of [
        ['norte', 'perla'],
        ['este', 'yeti'],
      ] as const) {
        const { x, y } = centre(`puerta-${g}`);
        Object.assign(unit(world, 1, 'jinete')!, {
          x: x - 5,
          y: y + 4,
          target: null,
          path: [],
          task: null,
        });
        run(world, 2);
        expect(said(world), g).toContain(who);
      }
    });

    it('del campamento se llega a pie a las tres puertas; a la del norte, por el desfiladero o rodeando la cresta', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land', 1);
      const zone = (x: number, y: number) =>
        [0, 1, -1, 2, -2].map((d) => zoneAt(grid, x, y + d)).find((z) => z > 0);
      const home = zone(centre('campamento').x, centre('campamento').y);
      expect(home).toBeGreaterThan(0);
      for (const id of GATES.flatMap((g) => [`puerta-${g}`, `salida-${g}`])) {
        const { x, y } = centre(id);
        expect(zone(x, y), id).toBe(home);
      }
      // La cresta corta el paso de oeste a este, menos por el desfiladero del centro.
      const ridgeRow = (x: number) =>
        [26, 27, 28, 29, 30, 31, 32, 33, 34, 35].some((y) => zoneAt(grid, x + 0.5, y + 0.5) <= 0);
      for (const x of [32, 40, 56, 64]) expect(ridgeRow(x), `x = ${x}`).toBe(true);
      const pass = [26, 27, 28, 29, 30, 31, 32, 33, 34, 35].every(
        (y) => zoneAt(grid, 48.5, y + 0.5) === home,
      );
      expect(pass).toBe(true);
    });

    it('mientras una puerta siga en pie, saca una oleada cada minuto y medio hacia el campamento, cada vez más grande', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      expect(played(world)).toEqual(['puertas']);
      expect(said(world)).toEqual(['objetivos']);
      clearGuards(world);
      const home = centre('campamento');
      const away = (u: { x: number; y: number }) => Math.hypot(u.x - home.x, u.y - home.y);
      const sizes: number[] = [];
      for (const k of [1, 2, 3, 4, 5]) {
        const since = world.nextId;
        reach(world, 90 * k);
        const wave = fresh(world, 2, since);
        for (const g of GATES) {
          const out = wave.filter((u) => inRegion(region(`salida-${g}`), u.x, u.y));
          expect(out.length, `${g}, oleada ${k}`).toBeGreaterThan(0);
        }
        sizes.push(wave.length);
        const before = wave.map(away);
        run(world, 10);
        for (const [n, u] of wave.entries()) {
          expect(away(u), `${k}: ${u.kind}`).toBeLessThan(before[n]!);
        }
        clearGuards(world);
      }
      expect(sizes[0]).toBe(6);
      for (let k = 1; k < sizes.length; k++) expect(sizes[k]).toBeGreaterThanOrEqual(sizes[k - 1]!);
    });

    it('sin su teletransportador, de una puerta ya no sale nadie', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      breakGate(world, 'oeste');
      clearGuards(world);
      run(world, 2);
      const since = world.nextId;
      reach(world, 90);
      const wave = fresh(world, 2, since);
      expect(wave.filter((u) => inRegion(region('salida-oeste'), u.x, u.y))).toHaveLength(0);
      expect(wave.filter((u) => inRegion(region('salida-norte'), u.x, u.y)).length).toBeGreaterThan(
        0,
      );
    });

    it('al llegar a una puerta, por ella llegan dos Sevix a defenderla (una sola vez)', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      clearGuards(world);
      const since = world.nextId;
      reach(world, 20);
      expect(fresh(world, 2, since)).toHaveLength(0);
      const { x, y } = centre('puerta-oeste');
      Object.assign(unit(world, 1, 'jinete')!, {
        x: x + 3,
        y: y + 3,
        target: null,
        path: [],
        task: null,
      });
      reach(world, 40);
      const help = fresh(world, 2, since);
      expect(help.map((u) => u.kind)).toEqual(['sixseven', 'sixseven']);
      for (const u of help) expect(inRegion(region('puerta-oeste'), u.x, u.y)).toBe(true);
      // No vuelven a los 20 segundos, aunque siga habiendo alguien tuyo en la puerta.
      world.units = world.units.filter((u) => !help.includes(u));
      const again = world.nextId;
      Object.assign(unit(world, 1, 'jinete')!, {
        x: x + 3,
        y: y + 3,
        damage: 0,
        target: null,
        path: [],
        task: null,
      });
      reach(world, 60);
      expect(fresh(world, 2, again)).toHaveLength(0);
    });

    it('al caer una puerta, la flota empuja por las que quedan: llegan más a defenderlas', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      clearGuards(world);
      let since = world.nextId;
      breakGate(world, 'oeste');
      run(world, 2);
      expect(world.script!.variables.rotas).toBe(1);
      expect(said(world)).toContain('quedan-dos');
      let push = fresh(world, 2, since);
      expect(push.filter((u) => inRegion(region('puerta-oeste'), u.x, u.y))).toHaveLength(0);
      const first = push.filter((u) => inRegion(region('puerta-norte'), u.x, u.y)).length;
      expect(first).toBeGreaterThan(0);
      expect(push.filter((u) => inRegion(region('puerta-este'), u.x, u.y))).toHaveLength(first);
      clearGuards(world);
      since = world.nextId;
      breakGate(world, 'norte');
      run(world, 2);
      expect(world.script!.variables.rotas).toBe(2);
      expect(said(world)).toContain('queda-una');
      push = fresh(world, 2, since);
      expect(push.every((u) => inRegion(region('puerta-este'), u.x, u.y))).toBe(true);
      expect(push.length).toBeGreaterThan(first);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('avisa de lo que falta para que llegue la flota', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 1);
      for (const minute of [5, 10, 13, 14]) reach(world, minute * 60);
      expect(world.script!.messages.map((m) => m.text)).toEqual([
        'Quedan 10 minutos para que llegue la flota sevix.',
        'Quedan 5 minutos para que llegue la flota sevix.',
        'Quedan 2 minutos para que llegue la flota sevix.',
        '¡Queda un minuto para que llegue la flota sevix!',
      ]);
    });

    it('se gana al romper las tres; la flota llega tarde y un Sevix huye hacia su colonia', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      for (const g of GATES) breakGate(world, g);
      run(world, 2);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria' });
      expect(played(world)).toEqual(['puertas', 'tarde']);
      const scene = map.cinematics.find((c) => c.id === 'tarde')!;
      const text = scene.events.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
      for (const word of ['flota', 'colonia']) expect(text).toContain(word);
      for (const c of map.cinematics) {
        const own = c.events.filter((e) => e.type === 'line');
        for (let k = 1; k < own.length; k++) {
          const prev = own[k - 1]!;
          expect(own[k]!.at, c.id).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
        }
      }
    });

    it('se pierde si cae Gominolo o Trofollo, o al llegar el minuto 15', () => {
      for (const kind of ['gominolo', 'trofollo']) {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        unit(world, 1, kind)!.damage = 1e9;
        removeDestroyed(world, rules);
        run(world, 1);
        expect(missionResult(world, rules), kind).toMatchObject({
          outcome: 'derrota',
          end: 'lose',
        });
      }
      const late = createWorld(mapToWorldOptions(map, 1), rules);
      late.tick = 15 * 60 * SIM_TICKS_PER_SECOND;
      expect(missionResult(late, rules)).toMatchObject({ outcome: 'derrota', end: 'timeLimit' });
    });
  });
  mission('la-colonia', 'La colonia (M19, acto 2, misión 19)', () => {
    const map = parseMap(durotan.maps['la-colonia']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const unit = (world: World, owner: number, kind: string) =>
      world.units.find((u) => u.owner === owner && u.kind === kind);
    const fresh = (world: World, owner: number, since: number) =>
      world.units.filter((u) => u.owner === owner && u.id >= since);
    const towns = (world: World) =>
      world.buildings.filter((b) => b.owner === 2 && b.kind === 'centro-urbano');
    const townIn = (world: World, id: string) =>
      towns(world).find((b) => inRegion(region(id), b.x + 1.5, b.y + 1.5));
    const destroy = (world: World, b: { damage: number } | undefined) => {
      b!.damage = 1e9;
      removeDestroyed(world, rules);
    };
    const send = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(unit(world, 1, kind)!, { x, y, target: null, path: [], task: null });

    it('160 x 160: el campamento al suroeste, en la Etapa Serrana, y la colonia sevix amurallada al noreste, con IA', () => {
      expect([map.width, map.height]).toEqual([160, 160]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'etapa-serrana'],
        ['sevix', 2, 'normal', 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
      ]);
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const camp = region('campamento');
      const mine = world.buildings.filter((b) => b.owner === 1);
      for (const kind of ['centro-urbano', 'cuartel', 'casa', 'almacen'])
        expect(mine.map((b) => b.kind)).toContain(kind);
      for (const b of mine) expect(inRegion(camp, b.x, b.y), b.kind).toBe(true);
      for (const kind of ['gominolo', 'trofollo']) {
        const hero = unit(world, 1, kind)!;
        expect(inRegion(camp, hero.x, hero.y)).toBe(true);
      }
      // La base sevix, dentro de la muralla: dos centros urbanos, dos cuarteles y granjas.
      const colony = region('colonia');
      const theirs = world.buildings.filter((b) => b.owner === 2);
      for (const b of theirs) expect(inRegion(colony, b.x, b.y), b.kind).toBe(true);
      expect(towns(world)).toHaveLength(2);
      expect(townIn(world, 'corazon')).toBeDefined();
      expect(townIn(world, 'barrio-este')).toBeDefined();
      expect(theirs.filter((b) => b.kind === 'cuartel')).toHaveLength(2);
      expect(theirs.filter((b) => b.kind === 'granja').length).toBeGreaterThan(0);
      // La muralla, sus puertas y sus torres son de la guarnición, que guarda cada puerta.
      const wall = world.buildings.filter((b) => b.owner === 3);
      expect(new Set(wall.map((b) => b.kind))).toEqual(new Set(['muralla', 'puerta', 'torre']));
      expect(wall.filter((b) => b.kind === 'puerta')).toHaveLength(4);
      for (const gate of ['puerta-oeste', 'puerta-sur']) {
        const guard = world.units.filter((u) => u.owner === 3 && inRegion(region(gate), u.x, u.y));
        expect(guard.length, gate).toBeGreaterThanOrEqual(10);
        const towers = wall.filter(
          (b) => b.kind === 'torre' && inRegion(region(gate), b.x + 1, b.y + 1),
        );
        expect(towers, gate).toHaveLength(2);
      }
      // TheHitano manda la colonia, en su corazón.
      const hitano = unit(world, 2, 'thehitano')!;
      expect(inRegion(region('corazon'), hitano.x, hitano.y)).toBe(true);
      expect(map.objectives.map((o) => [o.id, o.type, o.optional ?? false])).toEqual([
        ['colonia', 'destroy', false],
        ['hitano', 'destroy', true],
      ]);
      expect(map.objectives[0]).toMatchObject({ player: 2, kind: 'centro-urbano' });
      expect(map.defeat).toEqual([
        { type: 'lose', kind: 'gominolo' },
        { type: 'lose', kind: 'trofollo' },
      ]);
    });

    it('la muralla cierra la colonia: desde el campamento se llega a las dos puertas y al asentamiento libre, pero no dentro', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land', 1);
      const zone = (x: number, y: number) =>
        [0, 1, -1, 2, -2].map((d) => zoneAt(grid, x, y + d)).find((z) => z > 0);
      const home = zone(centre('campamento').x, centre('campamento').y);
      expect(home).toBeGreaterThan(0);
      expect(zone(centre('asentamiento').x, centre('asentamiento').y)).toBe(home);
      expect(zone(92.5, 34)).toBe(home);
      expect(zone(119, 64.5)).toBe(home);
      expect(zone(centre('corazon').x, centre('corazon').y + 6)).not.toBe(home);
      // Rota una puerta, se entra.
      for (const b of world.buildings.filter(
        (b) => b.kind === 'puerta' && inRegion(region('puerta-sur'), b.x, b.y),
      ))
        b.damage = 1e9;
      removeDestroyed(world, rules);
      const open = navGrid(world, rules, 'land', 1);
      expect(zoneAt(open, centre('corazon').x, centre('corazon').y + 6)).toBe(
        zoneAt(open, centre('campamento').x, centre('campamento').y),
      );
    });

    it('mientras aguante su puerta, la guarnición le repone la guardia cada minuto hasta 10', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const guard = (gate: string) =>
        world.units.filter((u) => u.owner === 3 && inRegion(region(gate), u.x, u.y));
      run(world, 1);
      const start = guard('puerta-oeste').length;
      expect(start).toBe(10);
      for (const u of guard('puerta-oeste').slice(0, 6)) u.damage = 1e9;
      removeDestroyed(world, rules);
      world.tick = 59 * SIM_TICKS_PER_SECOND;
      run(world, 2);
      expect(guard('puerta-oeste')).toHaveLength(6);
      // Caen los dos ocnos y los cuatro sixseven: vuelven dos sixseven.
      expect(guard('puerta-oeste').filter((u) => u.kind === 'sixseven')).toHaveLength(2);
      for (const second of [119, 179]) {
        world.tick = second * SIM_TICKS_PER_SECOND;
        run(world, 2);
      }
      expect(guard('puerta-oeste')).toHaveLength(10);
      expect(guard('puerta-sur')).toHaveLength(10);
      // Rota la puerta, ya no.
      for (const b of world.buildings.filter(
        (b) => b.kind === 'puerta' && inRegion(region('puerta-oeste'), b.x, b.y),
      ))
        b.damage = 1e9;
      for (const u of guard('puerta-oeste')) u.damage = 1e9;
      removeDestroyed(world, rules);
      world.tick = 239 * SIM_TICKS_PER_SECOND;
      run(world, 2);
      expect(guard('puerta-oeste')).toHaveLength(0);
    });

    it('la colonia recoge, entrena y sale a atacar sola', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const start = world.units.filter((u) => u.owner === 2 && u.kind !== 'aldeano').length;
      run(world, 4 * 60);
      const army = world.units.filter(
        (u) => u.owner === 2 && u.kind !== 'aldeano' && u.kind !== 'thehitano',
      );
      expect(army.length).toBeGreaterThan(start);
      expect(
        world.units.filter((u) => u.owner === 2 && u.task?.type === 'gather').length,
      ).toBeGreaterThan(4);
    });

    it('dicen el plan al empezar, y hablan al llegar a la muralla y al entrar en la colonia', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      expect(played(world)).toEqual(['colonia']);
      expect(said(world)).toEqual(['objetivos']);
      send(world, 'jinete', { x: 93.5, y: 36.5 });
      run(world, 2);
      expect(said(world)).toEqual(['objetivos', 'muralla']);
      // Una sola vez, aunque luego lleguen a la otra puerta.
      send(world, 'jinete', { x: 116.5, y: 63.5 });
      run(world, 2);
      expect(said(world).filter((d) => d === 'muralla')).toHaveLength(1);
      send(world, 'jinete', { x: 140.5, y: 30.5 });
      run(world, 2);
      expect(said(world)).toContain('dentro');
    });

    it('al caer un centro urbano, del otro salen a recuperarlo (una vez)', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      const since = world.nextId;
      destroy(world, townIn(world, 'corazon'));
      run(world, 2);
      expect(world.script!.variables.caido).toBe(1);
      expect(said(world)).toContain('queda-uno');
      const counter = fresh(world, 2, since).filter((u) => u.kind !== 'aldeano');
      expect(counter.length).toBeGreaterThanOrEqual(8);
      for (const u of counter) expect(inRegion(region('barrio-este'), u.x, u.y), u.kind).toBe(true);
      const target = centre('corazon');
      const before = counter.map((u) => Math.hypot(u.x - target.x, u.y - target.y));
      run(world, 8);
      for (const [n, u] of counter.entries())
        expect(Math.hypot(u.x - target.x, u.y - target.y), u.kind).toBeLessThan(before[n]!);
      expect(missionResult(world, rules)).toBeNull();
      const again = world.nextId;
      run(world, 3);
      expect(fresh(world, 2, again).filter((u) => u.kind === 'ocno')).toHaveLength(0);
    });

    it('TheHitano habla al caer, y derrotarlo es secundario', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      unit(world, 2, 'thehitano')!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      expect(said(world)).toContain('hitano');
      expect(missionResult(world, rules)).toBeNull();
    });

    it('se gana al destruir todos sus centros urbanos; los que quedan huyen hacia el observatorio', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      for (const b of towns(world)) b.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria' });
      expect(played(world)).toEqual(['colonia', 'huida']);
      const scene = map.cinematics.find((c) => c.id === 'huida')!;
      const text = scene.events.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
      for (const word of ['observatorio', 'península', 'señal']) expect(text).toContain(word);
      for (const c of map.cinematics) {
        const own = c.events.filter((e) => e.type === 'line');
        for (let k = 1; k < own.length; k++) {
          const prev = own[k - 1]!;
          expect(own[k]!.at, c.id).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
        }
      }
    });

    it('también cuenta un centro urbano que levanten fuera, en el asentamiento libre', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      const spot = world.nodes.find((n) => n.kind === 'asentamiento')!;
      world.buildings.push({
        ...towns(world)[0]!,
        id: world.nextId++,
        x: spot.x,
        y: spot.y,
      });
      for (const b of towns(world).filter((b) => inRegion(region('colonia'), b.x, b.y)))
        b.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('se pierde si cae Gominolo o Trofollo; no hay límite de tiempo', () => {
      for (const kind of ['gominolo', 'trofollo']) {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        unit(world, 1, kind)!.damage = 1e9;
        removeDestroyed(world, rules);
        run(world, 1);
        expect(missionResult(world, rules), kind).toMatchObject({
          outcome: 'derrota',
          end: 'lose',
        });
      }
      const late = createWorld(mapToWorldOptions(map, 1), rules);
      late.tick = 90 * 60 * SIM_TICKS_PER_SECOND;
      expect(missionResult(late, rules)).toBeNull();
    });
  });
  mission('el-observatorio', 'El observatorio (M20, acto 2, misión 20)', () => {
    const map = parseMap(durotan.maps['el-observatorio']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const unit = (world: World, owner: number, kind: string) =>
      world.units.find((u) => u.owner === owner && u.kind === kind);
    const fresh = (world: World, owner: number, since: number) =>
      world.units.filter((u) => u.owner === owner && u.id >= since);
    const send = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(unit(world, 1, kind)!, { x, y, target: null, path: [], task: null });
    const STEPS = ['pie', 'primera', 'segunda', 'tercera', 'cuarta', 'cima'];
    const observatory = (world: World) => world.buildings.find((b) => b.kind === 'observatorio')!;

    it('96 x 128: Gominolo, Trofollo y su ejército al pie, sin base; el observatorio sevix en la cima', () => {
      expect([map.width, map.height]).toEqual([96, 128]);
      expect(map.players.map((p) => [p.race, p.side, p.ai])).toEqual([
        ['sergones', 1, null],
        ['sevix', 2, null],
      ]);
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      expect(world.buildings.filter((b) => b.owner === 1)).toHaveLength(0);
      const mine = world.units.filter((u) => u.owner === 1);
      for (const kind of ['gominolo', 'trofollo', 'soldado', 'lancero', 'arquero', 'jinete'])
        expect(mine.map((u) => u.kind)).toContain(kind);
      for (const u of mine) expect(inRegion(region('pie'), u.x, u.y), u.kind).toBe(true);
      expect(mine.some((u) => u.kind === 'aldeano')).toBe(false);
      // El observatorio, de los Sevix, junto a la explanada de arriba.
      const obs = observatory(world);
      expect(obs.owner).toBe(2);
      expect(inRegion(region('arriba'), obs.x + 1.5, obs.y + 1.5)).toBe(true);
      // Hay guardia en cada terraza y en la cima.
      for (const id of STEPS.slice(1)) {
        const guard = world.units.filter((u) => u.owner === 2 && inRegion(region(id), u.x, u.y));
        expect(guard.length, id).toBeGreaterThanOrEqual(7);
      }
      // Llegar arriba y, luego, mantener la cima ocho minutos mientras arde la señal.
      expect(map.objectives.map((o) => [o.id, o.type, o.hidden])).toEqual([
        ['arriba', 'variable', false],
        ['senal', 'variable', true],
      ]);
      expect(map.objectives[1]).toMatchObject({ name: 'senal', op: '>=', value: 480 });
      expect(map.defeat).toEqual([
        { type: 'lose', kind: 'gominolo' },
        { type: 'lose', kind: 'trofollo' },
      ]);
    });

    it('un solo camino: de cada terraza se sube a la siguiente por su rampa, cada vez más alta', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land', 1);
      const zone = (x: number, y: number) =>
        [0, 1, -1, 2, -2].map((d) => zoneAt(grid, x, y + d)).find((z) => z > 0);
      const foot = zone(46.5, 116.5);
      expect(foot).toBeGreaterThan(0);
      for (const id of STEPS) expect(zone(centre(id).x, centre(id).y + 1), id).toBe(foot);
      // Las terrazas van subiendo (la altura media de su suelo).
      const ground = (id: string) => {
        const r = region(id);
        let sum = 0;
        let n = 0;
        for (let y = r.y; y < r.y + r.height; y++)
          for (let x = r.x; x < r.x + r.width; x++) {
            if (map.terrain[y]![x] === 'r') continue;
            sum += Number(map.heights[y]![x]);
            n++;
          }
        return sum / n;
      };
      const levels = STEPS.map(ground);
      for (let k = 1; k < levels.length; k++)
        expect(levels[k]!, STEPS[k]).toBeGreaterThan(levels[k - 1]!);
      // Entre dos terrazas, roca salvo en la rampa: cada risco tiene un solo paso.
      for (const [y, gap] of [
        [93, [76, 81]],
        [75, [14, 19]],
        [57, [72, 77]],
        [39, [22, 27]],
        [21, [56, 61]],
      ] as const) {
        const open = [...map.terrain[y]!].flatMap((c, x) => (c === 'r' ? [] : [x]));
        expect(Math.min(...open), `y ${y}`).toBe(gap[0]);
        expect(Math.max(...open), `y ${y}`).toBe(gap[1]);
      }
    });

    it('cuentan el plan al empezar y, cada minuto y medio, bajan Sevix de la cima a por ellos', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      expect(played(world)).toEqual(['montana']);
      expect(said(world)).toEqual(['objetivos']);
      run(world, 85);
      const since = world.nextId;
      run(world, 4);
      expect(said(world)).toContain('bajan');
      const wave = fresh(world, 2, since);
      expect(wave.length).toBe(4);
      for (const u of wave) expect(inRegion(region('cima'), u.x, u.y), u.kind).toBe(true);
      // Bajan por el camino.
      run(world, 40);
      for (const u of wave) expect(inRegion(region('cima'), u.x, u.y), u.kind).toBe(false);
      // A los tres minutos, otra vez y con más.
      const again = world.nextId;
      run(world, 180 - 129 + 2);
      expect(fresh(world, 2, again).filter((u) => u.kind === 'ocno').length).toBeGreaterThanOrEqual(
        1,
      );
      expect(fresh(world, 2, again).length).toBe(6);
    });

    it('a mitad de camino hablan, y al llegar a la cuarta terraza dejan de bajar', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      send(world, 'jinete', { x: 40.5, y: 52.5 });
      run(world, 2);
      expect(said(world)).toContain('mitad');
      const since = world.nextId;
      send(world, 'jinete', { x: 40.5, y: 35.5 });
      run(world, 2);
      expect(said(world)).toContain('cuarta');
      // Ya no bajan más: se quedan arriba, con la guardia del observatorio.
      run(world, 200);
      expect(fresh(world, 2, since)).toHaveLength(0);
      const guard = world.units.filter(
        (u) => u.owner === 2 && inRegion(region('arriba'), u.x, u.y),
      );
      expect(guard.length).toBeGreaterThanOrEqual(7);
    });

    /**
     * Pasada la cuarta terraza (ya no bajan de la cima), sin Sevix y con los dos
     * hermanos arriba (para que no los maten en el test).
     */
    const onTop = () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      send(world, 'jinete', { x: 40.5, y: 35.5 });
      run(world, 2);
      world.units = world.units.filter((u) => u.owner !== 2);
      const top = centre('arriba');
      send(world, 'gominolo', { x: top.x, y: top.y + 3 });
      send(world, 'trofollo', { x: top.x + 1, y: top.y + 3 });
      run(world, 2);
      return world;
    };
    const clear = (world: World) => (world.units = world.units.filter((u) => u.owner !== 2));

    it('con uno solo de los hermanos arriba no basta; con los dos, toman el observatorio y encienden la señal', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 3);
      world.units = world.units.filter((u) => u.owner !== 2);
      const top = centre('arriba');
      send(world, 'gominolo', { x: top.x, y: top.y + 3 });
      run(world, 3);
      expect(missionResult(world, rules)).toBeNull();
      expect(observatory(world).owner).toBe(2);
      expect(world.script!.variables.arriba).toBe(0);
      send(world, 'trofollo', { x: top.x + 1, y: top.y + 3 });
      run(world, 3);
      expect(world.script!.variables.arriba).toBe(1);
      expect(observatory(world).owner).toBe(1);
      expect(said(world)).toContain('prende');
      // Aún no se gana: ahora hay que mantener la cima hasta que arda la señal.
      expect(world.mission!.objectives.find((o) => o.id === 'senal')!.hidden).toBe(false);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('la señal solo arde con alguno de los suyos junto al observatorio y ningún Sevix; a los ocho minutos se gana', () => {
      const world = onTop();
      const lit = () => world.script!.variables.senal!;
      run(world, 10);
      expect(lit()).toBeGreaterThanOrEqual(9);
      // Con un Sevix arriba, se para.
      const before = lit();
      const top = centre('arriba');
      spawnUnit(world, rules, { owner: 2, kind: 'sixseven', x: top.x - 6, y: top.y - 3 });
      run(world, 5);
      expect(lit()).toBe(before);
      // Sin nadie de los suyos arriba, también (los dos, en la cima pero lejos del observatorio).
      clear(world);
      send(world, 'gominolo', { x: 61.5, y: 17.5 });
      send(world, 'trofollo', { x: 62.5, y: 17.5 });
      expect(inRegion(region('arriba'), 61.5, 17.5)).toBe(false);
      run(world, 5);
      expect(lit()).toBe(before);
      send(world, 'gominolo', { x: top.x, y: top.y + 3 });
      run(world, 3);
      expect(lit()).toBeGreaterThan(before);
      // Hasta que arde ocho minutos (y hablan a la mitad y casi al final).
      while (lit() < 479) {
        clear(world);
        run(world, 1);
      }
      expect(said(world)).toEqual(expect.arrayContaining(['media', 'casi']));
      // Con un aviso por minuto.
      expect(world.script!.messages.map((m) => m.text)).toEqual(
        [1, 2, 3, 4, 5, 6, 7].map((k) => `La señal ya lleva ${k} de 8 minutos ardiendo.`),
      );
      expect(missionResult(world, rules)).toBeNull();
      clear(world);
      run(world, 2);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria' });
      expect(played(world)).toEqual(['montana', 'senal']);
    });

    it('mientras arde, cada minuto suben Sevix por la cuarta terraza a apagarla, y cada dos, más', () => {
      const world = onTop();
      // Al siguiente minuto justo.
      run(world, 60 - ((world.tick / SIM_TICKS_PER_SECOND) % 60) - 1);
      const since = world.nextId;
      run(world, 2);
      const wave = fresh(world, 2, since);
      expect(wave.map((u) => u.kind).sort()).toEqual([
        'orbital',
        'sixseven',
        'sixseven',
        'sixseven',
      ]);
      for (const u of wave) expect(inRegion(region('subida'), u.x, u.y), u.kind).toBe(true);
      expect(said(world)).toContain('suben');
      // Van a por la cima.
      run(world, 20);
      for (const u of wave) expect(inRegion(region('subida'), u.x, u.y), u.kind).toBe(false);
      // Al minuto siguiente (el segundo), los de siempre y, además, un ocno y una punta.
      clear(world);
      run(world, 120 - world.tick / SIM_TICKS_PER_SECOND - 1);
      const again = world.nextId;
      run(world, 2);
      const kinds = fresh(world, 2, again)
        .map((u) => u.kind)
        .sort();
      expect(kinds).toEqual([
        'ocno',
        'orbital',
        'punta-asteroidal',
        'sixseven',
        'sixseven',
        'sixseven',
      ]);
    });

    it('cada dos minutos llegan por el pie refuerzos del campamento: dos soldados y dos arqueros', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      run(world, 118);
      const since = world.nextId;
      run(world, 3);
      const first = fresh(world, 1, since);
      expect(first.map((u) => u.kind).sort()).toEqual(['arquero', 'arquero', 'soldado', 'soldado']);
      for (const u of first) expect(inRegion(region('llegada'), u.x, u.y), u.kind).toBe(true);
      expect(said(world)).toContain('refuerzos');
      const again = world.nextId;
      run(world, 120);
      expect(fresh(world, 1, again)).toHaveLength(4);
    });

    it('al final se ve la península, los Sevix se van con los Querberos y Durotan ve la señal: empieza el acto 3', () => {
      const scene = map.cinematics.find((c) => c.id === 'senal')!;
      const text = scene.events.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
      for (const word of [
        'península',
        'Querberos',
        'señal',
        'Durotan',
        'por el este',
        'por el oeste',
      ])
        expect(text).toContain(word);
      const lines = scene.events.filter((e) => e.type === 'line');
      expect(lines.at(-1)).toMatchObject({
        character: 'narrador',
        text: expect.stringContaining('Empieza la reconquista de Gonzard') as string,
      });
      expect(lines.some((e) => e.type === 'line' && e.character === 'durotan')).toBe(true);
      expect(scene.events.some((e) => e.type === 'camera' && e.zoom === 0.5)).toBe(true);
      for (const c of map.cinematics) {
        const own = c.events.filter((e) => e.type === 'line');
        for (let k = 1; k < own.length; k++) {
          const prev = own[k - 1]!;
          expect(own[k]!.at, c.id).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
        }
      }
    });

    it('se pierde si cae Gominolo o Trofollo; no hay límite de tiempo', () => {
      for (const kind of ['gominolo', 'trofollo']) {
        const world = createWorld(mapToWorldOptions(map, 1), rules);
        run(world, 1);
        unit(world, 1, kind)!.damage = 1e9;
        removeDestroyed(world, rules);
        run(world, 1);
        expect(missionResult(world, rules), kind).toMatchObject({
          outcome: 'derrota',
          end: 'lose',
        });
      }
      const late = createWorld(mapToWorldOptions(map, 1), rules);
      late.tick = 90 * 60 * SIM_TICKS_PER_SECOND;
      expect(missionResult(late, rules)).toBeNull();
    });
  });

  mission('la-costa-del-oeste', 'La costa del oeste (M21, acto 3, misión 21)', () => {
    const map = parseMap(durotan.maps['la-costa-del-oeste']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const building = (world: World, owner: number, kind: string) =>
      world.buildings.find((b) => b.owner === owner && b.kind === kind);
    const fresh = (world: World, owner: number, since: number) =>
      world.units.filter((u) => u.owner === owner && u.id >= since);
    const army = (owner: number, where: string) =>
      map.units.filter((u) => u.owner === owner && inRegion(region(where), u.x, u.y));
    const clear = (world: World, owner: number, where?: string) =>
      (world.units = world.units.filter(
        (u) => u.owner !== owner || (where && !inRegion(region(where), u.x, u.y)),
      ));
    /** Quita de en medio a un edificio, como si lo hubieran destruido. */
    const raze = (world: World, owner: number, kind: string) => {
      world.buildings = world.buildings.filter((b) => b.owner !== owner || b.kind !== kind);
    };
    const move = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === kind)!,
        {
          x,
          y,
          target: null,
          path: [],
          task: null,
        },
      );
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    /**
     * La playa, tomada, y sin que la IA de los Sevix ni los Querberos molesten (sus
     * edificios siguen en pie).
     */
    const landed = () => {
      const world = start();
      for (const p of world.players) p.ai = null;
      clear(world, 2);
      clear(world, 4);
      clear(world, 3, 'playa');
      move(world, 'durotan', centre('playa'));
      run(world, 2);
      return world;
    };

    it('144 x 128: Durotan, el Carterista y su flota contra los Sevix del cabo, su guarnición y un puesto querbero', () => {
      expect([map.width, map.height]).toEqual([144, 128]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'etapa-serrana'],
        ['sevix', 2, 'normal', 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
        ['querberos', 2, null, 'etapa-serrana'],
      ]);
      const mine = map.units.filter((u) => u.owner === 1);
      expect(mine.filter((u) => ['durotan', 'carterista'].includes(u.kind))).toHaveLength(2);
      expect(mine.filter((u) => u.kind === 'galera')).toHaveLength(4);
      expect(mine.filter((u) => u.kind === 'aldeano')).toHaveLength(10);
      expect(map.buildings.some((b) => b.owner === 1)).toBe(false);
      // Con lo que traen hay para el centro urbano y para empezar.
      expect(map.players[0]!.resources?.madera).toBeGreaterThanOrEqual(300 + 150);
      expect(map.players[0]!.resources?.oro).toBeGreaterThanOrEqual(200);
      // Por ahora solo se ve el primer objetivo.
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['playa']);
      expect(map.objectives.filter((o) => o.optional).map((o) => o.id)).toEqual([
        'caserios',
        'puesto',
      ]);
    });

    it('del banco de arena a la playa se cruza andando, y al cabo solo se llega por los dos pasos', () => {
      const zone = (terrain: string[], ...places: { x: number; y: number }[]) => {
        const world = createWorld(mapToWorldOptions({ ...map, terrain }, 1), rules);
        const grid = navGrid(world, rules, 'land');
        return places.map((p) => zoneAt(grid, Math.floor(p.x), Math.floor(p.y)));
      };
      const places = [centre('banco'), centre('playa'), { x: 65, y: 48 }];
      const [bank, beach, cape] = zone(map.terrain, ...places);
      expect(bank).toBeGreaterThan(0);
      expect(beach).toBe(bank);
      expect(cape).toBe(bank);
      // Con los dos pasos cerrados (roca), el cabo queda aparte: por la orilla no se rodea.
      const shut = map.terrain.map((row, y) =>
        [...row]
          .map((c, x) =>
            y >= 52 && y <= 57 && ((x >= 62 && x <= 68) || (x >= 100 && x <= 106)) ? 'r' : c,
          )
          .join(''),
      );
      const [, south, north] = zone(shut, ...places);
      expect(south).toBeGreaterThan(0);
      expect(north).not.toBe(south);
      // Cada paso, con sus dos torres y su guardia.
      expect(map.buildings.filter((b) => b.owner === 3 && b.kind === 'torre')).toHaveLength(4);
    });

    it('al empezar cuenta los dos frentes y avisa de que es el acto más difícil', () => {
      const world = start();
      run(world, 1);
      expect(played(world)).toEqual(['entrada']);
      expect(said(world)).toEqual(['objetivos']);
      const scene = map.cinematics.find((c) => c.id === 'entrada')!;
      const text = scene.events.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
      for (const word of ['Acto 3', 'puertas malditas', 'por el este', 'por el oeste'])
        expect(text).toContain(word);
      const plan = map.dialogs.find((d) => d.id === 'objetivos')!;
      expect(plan.lines[0]!.text).toContain('el más difícil');
      for (const c of map.cinematics) {
        const own = c.events.filter((e) => e.type === 'line');
        for (let k = 1; k < own.length; k++) {
          const prev = own[k - 1]!;
          expect(own[k]!.at, c.id).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
        }
      }
    });

    it('la playa tiene más guardia que tropa trae Durotan; al tomarla salen los demás objetivos', () => {
      const guard = army(3, 'playa');
      expect(guard).toHaveLength(18);
      const world = start();
      run(world, 1);
      move(world, 'durotan', centre('playa'));
      run(world, 1);
      expect(world.script!.variables.fase).toBe(0);
      const later = landed();
      expect(later.script!.variables.fase).toBe(1);
      expect(said(later)).toContain('playa');
      for (const id of ['aldea', 'puerta', 'cabo'])
        expect(objective(later, id).hidden, id).toBe(false);
      expect(missionResult(later, rules)).toBeNull();
    });

    /** Levanta el centro urbano en el asentamiento del prado, con todos los aldeanos. */
    const settle = (world: World) => {
      const builders = world.units.filter((u) => u.owner === 1 && u.kind === 'aldeano');
      for (const u of builders) Object.assign(u, { x: 58.5, y: 87.5, path: [], target: null });
      run(world, 1);
      const units = builders.map((u) => u.id);
      const at = map.nodes.find((n) => n.kind === 'asentamiento')!;
      step(world, rules, [
        { type: 'build', player: 1, units, kind: 'centro-urbano', x: at.x, y: at.y },
      ]);
      expect(building(world, 1, 'centro-urbano')).toBeDefined();
      run(world, 60);
    };

    it('al levantar el centro urbano, los Sevix y los Querberos se juntan contra él, y salen los caseríos', () => {
      const world = landed();
      settle(world);
      expect(played(world)).toEqual(['entrada', 'humo']);
      expect(said(world)).toContain('fundada');
      expect(objective(world, 'caserios').hidden).toBe(false);
    });

    it('por el teletransportador llegan Sevix cada cuatro minutos desde el 8, mientras esté en pie', () => {
      const world = landed();
      run(world, 8 * 60 - 3 - world.tick / SIM_TICKS_PER_SECOND);
      const since = world.nextId;
      run(world, 5);
      const first = fresh(world, 2, since).filter((u) => inRegion(region('puerta'), u.x, u.y));
      expect(first.map((u) => u.kind).sort()).toEqual(['orbital', 'sixseven', 'sixseven']);
      raze(world, 2, 'teletransportador');
      run(world, 2);
      expect(said(world)).toContain('puerta-rota');
      const again = world.nextId;
      run(world, 240);
      expect(
        fresh(world, 2, again).filter((u) => inRegion(region('puerta'), u.x, u.y)),
      ).toHaveLength(0);
    });

    it('los Querberos llegan por el camino en el minuto 10 y luego cada 5, hasta que arde su cuartel', () => {
      const world = landed();
      run(world, 598 - world.tick / SIM_TICKS_PER_SECOND);
      expect(fresh(world, 4, 0)).toHaveLength(0);
      run(world, 4);
      const first = fresh(world, 4, 0);
      expect(first).toHaveLength(5);
      expect(said(world)).toContain('querberos');
      expect(objective(world, 'puesto').hidden).toBe(false);
      // Vienen hacia el prado.
      const from = first.map((u) => u.x);
      run(world, 10);
      first.forEach((u, k) => expect(u.x).toBeLessThan(from[k]!));
      clear(world, 4);
      run(world, 898 - world.tick / SIM_TICKS_PER_SECOND);
      const since = world.nextId;
      run(world, 4);
      expect(fresh(world, 4, since)).toHaveLength(8);
      clear(world, 4);
      raze(world, 4, 'cuartel');
      run(world, 2);
      expect(said(world)).toContain('sin-puesto');
      const again = world.nextId;
      run(world, 302);
      expect(fresh(world, 4, again)).toHaveLength(0);
    });

    it('de su muelle salen dos barcos hacia la bahía cada siete minutos; sin muelle, no', () => {
      const world = landed();
      run(world, 418 - world.tick / SIM_TICKS_PER_SECOND);
      run(world, 4);
      const ships = world.units.filter((u) => u.owner === 2 && u.kind === 'barco-sevix');
      expect(ships).toHaveLength(2);
      expect(said(world)).toContain('velas');
      const from = ships.map((u) => u.y);
      run(world, 10);
      ships.forEach((u, k) => expect(u.y).toBeGreaterThan(from[k]!));
      clear(world, 2);
      raze(world, 2, 'muelle');
      const since = world.nextId;
      run(world, 420);
      expect(fresh(world, 2, since).filter((u) => u.kind === 'barco-sevix')).toHaveLength(0);
    });

    it('al caer la guardia de un caserío, sus casas y cuatro vecinos se pasan a Durotan', () => {
      const world = landed();
      for (const [k, place] of ['caserio-sur', 'caserio-este'].entries()) {
        expect(army(3, place).length).toBeGreaterThanOrEqual(5);
        clear(world, 3, place);
        world.units = world.units.filter(
          (u) => u.owner !== 3 || !inRegion(region(place), u.x, u.y),
        );
        move(world, 'durotan', { x: centre(place).x, y: centre(place).y + 6 });
        const since = world.nextId;
        run(world, 2);
        expect(fresh(world, 1, since).map((u) => u.kind)).toEqual(Array(4).fill('aldeano'));
        const own = world.buildings.filter(
          (b) => b.owner === 1 && inRegion(region(place), b.x + 1, b.y + 1),
        );
        expect(own.map((b) => b.kind).sort(), place).toEqual([
          'casa',
          'casa',
          'granero',
          'granja',
          'granja',
        ]);
        expect(world.script!.variables.caserios).toBe(k + 1);
        expect(said(world)).toContain(place);
      }
    });

    it('se gana con la aldea en pie, sin teletransportador y sin centros urbanos sevix; el final lleva a la costa del este', () => {
      const world = landed();
      raze(world, 2, 'teletransportador');
      raze(world, 2, 'centro-urbano');
      run(world, 1);
      // Falta la primera aldea.
      expect(missionResult(world, rules)).toBeNull();
      settle(world);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria' });
      expect(played(world)).toContain('final');
      const scene = map.cinematics.find((c) => c.id === 'final')!;
      const lines = scene.events.filter((e) => e.type === 'line');
      expect(lines.at(-1)!.character).toBe('narrador');
      expect(lines.at(-1)!.text).toContain('Al otro lado de la península');
    });

    it('se pierde si cae Durotan o el Carterista; no hay límite de tiempo', () => {
      for (const kind of ['durotan', 'carterista']) {
        const world = start();
        run(world, 1);
        world.units.find((u) => u.owner === 1 && u.kind === kind)!.damage = 1e9;
        removeDestroyed(world, rules);
        run(world, 1);
        expect(missionResult(world, rules), kind).toMatchObject({
          outcome: 'derrota',
          end: 'lose',
        });
      }
      const late = start();
      late.tick = 90 * 60 * SIM_TICKS_PER_SECOND;
      expect(missionResult(late, rules)).toBeNull();
    });
  });

  mission('la-costa-del-este', 'La costa del este (M22, acto 3, misión 22)', () => {
    const map = parseMap(durotan.maps['la-costa-del-este']);
    const FORTS = ['playa', 'loma', 'cabo'];
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const fresh = (world: World, owner: number, since: number) =>
      of(world, owner).filter((u) => u.id >= since);
    const clear = (world: World, owner: number, where?: string) => {
      const gone = new Set(of(world, owner, where).map((u) => u.id));
      world.units = world.units.filter((u) => !gone.has(u.id));
    };
    const raze = (world: World, owner: number, kind: string) => {
      world.buildings = world.buildings.filter((b) => b.owner !== owner || b.kind !== kind);
    };
    const move = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === kind)!,
        {
          x,
          y,
          target: null,
          path: [],
          task: null,
        },
      );
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    /** Toma un fortín sin pelea: sin su guardia ni su mensajero, y con Gominolo dentro. */
    const take = (world: World, id: string) => {
      clear(world, 4, `fortin-${id}`);
      clear(world, 3, `fortin-${id}`);
      const { x, y } = centre(`fortin-${id}`);
      move(world, 'gominolo', { x: x + 4, y });
      run(world, 2);
    };
    /** Los tres fortines, tomados, y el campamento sin tropa (sus edificios siguen en pie). */
    const dawn = () => {
      const world = start();
      clear(world, 2);
      for (const id of FORTS) take(world, id);
      return world;
    };

    it('136 x 112: los hermanos y su tropa, sin aldea, contra tres fortines y un campamento sin IA', () => {
      expect([map.width, map.height]).toEqual([136, 112]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
      ]);
      const mine = map.units.filter((u) => u.owner === 1);
      expect(mine.filter((u) => ['gominolo', 'trofollo'].includes(u.kind))).toHaveLength(2);
      expect(mine.filter((u) => u.kind === 'jinete')).toHaveLength(4);
      expect(mine.some((u) => u.kind === 'aldeano')).toBe(false);
      expect(map.buildings.some((b) => b.owner === 1)).toBe(false);
      expect(mine.every((u) => inRegion(region('desembarco'), u.x, u.y))).toBe(true);
      // Un mensajero en cada fortín.
      for (const id of FORTS) {
        const waiting = map.units.filter(
          (u) => u.owner === 4 && inRegion(region(`fortin-${id}`), u.x, u.y),
        );
        expect(waiting, id).toHaveLength(1);
      }
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual([
        ...FORTS,
        'mensajeros',
      ]);
      expect(map.objectives.filter((o) => o.optional).map((o) => o.id)).toEqual([
        'mensajeros',
        'cantera',
      ]);
    });

    it('el río solo se cruza por los tres vados', () => {
      const zone = (terrain: string[], ...places: { x: number; y: number }[]) => {
        const world = createWorld(mapToWorldOptions({ ...map, terrain }, 1), rules);
        const grid = navGrid(world, rules, 'land');
        return places.map((p) => zoneAt(grid, Math.floor(p.x), Math.floor(p.y)));
      };
      const places = [centre('desembarco'), centre('salida')];
      const [beach, camp] = zone(map.terrain, ...places);
      expect(beach).toBeGreaterThan(0);
      expect(camp).toBe(beach);
      // Con los tres vados hondos, el campamento queda al otro lado.
      const deep = map.terrain.map((row, y) =>
        [...row]
          .map((c, x) =>
            c === 's' && x >= 40 && x <= 52 && [26, 51, 76].some((f) => Math.abs(y - f) <= 3)
              ? 'p'
              : c,
          )
          .join(''),
      );
      const [east, west] = zone(deep, ...places);
      expect(west).toBeGreaterThan(0);
      expect(west).not.toBe(east);
    });

    it('al empezar cuenta lo de los mensajeros, y ninguna línea pisa a otra', () => {
      const world = start();
      run(world, 3);
      expect(played(world)).toEqual(['entrada']);
      expect(said(world)).toEqual(['objetivos']);
      expect(vars(world)).toMatchObject({ atacado: 0, alarmas: 0, 'sin-aviso': 0 });
      const scene = map.cinematics.find((c) => c.id === 'entrada')!;
      const text = scene.events.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
      for (const word of ['al otro lado de la península', 'tres fortines', 'mensajero'])
        expect(text).toContain(word);
      for (const c of map.cinematics) {
        const own = c.events.filter((e) => e.type === 'line');
        for (let k = 1; k < own.length; k++) {
          const prev = own[k - 1]!;
          expect(own[k]!.at, c.id).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
        }
      }
    });

    it('si entran en un fortín, sale su mensajero hacia el campamento, y si llega, viene una columna', () => {
      const world = start();
      clear(world, 3, 'fortin-playa');
      const runner = of(world, 4, 'fortin-playa')[0]!;
      const others = of(world, 4).filter((u) => u.id !== runner.id);
      move(world, 'gominolo', { x: 85.5, y: 88.5 });
      run(world, 2);
      clear(world, 1, 'fortin-playa');
      expect(vars(world)).toMatchObject({ 'aviso-playa': 1, atacado: 1 });
      expect(said(world)).toContain('sale');
      const from = runner.x;
      run(world, 8);
      expect(runner.x).toBeLessThan(from - 4);
      // Los de los otros fortines no se mueven.
      expect(
        others.every((u) => FORTS.some((id) => inRegion(region(`fortin-${id}`), u.x, u.y))),
      ).toBe(true);
      const since = world.nextId;
      run(world, 90);
      expect(vars(world).alarmas).toBe(1);
      expect(said(world)).toContain('alarma');
      expect(runner.owner).toBe(2);
      const column = fresh(world, 2, since);
      expect(column).toHaveLength(8);
      expect(objective(world, 'mensajeros').optional).toBe(true);
      expect(world.mission!.done).not.toContain('mensajeros');
    });

    it('también sale si cae alguien de la guardia desde fuera', () => {
      const world = start();
      run(world, 2);
      expect(vars(world)['aviso-cabo']).toBe(0);
      const guard = of(world, 3, 'fortin-cabo')[0]!;
      world.units = world.units.filter((u) => u.id !== guard.id);
      run(world, 2);
      expect(vars(world)).toMatchObject({ 'aviso-cabo': 1, 'aviso-loma': 0, atacado: 3 });
    });

    it('si caen los tres mensajeros se cumple el secundario; si uno llega, ya no', () => {
      const world = start();
      const [first, ...rest] = of(world, 4);
      first!.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 3);
      expect(said(world)).toContain('cazado');
      expect(world.mission!.done).not.toContain('mensajeros');
      for (const u of rest) u.damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 3);
      expect(world.mission!.done).toContain('mensajeros');
      expect(missionResult(world, rules)).toBeNull();
      const late = start();
      vars(late).atacado = 1;
      Object.assign(of(late, 4)[0]!, centre('campamento'));
      run(late, 3);
      expect(vars(late).alarmas).toBe(1);
      for (const u of of(late, 4)) u.damage = 1e9;
      removeDestroyed(late, rules);
      run(late, 3);
      expect(late.mission!.done).not.toContain('mensajeros');
    });

    it('al caer un fortín, sus edificios y sus presos se pasan a Gonzard', () => {
      const world = start();
      const freed: Record<string, number> = { playa: 5, loma: 10, cabo: 6 };
      for (const [k, id] of FORTS.entries()) {
        const theirs = world.buildings.filter(
          (b) => b.owner === 3 && inRegion(region(`fortin-${id}`), b.x + 1, b.y + 1),
        );
        expect(theirs.length, id).toBeGreaterThanOrEqual(3);
        const since = world.nextId;
        take(world, id);
        expect(
          theirs.every((b) => b.owner === 1),
          id,
        ).toBe(true);
        expect(
          fresh(world, 1, since).filter((u) => !u.kind.startsWith('gom')),
          id,
        ).toHaveLength(freed[id]!);
        expect(vars(world).fortines).toBe(k + 1);
        expect(said(world)).toContain(id);
      }
      expect(objective(world, 'cantera').hidden).toBe(false);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('la cantera: ocho presos más', () => {
      const world = start();
      clear(world, 3, 'cantera');
      move(world, 'gominolo', { x: 58, y: 95 });
      const since = world.nextId;
      run(world, 3);
      expect(fresh(world, 1, since)).toHaveLength(8);
      expect(world.mission!.done).toContain('cantera');
    });

    it('con los tres amanece: seis oleadas hacia la loma, más grandes por cada mensajero que llegó', () => {
      const wave = (alarms: number) => {
        const world = dawn();
        expect(played(world)).toEqual(['entrada', 'amanece']);
        expect(said(world)).toContain('aguantar');
        expect(objective(world, 'alba').hidden).toBe(false);
        vars(world).alarmas = alarms;
        vars(world).alba = 43;
        const since = world.nextId;
        run(world, 3);
        return { world, troops: fresh(world, 2, since) };
      };
      expect(wave(0).troops).toHaveLength(6);
      expect(wave(1).troops).toHaveLength(10);
      expect(wave(3).troops).toHaveLength(18);
      // Van hacia la loma.
      const { world, troops } = wave(0);
      const from = troops.map((u) => u.x);
      run(world, 8);
      troops.forEach((u, k) => expect(u.x).toBeGreaterThan(from[k]!));
      // En la quinta viene Habitación.
      vars(world).alba = 344;
      run(world, 3);
      expect(of(world, 2).some((u) => u.kind === 'habitacion')).toBe(true);
      expect(said(world)).toContain('jefe');
      expect(map.triggers.filter((t) => /^oleada-\d$/.test(t.id))).toHaveLength(6);
    });

    it('sin su teletransportador no salen más oleadas', () => {
      const world = dawn();
      raze(world, 2, 'teletransportador');
      const since = world.nextId;
      vars(world).alba = 43;
      run(world, 5);
      expect(fresh(world, 2, since)).toHaveLength(0);
      expect(said(world)).toContain('puerta-rota');
    });

    it('si cae el centro urbano de la loma antes de que vuelva la flota, se pierde', () => {
      const world = dawn();
      run(world, 6);
      expect(missionResult(world, rules)).toBeNull();
      raze(world, 1, 'centro-urbano');
      run(world, 2);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', end: 'script' });
    });

    it('a los ocho minutos vuelve la flota con refuerzos, y se gana al acabar con el campamento', () => {
      const world = dawn();
      vars(world).alba = 479;
      // Sin la última oleada, para mirar solo la flota.
      world.script!.triggers = world.script!.triggers.filter((t) => !t.id.startsWith('oleada'));
      const since = world.nextId;
      run(world, 3);
      expect(world.mission!.done).toContain('alba');
      expect(played(world)).toEqual(['entrada', 'amanece', 'flota']);
      expect(said(world)).toContain('cruzar');
      expect(objective(world, 'campamento').hidden).toBe(false);
      const fleet = fresh(world, 1, since);
      expect(fleet).toHaveLength(17);
      expect(fleet.filter((u) => u.kind === 'catapulta')).toHaveLength(2);
      // Ya no se pierde por la loma: queda el campamento.
      raze(world, 1, 'centro-urbano');
      raze(world, 2, 'teletransportador');
      run(world, 2);
      expect(missionResult(world, rules)).toBeNull();
      raze(world, 2, 'centro-urbano');
      run(world, 2);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria' });
      expect(played(world)).toContain('final');
    });

    it('el campamento repone su guardia por su puerta, pero no sin fin', () => {
      const world = dawn();
      vars(world).fase = 2;
      run(world, 92);
      expect(of(world, 2)).toHaveLength(3);
      run(world, 90 * 14);
      const guard = of(world, 2).length;
      expect(guard).toBeGreaterThan(20);
      expect(guard).toBeLessThanOrEqual(30);
    });

    it('se pierde si cae Gominolo o Trofollo', () => {
      for (const kind of ['gominolo', 'trofollo']) {
        const world = start();
        run(world, 1);
        world.units.find((u) => u.owner === 1 && u.kind === kind)!.damage = 1e9;
        removeDestroyed(world, rules);
        run(world, 1);
        expect(missionResult(world, rules), kind).toMatchObject({
          outcome: 'derrota',
          end: 'lose',
        });
      }
    });
  });

  mission('los-campos-tomados', 'Los campos tomados (M23, acto 3, misión 23)', () => {
    const map = parseMap(durotan.maps['los-campos-tomados']);
    const FIELDS = ['vado', 'molino', 'trigales', 'manzanar', 'vina'];
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const fresh = (world: World, owner: number, since: number) =>
      of(world, owner).filter((u) => u.id >= since);
    const clear = (world: World, owner: number, where?: string) => {
      const gone = new Set(of(world, owner, where).map((u) => u.id));
      world.units = world.units.filter((u) => !gone.has(u.id));
    };
    const raze = (world: World, owner: number, kind: string) => {
      world.buildings = world.buildings.filter((b) => b.owner !== owner || b.kind !== kind);
    };
    const buildings = (world: World, owner: number, where: string) =>
      world.buildings.filter(
        (b) => b.owner === owner && inRegion(region(where), b.x + 0.5, b.y + 0.5),
      );
    const move = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === kind)!,
        { x, y, target: null, path: [], task: null },
      );
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    /** Toma un campo (o la granja) sin pelea: sin su guardia y con un jinete dentro. */
    const take = (world: World, id: string) => {
      clear(world, 3, id);
      const { x, y } = centre(id);
      move(world, 'jinete', { x: x + 1, y: y + 1 });
      run(world, 2);
    };
    /** La granja, recuperada, y el mapa sin más tropa enemiga que la que se diga. */
    const settled = () => {
      const world = start();
      take(world, 'granja');
      return world;
    };

    it('128 x 128: llegan sin aldea; la granja y los cinco campos, con guardia sevix', () => {
      expect([map.width, map.height]).toEqual([128, 128]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
        ['querberos', 2, null, 'etapa-serrana'],
      ]);
      const mine = map.units.filter((u) => u.owner === 1);
      expect(mine.filter((u) => ['durotan', 'carterista'].includes(u.kind))).toHaveLength(2);
      expect(mine.filter((u) => u.kind === 'aldeano')).toHaveLength(8);
      expect(map.buildings.some((b) => b.owner === 1)).toBe(false);
      for (const id of FIELDS) {
        const guard = map.units.filter((u) => u.owner === 3 && inRegion(region(id), u.x, u.y));
        expect(guard.length, id).toBeGreaterThanOrEqual(11);
        const barns = map.buildings.filter(
          (b) => b.kind === 'granero' && inRegion(region(id), b.x, b.y),
        );
        expect(barns, id).toHaveLength(1);
      }
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['granja']);
      expect(map.objectives.filter((o) => o.optional).map((o) => o.id)).toEqual([
        'sin-perder',
        'bolsa',
      ]);
    });

    it('es el sitio del M01: el río en diagonal, con la granja abajo y la hacienda donde los espías', () => {
      const first = parseMap(durotan.maps['lecciones-en-la-granja']);
      const farm = first.regions.find((r) => r.id === 'granja')!;
      const spies = first.regions.find((r) => r.id === 'campamento')!;
      const mid = (r: { x: number; y: number; width: number; height: number }) => ({
        x: r.x + r.width / 2,
        y: r.y + r.height / 2,
      });
      // El doble de grande: cada sitio cae cerca de donde estaba.
      for (const [old, now] of [
        [mid(farm), centre('granja')],
        [mid(spies), centre('hacienda')],
      ] as const) {
        expect(Math.hypot(old.x * 2 - now.x, old.y * 2 - now.y)).toBeLessThan(14);
      }
    });

    it('se cruza el río solo por los tres vados', () => {
      const zones = (terrain: string[]) => {
        const world = createWorld(mapToWorldOptions({ ...map, terrain }, 1), rules);
        const grid = navGrid(world, rules, 'land');
        // Por un camino, para no caer encima de un edificio.
        return [
          [12, 87],
          [94, 28],
        ].map(([x, y]) => zoneAt(grid, x!, y!));
      };
      const [west, east] = zones(map.terrain);
      expect(west).toBeGreaterThan(0);
      expect(east).toBe(west);
      const deep = map.terrain.map((row, y) =>
        [...row]
          .map((c, x) =>
            c === 's' &&
            [
              [34, 27],
              [66, 60],
              [98, 90],
            ].some(([fx, fy]) => Math.hypot(x - fx!, y - fy!) <= 8)
              ? 'p'
              : c,
          )
          .join(''),
      );
      const [left, right] = zones(deep);
      expect(left).toBeGreaterThan(0);
      expect(right).toBeGreaterThan(0);
      expect(right).not.toBe(left);
    });

    it('empieza con la cinemática y el primer diálogo, y ninguna línea pisa a otra', () => {
      const world = start();
      run(world, 3);
      expect(played(world)).toEqual(['entrada']);
      expect(said(world)).toEqual(['objetivos']);
      expect(vars(world)).toMatchObject({ granja: 0, sacos: 0, campos: 0 });
      for (const c of map.cinematics) {
        const own = c.events.filter((e) => e.type === 'line');
        for (let k = 1; k < own.length; k++) {
          const prev = own[k - 1]!;
          expect(own[k]!.at, c.id).toBeGreaterThanOrEqual(prev.at + prev.duration - 0.01);
        }
      }
    });

    it('al caer la guardia de la granja, la aldea entera pasa a Gonzard con seis vecinos', () => {
      const world = start();
      const theirs = buildings(world, 3, 'granja');
      expect(theirs.map((b) => b.kind)).toContain('centro-urbano');
      const since = world.nextId;
      take(world, 'granja');
      expect(theirs.every((b) => b.owner === 1)).toBe(true);
      expect(fresh(world, 1, since).filter((u) => u.kind === 'aldeano')).toHaveLength(6);
      run(world, 1);
      expect(world.mission!.done).toEqual(['granja']);
      expect(missionResult(world, rules)).toBeNull();
      expect(objective(world, 'cosecha').hidden).toBe(false);
      expect(objective(world, 'puerta').hidden).toBe(true);
      expect(said(world)).toContain('granja');
    });

    it('un campo sin guardia pasa a Gonzard: edificios, cuatro vecinos la primera vez, sacos y comida', () => {
      const world = settled();
      // Lejos de la granja y de los demás, para no contar otra cosa.
      const theirs = buildings(world, 3, 'molino');
      const since = world.nextId;
      take(world, 'molino');
      expect(vars(world)).toMatchObject({ molino: 1, campos: 1 });
      expect(theirs.length).toBeGreaterThanOrEqual(6);
      expect(theirs.every((b) => b.owner === 1)).toBe(true);
      expect(fresh(world, 1, since)).toHaveLength(4);
      const before = vars(world).sacos!;
      run(world, 60);
      expect(vars(world).sacos! - before).toBe(24);
      // Cada campo da comida, sin contar lo que recojan.
      const food = map.triggers.find((t) => t.id === 'comida-molino')!;
      expect(food.actions).toEqual([
        { type: 'resources', player: 1, resource: 'comida', amount: 15 },
      ]);
    });

    it('si se queda sin nadie y entran los Sevix, lo recuperan, y se puede volver a ganar', () => {
      const world = settled();
      take(world, 'molino');
      clear(world, 1, 'molino');
      run(world, 3);
      // Vacío del todo, sigue siendo de Gonzard.
      expect(vars(world).molino).toBe(1);
      const { x, y } = centre('molino');
      Object.assign(of(world, 3)[0]!, { x: x + 1, y: y + 1, target: null, path: [], task: null });
      run(world, 2);
      expect(vars(world)).toMatchObject({ molino: 0, perdidos: 1 });
      expect(buildings(world, 1, 'molino')).toHaveLength(0);
      expect(buildings(world, 3, 'molino').length).toBeGreaterThanOrEqual(6);
      const sacks = vars(world).sacos;
      run(world, 10);
      expect(vars(world).sacos).toBe(sacks);
      // La segunda vez no salen más vecinos.
      const since = world.nextId;
      clear(world, 3, 'molino');
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === 'soldado')!,
        {
          x: x + 1,
          y: y + 1,
          target: null,
          path: [],
          task: null,
        },
      );
      run(world, 2);
      expect(vars(world)).toMatchObject({ molino: 1, campos: 1 });
      expect(fresh(world, 1, since)).toHaveLength(0);
    });

    it('las columnas van por turno a los campos de Gonzard, y sin ninguno no se acumulan', () => {
      const world = settled();
      take(world, 'molino');
      take(world, 'manzanar');
      const since = world.nextId;
      run(world, 105);
      const column = fresh(world, 3, since);
      expect(column).toHaveLength(8);
      expect(said(world)).toContain('columna');
      // El turno empieza en el vado, que no es suyo: pasa al molino.
      expect(vars(world).turno).toBe(3);
      // Con los dos perdidos, espera una sola columna en la hacienda.
      clear(world, 3);
      clear(world, 1, 'molino');
      clear(world, 1, 'manzanar');
      Object.assign(vars(world), { molino: 0, manzanar: 0 });
      run(world, 700);
      expect(of(world, 3, 'salida').length).toBeLessThanOrEqual(8);
    });

    it('los Querberos bajan por el norte a por la granja', () => {
      const world = settled();
      world.tick = 598 * SIM_TICKS_PER_SECOND;
      const since = world.nextId;
      run(world, 4);
      const troops = fresh(world, 4, since);
      expect(troops).toHaveLength(5);
      expect(said(world)).toContain('querberos');
      const from = troops.map((u) => u.y);
      run(world, 10);
      troops.forEach((u, k) => expect(u.y).toBeGreaterThan(from[k]!));
    });

    it('con el molino, el Carterista se acuerda de su pozo: 300 de oro', () => {
      const world = settled();
      expect(objective(world, 'bolsa').hidden).toBe(true);
      take(world, 'molino');
      expect(objective(world, 'bolsa').hidden).toBe(false);
      const gold = world.players[0]!.resources.oro!;
      move(world, 'carterista', centre('pozo'));
      run(world, 2);
      expect(world.mission!.done).toContain('bolsa');
      expect(world.players[0]!.resources.oro! - gold).toBeGreaterThanOrEqual(300);
      expect(said(world)).toContain('bolsa');
      run(world, 5);
      expect(world.players[0]!.resources.oro! - gold).toBeLessThan(600);
    });

    it('con mil sacos se levantan los vecinos, y la hacienda deja de reponer su guardia', () => {
      const world = settled();
      take(world, 'molino');
      vars(world).sacos = 999;
      const since = world.nextId;
      run(world, 6);
      expect(world.mission!.done).toEqual(expect.arrayContaining(['cosecha', 'sin-perder']));
      expect(played(world)).toEqual(['entrada', 'cosecha']);
      expect(said(world)).toContain('asalto');
      expect(objective(world, 'puerta').hidden).toBe(false);
      expect(objective(world, 'hacienda').hidden).toBe(false);
      expect(fresh(world, 1, since)).toHaveLength(14);
      expect(fresh(world, 3, since)).toHaveLength(18);
      clear(world, 2);
      run(world, 130);
      expect(of(world, 2)).toHaveLength(0);
      // Antes, sí: por la puerta vienen los que faltan.
      const early = settled();
      clear(early, 2);
      run(early, 62);
      expect(of(early, 2).length).toBeGreaterThanOrEqual(3);
    });

    it('perder un campo quita el secundario, no la misión', () => {
      const world = settled();
      take(world, 'molino');
      Object.assign(vars(world), { sacos: 999, perdidos: 1 });
      run(world, 6);
      expect(world.mission!.done).toContain('cosecha');
      expect(world.mission!.done).not.toContain('sin-perder');
      expect(missionResult(world, rules)).toBeNull();
    });

    it('se gana con la cosecha y sin la hacienda; el final mira hacia la ciudad', () => {
      const world = settled();
      take(world, 'molino');
      raze(world, 2, 'teletransportador');
      raze(world, 2, 'centro-urbano');
      run(world, 3);
      expect(missionResult(world, rules)).toBeNull();
      vars(world).sacos = 999;
      run(world, 6);
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'victoria', end: 'objectives' });
      expect(played(world)).toContain('final');
      const scene = map.cinematics.find((c) => c.id === 'final')!;
      const text = scene.events.map((e) => (e.type === 'line' ? e.text : '')).join(' ');
      expect(text).toContain('mis hijos están al otro lado');
      expect(text).toContain('el paso de las torres');
    });

    it('se pierde si cae Durotan o el Carterista', () => {
      for (const kind of ['durotan', 'carterista']) {
        const world = start();
        run(world, 1);
        world.units.find((u) => u.owner === 1 && u.kind === kind)!.damage = 1e9;
        removeDestroyed(world, rules);
        run(world, 1);
        expect(missionResult(world, rules), kind).toMatchObject({
          outcome: 'derrota',
          end: 'lose',
        });
      }
    });
  });

  mission('el-paso-de-las-torres', 'El paso de las torres (M24, acto 3, misión 24)', () => {
    const map = parseMap(durotan.maps['el-paso-de-las-torres']);
    const LINES = ['linea-1', 'linea-2', 'linea-3'];
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const fresh = (world: World, owner: number, since: number) =>
      of(world, owner).filter((u) => u.id >= since);
    const clear = (world: World, owner: number, where?: string) => {
      const gone = new Set(of(world, owner, where).map((u) => u.id));
      world.units = world.units.filter((u) => !gone.has(u.id));
    };
    const buildings = (world: World, owner: number, kind: string, where?: string) =>
      world.buildings.filter(
        (b) =>
          b.owner === owner &&
          b.kind === kind &&
          (!where || inRegion(region(where), b.x + 0.5, b.y + 0.5)),
      );
    const raze = (world: World, kind: string, where?: string) => {
      const gone = new Set(buildings(world, 2, kind, where).map((b) => b.id));
      world.buildings = world.buildings.filter((b) => !gone.has(b.id));
      world.obstacleRevision++;
    };
    const move = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === kind)!,
        { x, y, target: null, path: [], task: null },
      );
    /** En ese segundo de la misión, sin patrullas por en medio. */
    const start = (second = 0) => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      world.tick = second * SIM_TICKS_PER_SECOND;
      return world;
    };

    it('168 x 92: los dos hermanos con su campamento, y tres líneas de torres sin IA', () => {
      expect([map.width, map.height]).toEqual([168, 92]);
      expect(map.players.map((p) => [p.race, p.side, p.ai, p.age])).toEqual([
        ['sergones', 1, null, 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
        ['sevix', 2, null, 'etapa-serrana'],
        ['querberos', 2, null, 'etapa-serrana'],
      ]);
      const mine = map.units.filter((u) => u.owner === 1);
      expect(mine.filter((u) => ['gominolo', 'trofollo'].includes(u.kind))).toHaveLength(2);
      expect(mine.filter((u) => u.kind === 'aldeano')).toHaveLength(12);
      // Las máquinas no están: llegan con la caravana.
      expect(mine.filter((u) => ['catapulta', 'ariete'].includes(u.kind))).toHaveLength(0);
      const world = start();
      expect(LINES.map((id) => buildings(world, 2, 'torre', id).length)).toEqual([3, 5, 4]);
      expect(LINES.map((id) => buildings(world, 2, 'puerta', id).length)).toEqual([2, 2, 2]);
      expect(buildings(world, 2, 'fortaleza', 'linea-3')).toHaveLength(1);
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['linea-1']);
      expect(map.objectives.filter((o) => o.optional).map((o) => o.id)).toEqual([
        'caravana',
        'cantera',
        'piedra',
      ]);
    });

    it('las murallas cierran el paso, y la senda rodea la segunda línea', () => {
      const world = start();
      const zones = () => {
        const grid = navGrid(world, rules, 'land', 1);
        const at = (id: string) => {
          const { x, y } = centre(id);
          return zoneAt(grid, Math.floor(x), Math.floor(y));
        };
        return ['ante-1', 'valle-1', 'valle-2', 'patio'].map(at);
      };
      const [camp, first, second, fort] = zones();
      expect(camp).toBeGreaterThan(0);
      expect(first).not.toBe(camp);
      // Del primer valle al segundo, por la senda, sin pasar por la puerta.
      expect(second).toBe(first);
      expect(fort).not.toBe(second);
      expect(fort).not.toBe(camp);
      // Con las puertas abiertas (las tres), todo queda unido.
      world.buildings = world.buildings.filter((b) => b.kind !== 'puerta');
      world.obstacleRevision++;
      expect(new Set(zones()).size).toBe(1);
    });

    it('la caravana llega a los cinco minutos por la costa, y los OCNO salen a por ella', () => {
      const world = start(298);
      const since = world.nextId;
      run(world, 4);
      const caravan = fresh(world, 1, since);
      expect(caravan.map((u) => u.kind).sort()).toEqual([
        'aldeano',
        'aldeano',
        'ariete',
        'ariete',
        'catapulta',
        'catapulta',
      ]);
      expect(objective(world, 'caravana').hidden).toBe(false);
      expect(said(world)).toContain('caravana');
      run(world, 8);
      expect(of(world, 3).filter((u) => u.kind === 'ocno')).toHaveLength(5);
      expect(said(world)).toContain('asalto-caravana');
    });

    it('si llega entera, cumple; si cae una máquina por el camino, ya no, aunque se haga otra', () => {
      const safe = start(298);
      run(safe, 4);
      for (const u of of(safe, 1).filter((u) => ['catapulta', 'ariete'].includes(u.kind))) {
        Object.assign(u, { x: 140.5, y: 50.5, target: null, path: [], task: null });
      }
      run(safe, 2);
      expect(vars(safe).caravana).toBe(2);
      expect(safe.mission!.done).toContain('caravana');
      expect(said(safe)).toContain('llega');

      const broken = start(298);
      run(broken, 4);
      const lost = of(broken, 1).find((u) => u.kind === 'catapulta')!;
      broken.units = broken.units.filter((u) => u !== lost);
      run(broken, 2);
      expect(vars(broken).caravana).toBe(-1);
      expect(said(broken)).toContain('sin-caravana');
      for (const kind of ['catapulta', 'catapulta', 'ariete', 'ariete']) {
        spawnUnit(broken, rules, { kind, owner: 1, x: 140.5, y: 50.5 });
      }
      run(broken, 2);
      expect(broken.mission!.done).not.toContain('caravana');
    });

    it('al caer las torres de una línea, la muralla y la puerta pasan a Gonzard y sale la siguiente', () => {
      const world = start();
      run(world, 2);
      clear(world, 2);
      raze(world, 'torre', 'linea-1');
      run(world, 2);
      expect(vars(world)['linea-1']).toBe(1);
      expect(buildings(world, 2, 'puerta', 'linea-1')).toHaveLength(0);
      expect(buildings(world, 1, 'puerta', 'linea-1')).toHaveLength(2);
      expect(objective(world, 'linea-2').hidden).toBe(false);
      expect(objective(world, 'cantera').hidden).toBe(false);
      expect(said(world)).toContain('linea-1');
      expect(missionResult(world, rules)).toBeNull();
      raze(world, 'torre', 'linea-2');
      run(world, 2);
      expect(vars(world)['linea-2']).toBe(1);
      expect(objective(world, 'fortaleza').hidden).toBe(false);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('las torres de la segunda línea vuelven de una en una mientras haya piedra', () => {
      const world = start();
      run(world, 2);
      raze(world, 'torre', 'torre-1');
      raze(world, 'torre', 'torre-4');
      run(world, 45);
      expect(buildings(world, 2, 'torre', 'linea-2')).toHaveLength(3);
      run(world, 10);
      expect(buildings(world, 2, 'torre', 'linea-2')).toHaveLength(4);
      expect(said(world)).toContain('levantan');
      expect(objective(world, 'piedra').hidden).toBe(false);
      run(world, 52);
      expect(buildings(world, 2, 'torre', 'linea-2')).toHaveLength(5);
      // Sin almacén, la que cae se queda en el suelo.
      raze(world, 'almacen');
      raze(world, 'torre', 'torre-1');
      run(world, 120);
      expect(buildings(world, 2, 'torre', 'linea-2')).toHaveLength(4);
      expect(world.mission!.done).toContain('piedra');
      expect(said(world)).toContain('piedra');
    });

    it('la cantera: sin sus guardias salen los presos y cuentan lo de la senda', () => {
      const world = start();
      run(world, 2);
      clear(world, 2, 'cantera');
      run(world, 2);
      // Sin nadie allí, aún no.
      expect(vars(world).cantera).toBe(0);
      const since = world.nextId;
      move(world, 'jinete', centre('cantera'));
      run(world, 2);
      expect(vars(world).cantera).toBe(1);
      expect(fresh(world, 1, since).map((u) => u.kind)).toHaveLength(8);
      expect(buildings(world, 1, 'casa', 'cantera')).toHaveLength(1);
      expect(objective(world, 'piedra').hidden).toBe(false);
      expect(said(world)).toContain('cantera');
    });

    it('las patrullas bajan cada tres minutos, cada vez de más adentro y con más gente', () => {
      const world = start();
      run(world, 2);
      const patrol = () => {
        clear(world, 3);
        vars(world).reloj = 179;
        const since = world.nextId;
        run(world, 3);
        return fresh(world, 3, since);
      };
      const first = patrol();
      expect(first).toHaveLength(6);
      expect(first.every((u) => u.x > 85)).toBe(true);
      vars(world)['linea-1'] = 1;
      const second = patrol();
      expect(second).toHaveLength(10);
      expect(second.every((u) => u.x > 45 && u.x < 70)).toBe(true);
      vars(world)['linea-2'] = 1;
      const third = patrol();
      expect(third).toHaveLength(14);
      expect(third.every((u) => u.x < 45)).toBe(true);
    });

    it('los Querberos llegan por el norte a los once minutos', () => {
      const world = start(658);
      const since = world.nextId;
      run(world, 4);
      expect(fresh(world, 4, since)).toHaveLength(5);
      expect(said(world)).toContain('querberos');
    });

    it('se gana al destruir la fortaleza; sin Gominolo o sin Trofollo, se pierde', () => {
      const world = start();
      run(world, 1);
      expect(played(world)).toEqual(['entrada']);
      raze(world, 'torre');
      run(world, 3);
      expect(missionResult(world, rules)).toBeNull();
      raze(world, 'fortaleza');
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(played(world)).toEqual(['entrada', 'final']);

      for (const kind of ['gominolo', 'trofollo']) {
        const lost = start();
        run(lost, 1);
        lost.units = lost.units.filter((u) => u.kind !== kind);
        expect(missionResult(lost, rules)).toMatchObject({ outcome: 'derrota', kind });
      }
    });
  });

  mission('el-encargo', 'El encargo (M25, acto 3, misión 25)', () => {
    const map = parseMap(durotan.maps['el-encargo']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const clear = (world: World, owner: number, where?: string) => {
      const gone = new Set(of(world, owner, where).map((u) => u.id));
      world.units = world.units.filter((u) => !gone.has(u.id));
    };
    const move = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === kind)!,
        { x, y, target: null, path: [], task: null },
      );
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    /** Sin Querberos, para que nadie estorbe. */
    const calm = () => {
      const world = start();
      run(world, 1);
      clear(world, 4);
      return world;
    };
    /** Con las capas puestas, como al secarse la colada. */
    const disguised = () => {
      const world = calm();
      vars(world).sol = 91;
      run(world, 2);
      clear(world, 2, 'lavanderia');
      clear(world, 2, 'segundo-turno');
      return world;
    };
    const zone = (world: World, id: string) => {
      const { x, y } = centre(id);
      return zoneAt(navGrid(world, rules, 'land', 1), Math.floor(x), Math.floor(y));
    };

    it('176 x 84: el Carterista con escolta y sin aldea, y los mismos Sevix en dos bandos', () => {
      expect([map.width, map.height]).toEqual([176, 84]);
      expect(map.players.map((p) => [p.race, p.side, p.ai])).toEqual([
        ['sergones', 1, null],
        ['sevix', 2, null],
        ['sevix', 1, null],
        ['querberos', 2, null],
      ]);
      const mine = map.units.filter((u) => u.owner === 1);
      expect(mine).toHaveLength(16);
      expect(mine.filter((u) => u.kind === 'carterista')).toHaveLength(1);
      expect(mine.filter((u) => u.kind === 'jinete')).toHaveLength(2);
      // Al empezar, ninguno está ya en el bando de los que no sospechan.
      expect(map.units.filter((u) => u.owner === 3)).toHaveLength(0);
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['capas', 'corral']);
      expect(map.objectives.filter((o) => o.optional).map((o) => o.id)).toEqual([
        'corral',
        'sin-alarma',
        'escolta',
      ]);
    });

    it('sin capas no se pasa del puente, y en el control mandan a la lavandería', () => {
      const world = calm();
      expect(zone(world, 'entrada')).not.toBe(zone(world, 'control'));
      move(world, 'jinete', centre('control'));
      run(world, 2);
      expect(said(world)).toContain('control');
      expect(vars(world).disfraz).toBe(0);
    });

    it('las capas: sin guardia hay que esperar a que se sequen, y viene el segundo turno', () => {
      const world = calm();
      clear(world, 2, 'lavanderia');
      run(world, 2);
      expect(vars(world).sol).toBe(0);
      move(world, 'carterista', centre('lavanderia'));
      run(world, 3);
      expect(said(world)).toContain('mojadas');
      expect(vars(world).capas).toBe(0);
      const since = world.nextId;
      run(world, 30);
      expect(world.units.filter((u) => u.owner === 2 && u.id >= since)).toHaveLength(7);
      expect(said(world)).toContain('segundo-turno');
      // Si se van todos, dejan de secarse.
      move(world, 'carterista', { x: 10.5, y: 48.5 });
      run(world, 1);
      const dry = vars(world).sol!;
      run(world, 5);
      expect(vars(world).sol).toBe(dry);
    });

    it('con las capas, los Sevix del arrabal ni atacan ni cierran el puente', () => {
      const world = disguised();
      expect(vars(world)).toMatchObject({ capas: 1, disfraz: 1 });
      expect(of(world, 2, 'arrabal')).toHaveLength(0);
      expect(of(world, 3, 'arrabal').length).toBeGreaterThan(20);
      expect(zone(world, 'entrada')).toBe(zone(world, 'control'));
      expect(objective(world, 'arrabal').hidden).toBe(false);
      expect(missionResult(world, rules)).toBeNull();
      // Pasar al lado de la guardia no cuesta nada.
      move(world, 'carterista', { x: 48.5, y: 48.5 });
      run(world, 10);
      expect(world.units.find((u) => u.kind === 'carterista')!.damage).toBe(0);
      // La puerta del este sigue cerrada: piden la contraseña.
      expect(zone(world, 'detras')).not.toBe(zone(world, 'puerta-este'));
    });

    it('la alarma salta por un caballo en la plaza, por quedarse mirando y por pelear en la calle', () => {
      const horse = disguised();
      move(horse, 'jinete', centre('plaza'));
      run(horse, 2);
      expect(vars(horse)).toMatchObject({ disfraz: 0, alarma: 1 });
      expect(said(horse)).toEqual(expect.arrayContaining(['caballo', 'alarma']));
      expect(of(horse, 3)).toHaveLength(0);

      const stare = disguised();
      move(stare, 'arquero', centre('plaza'));
      run(stare, 28);
      expect(said(stare)).toContain('mirando');
      expect(vars(stare).alarma).toBe(0);
      run(stare, 20);
      expect(vars(stare).alarma).toBe(1);

      const fight = disguised();
      move(fight, 'arquero', centre('ronda-oeste'));
      const dog = spawnUnit(fight, rules, {
        kind: 'acolito-despertado',
        owner: 4,
        x: centre('ronda-oeste').x + 1,
        y: centre('ronda-oeste').y,
      });
      spawnUnit(fight, rules, { kind: 'acolito-despertado', owner: 4, x: 108.5, y: 60.5 });
      expect(dog).not.toBeNull();
      run(fight, 12);
      expect(vars(fight).alarma).toBe(1);
    });

    it('la contraseña: hacen falta las dos mitades, la de la panadera y la del herrero', () => {
      const world = disguised();
      move(world, 'carterista', centre('puerta-este'));
      run(world, 2);
      expect(said(world)).toContain('media');
      move(world, 'carterista', centre('panaderia'));
      run(world, 2);
      expect(vars(world)).toMatchObject({ mitades: 1, pan: 1 });
      expect(of(world, 1).filter((u) => u.kind === 'soldado')).toHaveLength(4);
      move(world, 'carterista', centre('herreria'));
      run(world, 2);
      // Mientras hace memoria, llega una ronda.
      expect(of(world, 4)).toHaveLength(6);
      expect(vars(world).mitades).toBe(1);
      clear(world, 4);
      run(world, 62);
      expect(vars(world).mitades).toBe(2);
      expect(said(world)).toContain('recuerda');
      clear(world, 4);
      move(world, 'carterista', centre('puerta-este'));
      run(world, 2);
      expect(said(world)).toContain('contrasena');
      expect(of(world, 2, 'puesto')).toHaveLength(0);
      expect(zone(world, 'detras')).toBe(zone(world, 'puerta-este'));
    });

    it('la abuela enseña su agujero si le llevan pan, y sirve también con la alarma', () => {
      const world = disguised();
      Object.assign(vars(world), { disfraz: 0, alarma: 1 });
      move(world, 'carterista', centre('abuela'));
      run(world, 2);
      expect(said(world)).toContain('sin-pan');
      expect(vars(world).cavar).toBe(0);
      vars(world).pan = 1;
      run(world, 2);
      expect(said(world)).toContain('abuela');
      const closed = zone(world, 'abuela');
      const east = () => zoneAt(navGrid(world, rules, 'land', 1), 131, 28);
      expect(east()).not.toBe(closed);
      clear(world, 4);
      run(world, 62);
      expect(said(world)).toContain('abierto');
      expect(east()).toBe(zone(world, 'abuela'));
    });

    it('al salir al campo se acaba el disfraz y los persiguen', () => {
      const world = disguised();
      move(world, 'jinete', { x: 138.5, y: 44.5 });
      run(world, 2);
      expect(vars(world)).toMatchObject({ disfraz: 0, paso: 1, limpio: 1 });
      expect(world.mission!.done).toEqual(expect.arrayContaining(['arrabal', 'sin-alarma']));
      expect(of(world, 3)).toHaveLength(0);
      expect(objective(world, 'molino').hidden).toBe(false);
      expect(missionResult(world, rules)).toBeNull();
      const since = world.nextId;
      run(world, 62);
      expect(world.units.filter((u) => u.owner !== 1 && u.id >= since).length).toBe(6);
    });

    it('se gana al llegar el Carterista al molino, aunque no haya capas; si cae, se pierde', () => {
      const world = calm();
      expect(played(world)).toEqual(['entrada']);
      move(world, 'jinete', { x: 138.5, y: 44.5 });
      run(world, 2);
      move(world, 'jinete', centre('molino'));
      run(world, 3);
      expect(missionResult(world, rules)).toBeNull();
      move(world, 'carterista', centre('molino'));
      run(world, 3);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.mission!.done).toContain('escolta');
      expect(played(world)).toEqual(['entrada', 'final']);

      const lost = start();
      run(lost, 1);
      lost.units = lost.units.filter((u) => u.kind !== 'carterista');
      expect(missionResult(lost, rules)).toMatchObject({ outcome: 'derrota', kind: 'carterista' });
    });
  });

  mission('demasiado-facil', 'Demasiado fácil (M26, acto 3, misión 26)', () => {
    const map = parseMap(durotan.maps['demasiado-facil']);
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    /** Deja en pie solo a `left` de los de ese jugador (en esa región). */
    const cull = (world: World, owner: number, left = 0, where?: string) => {
      const gone = new Set(
        of(world, owner, where)
          .slice(left)
          .map((u) => u.id),
      );
      world.units = world.units.filter((u) => !gone.has(u.id));
    };
    const kinds = (world: World, owner: number, kind: string) =>
      world.buildings.filter((b) => b.owner === owner && b.kind === kind).length;
    const move = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === kind)!,
        { x, y, target: null, path: [], task: null },
      );
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    /** Con los tres puestos tomados y el contraataque visto. */
    const ready = () => {
      const world = start();
      run(world, 1);
      for (const post of ['loma', 'cruce', 'hornos']) cull(world, 2, 0, post);
      Object.assign(vars(world), { puestos: 3, contra: 2 });
      run(world, 1);
      return world;
    };

    it('132 x 92: los tres héroes con su tropa, y los que se van son del bando de Gonzard', () => {
      expect([map.width, map.height]).toEqual([132, 92]);
      expect(map.players.map((p) => [p.race, p.side, p.ai])).toEqual([
        ['sergones', 1, null],
        ['sevix', 2, null],
        ['querberos', 1, null],
        ['querberos', 2, null],
        ['sevix', 1, null],
        ['sevix', 2, null],
      ]);
      const mine = map.units.filter((u) => u.owner === 1).map((u) => u.kind);
      expect(mine).toHaveLength(28);
      for (const hero of ['gominolo', 'trofollo', 'carterista']) expect(mine).toContain(hero);
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['puestos']);
      expect(map.objectives.filter((o) => o.optional).map((o) => o.id)).toEqual(['pistas']);
      expect(map.defeat.map((d) => (d.type === 'lose' ? d.kind : d.type))).toEqual([
        'gominolo',
        'trofollo',
        'carterista',
      ]);
    });

    it('en cada puesto, al caer la mitad, los demás se van sin que nadie los persiga', () => {
      const world = start();
      run(world, 1);
      expect(of(world, 2, 'cruce')).toHaveLength(12);
      cull(world, 2, 7, 'cruce');
      run(world, 1);
      // Sin nadie de Gonzard allí, siguen en su sitio.
      expect(vars(world).puestos).toBe(0);
      move(world, 'trofollo', { x: 98.5, y: 50.5 });
      run(world, 2);
      expect(vars(world).puestos).toBe(1);
      expect(of(world, 2, 'cruce')).toHaveLength(0);
      expect(of(world, 5)).toHaveLength(7);
      expect(said(world)).toContain('puesto-1');
      expect(objective(world, 'pistas').hidden).toBe(false);
      // Rodean el depósito y llegan todos a la ciudad.
      const hp = of(world, 5).reduce((a, u) => a + u.damage, 0);
      run(world, 100);
      expect(of(world, 5, 'oeste').length).toBeGreaterThanOrEqual(5);
      expect(of(world, 5)).toHaveLength(7);
      expect(of(world, 5).reduce((a, u) => a + u.damage, 0)).toBe(hp);
    });

    it('con los tres puestos sale el contraataque, que también se va a la mitad', () => {
      const world = start();
      run(world, 1);
      vars(world).puestos = 3;
      run(world, 2);
      expect(objective(world, 'puerta').hidden).toBe(false);
      expect(of(world, 6)).toHaveLength(0);
      move(world, 'trofollo', centre('cruce-ancho'));
      run(world, 1);
      expect(of(world, 6)).toHaveLength(16);
      cull(world, 6, 9);
      run(world, 1);
      expect(vars(world).contra).toBe(2);
      expect(of(world, 6)).toHaveLength(0);
      expect(said(world)).toEqual(expect.arrayContaining(['contraataque', 'atras']));
    });

    it('sin los tres puestos, el Carterista no hace nada en la puerta', () => {
      const world = start();
      run(world, 1);
      move(world, 'carterista', { x: 75.5, y: 46.5 });
      run(world, 3);
      expect(said(world)).toContain('antes');
      expect(vars(world).minuto).toBe(0);
      expect(kinds(world, 1, 'torre')).toBe(0);
    });

    it('el Carterista necesita un minuto ante la puerta, y entonces se abre', () => {
      const world = ready();
      move(world, 'trofollo', centre('ante-puerta'));
      run(world, 3);
      expect(vars(world).minuto).toBe(0);
      move(world, 'carterista', centre('ante-puerta'));
      run(world, 5);
      // Las torres y la muralla ya no son de los Sevix; la puerta, todavía sí.
      expect(said(world)).toContain('minuto');
      expect(kinds(world, 1, 'torre')).toBe(2);
      expect(kinds(world, 1, 'puerta')).toBe(0);
      // Si se va, el minuto no corre.
      move(world, 'carterista', { x: 118.5, y: 46.5 });
      run(world, 1);
      const paused = vars(world).minuto;
      run(world, 5);
      expect(vars(world).minuto).toBe(paused);
      move(world, 'carterista', centre('ante-puerta'));
      run(world, 65);
      expect(vars(world).abierta).toBe(1);
      expect(kinds(world, 1, 'puerta')).toBe(3);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('los Querberos llegan, lo huelen y se van sin pelear', () => {
      const world = ready();
      move(world, 'carterista', centre('ante-puerta'));
      run(world, 15);
      expect(of(world, 3)).toHaveLength(12);
      expect(said(world)).toContain('querberos');
      run(world, 75);
      expect(said(world)).toContain('huelen');
      expect(of(world, 3)).toHaveLength(12);
      expect(of(world, 1)).toHaveLength(28);
    });

    it('las tres pistas: sin guardia y con alguien allí', () => {
      const world = start();
      run(world, 1);
      move(world, 'sanitas', centre('jaula'));
      run(world, 1);
      expect(vars(world).pistas).toBe(0);
      cull(world, 4);
      cull(world, 2, 0, 'garita');
      cull(world, 2, 0, 'almacen');
      for (const [kind, where] of [
        ['soldado', 'jaula'],
        ['arquero', 'garita'],
        ['lancero', 'almacen'],
      ] as const) {
        const { x, y } = centre(where);
        move(world, kind, { x, y: y + 2 });
      }
      run(world, 3);
      expect(vars(world).pistas).toBe(3);
      expect(said(world)).toEqual(
        expect.arrayContaining(['pista-1', 'pista-2', 'pista-3', 'todas']),
      );
      expect(world.mission!.done).toContain('pistas');
    });

    it('la segunda puerta se abre al acercarse, la fortaleza se rinde y se gana', () => {
      const world = ready();
      Object.assign(vars(world), { minuto: 61 });
      cull(world, 2, 0, 'almacen');
      run(world, 2);
      expect(vars(world).abierta).toBe(1);
      move(world, 'carterista', centre('ante-patio'));
      move(world, 'trofollo', centre('dentro'));
      run(world, 3);
      expect(said(world)).toContain('patio');
      expect(kinds(world, 1, 'fortaleza')).toBe(1);
      expect(of(world, 2, 'patio')).toHaveLength(0);
      expect(missionResult(world, rules)).toBeNull();
      move(world, 'gominolo', { x: 35.5, y: 46.5 });
      run(world, 3);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(played(world)).toEqual(['entrada', 'final']);
    });

    it('se pierde si cae alguno de los tres', () => {
      for (const kind of ['gominolo', 'trofollo', 'carterista']) {
        const world = start();
        run(world, 1);
        world.units = world.units.filter((u) => u.kind !== kind);
        expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind });
      }
    });
  });

  mission('el-campamento-base', 'El campamento base (M27, acto 3, misión 27)', () => {
    const map = parseMap(durotan.maps['el-campamento-base']);
    const PLAZAS = {
      mercado: 'carterista',
      armas: 'durotan',
      fuente: 'gominolo',
      muralla: 'trofollo',
    };
    type Plaza = keyof typeof PLAZAS;
    const IDS = Object.keys(PLAZAS) as Plaza[];
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const clear = (world: World, owner: number, where?: string) => {
      const gone = new Set(of(world, owner, where).map((u) => u.id));
      world.units = world.units.filter((u) => !gone.has(u.id));
    };
    const towers = (world: World, owner: number, where: string) =>
      world.buildings.filter(
        (b) =>
          b.owner === owner && b.kind === 'torre' && inRegion(region(where), b.x + 0.5, b.y + 0.5),
      ).length;
    const move = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === kind)!,
        { x, y, target: null, path: [], task: null },
      );
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    /** Sin nadie de los Sevix fuera de la capital, ni torres que disparen. */
    const empty = () => {
      const world = start();
      run(world, 1);
      world.units = world.units.filter((u) => u.owner !== 2 || u.y < 14);
      for (const b of world.buildings)
        if (b.owner === 2 && b.kind === 'torre' && b.y > 14) b.owner = 1;
      return world;
    };
    /** Los cuatro juntos en el puente, y cada uno en su plaza. */
    const joined = () => {
      const world = empty();
      IDS.forEach((id, k) => move(world, PLAZAS[id], { x: 86.5 + k, y: 88.5 }));
      run(world, 2);
      return world;
    };
    const posted = () => {
      const world = joined();
      for (const id of IDS) move(world, PLAZAS[id], centre(id));
      return world;
    };

    it('160 x 116: el campamento al oeste, los hermanos al este y la capital cerrada al norte', () => {
      expect([map.width, map.height]).toEqual([160, 116]);
      expect(map.players.map((p) => [p.race, p.side, p.ai])).toEqual([
        ['sergones', 1, null],
        ['sevix', 2, null],
        ['querberos', 2, null],
        ['sevix', 2, null],
        ['sergones', 1, null],
        ['sevix', 1, null],
      ]);
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual([
        'puente',
        'carcel',
      ]);
      expect(map.objectives.filter((o) => o.optional).map((o) => o.id)).toEqual([
        'carcel',
        'sin-caer',
      ]);
      expect(map.defeat.map((d) => (d.type === 'lose' ? d.kind : d.type))).toEqual(
        Object.values(PLAZAS),
      );
      const world = start();
      const zone = (x: number, y: number) =>
        zoneAt(navGrid(world, rules, 'land', 1), Math.floor(x), Math.floor(y));
      // Las dos orillas y las cuatro plazas se comunican; la capital, no.
      const camp = zone(40, 88);
      for (const { x, y } of [{ x: 150, y: 90 }, ...IDS.map((id) => centre(id))]) {
        expect(zone(x, y)).toBe(camp);
      }
      expect(zone(56, 10)).not.toBe(camp);
    });

    it('las casas de los vecinos no se ven desde las calles de las columnas', () => {
      const homes = map.buildings.filter((b) => b.owner === 5);
      expect(homes.length).toBeGreaterThan(80);
      const world = joined();
      Object.assign(vars(world), { 'b-armas': 1, 'b-fuente': 1, 'b-muralla': 1, banderas: 3 });
      for (const id of IDS) move(world, PLAZAS[id], { x: 40.5, y: 90.5 });
      run(world, 300);
      expect(world.buildings.filter((b) => b.owner === 5)).toHaveLength(homes.length);
    });

    it('los cuatro en el puente: se unen los frentes y salen las cuatro banderas', () => {
      const world = empty();
      for (const kind of ['durotan', 'gominolo', 'trofollo']) {
        move(world, kind, { x: 88.5, y: 88.5 });
      }
      run(world, 2);
      expect(vars(world).unidos).toBe(0);
      move(world, 'carterista', { x: 90.5, y: 88.5 });
      run(world, 2);
      expect(vars(world).unidos).toBe(1);
      expect(played(world)).toEqual(['entrada', 'reunion']);
      for (const id of [...IDS, 'aguantar', 'sin-caer']) {
        expect(objective(world, id).hidden).toBe(false);
      }
      expect(missionResult(world, rules)).toBeNull();
    });

    it('mientras no se unen, bajan Sevix por la rampa al campamento', () => {
      const world = empty();
      run(world, 111);
      expect(of(world, 4)).toHaveLength(6);
      const after = joined();
      run(after, 130);
      expect(of(after, 4)).toHaveLength(0);
    });

    it('una bandera la iza solo su héroe, sin enemigos y en veinte segundos', () => {
      const world = joined();
      move(world, 'trofollo', centre('armas'));
      run(world, 25);
      expect(vars(world)['b-armas']).toBe(0);
      move(world, 'durotan', centre('armas'));
      run(world, 10);
      expect(vars(world)['s-armas']).toBeGreaterThan(5);
      expect(vars(world)['b-armas']).toBe(0);
      const food = world.players[0]!.resources.comida!;
      run(world, 13);
      expect(vars(world)).toMatchObject({ 'b-armas': 1, banderas: 1, 'izada-armas': 1 });
      expect(said(world)).toContain('armas');
      expect(world.mission!.done).toContain('armas');
      // Desde entonces, los vecinos traen comida.
      run(world, 31);
      expect(world.players[0]!.resources.comida).toBeGreaterThanOrEqual(food + 40);
    });

    it('una bandera cae si hay enemigos y nadie de Gonzard, y se vuelve a izar', () => {
      const world = joined();
      move(world, 'gominolo', centre('fuente'));
      run(world, 23);
      expect(vars(world)['b-fuente']).toBe(1);
      clear(world, 1, 'fuente');
      // Al quitar a los de Gonzard se quita también a Gominolo: vuelve a aparecer lejos.
      spawnUnit(world, rules, { kind: 'gominolo', owner: 1, x: 40.5, y: 90.5 });
      for (const b of world.buildings) if (b.owner === 1 && b.kind === 'torre') b.owner = 5;
      run(world, 3);
      expect(vars(world)['b-fuente']).toBe(1);
      const { x, y } = centre('fuente');
      spawnUnit(world, rules, { kind: 'sixseven', owner: 4, x, y });
      run(world, 2);
      expect(vars(world)).toMatchObject({ 'b-fuente': 0, banderas: 0, caidas: 1 });
      expect(towers(world, 1, 'fuente')).toBe(0);
      clear(world, 4);
      move(world, 'gominolo', centre('fuente'));
      run(world, 23);
      expect(vars(world)).toMatchObject({ 'b-fuente': 1, banderas: 1 });
    });

    it('la guardia del mercado se va en cuanto ve al Carterista', () => {
      const world = start();
      run(world, 1);
      const guard = of(world, 2, 'mercado').length;
      expect(guard).toBe(15);
      move(world, 'carterista', { x: 34.5, y: 54.5 });
      run(world, 2);
      expect(of(world, 2, 'mercado')).toHaveLength(0);
      expect(of(world, 6)).toHaveLength(guard);
      expect(said(world)).toContain('huyen');
      run(world, 60);
      expect(of(world, 6, 'mercado')).toHaveLength(0);
    });

    it('quien entra en la plaza del Carterista se da la vuelta, y su bandera no cae', () => {
      const world = joined();
      move(world, 'carterista', centre('mercado'));
      run(world, 23);
      expect(vars(world)['b-mercado']).toBe(1);
      move(world, 'carterista', { x: 40.5, y: 90.5 });
      for (const b of world.buildings) if (b.owner === 1 && b.kind === 'torre') b.owner = 5;
      const { x, y } = centre('mercado');
      spawnUnit(world, rules, { kind: 'acolito-despertado', owner: 3, x, y });
      run(world, 25);
      expect(of(world, 3, 'mercado')).toHaveLength(0);
      expect(vars(world)).toMatchObject({ 'b-mercado': 1, caidas: 0 });
    });

    it('con las cuatro en alto corre el reloj, salvo si cae alguna, y al mercado no va nadie', () => {
      const world = posted();
      run(world, 24);
      expect(vars(world).banderas).toBe(4);
      expect(said(world)).toContain('cuatro');
      run(world, 6);
      const going = vars(world).reloj!;
      expect(going).toBeGreaterThan(3);
      expect(missionResult(world, rules)).toBeNull();
      vars(world).banderas = 3;
      run(world, 5);
      expect(vars(world).reloj).toBe(going);
      const orders = map.triggers
        .flatMap((t) => t.actions)
        .flatMap((a) => (a.type === 'order' && a.player === 4 ? [a.to] : []));
      expect(orders).toContain('muralla');
      expect(orders).not.toContain('mercado');
    });

    it('se gana al aguantar cuatro minutos; la cárcel suma gente', () => {
      const world = posted();
      const before = of(world, 1).length;
      move(world, 'jinete', centre('carcel'));
      run(world, 2);
      expect(of(world, 1)).toHaveLength(before + 8);
      run(world, 23);
      vars(world).reloj = 238;
      run(world, 4);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.mission!.done).toEqual(
        expect.arrayContaining(['aguantar', 'carcel', 'sin-caer']),
      );
      expect(played(world)).toEqual(['entrada', 'reunion', 'final']);
    });

    it('se pierde si cae alguno de los cuatro', () => {
      for (const kind of Object.values(PLAZAS)) {
        const world = start();
        run(world, 1);
        world.units = world.units.filter((u) => u.kind !== kind);
        expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind });
      }
    });
  });

  mission('el-asedio-de-gonzard', 'El asedio de Gonzard, primera parte (M28)', () => {
    const map = parseMap(durotan.maps['el-asedio-de-gonzard']);
    const IDS = ['mercado', 'armas', 'fuente', 'muralla'] as const;
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const built = (world: World, owner: number, kind: string, where?: string) =>
      world.buildings.filter(
        (b) =>
          b.owner === owner &&
          b.kind === kind &&
          (!where || inRegion(region(where), b.x + 0.5, b.y + 0.5)),
      );
    const hero = (world: World, kind: string) => world.units.find((u) => u.kind === kind)!;
    const move = (world: World, kind: string, { x, y }: { x: number; y: number }) =>
      Object.assign(hero(world, kind), { x, y, target: null, path: [], task: null });
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    const fall = (world: World, gate: string) => {
      const gone = new Set(built(world, 2, 'puerta', `puerta-${gate}`));
      world.buildings = world.buildings.filter((b) => !gone.has(b));
    };
    /** Las dos puertas en el suelo y el Carterista, donde se le deje. */
    const breached = () => {
      const world = start();
      run(world, 1);
      move(world, 'carterista', { x: 88.5, y: 62.5 });
      fall(world, 'oeste');
      fall(world, 'este');
      run(world, 3);
      return world;
    };
    const betrayed = () => {
      const world = breached();
      move(world, 'carterista', centre('rincon'));
      run(world, 9);
      return world;
    };

    it('176 x 132: cuatro bases, cada una con su héroe, y la capital cerrada al norte', () => {
      expect([map.width, map.height]).toEqual([176, 132]);
      expect(map.players.map((p) => [p.race, p.side, p.ai])).toEqual([
        ['sergones', 1, null],
        ['sevix', 2, null],
        ['querberos', 2, null],
        ['sevix', 2, null],
        ['sergones', 1, null],
        ['querberos', 2, null],
        ['sergones', 1, null],
        ['lohloboh', 1, null],
      ]);
      const world = start();
      const zone = ({ x, y }: { x: number; y: number }) =>
        zoneAt(navGrid(world, rules, 'land', 1), Math.floor(x), Math.floor(y));
      const near = (id: string) => ({ x: centre(id).x + 4, y: centre(id).y + 1 });
      for (const [id, kind] of [
        ['mercado', 'carterista'],
        ['armas', 'durotan'],
        ['fuente', 'gominolo'],
        ['muralla', 'trofollo'],
      ] as const) {
        expect(built(world, 1, 'centro-urbano', id)).toHaveLength(1);
        expect(of(world, 1, id).filter((u) => u.kind === 'aldeano')).toHaveLength(6);
        expect(of(world, 1, id).map((u) => u.kind)).toContain(kind);
        expect(zone(near(id))).toBe(zone(near('armas')));
      }
      expect(zone(centre('capital-oeste'))).not.toBe(zone(near('armas')));
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual([
        'puertas',
        'senales',
      ]);
      // Desde cada rampa del sur se llega a las plazas.
      for (const side of ['oeste', 'centro', 'este']) {
        expect(zone(centre(`sur-${side}`))).toBe(zone(near('armas')));
      }
    });

    it('las columnas van por turnos a tres plazas, crecen, y al Mercado no va ninguna', () => {
      const world = start();
      run(world, 151);
      expect(vars(world)).toMatchObject({ turno: 1, columnas: 1 });
      // Con la torre de señales del oeste en pie salen cuatro más.
      expect(of(world, 4)).toHaveLength(12);
      const orders = map.triggers
        .filter((t) => t.id.startsWith('columna-') || t.id.startsWith('querberos-'))
        .flatMap((t) => t.actions)
        .flatMap((a) => (a.type === 'order' ? [a.to] : []));
      expect(new Set(orders)).toEqual(new Set(['muralla', 'fuente', 'armas']));
      const size = (id: string) =>
        map.triggers
          .find((t) => t.id === id)!
          .actions.reduce((n, a) => n + (a.type === 'spawn' ? a.count : 0), 0);
      expect(size('columna-1-1')).toBeLessThan(size('columna-1-2'));
      expect(size('columna-1-2')).toBeLessThan(size('columna-1-3'));
    });

    it('sin la torre de señales, la columna de su puerta sale con menos gente', () => {
      const world = start();
      run(world, 1);
      const tower = built(world, 2, 'torre', 'senal-oeste');
      expect(tower).toHaveLength(1);
      world.buildings = world.buildings.filter((b) => b !== tower[0]);
      run(world, 2);
      expect(vars(world).senales).toBe(1);
      expect(said(world)).toContain('senal-oeste');
      run(world, 149);
      expect(of(world, 4)).toHaveLength(8);
    });

    it('con las dos puertas en el suelo, el Carterista tiene que volver al Mercado', () => {
      const world = start();
      run(world, 1);
      fall(world, 'oeste');
      run(world, 2);
      expect(vars(world).puertas).toBe(1);
      expect(said(world)).toContain('primera-puerta');
      expect(objective(world, 'recado').hidden).toBe(true);
      const open = breached();
      expect(vars(open)).toMatchObject({ puertas: 2, traicion: 0 });
      expect(objective(open, 'recado').hidden).toBe(false);
      // Va él solo: nadie le ha dado otra orden. Se desvela justo donde lo tapa el de la escena.
      const from = hero(open, 'carterista').x;
      run(open, 6);
      expect(hero(open, 'carterista').x).toBeLessThan(from - 3);
      run(open, 60);
      expect(played(open)).toEqual(['entrada', 'traicion']);
      expect(vars(open).rincon).toBeLessThan(25);
    });

    it('la traición: el Mercado es suyo, la Fuente cae y la gente de las dos sigue siendo tuya', () => {
      const world = breached();
      const people = of(world, 1).filter((u) => u.kind !== 'carterista').length;
      move(world, 'carterista', centre('rincon'));
      run(world, 7);
      expect(vars(world).traicion).toBe(1);
      expect(played(world)).toEqual(['entrada', 'traicion']);
      expect(of(world, 1)).toHaveLength(people);
      expect(of(world, 7)).toHaveLength(0);
      expect(world.units.filter((u) => u.kind === 'carterista')).toHaveLength(0);
      expect(hero(world, 'carterista-transformado').owner).toBe(6);
      expect(built(world, 6, 'centro-urbano', 'mercado')).toHaveLength(1);
      expect(built(world, 4, 'centro-urbano', 'fuente')).toHaveLength(1);
      expect(built(world, 4, 'teletransportador', 'fuente')).toHaveLength(1);
      expect(
        world.buildings.filter((b) => b.owner === 1 && b.kind === 'centro-urbano'),
      ).toHaveLength(2);
      for (const id of ['gominolo', 'aguantar', 'dos-plazas']) {
        expect(objective(world, id).hidden).toBe(false);
      }
      expect(world.mission!.done).toEqual(expect.arrayContaining(['puertas', 'recado']));
      expect(missionResult(world, rules)).toBeNull();
    });

    it('en la escena, los del mapa no salen repetidos', () => {
      const world = start();
      run(world, 1);
      fall(world, 'oeste');
      fall(world, 'este');
      for (let k = 0; k < 30 && vars(world).traicion === 0; k++) run(world, 1);
      expect(vars(world).traicion).toBe(1);
      // Con la traición salen los objetivos nuevos: sin ninguno a la vista, se daría por ganada.
      expect(missionResult(world, rules)).toBeNull();
      const scene = map.cinematics.find((c) => c.id === 'traicion')!;
      expect([...standIns(scene, world.units).keys()].sort()).toEqual([
        'carterista',
        'gominolo',
        'trofollo',
      ]);
    });

    it('no se puede entrenar a otro Carterista, pero sí a los demás héroes', () => {
      const world = betrayed();
      const center = built(world, 1, 'centro-urbano')[0]!;
      const heroes = trainable(world, rules, center);
      expect(heroes).not.toContain('carterista');
      expect(heroes).toEqual(expect.arrayContaining(['durotan', 'gominolo', 'trofollo']));
    });

    it('Gominolo huye a la Muralla y Trofollo le ha guardado un sitio', () => {
      const world = betrayed();
      expect(vars(world).gominolo).toBe(0);
      const from = hero(world, 'gominolo').x;
      run(world, 8);
      expect(hero(world, 'gominolo').x).toBeLessThan(from);
      move(world, 'gominolo', centre('muralla'));
      run(world, 2);
      expect(vars(world).gominolo).toBe(1);
      expect(said(world)).toContain('juntos');
      expect(world.mission!.done).toContain('gominolo');
    });

    it('si cae el Carterista transformado, se levanta en el Mercado', () => {
      const world = betrayed();
      const him = hero(world, 'carterista-transformado');
      Object.assign(him, { damage: 100_000 });
      const foe = of(world, 1).find((u) => u.kind === 'soldado')!;
      Object.assign(him, { x: foe.x + 0.5, y: foe.y });
      run(world, 4);
      expect(of(world, 6).some((u) => u.kind === 'carterista-transformado')).toBe(false);
      expect(vars(world).levanta).toBeGreaterThan(0);
      run(world, 76);
      expect(of(world, 6).filter((u) => u.kind === 'carterista-transformado')).toHaveLength(1);
      expect(said(world)).toContain('se-levanta');
      expect(vars(world).levanta).toBe(0);
    });

    it('llegan los lobos y la misión se corta ahí', () => {
      const world = betrayed();
      move(world, 'gominolo', centre('muralla'));
      run(world, 2);
      vars(world).reloj = 718;
      run(world, 4);
      expect(said(world)).toContain('aullidos');
      // Tres grupos de 17 y Titoh; alguno puede haber caído ya con los Querberos que huyen.
      expect(of(world, 8).length).toBeGreaterThan(48);
      expect(missionResult(world, rules)).toBeNull();
      vars(world).reloj = 752;
      run(world, 5);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(world.mission!.done).toContain('dos-plazas');
      expect(played(world)).toEqual(['entrada', 'traicion', 'final']);
    });

    it('se pierde sin centros urbanos, o si el Carterista cae antes de tiempo; con uno se sigue', () => {
      const world = betrayed();
      const lose = (where: string) => {
        const gone = new Set(built(world, 1, 'centro-urbano', where));
        world.buildings = world.buildings.filter((b) => !gone.has(b));
      };
      lose('armas');
      run(world, 2);
      expect(vars(world).perdidas).toBe(1);
      expect(missionResult(world, rules)).toBeNull();
      lose('muralla');
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('derrota');

      const early = start();
      run(early, 1);
      const guard = of(early, 2, 'senal-oeste')[0]!;
      move(early, 'carterista', { x: guard.x + 0.6, y: guard.y });
      Object.assign(hero(early, 'carterista'), { damage: 199 });
      run(early, 8);
      expect(missionResult(early, rules)?.outcome).toBe('derrota');
    });

    it('las casas de los vecinos no se ven desde las calles de las columnas', () => {
      const homes = map.buildings.filter((b) => b.owner === 5).length;
      expect(homes).toBeGreaterThan(50);
      const world = start();
      run(world, 420);
      expect(built(world, 5, 'casa')).toHaveLength(homes);
    });

    it('cada plaza tiene su sitio: ninguna región de plaza pisa a otra', () => {
      for (const a of IDS) {
        for (const b of IDS) {
          if (a !== b) expect(inRegion(region(a), centre(b).x, centre(b).y)).toBe(false);
        }
      }
    });
  });

  mission('desde-el-sur', 'Desde el sur (M29)', () => {
    const map = parseMap(durotan.maps['desde-el-sur']);
    const PACKS = ['vado', 'cantera', 'loma', 'perrera'] as const;
    /** Los lobos con los que se empieza, con Titoh, RolCa y la unguentista. */
    const PACK = 29;
    const OWNER = { vado: 3, cantera: 4, loma: 5, perrera: 6 } as const;
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const kinds = (world: World, owner: number) => new Set(of(world, owner).map((u) => u.kind));
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    const move = (world: World, kind: string, where: string) =>
      Object.assign(
        world.units.find((u) => u.owner === 1 && u.kind === kind)!,
        {
          ...centre(where),
          target: null,
          path: [],
          task: null,
        },
      );
    /** Se rompe un tótem, sin tocar a nadie. */
    const topple = (world: World, id: string) => {
      const at = region(`totem-${id}`);
      const before = world.buildings.length;
      world.buildings = world.buildings.filter(
        (b) => b.kind !== 'totem-del-culto' || !inRegion(at, b.x + 0.5, b.y + 0.5),
      );
      expect(world.buildings.length).toBe(before - 1);
    };
    /** Fuera los de un jugador (de un sitio, o todos). */
    const clear = (world: World, owner: number, where?: string) => {
      const gone = new Set(of(world, owner, where));
      world.units = world.units.filter((u) => !gone.has(u));
    };
    /** El mundo sin Querberos de guardia, para mirar solo los triggers. */
    const calm = () => {
      const world = start();
      clear(world, 2);
      run(world, 1);
      return world;
    };

    it('empieza con pocos lobos y siete tótems, y nadie tiene aldea', () => {
      const world = start();
      expect(of(world, 1)).toHaveLength(PACK);
      expect(world.buildings.filter((b) => b.kind === 'totem-del-culto')).toHaveLength(7);
      expect(world.buildings.some((b) => b.owner === 1)).toBe(false);
      for (const pack of PACKS) expect(of(world, OWNER[pack]).length).toBeGreaterThanOrEqual(8);
      run(world, 1);
      expect(played(world)).toEqual(['entrada']);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('al caer su tótem, los que queden vivos de una manada se unen', () => {
      const world = calm();
      const pack = of(world, 3);
      world.units = world.units.filter((u) => u !== pack[0] && u !== pack[1]);
      topple(world, 'vado');
      run(world, 1);
      expect(of(world, 3)).toHaveLength(0);
      expect(of(world, 1)).toHaveLength(PACK + pack.length - 2);
      expect(vars(world).libres).toBe(1);
      expect(said(world)).toContain('vado-libre');
      expect(said(world)).toContain('cantera-pista');
      expect(said(world)).not.toContain('tarde');
    });

    it('si no queda ninguno, el tótem cuenta igual', () => {
      const world = calm();
      clear(world, 3);
      topple(world, 'vado');
      run(world, 2);
      expect(vars(world).libres).toBe(1);
      expect(said(world)).toContain('tarde');
      expect(said(world)).not.toContain('vado-libre');
    });

    it('la manada de la cantera tarda en subir a la terraza', () => {
      const world = calm();
      move(world, 'titoh', 'terraza');
      run(world, 15);
      expect(said(world)).toContain('terraza');
      expect(of(world, 4, 'terraza')).toHaveLength(0);
      run(world, 25);
      expect(of(world, 4, 'terraza').length).toBeGreaterThan(3);
    });

    it('la manada de la loma baja a beber y vuelve a subir', () => {
      const world = calm();
      expect(of(world, 5, 'loma').length).toBeGreaterThan(7);
      // De lejos: sin que lleguen a verlo.
      move(world, 'rolca', 'vado');
      Object.assign(
        world.units.find((u) => u.kind === 'rolca')!,
        { x: 71.5, y: 100.5 },
      );
      run(world, 2);
      expect(said(world)).toContain('loma-pista');
      Object.assign(
        world.units.find((u) => u.kind === 'rolca')!,
        { x: 52.5, y: 166.5 },
      );
      run(world, 36);
      expect(of(world, 5, 'loma')).toHaveLength(0);
      run(world, 50);
      expect(of(world, 5, 'loma').length).toBeGreaterThan(7);
    });

    it('los vecinos del granero abren el portillo', () => {
      const world = start();
      const postern = () => world.buildings.find((b) => b.kind === 'puerta' && b.x === 93)!;
      run(world, 1);
      move(world, 'titoh', 'granero');
      run(world, 1);
      expect(postern().owner).toBe(2);
      clear(world, 2, 'granero');
      run(world, 1);
      expect(postern().owner).toBe(8);
      expect(vars(world).vecinos).toBe(1);
      // Las del portazgo siguen siendo de los Querberos.
      expect(world.buildings.filter((b) => b.kind === 'puerta' && b.owner === 2)).toHaveLength(3);
    });

    it('los de la perrera salen a oler a RolCa, sin morder hasta que se cansan', () => {
      const world = calm();
      expect(of(world, 6, 'perrera')).toHaveLength(8);
      move(world, 'rolca', 'prado');
      run(world, 20);
      expect(of(world, 6, 'perrera')).toHaveLength(0);
      expect(said(world)).toContain('olor');
      // Algún mordisco se les escapa, pero ninguno lo ataca de verdad.
      expect(world.units.find((u) => u.kind === 'rolca')!.damage).toBeLessThan(40);
      run(world, 18);
      expect(said(world)).toContain('hambre');
      const rolca = world.units.find((u) => u.kind === 'rolca');
      expect(rolca === undefined || rolca.damage > 100).toBe(true);
    });

    it('si RolCa se va a tiempo, vuelven a la perrera', () => {
      const world = calm();
      move(world, 'rolca', 'prado');
      run(world, 12);
      move(world, 'rolca', 'linde');
      run(world, 25);
      expect(of(world, 6, 'perrera').length).toBeGreaterThan(6);
      expect(vars(world).olor).toBe(0);
    });

    it('cada tótem del cruce manda en los suyos', () => {
      const world = calm();
      topple(world, 'canes');
      run(world, 1);
      expect(kinds(world, 7)).toEqual(
        new Set(['colmillo-alto', 'colmillar', 'cerberin', 'rompehuesos', 'carcelero-de-bestias']),
      );
      topple(world, 'grandes');
      run(world, 1);
      expect(kinds(world, 7)).toEqual(new Set(['colmillo-alto', 'colmillar']));
      expect(kinds(world, 1).has('cerberin')).toBe(true);
      expect(kinds(world, 1).has('rompehuesos')).toBe(true);
      topple(world, 'tropa');
      run(world, 1);
      expect(of(world, 7)).toHaveLength(0);
      expect(vars(world).cruce).toBe(3);
    });

    it('con todos los tótems abajo aún queda aguantar tres oleadas', () => {
      const world = calm();
      for (const id of [...PACKS, 'canes', 'tropa', 'grandes']) topple(world, id);
      for (let k = 0; k < 3; k++) {
        run(world, 1);
        expect(missionResult(world, rules)).toBeNull();
      }
      expect(said(world)).toContain('contraataque');
      let seen = 0;
      for (let k = 0; k < 100; k++) {
        run(world, 1);
        seen += of(world, 2, 'norte').length > 0 ? 1 : 0;
        clear(world, 2);
        if (missionResult(world, rules)) break;
      }
      expect(seen).toBe(3);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(vars(world).muchos).toBe(1);
      expect(played(world).at(-1)).toBe('final');
    });

    it('salen a cazar hacia donde anda Titoh', () => {
      for (const [where, way] of [
        ['vado', 1],
        ['cruce', -1],
      ] as const) {
        const world = calm();
        for (const owner of [3, 7]) clear(world, owner);
        topple(world, 'vado');
        run(world, 198);
        expect(of(world, 2)).toHaveLength(0);
        move(world, 'titoh', where);
        run(world, 5);
        expect(of(world, 2)).toHaveLength(4);
        expect(said(world)).toContain('caceria');
        const from = of(world, 2)[0]!.y;
        run(world, 10);
        expect((of(world, 2)[0]!.y - from) * way).toBeGreaterThan(5);
      }
    });

    it('al vaciar el portazgo, los vecinos se quedan con la puerta y con la torre', () => {
      const world = start();
      const gates = () => world.buildings.filter((b) => b.kind === 'puerta' && b.x < 60);
      run(world, 1);
      move(world, 'titoh', 'portazgo');
      run(world, 1);
      expect(gates().every((b) => b.owner === 2)).toBe(true);
      clear(world, 2, 'portazgo');
      run(world, 2);
      expect(gates()).toHaveLength(3);
      expect(gates().every((b) => b.owner === 8)).toBe(true);
      expect(world.buildings.find((b) => b.kind === 'torre' && b.y === 80)!.owner).toBe(8);
      // El portillo del granero, no: ese lo abren los del granero.
      expect(world.buildings.find((b) => b.kind === 'puerta' && b.x === 93)!.owner).toBe(2);
    });

    it('junto a un tótem del cruce, al rato suena el cuerno y acude la gran manada', () => {
      const world = calm();
      const near = () => of(world, 7, 'cerca-canes').length;
      // Uno solo, y que aguante: aquí se mira a la manada, no la pelea.
      move(world, 'titoh', 'cerca-canes');
      const titoh = world.units.find((u) => u.kind === 'titoh')!;
      for (let k = 0; k < 18; k++) {
        run(world, 1);
        titoh.damage = 0;
      }
      expect(near()).toBeLessThan(3);
      for (let k = 0; k < 22; k++) {
        run(world, 1);
        titoh.damage = 0;
      }
      expect(near()).toBeGreaterThan(12);
    });

    it('los rezagados del cruce acaban yendo al centro', () => {
      const world = calm();
      for (const id of [...PACKS, 'canes', 'tropa', 'grandes']) topple(world, id);
      for (let k = 0; k < 90; k++) {
        run(world, 1);
        clear(world, 2);
      }
      const extra = start().units.find((u) => u.owner === 2)!;
      const { x, y, width, height } = region('cruce');
      world.units.push({ ...extra, id: 9999, x: x + width - 1.5, y: y + height - 1.5, path: [] });
      const far = () => {
        const u = world.units.find((it) => it.id === 9999)!;
        const c = centre('centro-cruce');
        return Math.hypot(u.x - c.x, u.y - c.y);
      };
      const before = far();
      expect(before).toBeGreaterThan(15);
      run(world, 35);
      expect(missionResult(world, rules)).toBeNull();
      expect(far()).toBeLessThan(before - 8);
    });

    it('si cae RolCa, se despierta al minuto donde esté Titoh', () => {
      const world = calm();
      clear(world, 3);
      move(world, 'titoh', 'vado');
      run(world, 1);
      const foe = of(world, 4)[0]!;
      Object.assign(
        world.units.find((u) => u.kind === 'rolca')!,
        {
          damage: 239,
          x: foe.x + 0.5,
          y: foe.y,
        },
      );
      run(world, 5);
      expect(world.units.some((u) => u.kind === 'rolca')).toBe(false);
      expect(missionResult(world, rules)).toBeNull();
      run(world, 62);
      expect(of(world, 1, 'vado').some((u) => u.kind === 'rolca')).toBe(true);
      expect(said(world)).toEqual(expect.arrayContaining(['rolca-cae', 'rolca-vuelve']));
    });

    it('si quedan pocos, bajan seis más del Khan, pero no todo el rato', () => {
      const world = calm();
      const keep = of(world, 1)
        .filter((u) => u.kind === 'titoh' || u.kind === 'can')
        .slice(0, 4);
      world.units = world.units.filter((u) => u.owner !== 1 || keep.includes(u));
      run(world, 140);
      expect(of(world, 1)).toHaveLength(4);
      run(world, 14);
      expect(of(world, 1)).toHaveLength(10);
      expect(said(world)).toContain('socorro');
      run(world, 60);
      expect(of(world, 1)).toHaveLength(10);
    });

    it('se pierde si cae Titoh', () => {
      const world = calm();
      world.units = world.units.filter((u) => u.kind !== 'titoh');
      expect(missionResult(world, rules)).toMatchObject({ outcome: 'derrota', kind: 'titoh' });
    });
  });

  mission('la-manada-unida', 'La manada unida (M30)', () => {
    const map = parseMap(durotan.maps['la-manada-unida']);
    const FORTS = ['lavadero', 'olivar', 'pozo', 'ermita'] as const;
    const POTS = [200, 300, 400, 500, 600];
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const objective = (world: World, id: string) =>
      world.mission!.objectives.find((o) => o.id === id)!;
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    const place = (units: readonly Unit[], where: { x: number; y: number }) => {
      for (const u of units) Object.assign(u, { ...where, target: null, path: [], task: null });
    };
    const rolca = (world: World) => world.units.find((u) => u.kind === 'rolca')!;
    /** Fuera los de unos jugadores (de un sitio, o todos), con las torres de ese sitio. */
    const clear = (world: World, owners: readonly number[], where?: string) => {
      const gone = new Set(owners.flatMap((o) => of(world, o, where)));
      world.units = world.units.filter((u) => !gone.has(u));
    };
    /** Con la aldea levantada, sin enemigos y sin comida, para mirar solo los triggers. */
    const settled = () => {
      const world = start();
      clear(world, [2]);
      world.buildings = world.buildings.filter((b) => b.kind !== 'torre');
      world.players[0]!.resources.comida = 0;
      vars(world).aldea = 1;
      for (const id of ['ollas', 'fortines', 'subida']) objective(world, id).hidden = false;
      const site = map.nodes.find((n) => n.kind === 'asentamiento')!;
      const mill = world.buildings.find((b) => b.kind === 'granero')!;
      world.buildings.push({
        ...structuredClone(mill),
        id: world.nextId++,
        owner: 1,
        kind: 'centro-urbano',
        x: site.x,
        y: site.y,
      });
      return world;
    };
    const cook = (world: World, food: number) => {
      place([rolca(world)], centre('cocina'));
      world.players[0]!.resources.comida = food;
    };

    it('152 x 120: los lobos en el cruce, sin aldea todavía, y cuatro fortines en la muralla', () => {
      expect([map.width, map.height]).toEqual([152, 120]);
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual(['aldea', 'molino']);
      expect(map.buildings.filter((b) => b.owner === 1).map((b) => b.kind)).toEqual(['granero']);
      for (const id of FORTS) {
        const towers = map.buildings.filter(
          (b) => b.kind === 'torre' && inRegion(region(id), b.x + 1, b.y + 1),
        );
        expect(towers).toHaveLength(2);
      }
      const world = start();
      run(world, 1);
      expect(played(world)).toEqual(['entrada']);
      expect(missionResult(world, rules)).toBeNull();
    });

    it('sin romper el cerco no se pasa a la ciudad', () => {
      const world = start();
      const zone = (id: string) => {
        const { x, y } = centre(id);
        return zoneAt(navGrid(world, rules, 'land', 1), Math.floor(x), Math.floor(y));
      };
      expect(zone('subida')).not.toBe(zone('cocina'));
      for (const id of ['molino', 'oeste', 'este', 'sur']) expect(zone(id)).toBe(zone('cocina'));
    });

    it('al levantar el centro urbano salen la olla y los fortines', () => {
      const world = start();
      const site = map.nodes.find((n) => n.kind === 'asentamiento')!;
      const workers = world.units.filter((u) => u.owner === 1 && u.kind === 'aldeano');
      step(world, rules, [
        {
          type: 'build',
          player: 1,
          units: workers.map((u) => u.id),
          kind: 'centro-urbano',
          x: site.x,
          y: site.y,
        },
      ]);
      run(world, 60);
      expect(vars(world).aldea).toBe(1);
      expect(said(world)).toContain('aldea');
      for (const id of ['ollas', 'fortines', 'subida']) {
        expect(objective(world, id).hidden, id).toBe(false);
      }
      expect(missionResult(world, rules)).toBeNull();
    });

    it('la olla gasta la comida, y solo hierve con RolCa en la cocina', () => {
      const world = settled();
      cook(world, 199);
      run(world, 3);
      expect(vars(world).olla).toBe(0);
      cook(world, 220);
      const pack = of(world, 1).length;
      run(world, 10);
      expect(world.players[0]!.resources.comida).toBeLessThan(200);
      expect(vars(world).olla).toBeGreaterThan(5);
      place([rolca(world)], { x: 76.5, y: 74.5 });
      run(world, 60);
      expect(vars(world).ollas).toBe(0);
      place([rolca(world)], centre('cocina'));
      run(world, 45);
      expect(vars(world).ollas).toBe(1);
      expect(of(world, 1).length).toBe(pack + 8);
      expect(said(world)).toContain('olla-1');
    });

    it('cinco ollas, cinco manadas y la cena', () => {
      const world = settled();
      for (const [k, food] of POTS.entries()) {
        cook(world, food);
        run(world, 44);
        expect(vars(world).ollas).toBe(k + 1);
      }
      expect(played(world)).toContain('cena');
      const kinds = new Set(of(world, 1).map((u) => u.kind));
      for (const kind of ['can', 'colmillar', 'colmillo-alto', 'jinete-de-caos', 'cerberin']) {
        expect(kinds.has(kind), kind).toBe(true);
      }
      cook(world, 2000);
      run(world, 60);
      expect(vars(world).ollas).toBe(5);
      expect(world.players[0]!.resources.comida).toBeGreaterThanOrEqual(2000);
    });

    it('los fortines se ayudan, salvo que también los ataquen a ellos', () => {
      const attack = (forts: readonly (typeof FORTS)[number][]) => {
        const world = start();
        vars(world).aldea = 1;
        vars(world).fortines = 0;
        const wolves = of(world, 1).filter((u) => u.kind !== 'aldeano' && u.kind !== 'rolca');
        forts.forEach((id, k) => {
          const { x } = centre(id);
          place(wolves.slice(k * 8, k * 8 + 8), { x, y: region(id).y + region(id).height - 1.5 });
        });
        for (let t = 0; t < SIM_TICKS_PER_SECOND * 1.2; t++) step(world, rules);
        return world;
      };
      const one = attack(['olivar']);
      expect(of(one, 4, 'lavadero').length).toBeGreaterThan(0);
      expect(of(one, 4, 'pozo').length).toBeGreaterThan(0);
      expect(vars(one).ayudas).toBe(2);
      expect(said(one)).toContain('ayuda');
      // A la vez, el Lavadero y el Olivar: solo ayuda el Pozo, que no tiene a nadie delante.
      const two = attack(['lavadero', 'olivar']);
      expect(vars(two).ayudas).toBe(1);
      expect(of(two, 4, 'pozo').length).toBeGreaterThan(0);
    });

    it('un fortín se toma al dejarlo vacío, y se queda con sus torres', () => {
      const world = start();
      vars(world).aldea = 1;
      clear(world, [2], 'ermita');
      place(
        of(world, 1).filter((u) => u.kind === 'can'),
        centre('ermita'),
      );
      run(world, 2);
      expect(vars(world)).toMatchObject({ 'tomado-ermita': 1, fortines: 1 });
      const towers = world.buildings.filter(
        (b) => b.kind === 'torre' && inRegion(region('ermita'), b.x + 1, b.y + 1),
      );
      expect(towers.map((b) => b.owner)).toEqual([1, 1]);
      expect(said(world)).toContain('fortin-1');
    });

    it('las partidas van por turnos, crecen y se saltan los fortines tomados', () => {
      const world = settled();
      vars(world)['tomado-olivar'] = 1;
      const from: string[] = [];
      const sizes: number[] = [];
      for (let k = 0; k < 6; k++) {
        vars(world).partida = 149;
        clear(world, [4]);
        run(world, 3);
        const raid = of(world, 4);
        sizes.push(raid.length);
        from.push(FORTS.find((id) => inRegion(region(id), raid[0]!.x, raid[0]!.y))!);
      }
      expect(from).toEqual(['lavadero', 'pozo', 'ermita', 'lavadero', 'pozo', 'ermita']);
      expect(sizes[5]!).toBeGreaterThan(sizes[0]!);
    });

    it('las carretas pasan por delante de la aldea; volcadas dan comida, y si llegan suman gente', () => {
      const world = settled();
      vars(world).carreta = 209;
      run(world, 3);
      const cart = () => world.units.find((u) => u.kind === 'carro-del-totem')!;
      expect(cart().owner).toBe(3);
      expect(inRegion(region('oeste'), cart().x, cart().y)).toBe(true);
      expect(objective(world, 'carretas').hidden).toBe(false);
      run(world, 60);
      expect(cart().x).toBeGreaterThan(40);
      expect(cart().y).toBeGreaterThan(50);
      cart().damage = 990;
      place(
        of(world, 1).filter((u) => u.kind === 'can'),
        { x: cart().x, y: cart().y },
      );
      clear(world, [2]);
      run(world, 12);
      expect(vars(world).carretas).toBe(1);
      expect(world.players[0]!.resources.comida).toBeGreaterThanOrEqual(250);
      // La siguiente entra por el este, y esta llega.
      place(
        of(world, 1).filter((u) => u.kind !== 'aldeano'),
        { x: 76.5, y: 104.5 },
      );
      clear(world, [3, 4]);
      vars(world).carreta = 209;
      run(world, 3);
      expect(inRegion(region('este'), cart().x, cart().y)).toBe(true);
      place([cart()], { x: 58.5, y: 40.5 });
      run(world, 2);
      expect(cart().owner).toBe(2);
      expect(vars(world).llegan).toBe(1);
      expect(said(world)).toContain('llega');
    });

    it('el molino da sus granjas, gente y comida', () => {
      const world = start();
      clear(world, [2], 'molino');
      place(
        of(world, 1).filter((u) => u.kind === 'can'),
        centre('molino'),
      );
      run(world, 2);
      expect(vars(world).molino).toBe(1);
      expect(world.buildings.filter((b) => b.owner === 1 && b.kind === 'granja')).toHaveLength(3);
      expect(said(world)).toContain('molino');
    });

    it('si cae RolCa, se despierta en la cocina al minuto; los héroes no se entrenan', () => {
      const world = settled();
      run(world, 1);
      rolca(world).damage = 1e9;
      removeDestroyed(world, rules);
      run(world, 2);
      expect(rolca(world)).toBeUndefined();
      expect(said(world)).toContain('rolca-cae');
      run(world, 62);
      expect(inRegion(region('cocina'), rolca(world).x, rolca(world).y)).toBe(true);
      expect(map.players[0]!.bans).toEqual(['titoh', 'rolca', 'elma', 'ledal']);
    });

    it('se gana al subir con Titoh y treinta lobos, con el cerco roto y las cinco manadas', () => {
      const world = settled();
      const titoh = world.units.find((u) => u.kind === 'titoh')!;
      for (const [k, food] of POTS.entries()) {
        cook(world, food);
        run(world, 44);
        expect(vars(world).ollas).toBe(k + 1);
      }
      const wolves = of(world, 1).filter((u) => u.kind !== 'aldeano' && u !== titoh);
      expect(wolves.length).toBeGreaterThan(40);
      clear(world, [2, 3, 4]);
      for (const id of FORTS) {
        place([wolves[0]!], centre(id));
        run(world, 2);
      }
      expect(vars(world).fortines).toBe(4);
      place([titoh, ...wolves.slice(0, 12)], centre('subida'));
      run(world, 2);
      expect(vars(world).arriba).toBe(0);
      expect(missionResult(world, rules)).toBeNull();
      place(wolves.slice(12, 34), centre('subida'));
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      expect(played(world)).toContain('final');
    });

    it('se pierde si cae Titoh, o si la aldea se queda sin centro urbano antes de romper el cerco', () => {
      expect(map.defeat).toEqual([{ type: 'lose', kind: 'titoh' }]);
      const world = settled();
      run(world, 2);
      expect(missionResult(world, rules)).toBeNull();
      world.buildings = world.buildings.filter((b) => b.kind !== 'centro-urbano');
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('derrota');
    });
  });

  mission('la-capital', 'El asedio de Gonzard, segunda parte (M31)', () => {
    const map = parseMap(durotan.maps['la-capital']);
    const SIDES = ['oeste', 'este'] as const;
    const region = (id: string) => map.regions.find((r) => r.id === id)!;
    const centre = (id: string) => {
      const r = region(id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const said = (world: World) => world.script!.said.map((s) => s.dialog);
    const played = (world: World) => world.script!.played.map((p) => p.cinematic);
    const vars = (world: World) => world.script!.variables;
    const hidden = (world: World) =>
      world.mission!.objectives.filter((o) => o.hidden).map((o) => o.id);
    const of = (world: World, owner: number, where?: string) =>
      world.units.filter((u) => u.owner === owner && (!where || inRegion(region(where), u.x, u.y)));
    const built = (world: World, owner: number, kind: string, where?: string) =>
      world.buildings.filter(
        (b) =>
          b.owner === owner &&
          b.kind === kind &&
          (!where || inRegion(region(where), b.x + 0.5, b.y + 0.5)),
      );
    const raze = (world: World, owner: number, kind: string, where?: string) => {
      const gone = new Set(built(world, owner, kind, where));
      expect(gone.size).toBeGreaterThan(0);
      world.buildings = world.buildings.filter((b) => !gone.has(b));
    };
    const clear = (world: World, owner: number, where: string) => {
      const gone = new Set(of(world, owner, where));
      world.units = world.units.filter((u) => !gone.has(u));
    };
    const place = (units: Unit[], where: string, dy = 0) => {
      const { x, y } = centre(where);
      units.forEach((u, k) =>
        Object.assign(u, {
          x: x - 5 + (k % 11),
          y: y + dy + Math.floor(k / 11),
          target: null,
          path: [],
          task: null,
        }),
      );
    };
    const primo = (world: World) => world.units.find((u) => u.kind === 'carterista-transformado');
    const kill = (world: World, unit: Unit) => {
      unit.damage = 1e9;
      removeDestroyed(world, rules);
    };
    const start = () => createWorld(mapToWorldOptions(map, 1), rules);
    const begun = () => {
      const world = start();
      run(world, 1);
      return world;
    };

    it('176 x 132: dos aldeas de quien juega, la del Carterista y la capital cerrada', () => {
      expect([map.width, map.height]).toEqual([176, 132]);
      expect(map.players.map((p) => [p.race, p.side, p.ai])).toEqual([
        ['sergones', 1, null],
        ['sevix', 2, null],
        ['querberos', 2, null],
        ['sevix', 2, null],
        ['sergones', 1, null],
        ['querberos', 2, null],
        ['querberos', 2, null],
      ]);
      const world = start();
      const zone = ({ x, y }: { x: number; y: number }) =>
        zoneAt(navGrid(world, rules, 'land', 1), Math.floor(x), Math.floor(y));
      const near = (id: string) => ({ x: centre(id).x + 4, y: centre(id).y + 1 });
      for (const id of ['armas', 'fuente']) {
        expect(built(world, 1, 'centro-urbano', id)).toHaveLength(1);
        expect(of(world, 1, id).filter((u) => u.kind === 'aldeano')).toHaveLength(10);
      }
      const reach = zone(near('armas'));
      for (const id of ['fuente', 'muralla', 'delante-oeste', 'delante-este']) {
        expect(zone(near(id)), id).toBe(reach);
      }
      for (const id of ['mercado', 'calle-oeste', 'calle-este', 'patio']) {
        expect(zone(near(id)), id).not.toBe(reach);
      }
      // De los barrios al Alcázar solo se pasa por su puerta.
      expect(zone(near('patio'))).not.toBe(zone(near('calle-oeste')));
      expect(zone(near('calle-este'))).toBe(zone(near('calle-oeste')));
      expect(map.objectives.filter((o) => !o.hidden).map((o) => o.id)).toEqual([
        'mercado',
        'muralla',
        'en-pie',
      ]);
    });

    it('la aldea de la Fuente entrena lobos; la del Patio, gente de Gonzard; y no hay más héroes lobo', () => {
      const world = start();
      const trains = (kind: string, where: string) =>
        trainable(world, rules, built(world, 1, kind, where)[0]!);
      expect(trains('cuartel', 'armas')).toEqual(['soldado', 'lancero', 'escudero']);
      expect(trains('cuartel', 'fuente')).toEqual(['can', 'colmillo-alto', 'aullador']);
      const heroes = (where: string) =>
        trains('centro-urbano', where).filter((k) => rules.units[k]?.hero);
      expect(heroes('fuente')).toEqual(['titoh']);
      expect(heroes('armas')).toEqual(['durotan', 'gominolo', 'trofollo']);
    });

    it('las columnas van por turnos, crecen, y cada una sale solo mientras quede quien la manda', () => {
      const world = begun();
      run(world, 150);
      expect(vars(world)).toMatchObject({ turno: 1, columnas: 1 });
      expect(of(world, 4)).toHaveLength(0);
      const size = (id: string) =>
        map.triggers
          .find((t) => t.id === id)!
          .actions.reduce((n, a) => n + (a.type === 'spawn' ? a.count : 0), 0);
      for (const id of ['columna-1-armas', 'columna-2-fuente', 'columna-3-armas']) {
        expect(size(`${id}-1`)).toBeLessThan(size(`${id}-2`));
        expect(size(`${id}-2`)).toBeLessThan(size(`${id}-3`));
      }
      run(world, 150);
      expect(of(world, 7).length).toBeGreaterThan(0);
      expect(said(world)).toContain('querberos');
      // Sin el teletransportador del oeste, a los Sevix les toca y no sale nadie.
      const dark = begun();
      raze(dark, 2, 'teletransportador', 'luz-oeste');
      vars(dark).turno = 2;
      run(dark, 151);
      expect(vars(dark).turno).toBe(3);
      expect(of(dark, 4)).toHaveLength(0);
    });

    it('siguen llegando lobos mientras la Fuente tenga centro urbano', () => {
      const wolves = (lost: boolean) => {
        const world = begun();
        // Solo quien juega: aquí no hace falta que pelee nadie.
        world.units = world.units.filter((u) => u.owner === 1);
        if (lost) raze(world, 1, 'centro-urbano', 'fuente');
        const before = of(world, 1).length;
        run(world, 240);
        return of(world, 1).length - before;
      };
      expect(wolves(false)).toBeGreaterThan(0);
      expect(wolves(true)).toBeLessThanOrEqual(0);
    });

    it('con un centro urbano en la Muralla, los Sevix van a por él', () => {
      const world = begun();
      clear(world, 2, 'muralla');
      raze(world, 2, 'torre', 'muralla');
      const { x, y } = map.nodes.find((n) => n.kind === 'asentamiento')!;
      placeBuilding(world, rules, { owner: 1, kind: 'centro-urbano', x: x - 1, y: y - 1 });
      vars(world).turno = 2;
      run(world, 150);
      const orders = world.script!.messages.map((m) => m.text);
      expect(orders).toContain('Los Sevix, hacia: La plaza de la Muralla');
    });

    it('al caer su aldea, el Carterista se va al Alcázar y ya se sabe adónde ir', () => {
      const world = begun();
      expect(hidden(world)).toEqual(['entrar', 'luces', 'primo', 'alcazar', 'vecinos']);
      raze(world, 6, 'centro-urbano');
      run(world, 2);
      expect(vars(world).mercado).toBe(1);
      expect(played(world)).toEqual(['entrada', 'bandera']);
      expect(hidden(world)).toEqual(['primo', 'alcazar']);
      expect(missionResult(world, rules)).toBeNull();
      run(world, 90);
      expect(inRegion(region('patio'), primo(world)!.x, primo(world)!.y)).toBe(true);
    });

    it('la Muralla se recupera sin Sevix ni torres, y con alguien allí', () => {
      const world = begun();
      clear(world, 2, 'muralla');
      raze(world, 2, 'torre', 'muralla');
      run(world, 2);
      expect(vars(world).muralla).toBe(0);
      place(of(world, 1, 'armas').slice(0, 3), 'muralla');
      run(world, 2);
      expect(vars(world).muralla).toBe(1);
      expect(said(world)).toContain('muralla');
      expect(hidden(world)).toEqual(['primo', 'alcazar']);
    });

    it('los vecinos abren la puerta este a Titoh y una docena más, si no hay enemigos', () => {
      const world = begun();
      const wolves = of(world, 1, 'fuente').filter((u) => u.kind !== 'aldeano');
      const titoh = wolves.find((u) => u.kind === 'titoh')!;
      const pack = wolves.filter((u) => u !== titoh);
      place(pack.slice(0, 14), 'delante-este', 2);
      run(world, 1);
      expect(said(world)).toContain('rendija');
      expect(vars(world).lobos).toBe(0);
      place([titoh], 'delante-este', 1);
      run(world, 1);
      expect(vars(world).lobos).toBe(1);
      expect(built(world, 5, 'puerta', 'puerta-este')).toHaveLength(3);
      run(world, 1);
      expect(vars(world).abierta).toBe(1);
      const zone = ({ x, y }: { x: number; y: number }) =>
        zoneAt(navGrid(world, rules, 'land', 1), Math.floor(x), Math.floor(y));
      expect(zone(centre('calle-este'))).toBe(zone(centre('delante-este')));
    });

    it('con un hueco en una puerta basta para entrar', () => {
      const world = begun();
      const gate = built(world, 2, 'puerta', 'puerta-oeste');
      world.buildings = world.buildings.filter((b) => b !== gate[0]);
      run(world, 1);
      expect(vars(world).abierta).toBe(1);
      expect(hidden(world)).not.toContain('luces');
    });

    it('un teletransportador manda gente a quien entra en su barrio, y deja de hacerlo al caer', () => {
      const enter = (dark: boolean) => {
        const world = begun();
        for (const id of [2, 3]) clear(world, id, 'barrio-oeste');
        if (dark) raze(world, 2, 'teletransportador', 'luz-oeste');
        place(
          of(world, 1, 'armas')
            .filter((u) => u.kind !== 'aldeano')
            .slice(0, 8),
          'calle-oeste',
        );
        run(world, 61);
        return vars(world).apoyos;
      };
      expect(enter(false)).toBe(1);
      expect(enter(true)).toBe(0);
    });

    it('con una luz encendida el Carterista se levanta; sin ninguna, no', () => {
      const world = begun();
      kill(world, primo(world)!);
      run(world, 40);
      expect(primo(world)).toBeUndefined();
      run(world, 37);
      expect(inRegion(region('mercado'), primo(world)!.x, primo(world)!.y)).toBe(true);
      expect(said(world)).toContain('se-levanta');
      // Sin su aldea, en el Alcázar.
      raze(world, 6, 'centro-urbano');
      run(world, 2);
      kill(world, primo(world)!);
      run(world, 77);
      expect(inRegion(region('patio'), primo(world)!.x, primo(world)!.y)).toBe(true);
      for (const side of SIDES) raze(world, 2, 'teletransportador', `luz-${side}`);
      run(world, 2);
      expect(vars(world)).toMatchObject({ luces: 2, 'en-pie': 1, primo: 0 });
      expect(said(world)).toEqual(expect.arrayContaining(['primera-luz', 'segunda-luz']));
      expect(hidden(world)).toEqual([]);
      kill(world, primo(world)!);
      run(world, 90);
      expect(vars(world).primo).toBe(1);
      expect(primo(world)).toBeUndefined();
    });

    it('liberar a los vecinos de un barrio da tropa, y solo una vez', () => {
      const world = begun();
      clear(world, 2, 'encerrados-oeste');
      const before = of(world, 1).length;
      place(of(world, 1, 'armas').slice(0, 1), 'encerrados-oeste');
      run(world, 3);
      expect(vars(world).vecinos).toBe(1);
      expect(of(world, 1)).toHaveLength(before + 9);
      expect(said(world).filter((d) => d === 'vecinos-oeste')).toHaveLength(1);
    });

    it('LaYahYah manda en el Alcázar: con gente delante, canta; y si cae, se nota', () => {
      const world = begun();
      const boss = world.units.find((u) => u.kind === 'layahyah')!;
      expect(boss.owner).toBe(3);
      expect(inRegion(region('patio'), boss.x, boss.y + 2)).toBe(true);
      place(of(world, 1, 'armas').slice(0, 11), 'patio', -3);
      run(world, 4);
      expect(boss.cooldowns).toMatchObject({ canto: expect.any(Number) });
      kill(world, boss);
      run(world, 1);
      expect(said(world)).toContain('se-calla');
      // Ni es un objetivo ni hace falta para ganar.
      expect(map.objectives.some((o) => o.text.includes('LaYahYah'))).toBe(false);
    });

    it('en la última escena el Carterista desaparece mientras canta, y no vuelve a salir', () => {
      const { events } = map.cinematics.find((c) => c.id === 'final')!;
      const gone = events.find((e) => e.type === 'hide' && e.actor === 'primo')!;
      const song = events.find((e) => e.type === 'line' && e.text.startsWith('LaYahYah cantó'))!;
      expect(gone.at).toBeGreaterThan(song.at);
      const after = events.filter((e) => e.at > gone.at);
      expect(after.some((e) => 'actor' in e && e.actor === 'primo')).toBe(false);
      expect(
        after.some((e) => e.type === 'line' && e.character === 'carterista-transformado'),
      ).toBe(false);
    });

    it('se gana con todo hecho, en cualquier orden, y acaba con «Continuará…»', () => {
      const world = begun();
      clear(world, 2, 'muralla');
      raze(world, 2, 'torre', 'muralla');
      for (const side of SIDES) {
        raze(world, 2, 'teletransportador', `luz-${side}`);
        run(world, 1);
        expect(missionResult(world, rules)).toBeNull();
      }
      raze(world, 2, 'centro-urbano');
      raze(world, 2, 'puerta', 'puerta-oeste');
      run(world, 1);
      kill(world, primo(world)!);
      run(world, 1);
      expect(missionResult(world, rules)).toBeNull();
      raze(world, 6, 'centro-urbano');
      place(of(world, 1, 'armas').slice(0, 3), 'muralla');
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('victoria');
      run(world, 1);
      expect(played(world).at(-1)).toBe('final');
      const last = map.cinematics.find((c) => c.id === 'final')!.events.at(-1)!;
      expect(last).toMatchObject({ type: 'line', text: 'Continuará…' });
    });

    it('se pierde sin centros urbanos, y no por perder uno', () => {
      const world = begun();
      raze(world, 1, 'centro-urbano', 'armas');
      run(world, 2);
      expect(vars(world).perdidas).toBe(1);
      expect(missionResult(world, rules)).toBeNull();
      raze(world, 1, 'centro-urbano', 'fuente');
      run(world, 2);
      expect(missionResult(world, rules)?.outcome).toBe('derrota');
    });
  });
});
