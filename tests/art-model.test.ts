import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../src/data/catalog';
import { type Asset, loadAssets } from '../tools/art/asset';
import { checkModel } from '../tools/art/model';

interface Copy {
  art: string;
  asset: Asset;
  gltf: string;
  project: string;
}

/** Copia de art/aldeano en una carpeta temporal, para romperla sin tocar la de verdad. */
function villagerCopy(): Copy {
  const art = mkdtempSync(join(tmpdir(), 'modelo-'));
  cpSync('art/aldeano', join(art, 'aldeano'), { recursive: true });
  const folder = join(art, 'aldeano', 'modelo');
  return {
    art,
    asset: loadAssets(art)[0]!,
    gltf: join(folder, 'aldeano.gltf'),
    project: join(folder, 'aldeano.bbmodel'),
  };
}

function edit<T>(file: string, change: (data: T) => void): void {
  const data = JSON.parse(readFileSync(file, 'utf8')) as T;
  change(data);
  writeFileSync(file, JSON.stringify(data));
}

interface Project {
  meta: { format_version: string; model_format: string; box_uv: boolean };
  elements: { type: string; faces: Record<string, { vertices: string[] }> }[];
  textures: { name: string; source: string }[];
  animations: { name: string }[];
}

describe('modelos de Blockbench (art/<id>/modelo/)', () => {
  it('los del repositorio están bien y el glTF está al día con el .bbmodel', () => {
    for (const asset of loadAssets('art')) expect(checkModel(asset, 'art'), asset.id).toEqual([]);
  });

  it('los low poly son mallas de Blockbench 5 con una textura de un color por material', () => {
    const lowPoly = loadAssets('art').filter((a) => a.source.kind === 'gltf' && a.source.model);
    const ids = [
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
      'aullador',
      'barco-lohloboh',
      'barco-pesquero',
      'barco-querberos',
      'barco-sevix',
      'blodpum',
      'bombardero',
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
      'dron-de-escudo',
      'durotan',
      'elma',
      'escudero',
      'establo',
      'flagelante',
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
      'portador-de-brasas',
      'portaplagas',
      'poseido',
      'puerta',
      'puertas-malditas',
      'punta-asteroidal',
      'quejo',
      'rolca',
      'rompehuesos',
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
      'tripode',
      'tritonman',
      'trofollo',
      'unguentista',
      'vinagre',
      'yeti',
    ];
    const raceBuildings = CATALOG.races.flatMap((r) => Object.values(r.buildings));
    expect(lowPoly.map((a) => a.id)).toEqual([...ids, ...raceBuildings].sort());
    for (const asset of lowPoly) {
      const project = JSON.parse(
        readFileSync(join('art', asset.id, 'modelo', `${asset.id}.bbmodel`), 'utf8'),
      ) as Project;
      expect(project.meta, asset.id).toEqual({
        format_version: '5.0',
        model_format: 'free',
        box_uv: false,
      });
      expect(project.elements.every((e) => e.type === 'mesh')).toBe(true);
      for (const texture of project.textures) {
        expect(texture.source.startsWith('data:image/png;base64,'), texture.name).toBe(true);
      }
    }
    const villager = JSON.parse(
      readFileSync('art/aldeano/modelo/aldeano.bbmodel', 'utf8'),
    ) as Project;
    expect(villager.textures.map((t) => t.name)).toContain('tunica_equipo.png');
    expect(villager.animations.map((a) => a.name)).toEqual([
      'andar',
      'reposo',
      'hablar',
      'trabajar',
    ]);
  });

  it('avisa si al glTF le falta una animación de asset.json', () => {
    const copy = villagerCopy();
    edit<{ animations: { name: string }[] }>(copy.gltf, (gltf) => {
      gltf.animations.find((a) => a.name === 'trabajar')!.name = 'Animation';
    });
    const problems = checkModel(copy.asset, copy.art).join('\n');
    expect(problems).toMatch(
      /no tiene la animación «trabajar» \(tiene: andar, reposo, hablar, Animation\)/,
    );
    expect(problems).toMatch(/ponle ese nombre a la animación y vuelve a exportar/);
  });

  it('avisa si el glTF no está al día con el .bbmodel (guardado pero sin exportar)', () => {
    const copy = villagerCopy();
    let pieces = 0;
    edit<Project>(copy.project, (project) => {
      pieces = project.elements.length;
      project.elements.pop();
    });
    expect(checkModel(copy.asset, copy.art).join('\n')).toContain(
      `aldeano.gltf: no coincide con aldeano.bbmodel (${pieces} piezas frente a ${pieces - 1}). ¿Has vuelto a exportar`,
    );
  });

  it('avisa de caras que Blockbench no admite', () => {
    const copy = villagerCopy();
    edit<Project>(copy.project, (project) => {
      const face = Object.values(project.elements[0]!.faces)[0]!;
      face.vertices = [...face.vertices, face.vertices[0]!, face.vertices[1]!];
    });
    expect(checkModel(copy.asset, copy.art).join('\n')).toMatch(/cara de [56] vértices/);
  });

  it('avisa si falta el glTF y dice cómo exportarlo', () => {
    const copy = villagerCopy();
    rmSync(copy.gltf);
    expect(checkModel(copy.asset, copy.art)).toEqual([
      'art/aldeano/modelo/aldeano.gltf: no existe. Expórtalo desde Blockbench (Archivo > Exportar > glTF) con ese nombre',
    ]);
  });

  it('avisa si el glTF apunta a un archivo que no está a su lado', () => {
    const copy = villagerCopy();
    edit<{ images: { uri: string }[] }>(copy.gltf, (gltf) => {
      gltf.images[0]!.uri = 'piel.png';
    });
    expect(checkModel(copy.asset, copy.art).join('\n')).toMatch(/falta el archivo piel\.png/);
  });
});
