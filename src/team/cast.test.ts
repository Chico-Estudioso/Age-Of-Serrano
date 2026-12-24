import { describe, expect, it } from 'vitest';
import llegada from '../data/campaigns/ejemplo/la-llegada.json';
import { type MapFile, parseMap } from '../data/map-format';
import { MemoryFirestore } from '../cloud/firestore';
import { gameCampaigns } from '../game/campaign';
import {
  type CastCampaign,
  castMissions,
  castRoles,
  emptyPlan,
  invitationText,
  listText,
  planCast,
  planRelease,
  planUpdate,
  redoText,
  requestsByAudio,
  roleProgress,
} from './cast';
import { applyCast, firestoreVoiceStore, voiceFields } from './voice-store';
import type { VoiceRequest } from './voices';

const ANA = 'ana@x.com';
const BEA = 'bea@x.com';

type Line = [character: string, text: string, audio: string | null];

/** Una misión con un diálogo de esas líneas. */
function mission(name: string, lines: Line[], names: Record<string, string> = {}): MapFile {
  const ids = [...new Set(lines.map(([c]) => c))];
  return {
    ...parseMap(llegada),
    name,
    characters: ids.map((id) => ({ id, name: names[id] ?? id, portrait: null })),
    dialogs: [
      {
        id: 'intro',
        name: 'Intro',
        lines: lines.map(([character, text, audio]) => ({ character, text, audio })),
      },
    ],
    triggers: [],
    cinematics: [],
  };
}

const uno = mission(
  'Uno',
  [
    ['durotan', 'Vamos', 'uno-1'],
    ['elma', '¿Adónde?', 'uno-2'],
    ['durotan', 'Al norte', 'uno-3'],
    ['durotan', 'Ya', 'uno-4'],
  ],
  { durotan: 'Durotan', elma: 'Elma' },
);
const dos = mission(
  'Dos',
  [
    ['elma', 'Hace frío', 'dos-1'],
    ['durotan', 'Aguanta', 'dos-2'],
  ],
  { durotan: 'Durotan', elma: 'Elma' },
);
const game: CastCampaign = {
  name: 'Durotan',
  maps: [
    { id: 'uno', map: uno },
    { id: 'dos', map: dos },
  ],
};
const roles = () => castRoles(castMissions([game], []), []);
const durotan = () => roles()[0]!;

function store(plan: ReturnType<typeof planCast>, before: readonly VoiceRequest[] = []) {
  const byId = new Map(before.map((r) => [r.id, r]));
  for (const r of plan.ask) byId.set(r.id, r);
  for (const m of plan.mark) byId.set(m.id, { ...byId.get(m.id)!, reparto: m.reparto });
  for (const r of plan.drop) byId.delete(r.id);
  return [...byId.values()];
}

