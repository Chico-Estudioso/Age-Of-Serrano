#!/usr/bin/env node
/**
 * Comprueba las reglas de Firestore (firestore.rules) contra el emulador: quién
 * puede leer y escribir qué en la aldea y en el equipo (docs/TEAM_DESIGN.md).
 *
 *   npm run test:reglas
 *
 * Hace falta Java (el emulador es un .jar) y conexión la primera vez (descarga
 * firebase-tools y el emulador). Las reglas reconocen al autor por la huella de
 * su correo; aquí se cambia por la de un correo de prueba en una copia.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIREBASE_TOOLS = 'firebase-tools@13.29.1';
const PROJECT = 'demo-age-of-serrano';
const PORT = 8086;
const OWNER = 'autor@ejemplo.com';

if (process.argv[2] !== '--dentro') {
  // Fuera: prepara una copia de las reglas con la huella de prueba y arranca el emulador.
  const here = dirname(fileURLToPath(import.meta.url));
  const rules = readFileSync(join(here, '../../firestore.rules'), 'utf8');
  const hash = createHash('sha256').update(OWNER).digest('hex');
  const testRules = rules.replace(/'[0-9a-f]{64}'/, `'${hash}'`);
  if (testRules === rules) throw new Error('No encuentro la huella del autor en firestore.rules');
  const dir = mkdtempSync(join(tmpdir(), 'reglas-'));
  writeFileSync(join(dir, 'firestore.rules'), testRules);
  writeFileSync(
    join(dir, 'firebase.json'),
    JSON.stringify({
      firestore: { rules: 'firestore.rules' },
      emulators: { firestore: { port: PORT, host: '127.0.0.1' }, ui: { enabled: false } },
    }),
  );
  const self = fileURLToPath(import.meta.url);
  const run = spawnSync(
    'npx',
    [
      '-y',
      FIREBASE_TOOLS,
      'emulators:exec',
      '--only',
      'firestore',
      '--project',
      PROJECT,
      `node "${self}" --dentro`,
    ],
    { cwd: dir, stdio: 'inherit' },
  );
  process.exit(run.status ?? 1);
}

// Dentro del emulador: las comprobaciones.
const BASE = `http://127.0.0.1:${PORT}/v1/projects/${PROJECT}/databases/(default)/documents`;

/** Un token sin firmar (el emulador no la mira) con ese correo. */
function token(email, verified = true) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const uid = `u-${email}`;
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({
    sub: uid,
    user_id: uid,
    email,
    email_verified: verified,
    aud: PROJECT,
    iss: `https://securetoken.google.com/${PROJECT}`,
    iat: 1700000000,
    exp: 4700000000,
    auth_time: 1700000000,
    firebase: { sign_in_provider: 'google.com' },
  })}.`;
}

function value(v) {
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (v instanceof Uint8Array) return { bytesValue: Buffer.from(v).toString('base64') };
  return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
}
const fields = (o) => ({
  fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)])),
});

async function call(who, method, path, body, query = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (who) headers.Authorization = `Bearer ${token(...[who].flat())}`;
  const response = await fetch(`${BASE}/${path}${query}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return response.status;
}
const set = (who, path, data) => call(who, 'PATCH', path, fields(data));
const update = (who, path, data) =>
  call(
    who,
    'PATCH',
    path,
    fields(data),
    `?${Object.keys(data)
      .map((k) => `updateMask.fieldPaths=${k}`)
      .join('&')}`,
  );
const get = (who, path) => call(who, 'GET', path);
const del = (who, path) => call(who, 'DELETE', path);
async function where(who, collection, field, v) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token(who)}` };
  const response = await fetch(`${BASE}:runQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collection }],
        ...(field
          ? {
              where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: value(v) } },
            }
          : {}),
      },
    }),
  });
  return response.status;
}

let failures = 0;
async function expect(label, promise, ok) {
  const status = await promise;
  const passed = ok ? status === 200 : status === 403;
  if (!passed) failures++;
  console.log(`${passed ? '✓' : '✗'} ${label} (${status})`);
}
const yes = (label, promise) => expect(label, promise, true);
const no = (label, promise) => expect(label, promise, false);

const ANA = 'ana@ejemplo.com'; // voces y niveles
const BERTA = 'berta@ejemplo.com'; // voces
const CARLA = 'carla@ejemplo.com'; // ver la campaña
const NADIE = 'nadie@ejemplo.com'; // no está en el equipo
const member = (nombre, voces, niveles, ver) => ({ nombre, voces, niveles, ver, alta: 1 });
const bytes = new Uint8Array([82, 73, 70, 70, 1, 2, 3]);

