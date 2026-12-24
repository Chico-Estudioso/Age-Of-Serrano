import { describe, expect, it } from 'vitest';
import llegada from '../data/campaigns/ejemplo/la-llegada.json';
import { type MapFile, parseMap } from '../data/map-format';
import { MemoryFirestore } from '../cloud/firestore';
import { firestoreVoiceStore, voiceFields, voiceFromDoc, voicesToReview } from './voice-store';
import {
  answer,
  approval,
  approvedAt,
  joinParts,
  missionLines,
  newVoiceRequest,
  nextVoice,
  PART_BYTES,
  proposal,
  redo,
  setLine,
  sortRequests,
  splitParts,
  toReview,
  type VoiceRequest,
  voiceProblem,
  voiceRequestId,
  wavSeconds,
  withVoiceNames,
} from './voices';

/** Una misión pequeña con un diálogo de dos líneas y una cinemática con una. */
function mission(): MapFile {
  const map = parseMap(llegada);
  return {
    ...map,
    name: 'La llegada',
    characters: [{ id: 'jefa', name: 'Jefa', portrait: null }],
    dialogs: [
      {
        id: 'intro',
        name: 'Intro',
        lines: [
          { character: 'jefa', text: 'Bienvenidos', audio: null },
          { character: 'narrador', text: 'Llegaron al valle', audio: 'ya-tiene-voz' },
        ],
      },
    ],
    cinematics: [
      {
        id: 'final',
        name: 'Final',
        actors: [],
        events: [
          { type: 'fade', at: 0, duration: 1, to: 1 },
          { type: 'line', at: 1, duration: 2, character: 'jefa', text: 'Lo logramos', audio: null },
        ],
      } as MapFile['cinematics'][number],
    ],
  };
}

/** Un WAV mono de 16 bits a 22 050 Hz con `samples` muestras. */
function wav(samples: number): Uint8Array {
  const bytes = new Uint8Array(44 + samples * 2);
  const view = new DataView(bytes.buffer);
  const tag = (at: number, text: string) =>
    [...text].forEach((c, k) => view.setUint8(at + k, c.charCodeAt(0)));
  tag(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 22_050, true);
  view.setUint32(28, 44_100, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, samples * 2, true);
  return bytes;
}

describe('las líneas de una misión', () => {
  it('las de los diálogos y las de las cinemáticas, con quién las dice y dónde están', () => {
    const lines = missionLines(mission());
    expect(lines.map((l) => [l.where, l.characterName, l.text, l.audio, l.place])).toEqual([
      ['dialogo:intro:0', 'Jefa', 'Bienvenidos', null, 'Diálogo Intro, línea 1'],
      [
        'dialogo:intro:1',
        'Narrador',
        'Llegaron al valle',
        'ya-tiene-voz',
        'Diálogo Intro, línea 2',
      ],
      ['cinematica:final:1', 'Jefa', 'Lo logramos', null, 'Cinemática Final, línea 1'],
    ]);
  });

  it('ponerles nombre de audio a las que no tienen, sin tocar las que ya lo tienen', () => {
    const { map, changed } = withVoiceNames(mission());
    expect(changed).toBe(true);
    expect(missionLines(map).map((l) => l.audio)).toEqual([
      'la-llegada-intro-01',
      'ya-tiene-voz',
      'la-llegada-final-01',
    ]);
    expect(withVoiceNames(map).changed).toBe(false);
  });

  it('cambiar el audio de una línea, si sigue ahí', () => {
    const map = mission();
    const fixed = setLine(map, 'cinematica:final:1', { audio: 'otra' });
    expect(missionLines(fixed!)[2]!.audio).toBe('otra');
    expect(missionLines(setLine(map, 'dialogo:intro:0', { audio: 'x' })!)[0]!.audio).toBe('x');
    expect(setLine(map, 'dialogo:intro:5', { audio: 'x' })).toBeNull();
    expect(setLine(map, 'cinematica:final:0', { audio: 'x' })).toBeNull(); // es un fundido
    expect(setLine(map, 'otra:cosa:0', { audio: 'x' })).toBeNull();
  });
});

