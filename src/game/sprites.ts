import { buildingSprite, type Catalog } from '../data/catalog';
import { buildingLook } from '../sim/structures';
import type { World } from '../sim/world';

/**
 * Los dibujos (ids de sprite) que puede necesitar una partida, para cargar solo
 * esos al empezar: cada atlas ocupa memoria de la tarjeta gráfica, y en el iPad
 * no caben los de todas las razas a la vez.
 *
 * - Todos los recursos, y todos los edificios del estilo de cada raza que juega o
 *   que tiene alguno en el mapa (los de quien los levantó, aunque sean de otro).
 * - Las unidades sin raza (el aldeano, los animales…) y las de las razas de los
 *   jugadores (y de los edificios que entrenan de otra), con los compañeros de sus
 *   héroes (Milo), menos las que la misión veta a todos. Las mascotas que pasean,
 *   solo si están en el mapa.
 * - Las que ya hay en el mundo, las que crean sus triggers, los actores de sus
 *   cinemáticas y los retratos de unidad de sus personajes (y de los del juego).
 *
 * Si aun así sale alguna que no está (un mapa raro), la partida la carga al
 * verla por primera vez.
 */
export function spritesFor(
  world: World,
  catalog: Catalog,
  gameCharacters: readonly { portrait: unknown }[] = [],
): string[] {
  const races = new Set(world.players.map((p) => p.race));
  for (const b of world.buildings) if (b.race) races.add(b.race);
  const kinds = new Set<string>();
  for (const unit of Object.values(catalog.units)) {
    // Las mascotas que pasean, solo si las hay en el mapa (abajo).
    if (unit.pet) continue;
    // Ni las que la misión no deja entrenar a nadie (las que haya, también abajo).
    if (world.players.every((p) => p.bans?.includes(unit.id))) continue;
    if (!unit.race || races.has(unit.race)) {
      kinds.add(unit.id);
      if (unit.companion) kinds.add(unit.companion);
    }
  }
  for (const unit of world.units) kinds.add(unit.kind);
  const script = world.script;
  for (const trigger of script?.triggers ?? []) {
    for (const action of trigger.actions) if (action.type === 'spawn') kinds.add(action.kind);
  }
  for (const cinematic of script?.cinematics ?? []) {
    for (const actor of cinematic.actors) kinds.add(actor.kind);
  }
  for (const character of [...(script?.characters ?? []), ...gameCharacters]) {
    const portrait = character.portrait as { unit?: string } | null;
    if (portrait && typeof portrait.unit === 'string') kinds.add(portrait.unit);
  }
  const sprites = new Set<string>();
  for (const kind of kinds) {
    const unit = catalog.units[kind];
    if (unit) sprites.add(unit.sprite);
  }
  const styles = new Set(races);
  for (const b of world.buildings) styles.add(buildingLook(world, b));
  for (const race of styles) {
    for (const b of Object.values(catalog.buildings)) {
      sprites.add(buildingSprite(catalog, b.id, race));
    }
  }
  for (const n of Object.values(catalog.nodes)) sprites.add(n.sprite);
  return [...sprites].sort();
}
