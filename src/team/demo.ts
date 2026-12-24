import {
  type Campaign,
  CAMPAIGN_FORMAT,
  CAMPAIGN_VERSION,
  type LoadedCampaign,
} from '../data/campaign-format';
import type { CampaignTest } from '../game/editor-test';
import { missionLines } from './voices';

/**
 * Las demos del equipo (docs/TEAM_DESIGN.md, fase 8): unas misiones del juego que
 * el autor le deja preparadas a una persona, por ejemplo las del personaje que
 * graba. Están en su ficha (`demo`), y ella las juega desde su enlace.
 */

/** Una misión del juego que se puede dejar preparada. */
export interface DemoMission {
  /** `campaña/mapa`: no cambia aunque se metan misiones antes. */
  id: string;
  map: string;
  campaign: string;
  /** Su número en la campaña (las escenas no cuentan). */
  number: number;
  name: string;
  description: string;
  /** Los ids de quienes hablan en ella. */
  speakers: ReadonlySet<string>;
}

/** El id de la campaña que se monta con las elegidas. */
export const DEMO_CAMPAIGN = 'demo';

/** Las misiones de esas campañas, en orden y sin las escenas. */
export function demoMissions(campaigns: readonly LoadedCampaign[]): DemoMission[] {
  return campaigns.flatMap(({ campaign, maps }) => {
    let number = 0;
    return campaign.nodes.flatMap((node, k) => {
      if (node.type !== 'mision') return [];
      const map = maps[k]!;
      return {
        id: `${campaign.id}/${node.map}`,
        map: node.map,
        campaign: campaign.name,
        number: ++number,
        name: map.name,
        description: map.description,
        speakers: new Set(missionLines(map).map((l) => l.character)),
      };
    });
  });
}

/** Las misiones en las que habla ese personaje (con cualquiera de sus ids). */
export function missionsOf(
  missions: readonly DemoMission[],
  role: { lines: readonly { character: string }[] },
): DemoMission[] {
  const ids = new Set(role.lines.map((l) => l.character));
  return missions.filter((m) => [...m.speakers].some((id) => ids.has(id)));
}

/** Las elegidas, en el orden de la campaña; las que ya no están en el juego se saltan. */
export function chosenMissions(
  missions: readonly DemoMission[],
  ids: readonly string[],
): DemoMission[] {
  return missions.filter((m) => ids.includes(m.id));
}

/**
 * Las elegidas como una campaña aparte: al ganar una se pasa a la siguiente y al
 * salir se vuelve al equipo, sin tocar el progreso de la campaña del juego. Los
 * mapas no van dentro: son los del juego.
 */
export function demoCampaign(missions: readonly DemoMission[]): CampaignTest {
  const campaign: Campaign = {
    format: CAMPAIGN_FORMAT,
    version: CAMPAIGN_VERSION,
    id: DEMO_CAMPAIGN,
    name: 'Misiones para probar',
    description: '',
    author: '',
    nodes: missions.map((m) => ({ type: 'mision', map: m.map, aldea: false })),
  };
  return { campaign, maps: {}, origin: 'equipo' };
}