describe('lo que se pide', () => {
  const line = { ...missionLines(withVoiceNames(mission()).map)[0]!, audio: 'la-llegada-intro-01' };

  it('un documento por línea, con id sin barras y lo que hace falta para grabarla', () => {
    expect(voiceRequestId('la-llegada-intro-01')).toBe('voz~la-llegada-intro-01');
    expect(voiceRequestId('a/b')).toBe('voz~a-b');
    const request = newVoiceRequest({
      mapId: 'mapa-1',
      campaign: 'El valle',
      mission: 'La llegada',
      line,
      para: 'ana@x.com',
      notes: '  Con calma  ',
      now: 7,
    });
    expect(request).toMatchObject({
      id: 'voz~la-llegada-intro-01',
      para: 'ana@x.com',
      personaje: 'Jefa',
      texto: 'Bienvenidos',
      notas: 'Con calma',
      ruta: 'la-llegada-intro-01',
      estado: 'pendiente',
      partes: 0,
    });
    expect(voiceFromDoc({ id: request.id, fields: voiceFields(request) })).toEqual(request);
  });

  it('lo que hay que hacer, primero', () => {
    const base = newVoiceRequest({
      mapId: 'm',
      campaign: '',
      mission: 'M',
      line,
      para: 'a@x.com',
      notes: '',
      now: 1,
    });
    const states = ['aceptada', 'enviada', 'pendiente', 'repetir'] as const;
    const list: VoiceRequest[] = states.map((estado, k) => ({ ...base, id: `v${k}`, estado }));
    expect(sortRequests(list).map((r) => r.estado)).toEqual([
      'repetir',
      'pendiente',
      'enviada',
      'aceptada',
    ]);
  });

  it('dentro de lo mismo, en el orden de la campaña', () => {
    const base = newVoiceRequest({
      mapId: 'm',
      campaign: '',
      mission: 'M',
      line,
      para: 'a@x.com',
      notes: '',
      now: 1,
    });
    const list = [2001, 3, 1000].map((orden) => ({ ...base, id: `v${orden}`, orden }));
    expect(sortRequests(list).map((r) => r.orden)).toEqual([3, 1000, 2001]);
  });
});

describe('la siguiente que toca', () => {
  const voice = (orden: number, estado: VoiceRequest['estado']): VoiceRequest => ({
    ...newVoiceRequest({
      mapId: 'm',
      campaign: '',
      mission: 'M',
      line: { ...missionLines(withVoiceNames(mission()).map)[0]!, audio: `v-${orden}` },
      para: 'a@x.com',
      notes: '',
      now: 1,
    }),
    orden,
    estado,
  });
  const next = (list: VoiceRequest[], after: VoiceRequest | null) =>
    nextVoice(list, after)?.orden ?? null;

  it('al entrar, las que hay que repetir y luego por orden', () => {
    expect(next([voice(3, 'pendiente'), voice(1, 'aceptada'), voice(2, 'pendiente')], null)).toBe(
      2,
    );
    expect(next([voice(1, 'pendiente'), voice(5, 'repetir')], null)).toBe(5);
    expect(next([voice(1, 'enviada'), voice(2, 'aceptada')], null)).toBeNull();
    expect(next([], null)).toBeNull();
  });

  it('al enviar una, la de detrás; al acabar la lista, las que se habían dejado', () => {
    const list = [1, 2, 3, 4].map((k) => voice(k, 'pendiente'));
    expect(next(list, list[1]!)).toBe(3);
    expect(next(list, list[3]!)).toBe(1);
    expect(next([list[0]!], list[0]!)).toBeNull();
    // En medio de las suyas no se salta a repetir otra; si estaba repitiendo, sigue con esas.
    const redo = [voice(1, 'pendiente'), voice(2, 'pendiente'), voice(9, 'repetir')];
    expect(next(redo, redo[0]!)).toBe(2);
    const redoing = [voice(1, 'pendiente'), voice(5, 'repetir'), voice(9, 'repetir')];
    expect(next(redoing, redoing[1]!)).toBe(9);
    expect(next(redoing.slice(0, 2), redoing[1]!)).toBe(1);
    expect(next([voice(1, 'enviada'), voice(5, 'repetir')], voice(1, 'pendiente'))).toBe(5);
  });
});

