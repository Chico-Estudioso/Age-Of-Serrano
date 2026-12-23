import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { CATALOG, rulesFrom } from '../src/data/catalog';
import resources from '../src/data/resources.json';
import { commandPicture, statIcon } from '../src/game/hud-icons';
import {
  ABILITY_PREFIX,
  BACK_COMMAND,
  BUY_PREFIX,
  CANCEL_COMMAND,
  HEROES_COMMAND,
  hudModel,
  MILITARY_COMMAND,
  PLACE_COMMAND,
  RALLY_COMMAND,
  RESEARCH_PREFIX,
  SELL_PREFIX,
} from '../src/game/hud-model';
import { placeBuilding, placementOf, placementProblem } from '../src/sim/structures';
import { flatMap } from '../src/sim/terrain';
import { createWorld, spawnUnit } from '../src/sim/world';
import { blank, encodePng, readPng } from '../tools/art/image';
import { BUTTON_ICON_SIZE, ICON_SIZE, packIcons } from '../tools/art/pack';

/** Icono de prueba: un cuadrado opaco del contorno en el centro, del tamaño pedido. */
function icon(size: number): Buffer {
  const image = blank(size, size);
  for (let y = 4; y < size - 4; y++) {
    for (let x = 4; x < size - 4; x++) image.data.set([15, 18, 24, 255], (y * size + x) * 4);
  }
  return encodePng(image);
}

describe('iconos del HUD (art/iconos/<id>.png)', () => {
  it('hay uno por recurso y otro para la población, de 24 x 24', () => {
    for (const id of [...resources.map((r) => r.id), 'poblacion']) {
      const file = join('art/iconos', `${id}.png`);
      expect(existsSync(file), `falta ${file}`).toBe(true);
      const image = readPng(file);
      expect([image.width, image.height]).toEqual([ICON_SIZE, ICON_SIZE]);
    }
  });

  it('cada orden, tecnología, edad, habilidad y compra tiene el suyo, de 40 x 40', () => {
    const races = CATALOG.races.flatMap((r) => r.traits).flatMap((t) => t.effects);
    const abilities = [
      ...Object.values(CATALOG.units).flatMap((u) => u.abilities.map((a) => a.id)),
      ...races.flatMap((e) => (e.type === 'ability' ? [e.ability.id] : [])),
    ];
    const goods = rulesFrom(CATALOG).economy?.market?.goods ?? [];
    expect(abilities.length).toBeGreaterThan(10);
    expect(goods.length).toBeGreaterThan(0);
    const ids = [
      ...Object.keys(CATALOG.commands),
      ...[BACK_COMMAND, CANCEL_COMMAND, HEROES_COMMAND, MILITARY_COMMAND],
      ...[PLACE_COMMAND, RALLY_COMMAND],
      ...Object.keys(CATALOG.techs).map((id) => RESEARCH_PREFIX + id),
      ...CATALOG.ages.map((a) => RESEARCH_PREFIX + a.id),
      ...abilities.map((id) => ABILITY_PREFIX + id),
      ...goods.flatMap((id) => [BUY_PREFIX + id, SELL_PREFIX + id]),
    ];
    for (const id of ids) {
      const picture = commandPicture(id);
      if (!('icon' in picture)) throw new Error(`${id} no lleva icono`);
      const file = picture.icon.replace('art/iconos', join('art', 'iconos'));
      expect(existsSync(file), `falta ${file}`).toBe(true);
      const image = readPng(file);
      expect([image.width, image.height], file).toEqual([BUTTON_ICON_SIZE, BUTTON_ICON_SIZE]);
    }
  });

  it('entrenar y construir llevan el retrato de lo que sale', () => {
    expect(commandPicture('entrenar:aldeano')).toEqual({ portrait: 'aldeano' });
    expect(commandPicture('construir:casa')).toEqual({ portrait: 'casa' });
  });

  it('cada dato del panel de cualquier unidad o edificio tiene su icono', () => {
    const rules = rulesFrom(CATALOG);
    // Mitad tierra y mitad agua profunda, para los barcos y el muelle.
    const map = flatMap(40, 40);
    const sea = Object.values(CATALOG.terrains).find((x) => x.water && !x.land)!.char;
    map.terrain = map.terrain.map((row, y) => (y < 20 ? row : sea.repeat(row.length)));
    const world = createWorld(
      { seed: 1, map, players: [{ id: 1, name: 'Jugador', team: 'azul' }], units: [] },
      rules,
    );
    const ids = Object.values(CATALOG.units).map(
      ({ id: kind, domain }) =>
        spawnUnit(world, rules, { owner: 1, kind, x: 5.5, y: domain === 'water' ? 30.5 : 5.5 }).id,
    );
    // Cada edificio, en el primer sitio donde quepa (el muelle, en la orilla).
    for (const kind of Object.keys(CATALOG.buildings)) {
      const { size } = rules.buildings![kind]!;
      const spots = Array.from({ length: 1600 }, (_, i) => ({ x: i % 40, y: Math.floor(i / 40) }));
      const spot = spots.find(
        (at) =>
          placementProblem(
            world,
            rules,
            { ...at, w: size[0], h: size[1] },
            undefined,
            placementOf(rules, kind),
          ) === null,
      );
      if (!spot) throw new Error(`no cabe ${kind}`);
      ids.push(placeBuilding(world, rules, { owner: 1, kind, ...spot }).id);
    }
    // Con algún rango y algún efecto, que también se cuentan.
    world.units[0]!.kills = 3;
    world.units[0]!.effects.push({ type: 'stun', ticks: 5, amount: 0 });
    const without = new Set<string>();
    let seen = 0;
    for (const id of ids) {
      const model = hudModel(world, CATALOG, rules, 1, [id], () => true);
      if (model.selection.type !== 'single') throw new Error(`no se ha elegido ${id}`);
      for (const { label } of model.selection.stats) {
        seen++;
        const url = statIcon(label, model.resources);
        if (!url || !existsSync(join('art', url.slice('art/'.length)))) without.add(label);
      }
    }
    expect(seen).toBeGreaterThan(200);
    expect([...without]).toEqual([]);
    expect(
      statIcon('100 de madera', hudModel(world, CATALOG, rules, 1, [], () => true).resources),
    ).toBe('art/iconos/madera.png');
    expect(statIcon('Otra cosa', [])).toBeNull();
  });

  it('al empaquetar se comprueban y se copian', () => {
    const dir = mkdtempSync(join(tmpdir(), 'iconos-'));
    const src = join(dir, 'iconos');
    mkdirSync(src);
    writeFileSync(join(src, 'oro.png'), icon(ICON_SIZE));
    writeFileSync(join(src, 'notas.txt'), 'no es un icono');
    const out = join(dir, 'salida');
    expect(packIcons(src, out, undefined, () => {})).toEqual(['oro']);
    expect(readFileSync(join(out, 'oro.png'))).toEqual(readFileSync(join(src, 'oro.png')));
    expect(existsSync(join(out, 'notas.txt'))).toBe(false);
  });

  it('un icono de otro tamaño da un error que dice cuál y cómo arreglarlo', () => {
    const dir = mkdtempSync(join(tmpdir(), 'iconos-'));
    writeFileSync(join(dir, 'madera.png'), icon(32));
    expect(() => packIcons(dir, join(dir, 'salida'), undefined, () => {})).toThrow(
      /madera\.png: mide 32 px de alto.*24x24/,
    );
  });

  it('sin carpeta de iconos no hace nada', () => {
    expect(packIcons(join(tmpdir(), 'no-existe-iconos'), tmpdir(), undefined, () => {})).toEqual(
      [],
    );
  });
});
