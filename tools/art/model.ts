/**
 * Comprueba los modelos de Blockbench de art/<id>/modelo/: que el glTF que lee el render
 * tenga lo que pide asset.json y que esté al día con el .bbmodel. Cada aviso dice qué
 * archivo falla y cómo arreglarlo.
 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import type { Asset } from './asset.ts';

interface BbFace {
  vertices?: string[];
  uv?: Record<string, unknown>;
  texture?: number | string | null;
}

interface BbElement {
  name?: string;
  type?: string;
  export?: boolean;
  vertices?: Record<string, unknown>;
  faces?: Record<string, BbFace>;
}

interface BbModel {
  elements?: BbElement[];
  textures?: unknown[];
  animations?: { name?: string; animators?: Record<string, { keyframes?: unknown[] }> }[];
}

interface Gltf {
  animations?: { name?: string }[];
  nodes?: { mesh?: number }[];
  images?: { uri?: string; bufferView?: number }[];
  buffers?: { uri?: string }[];
}

function readJson<T>(file: string): T | string {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch (error) {
    return (error as Error).message;
  }
}

/** Los datos de una URI del glTF: dentro del archivo (data:) o en otro archivo a su lado. */
function uriData(uri: string, folder: string): Buffer | null {
  if (uri.startsWith('data:')) return Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');
  const file = join(folder, decodeURIComponent(uri));
  return existsSync(file) ? readFileSync(file) : null;
}

function checkProject(project: BbModel, name: string): string[] {
  const problems: string[] = [];
  const textures = project.textures?.length ?? 0;
  for (const element of project.elements ?? []) {
    if (element.type !== 'mesh') continue;
    for (const face of Object.values(element.faces ?? {})) {
      const keys = face.vertices ?? [];
      if (keys.length < 3 || keys.length > 4) {
        problems.push(
          `${name}: la pieza «${element.name}» tiene una cara de ${keys.length} vértices; ` +
            'Blockbench solo admite caras de 3 o 4',
        );
        break;
      }
      if (keys.some((key) => !element.vertices?.[key])) {
        problems.push(
          `${name}: la pieza «${element.name}» tiene una cara con vértices que no existen`,
        );
        break;
      }
      if (typeof face.texture === 'number' && face.texture >= textures) {
        problems.push(`${name}: la pieza «${element.name}» usa una textura que no existe`);
        break;
      }
    }
  }
  return problems;
}

/** Avisos sobre el modelo de un asset glTF (vacío si todo está bien o si no es glTF). */
export function checkModel(asset: Asset, artDir: string): string[] {
  const source = asset.source;
  if (source.kind !== 'gltf') return [];
  const file = join(artDir, asset.id, source.file);
  const shown = `art/${asset.id}/${source.file}`;
  if (!existsSync(file)) {
    return [
      `${shown}: no existe. Expórtalo desde Blockbench (Archivo > Exportar > glTF) con ese nombre`,
    ];
  }
  if (!file.endsWith('.gltf')) return [];
  const gltf = readJson<Gltf>(file);
  if (typeof gltf === 'string') return [`${shown}: no se puede leer (${gltf})`];
  const problems: string[] = [];
  const folder = dirname(file);

  for (const uri of [...(gltf.buffers ?? []), ...(gltf.images ?? [])].map((x) => x.uri)) {
    if (uri && !uriData(uri, folder)) {
      problems.push(`${shown}: falta el archivo ${uri}, que tiene que estar a su lado`);
    }
  }

  // Las animaciones del asset tienen que estar en el glTF (si tiene alguna; si no, sale quieto).
  const inModel = (gltf.animations ?? []).map((a) => a.name ?? '');
  const wanted = Object.keys(asset.animations).map((anim) => source.animations?.[anim] ?? anim);
  if (inModel.length > 0) {
    for (const name of wanted) {
      if (!inModel.includes(name)) {
        problems.push(
          `${shown}: no tiene la animación «${name}» (tiene: ${inModel.join(', ')}). ` +
            'En Blockbench, ponle ese nombre a la animación y vuelve a exportar',
        );
      }
    }
  } else if (Object.values(asset.animations).some((a) => a.frames > 1)) {
    problems.push(`${shown}: no tiene animaciones; en el juego saldrá quieto`);
  }

  // El proyecto de Blockbench con el mismo nombre: que se abra bien y que el glTF esté al día.
  const projectFile = join(folder, `${basename(file, '.gltf')}.bbmodel`);
  if (existsSync(projectFile)) {
    const name = `art/${asset.id}/${dirname(source.file)}/${basename(projectFile)}`;
    const project = readJson<BbModel>(projectFile);
    if (typeof project === 'string') return [...problems, `${name}: no se puede leer (${project})`];
    problems.push(...checkProject(project, name));
    const pieces = (project.elements ?? []).filter((e) => e.export !== false).length;
    const meshes = (gltf.nodes ?? []).filter((n) => n.mesh !== undefined).length;
    const animated = (project.animations ?? [])
      .filter((a) => Object.values(a.animators ?? {}).some((x) => (x.keyframes?.length ?? 0) > 0))
      .map((a) => a.name ?? '');
    const sameAnimations =
      animated.length === inModel.length && animated.every((a) => inModel.includes(a));
    if (pieces !== meshes || !sameAnimations) {
      problems.push(
        `${shown}: no coincide con ${basename(projectFile)} (${meshes} piezas frente a ${pieces}` +
          `${sameAnimations ? '' : ', animaciones distintas'}). ` +
          '¿Has vuelto a exportar el glTF después de guardar en Blockbench?',
      );
    }
  }
  return problems;
}