describe('el audio', () => {
  it('en trozos que caben en un documento, y otra vez en uno', () => {
    const bytes = new Uint8Array(210).map((_, k) => k);
    const parts = splitParts(bytes, 100);
    expect(parts.map((p) => p.length)).toEqual([100, 100, 10]);
    expect(joinParts(parts)).toEqual(bytes);
    expect(splitParts(new Uint8Array(PART_BYTES + 1)).map((p) => p.length)).toEqual([
      PART_BYTES,
      1,
    ]);
  });

  it('lo que dura un WAV y lo que no se puede enviar', () => {
    expect(wavSeconds(wav(22_050 * 3))).toBe(3);
    expect(wavSeconds(new Uint8Array(10))).toBe(0);
    expect(voiceProblem(new Uint8Array(0), 0)).toMatch(/vacía/);
    expect(voiceProblem(wav(10), 121)).toMatch(/120 segundos/);
    expect(voiceProblem(new Uint8Array(PART_BYTES * 9), 60)).toMatch(/demasiado largo/);
    expect(voiceProblem(wav(22_050), 1)).toBeNull();
  });
});

describe('las voces en Firestore', () => {
  it('pedir, ver las suyas, enviar en trozos, oír, aceptar, repetir y quitar', async () => {
    const db = new MemoryFirestore();
    const store = firestoreVoiceStore(db);
    const line = missionLines(withVoiceNames(mission()).map)[0]!;
    const ask = (para: string, where: string, audio: string) =>
      newVoiceRequest({
        mapId: 'mapa-1',
        campaign: '',
        mission: 'La llegada',
        line: { ...line, where, audio },
        para,
        notes: '',
        now: 1,
      });
    await store.request(ask('ana@x.com', 'dialogo:intro:0', 'la-llegada-intro-01'));
    await store.request(ask('bea@x.com', 'dialogo:intro:1', 'la-llegada-intro-02'));
    expect((await store.mine('ana@x.com')).map((v) => v.donde)).toEqual(['dialogo:intro:0']);
    expect(await store.all()).toHaveLength(2);

    const audio = wav(22_050 * 2);
    const id = voiceRequestId('la-llegada-intro-01');
    await store.submit(id, audio, 'audio/wav', 2, 5);
    const sent = (await store.mine('ana@x.com'))[0]!;
    expect(sent).toMatchObject({ estado: 'enviada', partes: 1, tipo: 'audio/wav', segundos: 2 });
    expect(db.docs.has(`voces/${id}/partes/0`)).toBe(true);
    expect(await store.audio(sent)).toEqual(audio);

    await store.change(id, redo(sent, { texto: sent.texto, comentario: ' Más alto ' }, 6));
    expect((await store.mine('ana@x.com'))[0]).toMatchObject({
      estado: 'repetir',
      comentario: 'Más alto',
    });
    await store.change(id, approval(sent, sent.texto, 7));
    expect((await store.mine('ana@x.com'))[0]).toMatchObject({
      estado: 'aceptada',
      comentario: '',
    });

    await store.remove(sent);
    expect(await store.mine('ana@x.com')).toEqual([]);
    expect([...db.docs.keys()].some((k) => k.startsWith(`voces/${id}`))).toBe(false);
  });
});

