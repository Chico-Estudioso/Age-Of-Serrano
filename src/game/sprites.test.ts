import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { placeBuilding } from '../sim/structures';
import { flatMap } from '../sim/terrain';
import { createWorld, type World } from '../sim/world';
import { spritesFor } from './sprites';

const rules = rulesFrom(CATALOG);

function world(races: string[], units: { owner: number; kind: string }[] = []): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(20, 20),
      players: races.map((race, k) => ({ id: k + 1, name: `J${k + 1}`, team: 'azul', race })),
      units: units.map((u, k) => ({ ...u, x: 2.5 + k, y: 2.5 })),
    },
    rules,
  );
}

describe('dibujos que carga una partida', () => {
  it('lo común y lo de las razas que juegan, pero no lo de las demás', () => {
    const sprites = spritesFor(world(['sergones', 'lohloboh']), CATALOG);
    expect(sprites).toEqual(
      expect.arrayContaining([
        'aldeano',
        'ciervo',
        'soldado',
        'pistolero',
        'can',
        'barco-lohloboh',
      ]),
    );
    expect(sprites).toEqual(expect.arrayContaining(['casa', 'centro-urbano', 'arbol']));
    // Ni las mascotas que pasean, si no hay ninguna en el mapa.
    for (const other of ['sixseven', 'ocno', 'acolito-despertado', 'barco-sevix', 'karuna']) {
      expect(sprites, other).not.toContain(other);
    }
    expect(spritesFor(world(['sergones'], [{ owner: 0, kind: 'karuna' }]), CATALOG)).toContain(
      'karuna',
    );
  });

  it('los edificios, solo del estilo de las razas que juegan o que tienen alguno en el mapa', () => {
    const w = world(['lohloboh', 'sevix']);
    const sprites = spritesFor(w, CATALOG);
    expect(sprites).toEqual(expect.arrayContaining(['casa-lohloboh', 'fortaleza-sevix']));
    for (const other of ['casa', 'casa-querberos']) expect(sprites).not.toContain(other);
    // Una casa de Gonzard tomada por los lobos.
    placeBuilding(w, rules, { owner: 1, kind: 'casa', x: 10, y: 10, look: 'sergones' });
    expect(spritesFor(w, CATALOG)).toContain('casa');
  });

  it('y lo de la raza de los edificios que entrenan de otra', () => {
    const w = world(['sergones']);
    expect(spritesFor(w, CATALOG)).not.toContain('can');
    placeBuilding(w, rules, { owner: 1, kind: 'cuartel', x: 10, y: 10, race: 'lohloboh' });
    expect(spritesFor(w, CATALOG)).toContain('can');
  });

  it('lo que la misión no deja entrenar a nadie no se carga, salvo que ya esté en el mapa', () => {
    const w = world(['sergones', 'lohloboh']);
    expect(spritesFor(w, CATALOG)).toEqual(expect.arrayContaining(['escudero', 'aullador']));
    w.players[0]!.bans = ['escudero', 'aullador'];
    expect(spritesFor(w, CATALOG)).toContain('escudero');
    w.players[1]!.bans = ['escudero', 'aullador'];
    expect(spritesFor(w, CATALOG)).not.toContain('escudero');
    const placed = world(['sergones'], [{ owner: 1, kind: 'escudero' }]);
    placed.players[0]!.bans = ['escudero'];
    expect(spritesFor(placed, CATALOG)).toContain('escudero');
  });

  it('también lo que ya hay en el mapa, lo que crean los triggers y lo de las cinemáticas y los retratos', () => {
    const w = world(['sergones'], [{ owner: 1, kind: 'sixseven' }]);
    w.script = {
      triggers: [{ actions: [{ type: 'spawn', kind: 'ocno' }] }],
      cinematics: [{ actors: [{ kind: 'blodpum' }] }],
      characters: [{ id: 'jefe', name: 'Jefe', portrait: { unit: 'sangriento', team: 'rojo' } }],
    } as unknown as World['script'];
    const sprites = spritesFor(w, CATALOG, [{ portrait: { unit: 'colmillar', team: 'azul' } }]);
    expect(sprites).toEqual(
      expect.arrayContaining(['sixseven', 'ocno', 'blodpum', 'sangriento', 'colmillar']),
    );
    expect(sprites).not.toContain('portaplagas');
  });
});