describe('los personajes y sus líneas', () => {
  it('todas las de todas las misiones, en orden y con lo que se dice justo antes', () => {
    const [first, second] = roles();
    expect(first).toMatchObject({ id: 'durotan', name: 'Durotan' });
    expect(first!.lines.map((l) => l.text)).toEqual(['Vamos', 'Al norte', 'Ya', 'Aguanta']);
    expect(first!.lines.map((l) => l.before)).toEqual([
      '',
      'Elma: «¿Adónde?»',
      '', // se responde a sí mismo
      'Elma: «Hace frío»',
    ]);
    expect(first!.lines.map((l) => l.mission)).toEqual(['Uno', 'Uno', 'Uno', 'Dos']);
    const orders = first!.lines.map((l) => l.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(second!.lines).toHaveLength(2);
  });

  it('los que se llaman igual son el mismo, y manda el nombre que más sale', () => {
    const a = mission('A', [['titoh', 'Hola', 'a-1']], { titoh: 'Titoh' });
    const b = mission('B', [['titoh-libre', 'Libre', 'b-1']], { 'titoh-libre': 'Titoh' });
    const c = mission('C', [['sevix', '…', 'c-1']], { sevix: '¿?' });
    const d = mission(
      'D',
      [
        ['sevix', 'Soy yo', 'd-1'],
        ['sevix', 'Sevix', 'd-2'],
      ],
      { sevix: 'Sevix' },
    );
    const maps = [a, b, c, d].map((map, k) => ({ id: `m${k}`, map }));
    const found = castRoles(castMissions([{ name: 'X', maps }], []), []);
    expect(found.map((r) => [r.name, r.lines.length])).toEqual([
      ['Sevix', 3],
      ['Titoh', 2],
    ]);
  });

  it('la copia del autor manda sobre la del juego; las que solo tiene el juego o el autor, también', () => {
    const copy = mission(
      'Uno',
      [
        ['durotan', 'Vamos ya', 'uno-1'],
        ['durotan', 'Nueva', null],
      ],
      { durotan: 'Durotan' },
    );
    const extra = mission('Tres', [['durotan', 'Fin', 'tres-1']], { durotan: 'Durotan' });
    const missions = castMissions(
      [game],
      [
        {
          name: 'Mi copia',
          maps: [
            { id: 'mapa-tres', map: extra },
            { id: 'mapa-uno', map: copy },
          ],
        },
      ],
    );
    expect(missions.map((m) => [m.mapId, m.campaign])).toEqual([
      ['mapa-uno', 'Durotan'],
      ['dos', 'Durotan'],
      ['mapa-tres', 'Mi copia'],
    ]);
    const [role] = castRoles(missions, []);
    expect(role!.lines.map((l) => l.text)).toEqual(['Vamos ya', 'Nueva', 'Aguanta', 'Fin']);
    // La que no tenía nombre de audio lo tiene, como al pedirla.
    expect(role!.lines[1]!.audio).toMatch(/^[a-z0-9-]{1,60}$/);
  });

  it('en la campaña del juego: Durotan, todas sus líneas, y cada voz sirve para la nube', () => {
    const campaigns = gameCampaigns().map((c) => ({
      name: c.campaign.name,
      maps: c.campaign.nodes.map((n, k) => ({ id: n.map, map: c.maps[k]! })),
    }));
    const all = castRoles(castMissions(campaigns, []));
    const lines = all.flatMap((r) => r.lines);
    expect(all[0]!.name).toBe('Durotan');
    expect(all[0]!.lines.length).toBeGreaterThan(150);
    expect(new Set(all.map((r) => r.name)).size).toBe(all.length);
    expect(new Set(lines.map((l) => l.audio)).size).toBe(lines.length);
    // Lo que piden las reglas de Firestore (`ruta` y `texto`).
    for (const l of lines) {
      expect(l.audio).toMatch(/^[a-z0-9-]{1,60}$/);
      expect(l.text.length).toBeLessThanOrEqual(300);
    }
  });
});

describe('repartir', () => {
  it('dar un personaje pide todas sus líneas a esa persona', () => {
    const plan = planCast(durotan(), ANA, new Map(), { now: 5, notes: 'Voz grave' });
    expect(plan.ask).toHaveLength(4);
    expect(plan.ask.every((r) => r.para === ANA && r.reparto === ANA)).toBe(true);
    expect(plan.ask[1]).toMatchObject({
      id: 'voz~uno-3',
      estado: 'pendiente',
      notas: 'Voz grave',
      antes: 'Elma: «¿Adónde?»',
      mision: 'Uno',
    });
    const asked = requestsByAudio(store(plan));
    expect(roleProgress(durotan(), asked)).toEqual({ who: ANA, asked: 4, sent: 0 });
    expect(roleProgress(roles()[1]!, asked).who).toBeNull();
  });

  it('sin las que ya tienen voz, si se pide así', () => {
    const plan = planCast(durotan(), ANA, new Map(), { now: 1, skip: (a) => a === 'uno-1' });
    expect(plan.ask.map((r) => r.ruta)).toEqual(['uno-3', 'uno-4', 'dos-2']);
  });

  it('pasarlo a otra persona no pierde lo enviado', () => {
    const before = store(planCast(durotan(), ANA, new Map(), { now: 1 })).map((r, k) =>
      k === 0 ? { ...r, estado: 'enviada' as const, partes: 1 } : r,
    );
    const plan = planCast(durotan(), BEA, requestsByAudio(before), { now: 2 });
    expect(plan.mark).toEqual([{ id: 'voz~uno-1', reparto: BEA }]);
    expect(plan.ask.map((r) => [r.ruta, r.para, r.estado])).toEqual([
      ['uno-3', BEA, 'pendiente'],
      ['uno-4', BEA, 'pendiente'],
      ['dos-2', BEA, 'pendiente'],
    ]);
    const after = store(plan, before);
    expect(after.find((r) => r.ruta === 'uno-1')).toMatchObject({ para: ANA, estado: 'enviada' });
    expect(roleProgress(durotan(), requestsByAudio(after))).toEqual({
      who: BEA,
      asked: 4,
      sent: 1,
    });
  });

  it('dárselo otra vez a la misma persona conserva las notas y lo que había que repetir', () => {
    const before = store(planCast(durotan(), ANA, new Map(), { now: 1, notes: 'Bajito' })).map(
      (r, k) =>
        k === 0 ? { ...r, estado: 'repetir' as const, comentario: 'Más alto', partes: 1 } : r,
    );
    const plan = planCast(durotan(), ANA, requestsByAudio(before), { now: 2 });
    expect(plan.ask[0]).toMatchObject({
      estado: 'repetir',
      comentario: 'Más alto',
      partes: 1,
      notas: 'Bajito',
    });
    expect(plan.ask[1]).toMatchObject({ estado: 'pendiente', notas: 'Bajito' });
  });

  it('dárselo otra vez conserva lo que propone y el texto que ya se le aprobó', () => {
    const before = store(planCast(durotan(), ANA, new Map(), { now: 1 })).map((r, k) =>
      k === 0
        ? { ...r, propuesta: 'Andando', nota: 'Más suyo' }
        : k === 1
          ? { ...r, texto: 'Hacia el norte', cambiado: true, aprobada: 5 }
          : r,
    );
    const again = planCast(durotan(), ANA, requestsByAudio(before), { now: 2 });
    expect(again.ask[0]).toMatchObject({ propuesta: 'Andando', nota: 'Más suyo' });
    expect(again.ask[1]).toMatchObject({ texto: 'Hacia el norte', cambiado: true, aprobada: 5 });
    // Para otra persona, empieza de cero.
    const other = planCast(durotan(), BEA, requestsByAudio(before), { now: 2 });
    expect(other.ask[0]).toMatchObject({ propuesta: '', nota: '' });
  });

  it('un texto aprobado que aún no ha llegado a este navegador no es un cambio', () => {
    const asked = store(planCast(durotan(), ANA, new Map(), { now: 1 })).map((r) =>
      r.ruta === 'uno-1' ? { ...r, texto: 'Andando', cambiado: true, aprobada: 5 } : r,
    );
    const plan = (waiting: boolean) =>
      planUpdate(roles(), requestsByAudio(asked), {
        now: 9,
        voiced: () => false,
        waiting: () => waiting,
      });
    expect(emptyPlan(plan(true))).toBe(true);
    expect(plan(false).ask[0]).toMatchObject({ texto: 'Vamos', cambiado: false, aprobada: 0 });
  });

  it('quitárselo: lo no enviado se quita y lo enviado se queda', () => {
    const before = store(planCast(durotan(), ANA, new Map(), { now: 1 })).map((r, k) =>
      k === 0 ? { ...r, estado: 'aceptada' as const } : r,
    );
    const plan = planRelease(durotan(), ANA, requestsByAudio(before));
    expect(plan.drop).toHaveLength(3);
    const after = store(plan, before);
    expect(after.map((r) => [r.ruta, r.reparto])).toEqual([['uno-1', '']]);
    expect(roleProgress(durotan(), requestsByAudio(after)).who).toBeNull();
    expect(emptyPlan(planRelease(durotan(), BEA, requestsByAudio(before)))).toBe(true);
  });

  it('al día: líneas nuevas de quien ya tiene ese personaje y textos cambiados sin enviar', () => {
    const now = 9;
    const asked = store(planCast(durotan(), ANA, new Map(), { now: 1 })).map((r) =>
      r.ruta === 'uno-3' ? { ...r, estado: 'enviada' as const } : r,
    );
    expect(
      emptyPlan(planUpdate(roles(), requestsByAudio(asked), { now, voiced: () => false })),
    ).toBe(true);
    const changed = mission(
      'Uno',
      [
        ['durotan', 'Vamos todos', 'uno-1'],
        ['durotan', 'Al sur', 'uno-3'], // ya enviada: no se toca
        ['durotan', 'Otra', 'uno-9'],
        ['durotan', 'Con voz', 'uno-10'],
        ['elma', 'Yo no tengo quien me haga', 'uno-11'],
      ],
      { durotan: 'Durotan', elma: 'Elma' },
    );
    const next = castRoles(
      castMissions([{ name: 'Durotan', maps: [{ id: 'uno', map: changed }] }], []),
      [],
    );
    const plan = planUpdate(next, requestsByAudio(asked), { now, voiced: (a) => a === 'uno-10' });
    expect(plan.ask.map((r) => [r.ruta, r.texto, r.para])).toEqual([
      ['uno-1', 'Vamos todos', ANA],
      ['uno-9', 'Otra', ANA],
    ]);
  });

  it('llega entero a la nube, y si algo falla lo dice', async () => {
    const db = new MemoryFirestore();
    const cloud = firestoreVoiceStore(db);
    const seen: number[] = [];
    const plan = planCast(durotan(), ANA, new Map(), { now: 1 });
    await applyCast(cloud, plan, (done) => seen.push(done));
    expect(seen).toEqual([1, 2, 3, 4]);
    expect(await cloud.mine(ANA)).toHaveLength(4);
    // Lo que se guarda es lo que se lee.
    const [back] = (await cloud.all()).filter((r) => r.ruta === 'uno-3');
    expect(voiceFields(back!)).toEqual(voiceFields(plan.ask[1]!));

    await cloud.submit('voz~uno-1', new Uint8Array([1, 2, 3]), 'audio/wav', 1, 2);
    const asked = requestsByAudio(await cloud.all());
    await applyCast(cloud, planRelease(durotan(), ANA, asked));
    expect((await cloud.all()).map((r) => [r.ruta, r.para, r.reparto])).toEqual([
      ['uno-1', ANA, ''],
    ]);

    const broken = { ...cloud, request: () => Promise.reject(new Error('sin conexión')) };
    await expect(applyCast(broken, plan)).rejects.toThrow('sin conexión');
  });
});

describe('el mensaje para repetir', () => {
  const redos = store(planCast(durotan(), ANA, new Map(), { now: 1 })).map((r) => ({
    ...r,
    estado: 'repetir' as const,
  }));

  it('con una, qué cambiar y el enlace que lleva a ella', () => {
    const text = redoText({
      name: 'Ana',
      voices: [{ ...redos[0]!, comentario: 'Más bajo' }],
      url: 'https://x/?equipo',
    });
    expect(text).toContain('hay una línea que te pido repetir');
    expect(text).toContain('• Durotan (Uno): «Vamos»\n   → Más bajo');
    expect(text).toContain('Ábrela aquí: https://x/?equipo&voz=voz~uno-1');
  });

  it('con muchas, las primeras y cuántas quedan', () => {
    const many = Array.from({ length: 11 }, () => redos[0]!);
    const text = redoText({ name: 'Ana', voices: many, url: 'https://x/?equipo' });
    expect(text).toContain('hay 11 líneas');
    expect(text.match(/«Vamos»/g)).toHaveLength(8);
    expect(text).toContain('• … y otras 3.');
    expect(text).toMatch(/Las tienes aquí: https:\/\/x\/\?equipo$/);
  });
});

describe('la invitación', () => {
  it('dice qué personaje, cuántas líneas, el enlace y con qué correo entrar', () => {
    const text = invitationText({
      name: 'Ana',
      email: ANA,
      roles: [
        { name: 'Elma', lines: 2 },
        { name: 'Durotan', lines: 4 },
      ],
      url: 'https://juego.web.app/?equipo',
    });
    expect(text).toContain('la voz de Elma y Durotan');
    expect(text).toContain('(6 líneas)');
    expect(text).toContain('https://juego.web.app/?equipo');
    expect(text).toContain(ANA);
  });

  it('sin personaje, solo cómo entrar', () => {
    const text = invitationText({ name: 'Ana', email: ANA, roles: [], url: 'https://x' });
    expect(text).toContain('al equipo de Age of Serrano');
    expect(text).not.toContain('Grabar');
    expect(text).toContain('«Ideas y sugerencias»');
  });

  it('una lista en palabras', () => {
    expect(listText([])).toBe('');
    expect(listText(['A'])).toBe('A');
    expect(listText(['A', 'B', 'C'])).toBe('A, B y C');
  });
});
