import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadAssets } from '../tools/art/asset';

function artWith(files: Record<string, unknown>): string {
  const dir = mkdtempSync(join(tmpdir(), 'arte-'));
  for (const [folder, content] of Object.entries(files)) {
    mkdirSync(join(dir, folder));
    writeFileSync(
      join(dir, folder, 'asset.json'),
      typeof content === 'string' ? content : JSON.stringify(content),
    );
  }
  return dir;
}

const VALID = {
  id: 'arquero',
  name: 'Arquero',
  type: 'unit',
  source: { kind: 'procedural', model: 'soldier' },
  cell: [48, 48],
  anchor: [0.5, 0.85],
  animations: { andar: { frames: 8, fps: 10 } },
};

describe('fichas de arte (art/<id>/asset.json)', () => {
  it('las del repositorio son válidas', () => {
    const assets = loadAssets('art');
    expect(assets.map((a) => a.id)).toEqual(['casa', 'soldado']);
  });

  it('acepta una ficha correcta', () => {
    expect(loadAssets(artWith({ arquero: VALID }))[0]?.name).toBe('Arquero');
  });

  it('el id tiene que coincidir con la carpeta', () => {
    expect(() => loadAssets(artWith({ arco: VALID }))).toThrow(/igual que la carpeta/);
  });

  it('explica qué campo está mal', () => {
    const bad = { ...VALID, cell: [48, -1], animations: {} };
    expect(() => loadAssets(artWith({ arquero: bad }))).toThrow(/cell\.1[\s\S]*animations/);
  });

  it('avisa de un JSON roto', () => {
    expect(() => loadAssets(artWith({ arquero: '{ "id": ' }))).toThrow(/no se puede leer/);
  });

  it('rechaza campos desconocidos (erratas)', () => {
    expect(() => loadAssets(artWith({ arquero: { ...VALID, celda: [1, 1] } }))).toThrow();
  });
});
