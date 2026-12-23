import { expect, type Page, test } from '@playwright/test';

export async function startGame(page: Page): Promise<void> {
  await page.goto('/?mapa=prueba');
  const start = page.getByRole('button', { name: 'Toca para empezar' });
  if (test.info().project.use.hasTouch) await start.tap();
  else await start.click();
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
  await expect(page.locator('#game')).toHaveAttribute('data-selection', '0');
}

/**
 * Salta la cinemática que se ve como lo hace una persona: manteniendo pulsado
 * encima hasta que se va (un toque solo enseña la leyenda o pasa el texto). Con
 * el ratón, que también vale en el iPad de las pruebas.
 */
export async function skipCinematic(page: Page): Promise<void> {
  const cinematic = page.getByRole('dialog', { name: 'Cinemática' });
  const box = await cinematic.boundingBox();
  // Si ya ha acabado sola (las hay de pocos segundos), no hay nada que saltar.
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(cinematic).toBeHidden();
  await page.mouse.up();
}

/** Un dedo sintético arrastrando de (x0, y0) a (x1, y1) sobre el lienzo. */
export async function fingerDrag(page: Page, x0: number, y0: number, x1: number, y1: number) {
  await page.evaluate(
    ([ax, ay, bx, by]) => {
      const canvas = document.querySelector('#game canvas')!;
      const r = canvas.getBoundingClientRect();
      const fire = (type: string, x: number, y: number) =>
        canvas.dispatchEvent(
          new PointerEvent(type, {
            pointerId: 1,
            pointerType: 'touch',
            isPrimary: true,
            clientX: r.left + x,
            clientY: r.top + y,
            bubbles: true,
            cancelable: true,
          }),
        );
      fire('pointerdown', ax!, ay!);
      for (let k = 1; k <= 6; k++)
        fire('pointermove', ax! + ((bx! - ax!) * k) / 6, ay! + ((by! - ay!) * k) / 6);
      fire('pointerup', bx!, by!);
    },
    [x0, y0, x1, y1],
  );
}

/** Punto de pantalla de un punto del mapa (casillas) a altura `h`, según la cámara de la partida. */
export async function screenOf(page: Page, x: number, y: number, h: number) {
  const camera = await page.locator('#game').getAttribute('data-camera');
  const [cx, cy, zoom] = camera!.split(',').map(Number) as [number, number, number];
  const vp = page.viewportSize()!;
  // Casilla de 96 x 48 píxeles de mundo; cada nivel de altura sube 18.
  const wx = (x - y) * 48;
  const wy = (x + y) * 24 - h * 18;
  return { x: (wx - cx) * zoom + vp.width / 2, y: (wy - cy) * zoom + vp.height / 2 };
}

export async function tapAt(page: Page, x: number, y: number) {
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

/** Quita del mundo guardado todo lo del jugador `owner` (la partida queda decidida). */
export async function wipeOut(page: Page, owner: number) {
  await page.evaluate(async (player) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('age-of-serrano');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tx = db.transaction('estados', 'readwrite');
    const store = tx.objectStore('estados');
    const all = await new Promise<{ id: string; snapshot: string }[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as { id: string; snapshot: string }[]);
      req.onerror = () => reject(req.error);
    });
    for (const state of all) {
      const snapshot = JSON.parse(state.snapshot) as {
        world: { units: { owner: number }[]; buildings: { owner: number }[] };
      };
      snapshot.world.units = snapshot.world.units.filter((u) => u.owner !== player);
      snapshot.world.buildings = snapshot.world.buildings.filter((b) => b.owner !== player);
      store.put({ ...state, snapshot: JSON.stringify(snapshot) });
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, owner);
}

/** Elige un objeto del catálogo del editor por su nombre (buscándolo); deja la herramienta de poner. */
export async function pickObject(page: Page, name: string) {
  await page.getByLabel('Buscar objeto').fill(name);
  await page
    .getByRole('group', { name: 'Objetos' })
    .getByRole('button', { name, exact: true })
    .click();
}

/** Medio segundo de pitido en WAV mono (una voz cualquiera para subir). */
export function beep(): Buffer {
  return wavOf(0.5, (t) => 0.24 * Math.sin(2 * Math.PI * 440 * t));
}

/**
 * Una grabación como las de verdad, como la guarda el estudio: dos frases (de 0,5
 * a 1,7 s y de 3,5 a 4,5 s) con ruido de fondo, y cinco segundos en total.
 */
export function phrases(): Buffer {
  let seed = 7;
  return wavOf(5, (t) => {
    seed = (seed * 16_807) % 2_147_483_647;
    const noise = 0.01 * ((seed / 2_147_483_647) * 2 - 1);
    if (!((t > 0.5 && t < 1.7) || (t > 3.5 && t < 4.5))) return noise;
    const syllable = 0.3 + Math.abs(Math.sin((Math.PI * t) / 0.22));
    let voice = 0;
    for (let h = 1; h <= 8; h++) voice += Math.sin(2 * Math.PI * 140 * h * t) / h;
    return noise + 0.08 * syllable * voice;
  });
}

/** Un WAV mono de 16 bits a 22 050 Hz. */
function wavOf(seconds: number, sample: (t: number) => number): Buffer {
  const rate = 22_050;
  const frames = Math.round(rate * seconds);
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + frames * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(frames * 2, 40);
  for (let k = 0; k < frames; k++) {
    wav.writeInt16LE(Math.round(sample(k / rate) * 0x7fff), 44 + k * 2);
  }
  return wav;
}
