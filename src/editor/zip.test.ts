import { describe, expect, it } from 'vitest';
import { crc32, isZip, makeZip, readZip } from './zip';

const text = (s: string) => new TextEncoder().encode(s);

async function deflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Un ZIP con un archivo comprimido con deflate, como los que hacen las herramientas del sistema. */
function deflatedZip(name: string, data: Uint8Array, packed: Uint8Array): Uint8Array {
  const zip = makeZip([{ name, data: packed }]);
  const view = new DataView(zip.buffer);
  const dir = 30 + name.length + packed.length;
  for (const [method, sizes] of [
    [8, 18],
    [dir + 10, dir + 20],
  ] as const) {
    view.setUint16(method, 8, true);
    view.setUint32(sizes - 4, crc32(data), true);
    view.setUint32(sizes + 4, data.length, true);
  }
  return zip;
}

describe('zip de los paquetes', () => {
  it('el crc32 es el de siempre', () => {
    expect(crc32(text('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it('lo que se escribe se lee igual, con nombres con tildes', async () => {
    const files = [
      { name: 'mapa.json', data: text('{"name":"Misión"}') },
      { name: 'voces/intro-01.m4a', data: new Uint8Array([0, 1, 2, 255]) },
      { name: 'retratos/abuela.png', data: new Uint8Array() },
      { name: 'leeme/año.txt', data: text('ñ') },
    ];
    const zip = makeZip(files);
    expect(isZip(zip)).toBe(true);
    expect(await readZip(zip)).toEqual(files);
    // El mismo contenido da el mismo archivo.
    expect(makeZip(files)).toEqual(zip);
  });

  it('lee los archivos comprimidos con deflate', async () => {
    const data = text('una voz '.repeat(200));
    const zip = deflatedZip('voces/larga.m4a', data, await deflate(data));
    expect(await readZip(zip)).toEqual([{ name: 'voces/larga.m4a', data }]);
  });

  it('dice si no es un ZIP o si está dañado', async () => {
    expect(isZip(text('{"version":4}'))).toBe(false);
    await expect(readZip(text('hola'))).rejects.toThrow('no es un archivo ZIP');
    const zip = makeZip([{ name: 'a.txt', data: text('hola') }]);
    zip[30 + 'a.txt'.length] = 'H'.charCodeAt(0);
    await expect(readZip(zip)).rejects.toThrow('a.txt: el archivo está dañado');
  });
});
