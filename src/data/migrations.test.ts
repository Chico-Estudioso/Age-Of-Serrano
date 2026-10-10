import { describe, expect, it } from 'vitest';
import { migrate, type Migration } from './migrations';

const MIGRATIONS: Record<number, Migration> = {
  1: (doc) => ({ ...doc, title: doc.name, name: undefined }),
  2: (doc) => ({ ...doc, tags: [] }),
};

describe('migrate', () => {
  it('aplica las migraciones en orden hasta la versión actual', () => {
    expect(migrate({ version: 1, name: 'Mapa' }, 3, MIGRATIONS, 'Mapa')).toEqual({
      version: 3,
      title: 'Mapa',
      name: undefined,
      tags: [],
    });
  });

  it('no toca documentos que ya están al día', () => {
    expect(migrate({ version: 3, title: 'x' }, 3, MIGRATIONS, 'Mapa')).toEqual({
      version: 3,
      title: 'x',
    });
  });

  it('no modifica el objeto original', () => {
    const doc = { version: 2, title: 'x' };
    migrate(doc, 3, MIGRATIONS, 'Mapa');
    expect(doc).toEqual({ version: 2, title: 'x' });
  });

  it('rechaza versiones futuras, ausentes o sin migración', () => {
    expect(() => migrate({ version: 4 }, 3, MIGRATIONS, 'Mapa')).toThrow(/más nueva/);
    expect(() => migrate({}, 3, MIGRATIONS, 'Mapa')).toThrow(/versión/);
    expect(() => migrate({ version: 1 }, 3, {}, 'Mapa')).toThrow(/convertir de la versión 1/);
    expect(() => migrate('texto', 3, MIGRATIONS, 'Mapa')).toThrow(/formato/);
  });
});
