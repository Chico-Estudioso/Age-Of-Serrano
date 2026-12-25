import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { placeBuilding } from '../sim/structures';
import { flatMap } from '../sim/terrain';
import { createWorld, type World } from '../sim/world';
import { ageUpView, type AgeUpView } from './age-up';

const rules = rulesFrom(CATALOG);

/** Un jugador con su centro urbano y su cuartel. */
function world(race = 'sergones'): World {
  const w = createWorld(
    {
      seed: 1,
      map: flatMap(14, 14),
      players: [{ id: 1, name: 'Jugador', team: 'azul', race }],
      units: [],
      fog: false,
    },
    rules,
  );
  placeBuilding(w, rules, { owner: 1, kind: 'centro-urbano', x: 5, y: 3 });
  placeBuilding(w, rules, { owner: 1, kind: 'cuartel', x: 1, y: 8 });
  w.players[0]!.resources.comida = 1000;
  return w;
}

const viewOf = (w: World, building = 0): AgeUpView | null =>
  ageUpView(w, CATALOG, rules, 1, w.buildings[building]!);

/** Los nombres de lo que llega de una clase. */
const names = (view: AgeUpView | null, group: string): string[] | undefined =>
  view?.options[0]?.groups.find((g) => g.name === group)?.items.map((i) => i.name);

describe('pantalla del cambio de era', () => {
  it('dice de qué edad a cuál, lo que cuesta, lo que tarda y la orden que la confirma', () => {
    const view = viewOf(world());
    expect(view).toMatchObject({
      from: { id: 'pasado-profundo', name: 'Pasado Profundo' },
      to: { id: 'nueva-era', name: 'Nueva Era' },
    });
    expect(view?.options).toHaveLength(1);
    expect(view?.options[0]).toMatchObject({ command: 'investigar:nueva-era', problem: null });
    // Los Sergones, con lo que rebaja su Oficio: lo mismo que cobra la simulación.
    expect(view?.options[0]?.costs.map((c) => c.id)).toEqual(['comida']);
    expect(view?.options[0]?.time).toBeCloseTo(55.8);
  });

  it('enseña los edificios, las tropas y las mejoras de la raza que juega, cada una con su frase', () => {
    const view = viewOf(world());
    expect(names(view, 'Tropas')).toEqual(['Pistolero', 'Jinete', 'Sanitas', 'Galera']);
    expect(names(view, 'Edificios')).toContain('Herrería');
    expect(names(view, 'Mejoras')).toContain('Escuela de oficios');
    expect(names(view, 'De tu raza')).toBeUndefined();
    for (const group of view!.options[0]!.groups) {
      for (const item of group.items) expect(item.help, item.name).not.toBe('');
    }
    const wolves = viewOf(world('lohloboh'));
    expect(names(wolves, 'Tropas')).toContain('Colmillar');
    expect(names(wolves, 'Tropas')).not.toContain('Pistolero');
    expect(names(wolves, 'Mejoras')).not.toContain('Escuela de oficios');
  });

  it('en la Etapa Serrana, también la característica que gana la raza', () => {
    for (const [race, trait] of [
      ['sergones', 'Constructores'],
      ['lohloboh', 'Regeneración'],
      ['querberos', 'Sacrificio'],
      ['sevix', 'Teletransporte'],
    ] as const) {
      const w = world(race);
      w.players[0]!.techs.push('nueva-era');
      expect(names(viewOf(w), 'De tu raza')).toEqual([trait]);
    }
  });

  it('no enseña las tropas que veta la misión', () => {
    const w = world();
    w.players[0]!.bans = ['jinete'];
    expect(names(viewOf(w), 'Tropas')).toEqual(['Pistolero', 'Sanitas', 'Galera']);
  });

  it('se abre aunque no se pueda pagar, y dice por qué', () => {
    const w = world();
    w.players[0]!.resources.comida = 10;
    expect(viewOf(w)?.options[0]).toMatchObject({
      problem: 'faltan recursos',
      costs: [{ id: 'comida', short: true }],
    });
    w.buildings[0]!.queue = ['nueva-era'];
    expect(viewOf(w)?.options[0]?.problem).toBe('ya se está investigando');
  });

  it('nada en la última edad ni en un edificio donde no se avanza', () => {
    const w = world();
    expect(viewOf(w, 1)).toBeNull();
    w.players[0]!.techs.push('nueva-era', 'etapa-serrana', 'futuro-arcano');
    expect(viewOf(w)).toBeNull();
  });
});
