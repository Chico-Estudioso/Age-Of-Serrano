import { describe, expect, it } from 'vitest';

import { sharedVoice } from '../../editor/publish';
import { SIM_TICKS_PER_SECOND } from '../../sim/constants';
import { createWorld, step } from '../../sim/world';
import { parseCampaign } from '../campaign-format';
import { CATALOG, rulesFrom } from '../catalog';
import { mapToWorldOptions } from '../map-format';
import { PUBLISHED } from '../published';
import { CAMPAIGNS } from '.';

const rules = rulesFrom(CATALOG);

/**
 * Lo que tiene que cumplir cualquier campaña del juego, también después de que
 * el autor la cambie desde el panel (docs/PUBLICAR.md): si falla, no se publica.
 */
describe.each(Object.entries(CAMPAIGNS))('campaña %s', (id, data) => {
  const { campaign, maps } = parseCampaign(data.campaign, data.maps);

  it('sus pasos son sus mapas, sin que sobre ninguno', () => {
    expect(campaign.id).toBe(id);
    expect(campaign.nodes.map((n) => n.map).sort()).toEqual(Object.keys(data.maps).sort());
  });

  it('cada línea tiene su nombre de voz y ninguna usa la de otra', () => {
    expect(sharedVoice(maps)).toBeNull();
    if (id === 'ejemplo') return; // La de ejemplo va con subtítulos.
    for (const map of maps) {
      const lines = [
        ...map.dialogs.flatMap((d) => d.lines),
        ...map.cinematics.flatMap((c) => c.events.flatMap((e) => (e.type === 'line' ? [e] : []))),
      ];
      for (const line of lines) expect(line.audio, `${map.name}: ${line.text}`).toBeTruthy();
    }
  });

  it.each(campaign.nodes.map((n, k) => [n.map, k] as const))(
    '%s: la partida empieza y sigue 20 segundos',
    (_, k) => {
      const world = createWorld(mapToWorldOptions(maps[k]!, 1), rules);
      for (let t = 0; t < 20 * SIM_TICKS_PER_SECOND; t++) step(world, rules);
      expect(world.units.length).toBeGreaterThan(0);
    },
  );
});

describe('lo publicado desde el panel', () => {
  it('sus mapas y los que hay que revisar son del juego', () => {
    const all = Object.entries(CAMPAIGNS).flatMap(([id, data]) => [
      `${id}/campana`,
      ...Object.keys(data.maps).map((map) => `${id}/${map}`),
    ]);
    expect(all).toEqual(expect.arrayContaining([...PUBLISHED.maps, ...PUBLISHED.review]));
  });
});