console.log('— Equipo');
await yes('el autor invita', set(OWNER, `equipo/${ANA}`, member('Ana', true, true, false)));
await yes(
  'con cualquier mayúscula',
  set('Autor@Ejemplo.com', `equipo/${BERTA}`, member('Berta', true, false, false)),
);
await yes('y a otra', set(OWNER, `equipo/${CARLA}`, member('Carla', false, false, true)));
await no(
  'sin correo verificado, no',
  set([OWNER, false], `equipo/${NADIE}`, member('X', true, false, false)),
);
await no(
  'con campos de más, no',
  set(OWNER, `equipo/${NADIE}`, { ...member('X', true, false, false), admin: true }),
);
await yes(
  'con misiones de demo y sin permisos',
  set(OWNER, `equipo/${CARLA}`, { ...member('Carla', false, false, true), demo: 'uno,dos' }),
);
await no(
  'la demo, solo texto',
  set(OWNER, `equipo/${NADIE}`, { ...member('X', true, false, false), demo: 3 }),
);
await no('sin nombre, no', set(OWNER, `equipo/${NADIE}`, member('', true, false, false)));
await no(
  'con el correo en mayúsculas como id, no',
  set(OWNER, 'equipo/Mayus@ejemplo.com', member('X', true, false, false)),
);
await no('un colaborador no invita', set(ANA, `equipo/${NADIE}`, member('X', true, true, true)));
await no('ni se da permisos', set(BERTA, `equipo/${BERTA}`, member('Berta', true, true, true)));
await yes('cada uno lee su ficha', get(ANA, `equipo/${ANA}`));
await no('pero no la de otro', get(ANA, `equipo/${BERTA}`));
await no('ni la lista', where(ANA, 'equipo'));
await yes('el autor ve la lista', where(OWNER, 'equipo'));

console.log('— Voces');
const voice = (para, estado = 'pendiente') => ({
  para,
  campana: 'Prueba',
  mision: 'Misión 1',
  mapa: 'mapa-1',
  donde: 'dialogo:intro:0',
  personaje: 'Narrador',
  texto: 'Hola',
  notas: 'Con calma',
  ruta: 'prueba-intro-0',
  estado,
  comentario: '',
  partes: 0,
  tipo: '',
  segundos: 0,
  actualizada: 1,
});
await yes('el autor pide una voz a Ana', set(OWNER, 'voces/v1', voice(ANA)));
await no('un colaborador no crea voces', set(ANA, 'voces/v2', voice(ANA)));
await yes('Ana la lee', get(ANA, 'voces/v1'));
await yes('Ana busca las suyas', where(ANA, 'voces', 'para', ANA));
await no('pero no todas', where(ANA, 'voces'));
await no('Berta no lee la de Ana', get(BERTA, 'voces/v1'));
await no('ni quien no está en el equipo', get(NADIE, 'voces/v1'));
await yes('Ana sube su audio', set(ANA, 'voces/v1/partes/0', { datos: bytes }));
await no('en un trozo que no toca, no', set(ANA, 'voces/v1/partes/9', { datos: bytes }));
await no('ni con texto en vez de audio', set(ANA, 'voces/v1/partes/1', { datos: 'hola' }));
await no('Berta no sube en la de Ana', set(BERTA, 'voces/v1/partes/0', { datos: bytes }));
await yes(
  'Ana la envía',
  update(ANA, 'voces/v1', {
    estado: 'enviada',
    partes: 1,
    tipo: 'audio/wav',
    segundos: 2.5,
    actualizada: 2,
  }),
);
await no('Ana no cambia el texto', update(ANA, 'voces/v1', { texto: 'Adiós' }));
await yes(
  'pero propone otro, sin tocar el audio',
  update(ANA, 'voces/v1', { propuesta: 'Muy buenas', actualizada: 3 }),
);
await yes(
  'y deja una nota',
  update(ANA, 'voces/v1', { nota: 'Me suena más natural', actualizada: 4 }),
);
await yes(
  'todo a la vez que el audio',
  update(ANA, 'voces/v1', {
    estado: 'enviada',
    partes: 1,
    tipo: 'audio/wav',
    segundos: 2,
    propuesta: 'Muy buenas a todos',
    nota: '',
    actualizada: 5,
  }),
);
await no(
  'una propuesta enorme, no',
  update(ANA, 'voces/v1', { propuesta: 'a'.repeat(301), actualizada: 6 }),
);
await no('ni una nota que no es texto', update(ANA, 'voces/v1', { nota: 7, actualizada: 6 }));
await no(
  'ni cambiar los datos del audio sin enviarlo',
  update(ANA, 'voces/v1', { partes: 0, propuesta: 'x', actualizada: 6 }),
);
await no(
  'Berta no propone en la de Ana',
  update(BERTA, 'voces/v1', { propuesta: 'x', actualizada: 6 }),
);
await no(
  'Ana no da su texto por aprobado',
  update(ANA, 'voces/v1', { cambiado: true, actualizada: 6 }),
);
await yes('el autor busca lo que le proponen', where(OWNER, 'voces', 'propuesta', 'x'));
await no('ni se la acepta', update(ANA, 'voces/v1', { estado: 'aceptada' }));
await yes(
  'el autor da un personaje a Berta: la línea, con su reparto',
  set(OWNER, 'voces/voz~uno', {
    ...voice(BERTA),
    reparto: BERTA,
    antes: 'Elma: «¿Adónde?»',
    orden: 1002,
  }),
);
await yes(
  'Berta la envía',
  update(BERTA, 'voces/voz~uno', {
    estado: 'enviada',
    partes: 1,
    tipo: 'audio/wav',
    segundos: 2,
    actualizada: 2,
  }),
);
await no('pero no cambia de quién es', update(BERTA, 'voces/voz~uno', { reparto: ANA }));
await yes('el autor sí', update(OWNER, 'voces/voz~uno', { reparto: ANA }));
await yes('y la quita', del(OWNER, 'voces/voz~uno'));
await yes('el autor oye el audio', get(OWNER, 'voces/v1/partes/0'));
await no('Carla aún no la oye (no está aceptada)', get(CARLA, 'voces/v1'));
await yes(
  'el autor la aprueba con otro texto',
  update(OWNER, 'voces/v1', {
    estado: 'aceptada',
    texto: 'Muy buenas',
    propuesta: '',
    nota: '',
    cambiado: true,
    aprobada: 7,
  }),
);
await no(
  'aprobada, Ana ya no propone',
  update(ANA, 'voces/v1', { propuesta: 'x', actualizada: 8 }),
);
await no('aceptada, Ana ya no la cambia', set(ANA, 'voces/v1/partes/0', { datos: bytes }));
await yes('Carla (ver la campaña) la oye', get(CARLA, 'voces/v1/partes/0'));
await no('Berta (solo voces) no', get(BERTA, 'voces/v1/partes/0'));

