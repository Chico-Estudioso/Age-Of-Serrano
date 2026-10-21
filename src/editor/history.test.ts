import { describe, expect, it } from 'vitest';
import { History } from './history';

describe('deshacer y rehacer', () => {
  it('deshace y rehace los pasos en orden', () => {
    const h = new History('a');
    expect(h.canUndo).toBe(false);
    h.commit('b');
    h.commit('c');
    expect(h.undo()).toBe('b');
    expect(h.undo()).toBe('a');
    expect(h.undo()).toBeNull();
    expect(h.current).toBe('a');
    expect(h.redo()).toBe('b');
    expect(h.redo()).toBe('c');
    expect(h.redo()).toBeNull();
    expect(h.canRedo).toBe(false);
  });

  it('un cambio nuevo tira lo que se podía rehacer', () => {
    const h = new History('a');
    h.commit('b');
    h.undo();
    h.commit('x');
    expect(h.canRedo).toBe(false);
    expect(h.undo()).toBe('a');
  });

  it('lo que no cambia no es un paso', () => {
    const h = new History('a');
    h.commit('a');
    expect(h.canUndo).toBe(false);
  });

  it('los cambios seguidos con la misma clave son un solo paso', () => {
    const h = new History('');
    h.commit('E', 'nombre');
    h.commit('El', 'nombre');
    h.commit('El vado', 'nombre');
    h.commit('otra cosa', 'texto');
    expect(h.undo()).toBe('El vado');
    expect(h.undo()).toBe('');
    // Después de deshacer, la misma clave vuelve a empezar un paso.
    h.redo();
    h.commit('El vado!', 'nombre');
    expect(h.undo()).toBe('El vado');
  });

  it('guarda como mucho tantos pasos y se puede empezar de cero', () => {
    const h = new History(0, 3);
    for (let k = 1; k <= 5; k++) h.commit(k);
    expect([h.undo(), h.undo(), h.undo(), h.undo()]).toEqual([4, 3, 2, null]);
    h.reset(10);
    expect(h.current).toBe(10);
    expect(h.canUndo || h.canRedo).toBe(false);
  });
});
