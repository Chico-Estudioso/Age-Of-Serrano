import { Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { placeBuilding, removeNode } from '../sim/structures';
import { flatMap } from '../sim/terrain';
import { createWorld, type World } from '../sim/world';
import { EffectsView, fireSpots, MAX_PARTICLES } from './effects';

const rules = rulesFrom(CATALOG);
const textures = { soft: Texture.EMPTY, chip: Texture.EMPTY };
const flat = () => 0;
const always = () => true;

function world(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(20, 20),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [{ owner: 1, kind: 'soldado', x: 5.5, y: 5.5 }],
      fog: false,
    },
    rules,
  );
}

describe('efectos', () => {
  it('un golpe a una unidad saca chispas, que se apagan solas', () => {
    const w = world();
    const fx = new EffectsView(textures);
    fx.watch(w, rules, 16, flat, always);
    expect(fx.count).toBe(0);
    w.units[0]!.damage = 5;
    fx.watch(w, rules, 16, flat, always);
    expect(fx.count).toBeGreaterThan(0);
    fx.step(3000);
    expect(fx.count).toBe(0);
  });

  it('lo que no se ve no saca nada', () => {
    const w = world();
    const fx = new EffectsView(textures);
    fx.watch(w, rules, 16, flat, () => false);
    w.units[0]!.damage = 5;
    fx.watch(w, rules, 16, flat, () => false);
    expect(fx.count).toBe(0);
  });

  it('el fuego del suelo echa llamas mientras arde, si se ve', () => {
    const w = world();
    const fx = new EffectsView(textures);
    w.fires.push({ x: 8, y: 8, owner: 1, radius: 1, damage: 5, ticks: 40 });
    fx.watch(w, rules, 16, flat, () => false);
    expect(fx.count).toBe(0);
    fx.watch(w, rules, 200, flat, always);
    expect(fx.count).toBeGreaterThan(0);
    w.fires = [];
    fx.step(3000);
    fx.watch(w, rules, 200, flat, always);
    expect(fx.count).toBe(0);
  });

  it('un edificio muy dañado echa humo y fuego, y al caer, escombros', () => {
    const w = world();
    placeBuilding(w, rules, { owner: 2, kind: 'casa', x: 10, y: 10 });
    const house = w.buildings.at(-1)!;
    house.built = true;
    const fx = new EffectsView(textures);
    fx.watch(w, rules, 16, flat, always);
    fx.step(3000);
    // Sin daño, nada.
    fx.watch(w, rules, 1000, flat, always);
    expect(fx.count).toBe(0);
    house.damage = 1e9;
    fx.watch(w, rules, 16, flat, always);
    // Astillas del golpe, humo y fuego.
    expect(fx.count).toBeGreaterThanOrEqual(5);
    fx.step(5000);
    w.buildings.splice(w.buildings.indexOf(house), 1);
    fx.watch(w, rules, 16, flat, always);
    expect(fx.count).toBeGreaterThanOrEqual(6);
  });

  it('una explosión saca fuego, chispas, escombros y humo, más cuanto más grande, y se apaga sola', () => {
    const small = new EffectsView(textures);
    small.explode(100, 100);
    const big = new EffectsView(textures);
    big.explode(100, 100, 3);
    expect(small.count).toBeGreaterThan(30);
    expect(big.count).toBeGreaterThan(small.count * 2);
    expect(big.count).toBeLessThanOrEqual(MAX_PARTICLES);
    big.step(5000);
    expect(big.count).toBe(0);
  });

  it('nunca pasan del máximo', () => {
    const fx = new EffectsView(textures);
    for (let k = 0; k < 200; k++) fx.burst('debris', 0, 0, 10);
    expect(fx.count).toBe(MAX_PARTICLES);
  });

  it('un árbol que desaparece sin nadie al lado (lo quema un trigger) arde un rato; uno talado, no', () => {
    const w = world();
    // Uno lejos de todos y otro junto al soldado (en 5.5, 5.5), como si lo talara.
    w.nodes.push(
      { id: w.nextId++, kind: 'arbol', x: 12, y: 12, amount: 100 },
      { id: w.nextId++, kind: 'arbol', x: 6, y: 5, amount: 3 },
    );
    w.obstacleRevision++;
    const fx = new EffectsView(textures);
    fx.watch(w, rules, 16, flat, always);
    expect(fx.burning).toBe(0);
    for (const n of [...w.nodes]) removeNode(w, n.id);
    fx.watch(w, rules, 16, flat, always);
    expect(fx.burning).toBe(1);
    fx.watch(w, rules, 500, flat, always);
    expect(fx.count).toBeGreaterThan(0);
    // Se apaga solo.
    for (let i = 0; i < 20; i++) fx.watch(w, rules, 500, flat, always);
    expect(fx.burning).toBe(0);
  });

  it('un bosque entero arde por zonas, y las llamas llegan a todas aunque se acaben las partículas', () => {
    const w = world();
    for (let y = 8; y < 20; y++) {
      for (let x = 0; x < 20; x++)
        w.nodes.push({ id: w.nextId++, kind: 'arbol', x, y, amount: 100 });
    }
    w.obstacleRevision++;
    const fx = new EffectsView(textures);
    fx.watch(w, rules, 16, flat, always);
    for (const n of [...w.nodes]) {
      if (n.kind === 'arbol') removeNode(w, n.id);
    }
    fx.watch(w, rules, 16, flat, always);
    // 240 árboles en zonas de 3 x 3: 7 x 5 zonas (las del borde, más pequeñas).
    expect(fx.burning).toBe(35);
    let most = 0;
    for (let i = 0; i < 12; i++) {
      fx.watch(w, rules, 100, flat, always);
      most = Math.max(most, fx.count);
    }
    expect(most).toBeLessThanOrEqual(MAX_PARTICLES);
    expect(most).toBeGreaterThan(100);
  });

  it('pocos árboles arden de uno en uno', () => {
    expect(
      fireSpots([
        { x: 1.5, y: 1.5 },
        { x: 2.5, y: 1.5 },
      ]),
    ).toEqual([
      { x: 1.5, y: 1.5, n: 1 },
      { x: 2.5, y: 1.5, n: 1 },
    ]);
    const many = Array.from({ length: 50 }, (_, k) => ({
      x: (k % 10) + 0.5,
      y: Math.floor(k / 10) + 0.5,
    }));
    const spots = fireSpots(many);
    expect(spots.reduce((a, s) => a + s.n, 0)).toBe(50);
    expect(spots.length).toBeLessThan(50);
  });

  it('un árbol quemado donde no se ve no arde', () => {
    const w = world();
    w.nodes.push({ id: w.nextId++, kind: 'arbol', x: 12, y: 12, amount: 100 });
    w.obstacleRevision++;
    const fx = new EffectsView(textures);
    fx.watch(w, rules, 16, flat, () => false);
    removeNode(w, w.nodes[0]!.id);
    fx.watch(w, rules, 16, flat, () => false);
    expect(fx.burning).toBe(0);
  });
});