console.log('— Niveles');
const level = (para, estado = 'asignado') => ({
  para,
  nombre: 'Misión 2',
  notas: 'Un puerto',
  estado,
  comentario: '',
  origen: 'mapa-2',
  partes: 0,
  actualizada: 1,
});
await yes('el autor encarga un nivel a Ana', set(OWNER, 'niveles/n1', level(ANA)));
await no('a quien no tiene permiso de niveles le da igual: no lo ve', get(BERTA, 'niveles/n1'));
await yes('Ana lo lee', get(ANA, 'niveles/n1'));
await yes(
  'Ana guarda el mapa',
  set(ANA, 'niveles/n1/partes/0', { datos: '{"format":"age-of-serrano-mapa"}' }),
);
await yes('y lo guarda (sin enviar)', update(ANA, 'niveles/n1', { partes: 1, actualizada: 2 }));
await no('no se cambia el nombre', update(ANA, 'niveles/n1', { nombre: 'Otro' }));
await no(
  'ni se lo acepta',
  update(ANA, 'niveles/n1', { estado: 'aceptado', partes: 1, actualizada: 3 }),
);
await yes(
  'lo envía',
  update(ANA, 'niveles/n1', { estado: 'enviado', partes: 1, actualizada: 3, respuesta: 'Listo' }),
);
await no('enviado, ya no lo toca', set(ANA, 'niveles/n1/partes/0', { datos: '{}' }));
await yes(
  'el autor pide cambios',
  update(OWNER, 'niveles/n1', { estado: 'cambios', comentario: 'Más oro' }),
);
await yes('y Ana puede seguir', set(ANA, 'niveles/n1/partes/0', { datos: '{}' }));
await yes('borrar un trozo que sobra', del(ANA, 'niveles/n1/partes/0'));

