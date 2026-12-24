import { describe, expect, it } from 'vitest';
import { MemoryFirestore } from '../cloud/firestore';
import {
  firestoreIdeaStore,
  type Idea,
  ideaFromDoc,
  ideasToRead,
  MAX_IDEA,
  newIdea,
} from './ideas';

const ANA = 'ana@x.com';
const BEA = 'bea@x.com';
const idea = (de: string, texto: string, now: number) => newIdea({ de, texto }, now, 0.5) as Idea;

describe('ideas del equipo', () => {
  it('una idea nueva: sin espacios de más, sin leer y con su fecha', () => {
    expect(newIdea({ de: ANA, texto: '  Más barcos \n', sobre: ' M10 ' }, 1000.4, 0.5)).toEqual({
      id: expect.stringMatching(/^idea-[a-z0-9]+-[a-z0-9]+$/) as string,
      de: ANA,
      texto: 'Más barcos',
      sobre: 'M10',
      fecha: 1000,
      estado: 'nueva',
      respuesta: '',
    });
    expect(newIdea({ de: ANA, texto: '   ' }, 1, 0)).toMatch(/Escribe primero/);
    expect(newIdea({ de: ANA, texto: 'a'.repeat(MAX_IDEA + 1) }, 1, 0)).toMatch(/en dos/);
  });

  it('cada uno ve las suyas, el autor todas, y las nuevas primero', async () => {
    const db = new MemoryFirestore();
    const store = firestoreIdeaStore(db);
    await store.send(idea(ANA, 'Primera', 10));
    await store.send(idea(BEA, 'Segunda', 20));
    await store.send(idea(ANA, 'Tercera', 30));
    expect((await store.mine(ANA)).map((i) => i.texto)).toEqual(['Tercera', 'Primera']);
    expect((await store.all()).map((i) => i.texto)).toEqual(['Tercera', 'Segunda', 'Primera']);
    expect(await ideasToRead(db)).toBe(3);
  });

  it('contestar la da por leída sin tocar lo demás, y borrarla la quita', async () => {
    const db = new MemoryFirestore();
    const store = firestoreIdeaStore(db);
    const sent = idea(ANA, 'Más barcos', 10);
    await store.send(sent);
    await store.answer(sent.id, { estado: 'vista', respuesta: ' Apuntado ' });
    expect(await store.mine(ANA)).toEqual([{ ...sent, estado: 'vista', respuesta: 'Apuntado' }]);
    expect(await ideasToRead(db)).toBe(0);
    await store.remove(sent.id);
    expect(await store.all()).toEqual([]);
  });

  it('lo que no tiene lo que debe no es una idea', () => {
    expect(ideaFromDoc({ id: 'x', fields: { de: ANA } })).toBeNull();
    expect(ideaFromDoc({ id: 'x', fields: { de: ANA, texto: 'Hola', estado: 'otro' } })).toEqual({
      id: 'x',
      de: ANA,
      texto: 'Hola',
      sobre: '',
      fecha: 0,
      estado: 'nueva',
      respuesta: '',
    });
  });
});
