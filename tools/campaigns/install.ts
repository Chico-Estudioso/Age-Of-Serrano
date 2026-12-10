/**
 * Mete en el juego una campaña exportada del editor (Archivo → Campañas… →
 * Exportar paquete): su guion y sus mapas van a `src/data/campaigns/<id>/` y
 * sus voces y retratos a `public/voces/` y `public/retratos/`. Desde ahí sale en
 * el menú de campaña para todos, también sin conexión.
 *
 * Uso: node tools/campaigns/install.ts <paquete.zip> [--force]
 *
 * - Con `--force` cambia una campaña que ya esté (si no, no la toca).
 * - Una voz o un retrato que ya esté y sea distinto no se pisa: lo dice.
 * - Las voces en WAV (las subidas o grabadas en el editor en otro formato) se
 *   pasan a AAC (`.m4a`) con ffmpeg, como hace `tools/voices/compress.ts`.
 * - Después: `npm test` comprueba que la campaña y sus mapas son válidos.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readCampaignPackage } from '../../src/editor/campaign-package.ts';
import { mediaKey } from '../../src/game/media-paths.ts';
import { ffmpegArgs } from '../voices/compress.ts';

const ROOT = join(import.meta.dirname, '../..');

export interface InstallOptions {
  /** Raíz del repositorio (en los tests, una carpeta temporal). */
  root?: string;
  /** Cambiar la campaña si ya está. */
  force?: boolean;
  /** Pasa una voz WAV a AAC (`.m4a`); por defecto, con ffmpeg. */
  toAac?: (wav: Uint8Array) => Uint8Array;
}

/**
 * Una voz WAV en AAC, con ffmpeg. Las WAV salen del navegador (convertidas en el
 * editor o del estudio de grabación) ya recortadas y con el volumen que eligió
 * el autor: se pasan tal cual, sin igualarlas otra vez.
 */
export function ffmpegToAac(wav: Uint8Array): Uint8Array {
  const dir = mkdtempSync(join(tmpdir(), 'voz-'));
  try {
    const from = join(dir, 'voz.wav');
    const to = join(dir, 'voz.m4a');
    writeFileSync(from, wav);
    const run = spawnSync('ffmpeg', ffmpegArgs(from, to, { keepLevel: true }), {
      encoding: 'utf8',
    });
    if (run.error) {
      throw new Error(
        'hay voces en WAV y no se encuentra ffmpeg para pasarlas a .m4a (docs/EDITOR.md, "Grabar las voces")',
      );
    }
    if (run.status !== 0) throw new Error(`ffmpeg no ha podido con una voz: ${run.stderr}`);
    return new Uint8Array(readFileSync(to));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export interface Installed {
  id: string;
  name: string;
  folder: string;
  missions: number;
  /** Voces y retratos escritos en `public/`. */
  media: string[];
  /** Los que ya estaban, distintos, y no se han pisado. */
  kept: string[];
  /** Lo del paquete que no es de campaña. */
  ignored: string[];
}

/** Instala el paquete; falla (con el motivo en español) si no es una campaña o ya está. */
export async function installCampaign(
  zip: Uint8Array,
  { root = ROOT, force = false, toAac = ffmpegToAac }: InstallOptions = {},
): Promise<Installed> {
  const pack = await readCampaignPackage(zip);
  const campaign = (pack.campaign ?? {}) as {
    format?: unknown;
    id?: unknown;
    name?: unknown;
    nodes?: { map?: unknown }[];
  };
  if (campaign.format !== 'age-of-serrano/campana')
    throw new Error('campana.json no es una campaña');
  const id = campaign.id;
  if (typeof id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(id)) {
    throw new Error('la campaña no tiene un id válido');
  }
  const nodes = Array.isArray(campaign.nodes) ? campaign.nodes : [];
  const missing = nodes
    .map((n) => n.map)
    .filter((map) => typeof map !== 'string' || !(map in pack.maps));
  if (nodes.length === 0 || missing.length > 0) {
    throw new Error(`a la campaña le faltan mapas: ${missing.join(', ') || 'no tiene misiones'}`);
  }
  const folder = join(root, 'src/data/campaigns', id);
  if (existsSync(folder)) {
    if (!force) throw new Error(`ya hay una campaña "${id}" (con --force se cambia)`);
    rmSync(folder, { recursive: true });
  }
  mkdirSync(folder, { recursive: true });
  const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
  writeFileSync(join(folder, 'campana.json'), json(pack.campaign));
  for (const [map, data] of Object.entries(pack.maps)) {
    writeFileSync(join(folder, `${map}.json`), json(data));
  }
  const media: string[] = [];
  const kept: string[] = [];
  for (const entry of pack.media) {
    // En public/ las voces van siempre en AAC: una WAV se convierte.
    const name = mediaKey(entry.name);
    const wav = name !== entry.name;
    const target = join(root, 'public', name);
    if (existsSync(target)) {
      // Una WAV convertida nunca sale igual byte a byte: si ya está, se deja.
      const same = !wav && Buffer.from(readFileSync(target)).equals(Buffer.from(entry.data));
      if (!same) kept.push(name);
      continue;
    }
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, wav ? toAac(entry.data) : entry.data);
    media.push(name);
  }
  return {
    id,
    name: typeof campaign.name === 'string' ? campaign.name : id,
    folder,
    missions: nodes.length,
    media,
    kept,
    ignored: pack.ignored,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('Uso: node tools/campaigns/install.ts <paquete.zip> [--force]');
    process.exit(1);
  }
  try {
    const done = await installCampaign(new Uint8Array(readFileSync(file)), {
      force: args.includes('--force'),
    });
    // Con el mismo formato que el resto del repositorio.
    spawnSync('npx', ['prettier', '--write', done.folder], { cwd: ROOT, stdio: 'ignore' });
    const missions = `${done.missions} ${done.missions === 1 ? 'misión' : 'misiones'}`;
    console.log(`Campaña instalada: ${done.name} (${missions}) en ${done.folder}`);
    if (done.media.length > 0)
      console.log(`Voces y retratos nuevos:\n- ${done.media.join('\n- ')}`);
    if (done.kept.length > 0) {
      console.log(`Ya estaban y son distintos (no se han cambiado):\n- ${done.kept.join('\n- ')}`);
    }
    if (done.ignored.length > 0)
      console.log(`Se han dejado fuera:\n- ${done.ignored.join('\n- ')}`);
    console.log('Ahora: npm test (comprueba la campaña) y npm run dev para jugarla.');
  } catch (error) {
    console.error(`No se ha podido instalar: ${error instanceof Error ? error.message : error}.`);
    process.exit(1);
  }
}
