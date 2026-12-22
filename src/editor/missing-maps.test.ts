import { describe, expect, it } from 'vitest';
import type { CampaignDraft } from './campaign-doc';
import { blankMap } from './map-doc';
import { pieceHashes } from './map-merge';
import { missingMaps, missingQuestion } from './missing-maps';
import type { KeptInfo } from './safekeeping';

const map = (name: string, width = 16) =>
  blankMap({ name, width, height: 16, terrain: 'h', level: 1 });
const games = {
  saga: { campaign: {}, maps: { uno: map('Uno', 16), dos: map('Dos', 18), tres: map('Tres', 20) } },
};
const draft: CampaignDraft = {
  id: 'mia',
  name: 'La saga',
  description: '',
  author: '',
  missions: ['a', 'b', 'c', 'd'],
  village: [],
  scenes: [],
  source: {
    campaign: 'saga',
    version: 'v1',
    game: {
      a: pieceHashes(map('Uno', 16)),
      b: pieceHashes(map('Dos', 18)),
      // El juego le ha cambiado el nombre desde entonces: se reconoce por el terreno.
      c: pieceHashes(map('Tres de antes', 20)),
    },
  },
};
const trashed = (id: string, at: number, title: string): KeptInfo => ({
  id,
  kind: 'mapa',
  key: 'b',
  title,
  at,
  size: 1,
});

describe('mapas que faltan en una campaña', () => {
  it('los busca en la papelera (el último) y, si no, en el juego', () => {
    const kept = [trashed('viejo', 1, 'Dos'), trashed('nuevo', 2, 'Dos, a mi manera')];
    const missing = missingMaps(draft, new Set(['a']), kept, games);
    expect(missing.map((m) => [m.mapId, m.name, m.from?.kind ?? null])).toEqual([
      ['b', 'Dos, a mi manera', 'papelera'],
      ['c', 'Tres', 'juego'],
      ['d', null, null],
    ]);
    expect(missing[0]!.from).toEqual({ kind: 'papelera', keptId: 'nuevo' });
    expect(missingMaps(draft, new Set(draft.missions), kept, games)).toEqual([]);
  });

  it('la pregunta dice qué pasa con cada uno', () => {
    const missing = missingMaps(draft, new Set(['a']), [trashed('x', 1, 'Dos')], games);
    const text = missingQuestion('La saga', missing);
    expect(text).toContain('A tu copia de «La saga» le faltan 3 mapas:');
    expect(text).toContain('• «Dos»: vuelve de la papelera, tal como lo tenías.');
    expect(text).toContain('• «Tres»: vuelve como está en el juego');
    expect(text).toContain('no está en ningún sitio y se quita de la campaña');
    expect(missingQuestion('La saga', missing.slice(0, 1))).toContain('le falta 1 mapa:');
  });
});
