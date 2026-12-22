import { describe, expect, it } from 'vitest';
import type { CampaignDraft } from './campaign-doc';
import { campaignVersion } from './campaign-doc';
import { publicationBranch } from './publication';
import { FAILED_TITLE, publicationQuery, publicationState, settlePublished } from './publish';

describe('cómo va una publicación', () => {
  const url = 'https://github.com/x/y/pull/1';
  const pr = (over: object) => [
    { title: 'feat(campana): publica', html_url: url, merged_at: null, ...over },
  ];

  it('sale de la PR de su rama', () => {
    expect(publicationState([])).toEqual({ kind: 'cola' });
    expect(publicationState({ message: 'API rate limit exceeded' })).toEqual({ kind: 'cola' });
    expect(publicationState(pr({}))).toEqual({ kind: 'probando', url });
    expect(publicationState(pr({ merged_at: '2026-12-22T10:00:00Z' }))).toEqual({
      kind: 'publicada',
      url,
    });
    expect(publicationState(pr({ title: `${FAILED_TITLE}falta un mapa` }))).toEqual({
      kind: 'fallo',
      reason: 'falta un mapa',
      url,
    });
  });

  it('se pregunta por la rama que abre el robot', () => {
    const id = '20261222t0915-abcd';
    expect(publicationBranch(id)).toBe(`feat/publicacion-${id}`);
    expect(new URL(publicationQuery(id)).searchParams.get('head')).toBe(
      `Chico-Estudioso:${publicationBranch(id)}`,
    );
  });
});

describe('al recargar el juego', () => {
  const data = { campaign: { name: 'C', nodes: [{ map: 'a' }] }, maps: { a: { name: 'A' } } };
  const draft = (version: string): CampaignDraft => ({
    id: 'd',
    name: 'C',
    description: '',
    author: '',
    missions: ['m1'],
    village: [],
    scenes: [],
    source: { campaign: 'c', version: 'vieja' },
    published: { id: 'p1', date: 100, campaign: 'c', version, maps: { m1: { datos: 'x' } } },
  });
  const mine = draft(campaignVersion(data));

  it('si aún no ha llegado lo tuyo, no cambia nada', () => {
    expect(settlePublished(mine, { id: '', date: 0 }, { c: data })).toBe(mine);
  });

  it('si ha llegado, tu copia sale de esa versión', () => {
    const next = settlePublished(mine, { id: 'p1', date: 100 }, { c: data });
    expect(next.published).toBeUndefined();
    expect(next.source).toEqual({
      campaign: 'c',
      version: campaignVersion(data),
      game: { m1: { datos: 'x' } },
    });
  });

  it('si además el juego ha cambiado después, sale que hay que ponerla al día', () => {
    const next = settlePublished(draft('otra'), { id: 'p1', date: 100 }, { c: data });
    expect(next.source!.version).not.toBe(campaignVersion(data));
    expect(next.source!.game).toEqual({ m1: { datos: 'x' } });
  });

  it('si lo último publicado es otra cosa más nueva, la tuya se olvida', () => {
    const next = settlePublished(mine, { id: 'p2', date: 200 }, { c: data });
    expect(next.published).toBeUndefined();
    expect(next.source).toEqual({ campaign: 'c', version: 'vieja' });
  });
});