describe('proponer, revisar y contestar', () => {
  const sent = (): VoiceRequest => ({
    ...newVoiceRequest({
      mapId: 'm',
      campaign: '',
      mission: 'M',
      line: { ...missionLines(withVoiceNames(mission()).map)[0]!, audio: 'v-1' },
      para: 'ana@x.com',
      notes: '',
      now: 1,
    }),
    estado: 'enviada',
  });

  it('un texto igual que el suyo no es una propuesta', () => {
    expect(proposal(sent(), { propuesta: ' Bienvenidos ', nota: ' Hola ' })).toEqual({
      propuesta: '',
      nota: 'Hola',
    });
    expect(proposal(sent(), { propuesta: 'Pasad', nota: '' }).propuesta).toBe('Pasad');
  });

  it('al autor le tocan las enviadas y las que traen una propuesta o una nota', () => {
    const asked: VoiceRequest = { ...sent(), estado: 'pendiente' };
    expect(toReview(sent())).toBe(true);
    expect(toReview(asked)).toBe(false);
    expect(toReview({ ...asked, propuesta: 'Pasad' })).toBe(true);
    expect(toReview({ ...asked, nota: '¿Grita?' })).toBe(true);
    expect(toReview({ ...sent(), estado: 'aceptada', nota: 'x' })).toBe(false);
  });

  it('aprobar cierra la propuesta y apunta el texto solo si cambia', () => {
    const voice = { ...sent(), propuesta: 'Pasad', nota: 'Mejor así' };
    expect(approval(voice, ' Pasad ', 9)).toEqual({
      estado: 'aceptada',
      texto: 'Pasad',
      cambiado: true,
      aprobada: 9,
      comentario: '',
      propuesta: '',
      nota: '',
      actualizada: 9,
    });
    const same = approval(voice, 'Bienvenidos', 9);
    expect(same).not.toHaveProperty('texto');
    expect(same).toMatchObject({ estado: 'aceptada', aprobada: 9, propuesta: '' });
    expect(approvedAt({ ...voice, ...same })).toBe(9);
    // Las de antes, por la fecha en que se aceptaron.
    expect(approvedAt({ ...voice, estado: 'aceptada', actualizada: 4 })).toBe(4);
    expect(approvedAt(voice)).toBe(0);
  });

  it('contestar sin cambiar el texto no aprueba nada', () => {
    const voice: VoiceRequest = { ...sent(), estado: 'pendiente', propuesta: 'Pasad' };
    const no = answer(voice, { texto: voice.texto, comentario: ' Mejor el mío ' }, 9);
    expect(no).toMatchObject({ comentario: 'Mejor el mío', propuesta: '' });
    expect(no).not.toHaveProperty('aprobada');
    expect(no).not.toHaveProperty('estado');
  });

  it('en la nube: proponer sin audio, con él, y cuántas tiene el autor por revisar', async () => {
    const db = new MemoryFirestore();
    const store = firestoreVoiceStore(db);
    const voices = ['a', 'b', 'c', 'd'].map((id): VoiceRequest => ({
      ...sent(),
      id,
      ruta: id,
      estado: 'pendiente',
    }));
    for (const v of voices) await store.request(v);
    expect(await voicesToReview(db)).toBe(0);
    await store.change('a', { propuesta: 'Pasad', nota: 'Más corto', actualizada: 2 });
    await store.submit('b', wav(100), 'audio/wav', 1, 3, { propuesta: 'Entrad' });
    await store.submit('c', wav(100), 'audio/wav', 1, 3);
    const byId = new Map((await store.all()).map((v) => [v.id, v]));
    expect(byId.get('a')).toMatchObject({ estado: 'pendiente', propuesta: 'Pasad' });
    expect(byId.get('b')).toMatchObject({ estado: 'enviada', propuesta: 'Entrad', partes: 1 });
    expect(byId.get('c')).toMatchObject({ estado: 'enviada', propuesta: '' });
    expect(await voicesToReview(db)).toBe(3);
    // Las que se pidieron antes de que hubiera propuestas no traen esos campos.
    const old = voiceFields(voices[3]!);
    for (const key of ['propuesta', 'nota', 'cambiado', 'aprobada']) delete old[key];
    await db.set('voces/d', old);
    expect(await voicesToReview(db)).toBe(3);
    expect(voiceFromDoc({ id: 'd', fields: old })).toEqual(voices[3]);
  });
});
