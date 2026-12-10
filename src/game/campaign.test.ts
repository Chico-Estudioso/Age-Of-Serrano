import { describe, expect, it } from 'vitest';
import { CAMPAIGN_FORMAT, CAMPAIGN_VERSION, type Campaign } from '../data/campaign-format';
import { CAMPAIGNS } from '../data/campaigns';
import { parseMap } from '../data/map-format';
import {
  campaignFrom,
  campaignUrl,
  loadProgress,
  markWon,
  missionLabel,
  nodeStates,
  parseProgress,
  PROGRESS_KEY,
  saveProgress,
  sceneMap,
  startLabel,
  teamUrl,
  villageUrl,
  wantsVillage,
} from './campaign';

const campaign: Campaign = {
  format: CAMPAIGN_FORMAT,
  version: CAMPAIGN_VERSION,
  id: 'prueba',
  name: 'Prueba',
  description: '',
  author: '',
  nodes: [
    { type: 'mision', map: 'uno', aldea: false },
    { type: 'mision', map: 'dos', aldea: false },
    { type: 'mision', map: 'tres', aldea: false },
  ],
};

describe('campaña: dirección', () => {
  it('lee la campaña y la misión (desde 1); sin campaña o con una misión rara, nada', () => {
    expect(campaignFrom('?campana=prueba&mision=2')).toEqual({ campaign: 'prueba', index: 1 });
    expect(campaignFrom('?campana=prueba')).toEqual({ campaign: 'prueba', index: 0 });
    expect(campaignFrom('?mapa=valle')).toBeNull();
    expect(campaignFrom('?campana=prueba&mision=0')).toBeNull();
    expect(campaignFrom('?campana=prueba&mision=x')).toBeNull();
  });

  it('la dirección de una misión quita la escaramuza y la partida a cargar', () => {
    const href = 'https://juego.test/?mapa=valle&ia=facil&cargar=partida-1&debug';
    const url = new URL(campaignUrl(href, { campaign: 'prueba', index: 2 }));
    expect([...url.searchParams.keys()].sort()).toEqual(['campana', 'debug', 'mision']);
    expect(url.searchParams.get('mision')).toBe('3');
    expect(campaignFrom(url.search)).toEqual({ campaign: 'prueba', index: 2 });
    expect(new URL(campaignUrl(url.href, null)).search).toBe('?debug=');
  });

  it('la aldea: con la misión siguiente para seguir, o sin ella; al salir se quita', () => {
    const href = 'https://juego.test/?campana=prueba&mision=1';
    const next = new URL(villageUrl(href, { campaign: 'prueba', index: 1 }));
    expect(wantsVillage(next.search)).toBe(true);
    expect(campaignFrom(next.search)).toEqual({ campaign: 'prueba', index: 1 });
    const alone = new URL(villageUrl(href, null));
    expect([...alone.searchParams.keys()]).toEqual(['aldea']);
    expect(wantsVillage(new URL(campaignUrl(next.href, null)).search)).toBe(false);
  });

  it('volver a la portada desde el equipo quita el panel', () => {
    expect(new URL(campaignUrl('https://juego.test/?equipo&debug', null)).search).toBe('?debug=');
  });

  it('volver al equipo desde su campaña: el panel, sin la misión', () => {
    const url = new URL(teamUrl('https://juego.test/?campana=prueba&mision=2&debug'));
    expect([...url.searchParams.keys()].sort()).toEqual(['debug', 'equipo']);
  });
});

describe('campaña: progreso', () => {
  it('al empezar solo está abierta la primera; ganar una abre la siguiente', () => {
    expect(nodeStates(campaign, {})).toEqual(['abierta', 'cerrada', 'cerrada']);
    const one = markWon({}, 'prueba', 'uno');
    expect(nodeStates(campaign, one)).toEqual(['ganada', 'abierta', 'cerrada']);
    const all = markWon(markWon(one, 'prueba', 'dos'), 'prueba', 'tres');
    expect(nodeStates(campaign, all)).toEqual(['ganada', 'ganada', 'ganada']);
    // Ganar otra vez la misma no cambia nada; el de otra campaña tampoco.
    expect(markWon(one, 'prueba', 'uno')).toBe(one);
    expect(nodeStates(campaign, markWon({}, 'otra', 'uno'))).toEqual([
      'abierta',
      'cerrada',
      'cerrada',
    ]);
  });

  it('se guarda y se lee; lo que no se entiende se ignora', () => {
    const items = new Map<string, string>();
    const storage = {
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => void items.set(k, v),
    };
    const progress = markWon({}, 'prueba', 'uno');
    saveProgress(storage, progress);
    expect(items.has(PROGRESS_KEY)).toBe(true);
    expect(loadProgress(storage)).toEqual(progress);
    expect(parseProgress('{roto')).toEqual({});
    expect(parseProgress('[1]')).toEqual({});
    expect(parseProgress('{"prueba":["uno",3],"otra":"x"}')).toEqual({ prueba: ['uno'] });
    // Sin almacenamiento, o si falla, no rompe.
    const broken = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('lleno');
      },
    };
    expect(loadProgress(broken)).toEqual({});
    expect(() => saveProgress(broken, progress)).not.toThrow();
    expect(loadProgress(null)).toEqual({});
  });

  it('dice qué misión es de cuántas', () => {
    expect(missionLabel(campaign, 1)).toBe('Misión 2 de 3');
    expect(startLabel(campaign, 1)).toBe('Toca para empezar la misión 2');
  });
});

describe('escenas entre misiones', () => {
  const withScenes: Campaign = {
    ...campaign,
    nodes: [
      { type: 'escena', map: 'prologo' },
      { type: 'mision', map: 'uno', aldea: false },
      { type: 'escena', map: 'anos-despues' },
      { type: 'mision', map: 'dos', aldea: false },
    ],
  };

  it('no cuentan como misiones, y su botón dice que se ven', () => {
    expect(missionLabel(withScenes, 1)).toBe('Misión 1 de 2');
    expect(missionLabel(withScenes, 3)).toBe('Misión 2 de 2');
    expect(startLabel(withScenes, 0)).toBe('Toca para ver la escena');
    expect(startLabel(withScenes, 3)).toBe('Toca para empezar la misión 2');
  });

  it('vista, abre lo siguiente como una misión ganada', () => {
    expect(nodeStates(withScenes, {})).toEqual(['abierta', 'cerrada', 'cerrada', 'cerrada']);
    const seen = markWon(markWon({}, 'prueba', 'prologo'), 'prueba', 'uno');
    expect(nodeStates(withScenes, seen)).toEqual(['ganada', 'ganada', 'abierta', 'cerrada']);
  });

  it('su mapa, sin sus triggers y con su primera cinemática al empezar', () => {
    const map = parseMap(CAMPAIGNS.ejemplo!.maps['la-llegada']);
    expect(map.triggers.length).toBeGreaterThan(1);
    const scene = sceneMap(map);
    expect(scene.triggers).toEqual([
      expect.objectContaining({
        once: true,
        event: { type: 'start' },
        conditions: [],
        actions: [{ type: 'cinematic', cinematic: map.cinematics[0]!.id }],
      }),
    ]);
    expect(scene.cinematics).toBe(map.cinematics);
    // Sin cinemáticas (no pasa: la campaña no lo deja), tal cual.
    const bare = { ...map, cinematics: [] };
    expect(sceneMap(bare)).toBe(bare);
  });
});
