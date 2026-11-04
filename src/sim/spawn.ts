import { companionSpot } from './companions';
import { navGrid, passableTile } from './nav';
import type { Rules } from './rules';
import { clampToMap } from './terrain';
import { NEVER_HURT, type Unit, type UnitSpawn, type World } from './world';

/** Pone una unidad en el mapa (al crear la partida, al entrenarla o desde un trigger). */
export function spawnUnit(world: World, rules: Rules, spawn: UnitSpawn): Unit {
  const type = rules.units[spawn.kind];
  if (!type) throw new Error(`Tipo de unidad desconocido: ${spawn.kind}`);
  // El dueño 0 es la naturaleza: animales salvajes y ganado que aún no es de nadie.
  if (spawn.owner !== 0 && !world.players.some((p) => p.id === spawn.owner)) {
    throw new Error(`Jugador desconocido: ${spawn.owner}`);
  }
  const x = clampToMap(spawn.x, world.map.width);
  const y = clampToMap(spawn.y, world.map.height);
  if (
    !passableTile(navGrid(world, rules, type.domain, spawn.owner), Math.floor(x), Math.floor(y))
  ) {
    throw new Error(`No se puede colocar ${spawn.kind} en (${x}, ${y}): casilla no transitable`);
  }
  const unit: Unit = {
    id: world.nextId++,
    owner: spawn.owner,
    kind: spawn.kind,
    x,
    y,
    px: x,
    py: y,
    target: null,
    path: [],
    stall: 0,
    retries: 0,
    task: null,
    carry: null,
    food: type.animal?.food ?? 0,
    damage: 0,
    hits: 0,
    kills: 0,
    pace: 0,
    effects: [],
    cooldowns: {},
    shieldLost: 0,
    hurtAt: NEVER_HURT,
  };
  world.units.push(unit);
  // Su mascota sale con él, al lado (si hay sitio).
  if (type.companion) {
    const spot = companionSpot(world, rules, unit, type.companion);
    if (spot) spawnUnit(world, rules, { owner: spawn.owner, kind: type.companion, ...spot });
  }
  return unit;
}
