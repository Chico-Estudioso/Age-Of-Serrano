/**
 * Deja las voces grabadas listas para el juego: AAC en `.m4a`, mono, con el
 * volumen igualado y sin silencio al principio ni al final.
 *
 * Uso: node tools/voices/compress.ts [--in art-source/voces] [--out public/voces] [--map mapa.json]… [--force]
 *
 * - Lee cada audio de `--in` (lo que descarga "● Grabar" del editor, o lo
 *   grabado con otro programa: wav, webm, ogg, mp3, m4a, flac…) y escribe
 *   `--out/<nombre>.m4a`. El nombre del archivo es el que va en la línea del
 *   diálogo: minúsculas, números y guiones.
 * - Lo que sale del estudio de grabación (WAV mono a 22 050 Hz) ya viene
 *   recortado y con el volumen que eligió el autor: solo se comprime.
 * - Los que ya están y son más nuevos que la grabación no se rehacen (salvo
 *   con `--force`).
 * - Con `--map` (uno o varios JSON de mapa, por ejemplo el que exporta el
 *   editor), dice qué líneas no tienen todavía su voz.
 *
 * Necesita ffmpeg (docs/EDITOR.md, "Grabar las voces").
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isGameWav } from '../../src/editor/voice-file.ts';

/** Los audios que se convierten. */
const AUDIO = new Set([
  '.wav',
  '.webm',
  '.ogg',
  '.oga',
  '.mp3',
  '.m4a',
  '.mp4',
  '.flac',
  '.aif',
  '.aiff',
]);

/** El nombre de voz de un archivo grabado, o null si no es audio o el nombre no vale. */
export function voiceName(file: string): string | null {
  const ext = extname(file).toLowerCase();
  if (!AUDIO.has(ext)) return null;
  const name = file.slice(0, -ext.length);
  return /^[a-z0-9-]{1,60}$/.test(name) ? name : null;
}

/**
 * Los argumentos de ffmpeg: quita el silencio de los dos extremos (por
 * debajo de -50 dB), iguala el volumen (-16 LUFS, como las voces de los
 * podcasts) y lo guarda en AAC mono a 64 kbit/s, que basta para una voz.
 * Con `keepLevel`, sin tocar el recorte ni el volumen: las voces del editor y
 * del estudio de grabación ya vienen como el autor las ha dejado.
 */
export function ffmpegArgs(
  input: string,
  output: string,
  { keepLevel = false }: { keepLevel?: boolean } = {},
): string[] {
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB';
  const filters = keepLevel
    ? []
    : ['-af', `${trim},areverse,${trim},areverse,loudnorm=I=-16:TP=-1.5:LRA=11`];
  return [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    input,
    '-vn',
    ...filters,
    '-ac',
    '1',
    '-ar',
    '44100',
    '-c:a',
    'aac',
    '-b:a',
    '64k',
    '-movflags',
    '+faststart',
    output,
  ];
}

/** Los audios que nombran las líneas de los diálogos y de las cinemáticas de un mapa. */
export function mapVoices(map: unknown): string[] {
  type Line = { type?: string; audio?: string | null };
  const { dialogs = [], cinematics = [] } = map as {
    dialogs?: { lines?: Line[] }[];
    cinematics?: { events?: Line[] }[];
  };
  const lines = [
    ...dialogs.flatMap((d) => d.lines ?? []),
    ...cinematics.flatMap((c) => (c.events ?? []).filter((e) => e.type === 'line')),
  ];
  return lines.flatMap((l) => (l.audio ? [l.audio] : []));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const arg = (flag: string, fallback: string): string => {
    const k = args.indexOf(flag);
    return k >= 0 ? args[k + 1]! : fallback;
  };
  const input = arg('--in', 'art-source/voces');
  const output = arg('--out', 'public/voces');
  const force = args.includes('--force');
  const maps = args.flatMap((a, k) => (a === '--map' && args[k + 1] ? [args[k + 1]!] : []));

  if (spawnSync('ffmpeg', ['-version']).error) {
    console.error('No se encuentra ffmpeg: instálalo (docs/EDITOR.md, "Grabar las voces").');
    process.exit(1);
  }
  mkdirSync(output, { recursive: true });
  let failed = false;
  const files = existsSync(input) ? readdirSync(input).sort() : [];
  if (files.length === 0) console.log(`No hay grabaciones en ${input}.`);
  for (const file of files) {
    const name = voiceName(file);
    if (!name) {
      if (AUDIO.has(extname(file).toLowerCase())) {
        console.warn(`${file}: el nombre solo puede llevar minúsculas, números y guiones.`);
        failed = true;
      }
      continue;
    }
    const from = join(input, file);
    const to = join(output, `${name}.m4a`);
    if (!force && existsSync(to) && statSync(to).mtimeMs >= statSync(from).mtimeMs) continue;
    const keepLevel = extname(file).toLowerCase() === '.wav' && isGameWav(readFileSync(from));
    const run = spawnSync('ffmpeg', ffmpegArgs(from, to, { keepLevel }), { encoding: 'utf8' });
    if (run.status !== 0) {
      console.error(`${file}: ffmpeg no ha podido.\n${run.stderr}`);
      failed = true;
      continue;
    }
    console.log(`${to}: ${Math.round(statSync(to).size / 1024)} KB`);
  }
  for (const path of maps) {
    const voices = mapVoices(JSON.parse(readFileSync(path, 'utf8')));
    const missing = voices.filter((v) => !existsSync(join(output, `${v}.m4a`)));
    console.log(
      missing.length === 0
        ? `${path}: están las ${voices.length} voces.`
        : `${path}: faltan ${missing.length} de ${voices.length} voces:\n  ${missing.join('\n  ')}`,
    );
  }
  if (failed) process.exit(1);
}
