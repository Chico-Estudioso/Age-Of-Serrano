import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { CAMPAIGN_FORMAT, parseCampaign } from './campaign-format';
import { CATALOG, rulesFrom } from './catalog';
import { MapError, mapToWorldOptions } from './map-format';
import valle from './maps/valle.json';
import { createWorld } from '../sim/world';

const rules = rulesFrom(CATALOG);

function campaign(nodes: unknown[], extra: Record<string, unknown> = {}) {
  return { format: CAMPAIGN_FORMAT, version: 1, id: 'prueba', name: 'Prueba', nodes, ...extra };
}

function problems(fn: () => unknown): string[] {
  try {
    fn();
  } catch (err) {
    if (err instanceof MapError) return err.problems;
    throw err;
  }
  throw new Error('no ha fallado');
}

describe('formato de campaña', () => {
  it('lee la campaña con sus mapas, en orden', () => {
    const loaded = parseCampaign(campaign([{ type: 'mision', map: 'valle' }]), { valle });
    expect(loaded.campaign).toMatchObject({
      id: 'prueba',
      name: 'Prueba',
      description: '',
      author: '',
    });
    expect(loaded.maps.map((m) => m.name)).toEqual(['Valle']);
  });

  it('dice qué falta o sobra: mapas que no están, repetidos, nodos raros y versiones nuevas', () => {
    expect(
      problems(() =>
        parseCampaign(
          campaign([
            { type: 'mision', map: 'valle' },
            { type: 'mision', map: 'valle' },
            { type: 'mision', map: 'otro' },
          ]),
          { valle },
        ),
      ),
    ).toEqual([
      'Misión 2 (valle): el mapa ya está antes en la campaña',
      'Misión 3 (otro): no está el mapa',
    ]);
    expect(problems(() => parseCampaign(campaign([]), {}))[0]).toMatch(/^nodes:/);
    expect(problems(() => parseCampaign(campaign([{ type: 'aldea' }]), {}))[0]).toMatch(
      /^nodes\.0/,
    );
    expect(problems(() => parseCampaign({ ...campaign([]), version: 9 }, {}))[0]).toMatch(
      /versión más nueva/,
    );
    expect(
      problems(() => parseCampaign(campaign([{ type: 'mision', map: 'roto' }]), { roto: {} }))[0],
    ).toMatch(/^Misión 1 \(roto\): /);
  });

  it('una escena: un mapa con alguna cinemática, que no cuenta como misión', () => {
    const llegada = CAMPAIGNS.ejemplo!.maps['la-llegada'];
    const loaded = parseCampaign(
      campaign([
        { type: 'escena', map: 'la-llegada' },
        { type: 'mision', map: 'valle' },
      ]),
      { 'la-llegada': llegada, valle },
    );
    expect(loaded.campaign.nodes).toEqual([
      { type: 'escena', map: 'la-llegada' },
      { type: 'mision', map: 'valle', aldea: false },
    ]);
    // Sin cinemáticas no tiene nada que enseñar; y una escena no lleva a la aldea.
    expect(
      problems(() => parseCampaign(campaign([{ type: 'escena', map: 'valle' }]), { valle })),
    ).toEqual(['Escena 1 (valle): el mapa no tiene ninguna cinemática que enseñar']);
    expect(
      problems(() =>
        parseCampaign(campaign([{ type: 'escena', map: 'la-llegada', aldea: true }]), {
          'la-llegada': llegada,
        }),
      )[0],
    ).toMatch(/^nodes\.0/);
  });

  describe('campañas del juego', () => {
    it('todas son válidas, se llaman como su carpeta y sus mapas crean el mundo', () => {
      for (const [id, data] of Object.entries(CAMPAIGNS)) {
        const loaded = parseCampaign(data.campaign, data.maps);
        expect(loaded.campaign.id, id).toBe(id);
        for (const map of loaded.maps) {
          // Con objetivos (misión) o sin ellos (conquista): que se pueda jugar.
          const world = createWorld(mapToWorldOptions(map, 1), rules);
          expect(world.players.length, `${id}: ${map.name}`).toBeGreaterThan(0);
        }
      }
    });

    it('la de ejemplo tiene tres misiones, cada una con sus objetivos y una cinemática o un diálogo', () => {
      const { campaign: c, maps } = parseCampaign(
        CAMPAIGNS.ejemplo!.campaign,
        CAMPAIGNS.ejemplo!.maps,
      );
      expect(c.nodes.map((n) => n.map)).toEqual(['la-llegada', 'el-cuartel', 'el-asalto']);
      expect(maps.map((m) => m.objectives.map((o) => o.type))).toEqual([
        ['reach', 'build'],
        ['build', 'gather'],
        ['destroy'],
      ]);
      for (const map of maps) {
        expect(
          map.triggers.some((t) => t.event.type === 'start'),
          map.name,
        ).toBe(true);
      }
      // La primera sin rival; la última, con la IA.
      expect(maps[0]!.players).toHaveLength(1);
      expect(maps[2]!.players.map((p) => p.ai)).toEqual([null, 'facil']);
    });
  });
});
