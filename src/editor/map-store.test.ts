import { describe, expect, it } from 'vitest';
import { readMap } from '../data/map-format';
import { blankMap } from './map-doc';
import { mapDetail, mapFileName, MemoryMapStore, newMapId, packageFileName } from './map-store';

const map = (name: string) => blankMap({ name, width: 32, height: 40, terrain: 'h', level: 1 });

describe('mapas guardados del editor', () => {
  it('guarda, lista (el más reciente primero), abre y borra', async () => {
    const store = new MemoryMapStore();
    await store.put('a', map('Valle viejo'), 1000);
    const info = await store.put('b', map('Isla'), 2000);
    expect(info).toEqual({ id: 'b', name: 'Isla', width: 32, height: 40, savedAt: 2000 });
    expect((await store.list()).map((m) => m.id)).toEqual(['b', 'a']);
    // Lo guardado se lee igual que un archivo: con migraciones y esquema.
    expect(readMap(await store.get('a')).name).toBe('Valle viejo');
    await store.put('a', map('Valle nuevo'), 3000);
    expect((await store.list()).map((m) => m.name)).toEqual(['Valle nuevo', 'Isla']);
    await store.remove('a');
    expect(await store.get('a')).toBeNull();
    expect(await store.list()).toHaveLength(1);
  });

  it('ids nuevos distintos y nombres de archivo sin tildes ni signos', () => {
    expect(newMapId(1_700_000_000_000, 0.5)).not.toBe(newMapId(1_700_000_000_000, 0.25));
    expect(newMapId(0, 0)).toMatch(/^mapa-0-0$/);
    expect(mapFileName('La Misión del Río, 2ª parte')).toBe('la-mision-del-rio-2-parte.json');
    expect(mapFileName('¡¿?!')).toBe('mapa.json');
    expect(packageFileName('La Misión del Río')).toBe('la-mision-del-rio.zip');
  });

  it('el detalle dice el tamaño y cuándo se guardó', () => {
    const detail = mapDetail(
      { id: 'x', name: 'X', width: 64, height: 48, savedAt: Date.UTC(2026, 9, 21, 12, 3) },
      'Europe/Madrid',
    );
    expect(detail).toBe('64 x 48 · guardado el 21/10/26, 14:03');
  });
});