console.log('— Sugerencias');
const idea = (de, texto = 'Una idea') => ({
  de,
  texto,
  sobre: 'La llegada',
  fecha: 1,
  estado: 'nueva',
  respuesta: '',
});
await yes('Carla, sin voces, manda una idea', set(CARLA, 'sugerencias/s1', idea(CARLA)));
await no('no en nombre de Ana', set(CARLA, 'sugerencias/s2', idea(ANA)));
await no('ni vacía', set(CARLA, 'sugerencias/s2', idea(CARLA, '')));
await no('ni enorme', set(CARLA, 'sugerencias/s2', idea(CARLA, 'a'.repeat(1001))));
await no('ni ya contestada', set(CARLA, 'sugerencias/s2', { ...idea(CARLA), respuesta: 'Hecho' }));
await no('quien no está en el equipo no manda ideas', set(NADIE, 'sugerencias/s2', idea(NADIE)));
await yes('Carla lee la suya', get(CARLA, 'sugerencias/s1'));
await yes('y busca las suyas', where(CARLA, 'sugerencias', 'de', CARLA));
await no('Ana no lee la de Carla', get(ANA, 'sugerencias/s1'));
await no('ni todas', where(ANA, 'sugerencias'));
await no('Carla no la cambia', update(CARLA, 'sugerencias/s1', { texto: 'Otra' }));
await no('ni se contesta', update(CARLA, 'sugerencias/s1', { respuesta: 'Sí' }));
await yes('el autor las ve', where(OWNER, 'sugerencias'));
await yes(
  'y la contesta',
  update(OWNER, 'sugerencias/s1', { estado: 'vista', respuesta: 'Me gusta' }),
);
await no('sin cambiar lo que dice', update(OWNER, 'sugerencias/s1', { texto: 'Otra' }));
await no('vista, Carla ya no la borra', del(CARLA, 'sugerencias/s1'));
await yes('el autor sí', del(OWNER, 'sugerencias/s1'));
await yes('Carla manda otra', set(CARLA, 'sugerencias/s3', idea(CARLA)));
await yes('y la borra sin que la haya visto', del(CARLA, 'sugerencias/s3'));

console.log('— Campaña en desarrollo');
await yes(
  'el autor la publica',
  set(OWNER, 'campanas/c1', { nombre: 'Prueba', partes: 1, publicada: 1 }),
);
await yes('y sus trozos', set(OWNER, 'campanas/c1/partes/0', { datos: '{}' }));
await no('un colaborador no la publica', set(CARLA, 'campanas/c1', { nombre: 'X' }));
await yes('Carla la ve', get(CARLA, 'campanas/c1/partes/0'));
await no('Ana (sin ver la campaña) no', get(ANA, 'campanas/c1'));
await no('ni quien no está en el equipo', get(NADIE, 'campanas/c1'));

console.log('— Publicar en el juego');
const huella = 'a'.repeat(64);
await yes('el autor sube una voz', set(OWNER, `medios/${huella}/partes/0`, { datos: '{}' }));
await yes('y la da por subida', set(OWNER, `medios/${huella}`, { partes: 1 }));
await yes('publica la ficha', set(OWNER, 'publicaciones/juego', { id: 'p1', partes: 1 }));
await yes('y sus trozos', set(OWNER, 'publicaciones/juego/partes/0', { datos: '{}' }));
await yes('el robot la lee sin cuenta', get(null, 'publicaciones/juego'));
await yes('y sus trozos y las voces', get(null, `medios/${huella}/partes/0`));
await no('pero no puede listarlas', get(null, 'medios'));
await no('ni escribir', set(null, 'publicaciones/juego', { id: 'p2' }));
await no('un colaborador no publica', set(CARLA, 'publicaciones/juego', { id: 'p2' }));
await no('ni sube archivos', set(CARLA, `medios/${huella}`, { partes: 1 }));
await no('el autor, solo con una huella', set(OWNER, 'medios/otra-cosa', { partes: 1 }));

console.log('— Aldea y lo demás');
await yes('cada cuenta escribe su aldea', set(NADIE, `aldeas/u-${NADIE}`, { estado: '{}' }));
await no('no la de otro', get(ANA, `aldeas/u-${NADIE}`));
await no('nada fuera de esto', set(OWNER, 'otra/cosa', { a: 'b' }));

console.log('— Quitar a alguien');
await yes('el autor quita a Ana', del(OWNER, `equipo/${ANA}`));
await no('y Ana ya no ve su voz', get(ANA, 'voces/v1'));

console.log(
  failures === 0 ? '\nLas reglas hacen lo que deben.' : `\n${failures} comprobaciones fallan.`,
);
process.exit(failures === 0 ? 0 : 1);
