import { deflateSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { pickObject, skipCinematic } from './helpers';

/** Un WAV mono con un pitido (de medio segundo, si no se dice otra cosa). */
function beepWav(seconds = 0.5): Buffer {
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
    wav.writeInt16LE(Math.round(8000 * Math.sin((2 * Math.PI * 440 * k) / rate)), 44 + k * 2);
  }
  return wav;
}

/** Un PNG de un solo color (rojo oscuro), de 64 × 36. */
function solidPng(width = 64, height = 36): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (bytes: Buffer) => {
    let c = 0xffffffff;
    for (const b of bytes) c = crcTable[(c ^ b) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // 8 bits por canal
  header[9] = 2; // RGB
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) rows[y * (width * 3 + 1) + 1 + x * 3] = 160;
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

test.describe('cinemáticas', () => {
  test('una cinemática al empezar: para la partida, se ve con su subtítulo; un toque pasa el texto y mantener pulsado la salta', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'se prepara en el editor, de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(vp.width / 2 - 200, vp.height / 2);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(vp.width / 2 + 100, vp.height / 2 - 150);

    // El mapa, con una cinemática que lanza un trigger al empezar.
    await page.locator('.editor-menu summary').click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar JSON' }).click();
    const map = JSON.parse(
      Buffer.concat(await (await (await download).createReadStream()).toArray()).toString('utf8'),
    );
    map.cinematics = [
      {
        id: 'llegada',
        name: 'Llegada',
        actors: [{ id: 'heroe', kind: 'soldado', team: 'azul', x: 20.5, y: 20.5 }],
        events: [
          { type: 'camera', at: 0, x: 24, y: 24 },
          { type: 'show', at: 0, actor: 'heroe' },
          { type: 'move', at: 0, duration: 30, actor: 'heroe', x: 28.5, y: 28.5 },
          { type: 'line', at: 0, duration: 10, character: 'narrador', text: 'Llega el héroe.' },
          { type: 'line', at: 10, duration: 10, character: 'narrador', text: 'Y se queda.' },
        ],
      },
    ];
    map.triggers = [
      {
        id: 'ver',
        event: { type: 'start' },
        actions: [{ type: 'cinematic', cinematic: 'llegada' }],
      },
    ];
    // Hay cambios sin guardar: el editor pregunta antes de abrir otro mapa.
    page.once('dialog', (d) => void d.accept());
    await page.locator('.editor-menu input[type="file"]').setInputFiles({
      name: 'cinematica.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(map)),
    });
    await expect(editor).toHaveAttribute('data-triggers', 'triggers:1,variables:0');
    await expect(page.getByRole('status').first()).toHaveText('El mapa está bien.');

    await page.getByRole('button', { name: 'Probar el mapa' }).click();
    await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    const body = page.locator('body');
    await expect(body).toHaveAttribute('data-scene', 'partida');
    const game = page.locator('#game');
    await expect(game).toHaveAttribute('data-cinematic', 'llegada');
    const cinematic = page.getByRole('dialog', { name: 'Cinemática' });
    await expect(cinematic).toBeVisible();
    await expect(cinematic).toContainText('Narrador');
    await expect(cinematic).toContainText('Llega el héroe.');
    // La interfaz de la partida no se ve mientras tanto.
    await expect(page.locator('.hud')).toBeHidden();

    // El primer toque no la salta: solo enseña la leyenda.
    await cinematic.click();
    await expect(cinematic).toContainText('Toca para pasar el texto');
    await expect(cinematic).toContainText('Mantén pulsado para saltar la cinemática');
    await expect(cinematic).toContainText('Llega el héroe.');
    // Con la leyenda a la vista, un toque pasa el texto (la segunda línea empieza en el segundo 10).
    await cinematic.click();
    await expect(cinematic).toContainText('Y se queda.', { timeout: 3000 });
    await expect(game).toHaveAttribute('data-cinematic', 'llegada');
    // Manteniendo pulsado, se salta entera.
    await skipCinematic(page);
    await expect(game).toHaveAttribute('data-cinematic', '');
    await expect(game).toHaveAttribute('data-cinematics', '1');
    await expect(page.locator('.hud')).toBeVisible();
  });

  test('el editor de cinemáticas: línea de tiempo, arrastrar, elegir en el mapa y verla en la partida', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(vp.width / 2 - 200, vp.height / 2);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(vp.width / 2 + 100, vp.height / 2 - 150);

    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Cinemáticas' }).click();
    await panel.getByRole('button', { name: 'Añadir cinemática' }).click();
    // Se abre su línea de tiempo, con el fundido desde negro y la cámara en el centro.
    const timeline = page.getByRole('region', { name: 'Línea de tiempo' });
    await expect(timeline).toBeVisible();
    await expect(timeline.locator('.editor-block')).toHaveCount(3);

    // Una línea de diálogo en el cursor (segundo 0): sale elegida, con su formulario.
    await timeline.getByLabel('Añadir a Diálogo').selectOption({ label: 'Línea de diálogo' });
    await expect(timeline.locator('.editor-block')).toHaveCount(4);
    const text = timeline.locator('[data-key="evento-3-texto"]');
    await text.fill('Empieza la aventura.');
    await text.press('Enter');
    await expect(timeline.locator('[data-key="evento-3"]')).toContainText('Empieza la aventura.');

    // Arrastrarla dos segundos a la derecha (48 px por segundo).
    const block = timeline.locator('[data-key="evento-3"]');
    const box = (await block.boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 10 + 48, box.y + box.height / 2, { steps: 4 });
    await page.mouse.move(box.x + 10 + 96, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(timeline.locator('[data-key="evento-3-segundo"]')).toHaveValue('2');

    // La cámara: su punto se elige tocando el mapa.
    await timeline.locator('[data-key="evento-2"]').click();
    await expect(timeline.locator('[data-key="evento-2-x"]')).toHaveValue('24.5');
    await timeline.locator('[data-key="evento-2-punto"]').click();
    await page.mouse.click(vp.width / 2 - 60, vp.height / 2 - 120);
    await expect(timeline.locator('[data-key="evento-2-x"]')).not.toHaveValue('24.5');
    await expect(page.getByRole('status').first()).toHaveText('El mapa está bien.');

    // Verla en la partida, sin trigger: la pone al empezar.
    await timeline.getByRole('button', { name: '▶ Ver en la partida' }).click();
    await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    const cinematic = page.getByRole('dialog', { name: 'Cinemática' });
    await expect(page.locator('#game')).toHaveAttribute('data-cinematic', 'cinematica-1');
    await expect(cinematic).toContainText('Empieza la aventura.', { timeout: 8000 });
  });

  test('con lo que se ve: las tropas en pantalla hacen de actores, con su voz, y las de verdad se esconden mientras dura', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(vp.width / 2 - 200, vp.height / 2);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(vp.width / 2 + 100, vp.height / 2 - 150);
    // Tres soldados tuyos en el centro de la pantalla.
    await pickObject(page, 'Soldado');
    await page.getByLabel('Dueño').selectOption('1');
    await page.getByLabel('Cuántas').fill('3');
    await page.getByLabel('Cuántas').press('Tab');
    await page.mouse.click(vp.width / 2, vp.height / 2 + 60);
    await expect(editor).toHaveAttribute('data-objects', /^unidades:3,/);

    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Cinemáticas' }).click();
    await panel.getByRole('button', { name: '🎬 Con lo que se ve' }).click();
    // Fundido, cámara y que salgan los tres desde el principio.
    const timeline = page.getByRole('region', { name: 'Línea de tiempo' });
    await expect(timeline.locator('.editor-block')).toHaveCount(6);
    const troops = panel.getByRole('checkbox', { name: 'Hace de la tropa del mapa' });
    await expect(troops).toHaveCount(3);
    for (const box of await troops.all()) await expect(box).toBeChecked();
    await expect(panel).toContainText('Aún no la lanza ningún trigger.');
    await panel.getByRole('button', { name: 'Lanzarla al empezar' }).click();
    await expect(editor).toHaveAttribute('data-triggers', 'triggers:1,variables:0');
    await expect(panel).toContainText('La lanza: Al empezar: Cinemática 1');

    // Una línea larga, con su voz subida (se queda con el nombre sugerido).
    await timeline.getByLabel('Añadir a Diálogo').selectOption({ label: 'Línea de diálogo' });
    await timeline.locator('[data-key="evento-6-dura"]').fill('30');
    await timeline.locator('[data-key="evento-6-dura"]').press('Enter');
    await timeline
      .getByLabel('Subir la voz de la línea del segundo 0')
      .setInputFiles({ name: 'voz.wav', mimeType: 'audio/wav', buffer: beepWav() });
    await expect(timeline.locator('[data-key="evento-6-voz"]')).toHaveValue(
      'mapa-nuevo-cinematica-1-01',
    );
    await expect(
      timeline.getByRole('button', { name: 'Escuchar la línea del segundo 0' }),
    ).toBeEnabled();
    await expect(page.getByRole('status').first()).toHaveText('El mapa está bien.');

    // En la partida: mientras dura, los tres soldados de verdad no se dibujan.
    await page.getByRole('button', { name: 'Probar el mapa' }).click();
    await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    const game = page.locator('#game');
    await expect(game).toHaveAttribute('data-cinematic', 'cinematica-1');
    await expect(game).toHaveAttribute('data-offstage', '3');
    await skipCinematic(page);
    await expect(game).toHaveAttribute('data-cinematic', '');
    await expect(game).toHaveAttribute('data-offstage', '0');
  });

  test('una voz más larga que su línea no se corta: la cinemática la espera', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Cinemáticas' }).click();
    await panel.getByRole('button', { name: '🎬 Con lo que se ve' }).click();
    const timeline = page.getByRole('region', { name: 'Línea de tiempo' });
    await expect(timeline.locator('.editor-block')).toHaveCount(3);
    await panel.getByRole('button', { name: 'Lanzarla al empezar' }).click();
    // Una línea de medio segundo con una voz de tres.
    await timeline.getByLabel('Añadir a Diálogo').selectOption({ label: 'Línea de diálogo' });
    await timeline.locator('[data-key="evento-3-texto"]').fill('Esto lo digo despacio.');
    await timeline.locator('[data-key="evento-3-texto"]').press('Tab');
    await timeline.locator('[data-key="evento-3-dura"]').fill('0.5');
    await timeline.locator('[data-key="evento-3-dura"]').press('Enter');
    await timeline
      .getByLabel('Subir la voz de la línea del segundo 0')
      .setInputFiles({ name: 'voz.wav', mimeType: 'audio/wav', buffer: beepWav(3) });
    await expect(timeline.locator('[data-key="evento-3-largo"]')).toContainText('más despacio');

    await page.getByRole('button', { name: 'Probar el mapa' }).click();
    await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    const cinematic = page.getByRole('dialog', { name: 'Cinemática' });
    const subtitle = cinematic.getByText('Esto lo digo despacio.');
    await expect(subtitle).toBeVisible();
    // Mientras habla, la música está baja.
    const game = page.locator('#game');
    await expect(game).toHaveAttribute('data-music-ducked', 'si');
    // Pasado el medio segundo de la línea, sigue: la voz aún no ha acabado.
    await page.waitForTimeout(1500);
    await expect(subtitle).toBeVisible();
    // Y al acabar la voz, la línea se va y la música vuelve.
    await expect(subtitle).toBeHidden({ timeout: 10_000 });
    await expect(game).toHaveAttribute('data-music-ducked', 'no');
  });

  test('la línea de tiempo con sonido: la voz con su forma de onda, la curva de la música, acercar y reproducir', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    await expect(page.locator('#editor')).toHaveAttribute('data-terrain', 'h:2304');
    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Cinemáticas' }).click();
    await panel.getByRole('button', { name: 'Añadir cinemática' }).click();
    const timeline = page.getByRole('region', { name: 'Línea de tiempo' });

    // Una línea con su voz (medio segundo): sale su forma de onda en el bloque.
    await timeline.getByLabel('Añadir a Diálogo').selectOption({ label: 'Línea de diálogo' });
    await timeline
      .getByLabel('Subir la voz de la línea del segundo 0')
      .setInputFiles({ name: 'voz.wav', mimeType: 'audio/wav', buffer: beepWav() });
    const line = timeline.locator('[data-key="evento-3"]');
    await expect(line).toHaveAttribute('data-voice', '0.50');
    await expect(line.locator('canvas.editor-wave')).toHaveCount(1);
    await expect(timeline.locator('[data-key="evento-3-largo"]')).toHaveText('La voz dura 0,5 s.');
    // Más corta que la voz: se marca (en la partida la cinemática la espera), y un botón la deja como la voz.
    await timeline.locator('[data-key="evento-3-dura"]').fill('0.2');
    await timeline.locator('[data-key="evento-3-dura"]').press('Enter');
    await expect(line).toHaveClass(/editor-block-cut/);
    await expect(timeline.locator('[data-key="evento-3-largo"]')).toContainText('más despacio');
    await timeline.getByRole('button', { name: 'Que dure lo que la voz (0,5 s)' }).click();
    await expect(timeline.locator('[data-key="evento-3-dura"]')).toHaveValue('0.5');
    await expect(line).not.toHaveClass(/editor-block-cut/);
    await timeline.locator('[data-key="evento-3-dura"]').fill('3');
    await timeline.locator('[data-key="evento-3-dura"]').press('Enter');

    // Una pista de música subida aquí: su punto en la curva (al 80 % en el segundo 1).
    await timeline.getByLabel('Añadir a Música').selectOption({ label: 'Pista de música' });
    await timeline
      .getByLabel('Subir la música de la cinemática')
      .setInputFiles({ name: 'Tension.wav', mimeType: 'audio/wav', buffer: beepWav() });
    await expect(timeline.locator('[data-key="evento-4-pista"]')).toHaveValue('tension');
    const handle = timeline.locator('[data-key="curva-4"]');
    await expect(handle).toHaveAttribute('cx', '48');
    // Arrastrarlo un segundo a la derecha y medio alto abajo: entra en 2 s, al 30 %.
    const box = (await handle.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 24, y + 14, { steps: 4 });
    await page.mouse.move(x + 48, y + 28, { steps: 4 });
    await page.mouse.up();
    await expect(timeline.locator('[data-key="evento-4-volumen"]')).toHaveValue('30');
    await expect(timeline.locator('[data-key="evento-4-fundido"]')).toHaveValue('2');
    await expect(timeline.locator('[data-key="evento-4"]')).toContainText(
      'Música: tension al 30 %',
    );

    // Doble clic en la curva, arriba del todo en el segundo 4: un tramo que llega al 100 %.
    await timeline.locator('[data-key="linea-curva"]').dblclick({ position: { x: 4 * 48, y: 8 } });
    await expect(timeline.locator('[data-key="evento-5-volumen"]')).toHaveValue('100');
    await expect(timeline.locator('[data-key="evento-5-segundo"]')).toHaveValue('3');
    await expect(timeline.locator('[data-key="curva-5"]')).toHaveAttribute('cx', '192');

    // Acercar y alejar.
    await timeline.getByRole('button', { name: 'Acercar' }).click();
    await expect(timeline.locator('[data-key="curva-5"]')).toHaveAttribute('cx', '384');
    await timeline.getByRole('button', { name: 'Alejar' }).click();
    await timeline.getByRole('button', { name: 'Alejar' }).click();
    await expect(timeline.locator('[data-key="curva-5"]')).toHaveAttribute('cx', '96');

    // Reproducir desde el cursor: avanza, sale el subtítulo y se para.
    await timeline.getByRole('button', { name: '♪ Reproducir' }).click();
    await expect(timeline).toHaveAttribute('data-playing', /^\d/);
    await expect(timeline.locator('[data-key="linea-subtitulo"]')).toContainText(
      'Escribe aquí lo que dice',
    );
    await timeline.getByRole('button', { name: '■ Parar' }).click();
    await expect(timeline).toHaveAttribute('data-playing', '');
    await expect(timeline.getByRole('button', { name: '♪ Reproducir' })).toBeVisible();
  });

  test('una ilustración a pantalla completa: se sube en el editor, se ve en su bloque y en la partida', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    await expect(page.locator('#editor')).toHaveAttribute('data-terrain', 'h:2304');
    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Cinemáticas' }).click();
    await panel.getByRole('button', { name: 'Añadir cinemática' }).click();
    const timeline = page.getByRole('region', { name: 'Línea de tiempo' });

    // Una ilustración en el segundo 0, con su nombre sugerido y que se acerca.
    await timeline.getByLabel('Añadir a Ilustraciones').selectOption({ label: 'Ilustración' });
    const block = timeline.locator('[data-key="evento-3"]');
    await expect(block).toHaveClass(/editor-block-image/);
    await expect(block).toContainText('Ilustración: mapa-nuevo-cinematica-1-imagen-01 (se acerca)');
    await expect(timeline.locator('[data-key="evento-3-efecto"]')).toHaveValue('acercar');
    // Sin subir aún: no hay vista previa.
    const preview = timeline.locator('[data-key="evento-3-vista"]');
    await expect(preview).not.toBeVisible();
    await timeline
      .getByLabel('Subir la ilustración del segundo 0')
      .setInputFiles({ name: 'Llegada.png', mimeType: 'image/png', buffer: solidPng() });
    // Se guarda en JPEG con el nombre del evento, y sale en el formulario y en el bloque.
    await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute('src', /^blob:/);
    await expect(preview).toHaveJSProperty('naturalWidth', 64);
    await expect(block).toHaveAttribute('style', /url\("blob:/);
    await expect(page.getByRole('status').first()).toHaveText('El mapa está bien.');

    // En la partida: encima del mapa, con el archivo guardado en el navegador.
    await timeline.getByRole('button', { name: '▶ Ver en la partida' }).click();
    await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    await expect(page.locator('#game')).toHaveAttribute('data-cinematic', 'cinematica-1');
    const image = page.locator('.cinematic-images img');
    await expect(image).toHaveCount(1, { timeout: 8000 });
    await expect(image).toHaveAttribute('data-image', 'mapa-nuevo-cinematica-1-imagen-01');
    await expect(image).toHaveAttribute('src', /^blob:/);
    await expect(image).not.toHaveClass(/cinematic-image-missing/);
    await expect(image).toHaveJSProperty('naturalWidth', 64);
  });
});
