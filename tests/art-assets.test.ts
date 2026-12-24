import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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
    expect(assets.map((a) => a.id)).toEqual([
      'acolito-despertado',
      'aldeano',
      'almacen',
      'antropomorfo',
      'arbol',
      'arbol-seco',
      'arbusto-bayas',
      'ariete',
      'arquero',
      'asentamiento',
      'barco-lohloboh',
      'barco-pesquero',
      'barco-querberos',
      'barco-sevix',
      'blodpum',
      'buen-bull',
      'cabra',
      'campo-de-tiro',
      'can',
      'carcelero-de-bestias',
      'carne',
      'carro-del-totem',
      'carterista',
      'carterista-transformado',
      'casa',
      'catapulta',
      'centro-urbano',
      'cerberin',
      'chicopercebe',
      'ciervo',
      'colmillar',
      'colmillo-alto',
      'cristales',
      'cuartel',
      'detalles-suelo',
      'durotan',
      'elma',
      'establo',
      'fortaleza',
      'galera',
      'gansito',
      'gominolo',
      'gran-lanzallamas',
      'granero',
      'granja',
      'habitacion',
      'herreria',
      'jinete',
      'jinete-de-caos',
      'karuna',
      'lancero',
      'layahyah',
      'ledal',
      'matasanos',
      'mercado',
      'milo',
      'mina-oro',
      'muelle',
      'muralla',
      'nebuloso',
      'nero',
      'observatorio',
      'ocno',
      'optimus-teeth',
      'orbital',
      'perla',
      'pez',
      'phosmiko',
      'pistolero',
      'portaplagas',
      'poseido',
      'puerta',
      'puertas-malditas',
      'punta-asteroidal',
      'quejo',
      'rolca',
      'sangriento',
      'sanitas',
      'sevillista',
      'silvidos-del-campanario',
      'sixseven',
      'soldado',
      'taller-de-asedio',
      'teletransportador',
      'templo',
      'thehitano',
      'titoh',
      'torre',
      'totem-del-culto',
      'tritonman',
      'trofollo',
      'unguentista',
      'vinagre',
      'yeti',
    ]);
  });

  it('los modelos traen su proyecto de Blockbench; los de cajas, su skin y la guía', () => {
    for (const asset of loadAssets('art')) {
      if (asset.source.kind !== 'gltf') continue;
      const folder = join('art', asset.id);
      const project = join(folder, 'modelo', `${asset.id}.bbmodel`);
      expect(existsSync(join(folder, asset.source.file)), asset.id).toBe(true);
      expect(existsSync(project), asset.id).toBe(true);
      const boxes = (JSON.parse(readFileSync(project, 'utf8')) as { meta: { box_uv: boolean } })
        .meta.box_uv;
      expect(existsSync(join(folder, 'modelo', 'skin.png')), asset.id).toBe(boxes);
      expect(existsSync(join(folder, 'modelo', 'guia.png')), asset.id).toBe(boxes);
    }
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

  it('acepta modelos glTF (Blockbench) con escala, giro y nombres de animación', () => {
    const gltf = {
      ...VALID,
      source: {
        kind: 'gltf',
        file: 'modelo/arquero.gltf',
        scale: 0.42,
        rotation: 180,
        animations: { andar: 'walk' },
      },
    };
    expect(loadAssets(artWith({ arquero: gltf }))[0]?.source).toMatchObject({ kind: 'gltf' });
    const wrong = { ...gltf, source: { ...gltf.source, file: 'modelo/arquero.obj' } };
    expect(() => loadAssets(artWith({ arquero: wrong }))).toThrow(/\.gltf o \.glb/);
  });
});
