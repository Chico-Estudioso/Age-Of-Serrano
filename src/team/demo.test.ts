import { describe, expect, it } from 'vitest';
import { parseCampaign } from '../data/campaign-format';
import { MemoryFirestore } from '../cloud/firestore';
import { gameCampaigns, gameMaps } from '../game/campaign';
import { castMissions, castRoles } from './cast';
import { chosenMissions, demoCampaign, demoMissions, missionsOf } from './demo';
import { demoText, MAX_DEMO, type Member, parseDemo } from './team';
import { firestoreTeamStore } from './team-store';

const stories = gameCampaigns().filter((c) => c.campaign.id !== 'ejemplo');
const missions = demoMissions(stories);

describe('demos del equipo', () => {
  it('son las misiones del juego en orden, numeradas sin contar las escenas', () => {
    expect(missions.length).toBeGreaterThan(20);
    expect(missions.map((m) => m.number)).toEqual(missions.map((_, k) => k + 1));
    expect(new Set(missions.map((m) => m.id)).size).toBe(missions.length);
    expect(missions[0]!.id).toMatch(/^durotan\//);
  });

  it('las de un personaje son las misiones en las que habla', () => {
    const roles = castRoles(
      castMissions(
        stories.map(({ campaign, maps }) => ({
          name: campaign.name,
          maps: campaign.nodes.map((node, k) => ({ id: node.map, map: maps[k]! })),
        })),
        [],
      ),
    );
    const scenes = stories.flatMap(({ campaign, maps }) =>
      maps.filter((_, k) => campaign.nodes[k]!.type === 'escena').map((m) => m.name),
    );
    for (const role of roles) {
      const inMissions = new Set(
        role.lines.map((l) => l.mission).filter((m) => !scenes.includes(m)),
      );
      expect(missionsOf(missions, role).map((m) => m.name)).toEqual(
        expect.arrayContaining([...inMissions]),
      );
    }
    const carterista = roles.find((r) => r.name === 'Carterista')!;
    expect(missionsOf(missions, carterista).length).toBeGreaterThan(5);
    expect(missionsOf(missions, carterista).length).toBeLessThan(missions.length);
  });

  it('caben todas en la ficha, y se leen igual que se escriben', () => {
    const ids = missions.map((m) => m.id);
    const text = demoText(ids)!;
    expect(text.length).toBeLessThanOrEqual(MAX_DEMO);
    expect(parseDemo(text)).toEqual(ids);
    expect(parseDemo('')).toEqual([]);
    expect(parseDemo('durotan/uno,durotan/uno,<b>,otra')).toEqual(['durotan/uno']);
    expect(demoText(Array.from({ length: 200 }, (_, k) => `durotan/mision-${k}`))).toBeNull();
  });

  it('las elegidas son una campaña que se puede jugar con los mapas del juego', () => {
    const picked = chosenMissions(missions, [
      missions[4]!.id,
      'durotan/ya-no-existe',
      missions[1]!.id,
    ]);
    expect(picked.map((m) => m.number)).toEqual([2, 5]);
    const test = demoCampaign(picked);
    expect(test).toMatchObject({ maps: {}, origin: 'equipo' });
    const loaded = parseCampaign(test.campaign, gameMaps());
    expect(loaded.maps.map((m) => m.name)).toEqual(picked.map((m) => m.name));
  });

  it('van en la ficha solo si hay alguna, para que valgan las reglas de antes', async () => {
    const db = new MemoryFirestore();
    const store = firestoreTeamStore(db);
    const ana: Member = {
      email: 'ana@x.com',
      name: 'Ana',
      voces: true,
      niveles: false,
      ver: false,
      joined: 1,
      demo: [],
    };
    await store.save(ana);
    expect(db.docs.get('equipo/ana@x.com')).not.toHaveProperty('demo');
    const demo = [missions[0]!.id, missions[2]!.id];
    await store.save({ ...ana, demo });
    expect(await store.member('ana@x.com')).toEqual({ ...ana, demo });
    await store.save(ana);
    expect(await store.member('ana@x.com')).toEqual(ana);
  });
});
