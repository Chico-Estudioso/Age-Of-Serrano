import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';
import { pickObject } from './helpers';
import { readZip } from '../src/editor/zip';

/** Un WAV estéreo a 44 100 Hz: medio segundo de silencio, otro de pitido y otro de silencio. */
function stereoWav(): Buffer {
  const rate = 44_100;
  const frames = rate * 1.5;
  const wav = Buffer.alloc(44 + frames * 4);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + frames * 4, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(frames * 4, 40);
  for (let k = rate / 2; k < rate; k++) {
    const s = Math.round(8000 * Math.sin((2 * Math.PI * 440 * k) / rate));
    wav.writeInt16LE(s, 44 + k * 4);
    wav.writeInt16LE(s, 46 + k * 4);
  }
  return wav;
}

test.describe('editor de niveles', () => {
  test('en el iPad (táctil) no sale: es solo para escritorio', async ({ page }) => {
    test.skip(!test.info().project.use.hasTouch, 'solo en el perfil táctil');
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editor de niveles' })).toBeHidden();
  });

  test('una voz en otro formato se guarda convertida, para que suene también en el iPad', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    await expect(page.locator('#editor')).toHaveAttribute('data-terrain', 'h:2304');
    await page.locator('.editor-bar').getByLabel('Nombre').fill('Otra voz');
    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Diálogos' }).click();
    await panel.getByRole('button', { name: 'Añadir diálogo' }).click();
    await panel
      .getByLabel('Subir la voz de la línea 1 del diálogo 1')
      .setInputFiles({ name: 'grabacion.wav', mimeType: 'audio/wav', buffer: stereoWav() });
    await expect(panel.getByLabel('Audio de la línea 1 del diálogo 1')).toHaveValue(
      'otra-voz-dialogo-1-01',
    );

    await page.locator('.editor-menu summary').click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar paquete (ZIP)' }).click();
    const file = await download;
    const zip = Buffer.concat(await (await file.createReadStream()).toArray());
    const voice = (await readZip(new Uint8Array(zip))).find(
      (e) => e.name === 'voces/otra-voz-dialogo-1-01.wav',
    );
    expect(voice).toBeDefined();
    const view = new DataView(voice!.data.buffer, voice!.data.byteOffset);
    // Mono a 22 050 Hz, sin el silencio de los extremos: el pitido y una décima a cada lado.
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(22_050);
    const seconds = view.getUint32(40, true) / 2 / 22_050;
    expect(seconds).toBeGreaterThan(0.6);
    expect(seconds).toBeLessThan(0.8);
  });

  test('agranda el mapa por los lados elegidos y se deshace', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-size', '48x48');
    await page.getByRole('button', { name: 'Tamaño: 48 x 48. Cambiar tamaño' }).click();
    const dialog = page.getByRole('dialog', { name: 'Cambiar tamaño' });
    await expect(dialog.getByRole('status')).toHaveText('Ahora mide 48 x 48 casillas.');
    const accept = dialog.getByRole('button', { name: 'Cambiar tamaño', exact: true });
    await expect(accept).toBeDisabled();
    await dialog.getByLabel('Arriba a la izquierda').fill('8');
    await dialog.getByLabel('Abajo a la derecha').fill('16');
    await dialog.getByLabel('Lo nuevo, de').selectOption({ label: 'Agua profunda' });
    await expect(dialog.getByRole('status')).toHaveText('Pasará de 48 x 48 a 72 x 48 casillas.');
    // Más de 256 no se puede.
    await dialog.getByLabel('Abajo a la izquierda').fill('300');
    await expect(dialog.getByRole('status')).toContainText('tiene que ser de 8 a 256');
    await expect(accept).toBeDisabled();
    await dialog.getByLabel('Abajo a la izquierda').fill('0');
    await accept.click();
    await expect(dialog).toBeHidden();
    await expect(editor).toHaveAttribute('data-size', '72x48');
    await expect(editor).toHaveAttribute('data-terrain', 'p:1152,h:2304');
    await expect(
      page.getByRole('button', { name: 'Tamaño: 72 x 48. Cambiar tamaño' }),
    ).toBeVisible();
    // Se deshace y se rehace como todo.
    await page.keyboard.press('Control+z');
    await expect(editor).toHaveAttribute('data-size', '48x48');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await page.keyboard.press('Control+y');
    await expect(editor).toHaveAttribute('data-size', '72x48');
  });

  test('pinta terreno y agua, sube alturas y hace un mapa nuevo', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/');
    await page.getByRole('button', { name: 'Editor de niveles' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-size', '48x48');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await expect(page.getByRole('status')).toHaveText('El mapa está bien.');

    // Agua profunda con su tecla y un clic en el centro: el pincel de 3 x 3.
    const vp = page.viewportSize()!;
    await page.keyboard.press('6');
    await expect(page.getByRole('radio', { name: 'Agua profunda (6)' })).toBeChecked();
    await page.mouse.click(vp.width / 2, vp.height / 2);
    await expect(editor).toHaveAttribute('data-terrain', 'h:2295,p:9');

    // Subir: cada clic, un nivel.
    await page.getByRole('radio', { name: 'Subir (S)' }).check();
    await page.mouse.click(vp.width / 2 + 200, vp.height / 2);
    await expect(editor).toHaveAttribute('data-max-height', '2');
    await page.keyboard.press(']');
    await expect(page.getByRole('radio', { name: '5 x 5' })).toBeChecked();

    // Mapa nuevo de arena, 32 x 32, a altura 3.
    await page.locator('.editor-menu summary').click();
    await page.getByRole('button', { name: 'Mapa nuevo' }).click();
    const dialog = page.getByRole('dialog', { name: 'Mapa nuevo' });
    await dialog.getByLabel('Nombre').fill('Desierto');
    await dialog.getByLabel('Ancho').selectOption('32');
    await dialog.getByLabel('Alto').selectOption('32');
    await dialog.getByLabel('Terreno').selectOption({ label: 'Arena' });
    await dialog.getByLabel('Altura').fill('3');
    // Hay cambios sin guardar: pregunta antes de tirarlos.
    const asked = page.waitForEvent('dialog');
    const create = dialog.getByRole('button', { name: 'Crear' }).click();
    const confirm = await asked;
    expect(confirm.message()).toContain('cambios sin guardar');
    await confirm.accept();
    await create;
    await expect(dialog).toBeHidden();
    await expect(editor).toHaveAttribute('data-size', '32x32');
    await expect(editor).toHaveAttribute('data-terrain', 'a:1024');
    await expect(editor).toHaveAttribute('data-max-height', '3');
    await expect(page.locator('.editor-bar').getByLabel('Nombre')).toHaveValue('Desierto');

    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
  });

  test('el agua profunda, el agua hirviendo y la lava se ven de su color, no en negro', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    // El color medio de un trozo del centro de la pantalla.
    const middle = async () => {
      const clip = { x: vp.width / 2 - 60, y: vp.height / 2 - 40, width: 120, height: 80 };
      const { data } = PNG.sync.read(await page.screenshot({ clip }));
      const sum = [0, 0, 0];
      for (let k = 0; k < data.length; k += 4) for (const c of [0, 1, 2]) sum[c]! += data[k + c]!;
      return sum.map((v) => v / (data.length / 4)) as [number, number, number];
    };
    for (const [name, char, strongest] of [
      ['Agua profunda', 'p', 2],
      ['Agua hirviendo', 'v', 1],
      ['Lava', 'l', 0],
    ] as const) {
      await page.locator('.editor-menu summary').click();
      await page.getByRole('button', { name: 'Mapa nuevo' }).click();
      const dialog = page.getByRole('dialog', { name: 'Mapa nuevo' });
      await dialog.getByLabel('Ancho').selectOption('32');
      await dialog.getByLabel('Alto').selectOption('32');
      await dialog.getByLabel('Terreno').selectOption({ label: name });
      await dialog.getByRole('button', { name: 'Crear' }).click();
      await expect(editor).toHaveAttribute('data-terrain', `${char}:1024`);
      const color = await middle();
      expect(Math.max(...color), `${name}: ${color.join(', ')}`).toBeGreaterThan(80);
      expect(color.indexOf(Math.max(...color)), `${name}: ${color.join(', ')}`).toBe(strongest);
    }
  });

  test('pone, mueve y borra unidades, edificios y recursos', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:0,recursos:0');

    // Escribir el nombre no cambia de herramienta: las letras van al nombre.
    const name = page.locator('.editor-bar').getByLabel('Nombre');
    await name.fill('');
    await name.pressSequentially('Sabana 2');
    await expect(name).toHaveValue('Sabana 2');
    await name.press('Enter');
    await expect(page.getByRole('radio', { name: 'Hierba (1)' })).toBeChecked();
    const vp = page.viewportSize()!;
    const cx = vp.width / 2;
    const cy = vp.height / 2;

    // Un centro urbano en el medio, del primer jugador.
    await page.keyboard.press('p');
    await expect(page.getByRole('radio', { name: 'Poner (P)' })).toBeChecked();
    await pickObject(page, 'Centro urbano');
    await expect(page.getByLabel('Dueño')).toHaveValue('1');
    await page.mouse.click(cx, cy);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:1,recursos:0');

    // Otro encima no se puede: lo dice y no lo pone.
    await page.mouse.move(cx + 10, cy + 5);
    await expect(page.locator('.editor-hint')).toContainText('No se puede poner ahí');
    await page.mouse.click(cx + 10, cy + 5);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:1,recursos:0');

    // Un aldeano al lado y una fila de árboles arrastrando.
    await pickObject(page, 'Aldeano');
    await page.mouse.click(cx + 250, cy);
    await pickObject(page, 'Árbol');
    await expect(page.getByLabel('Dueño')).toBeDisabled();
    await page.mouse.move(cx - 300, cy - 200);
    await page.mouse.down();
    await page.mouse.move(cx - 100, cy - 200, { steps: 8 });
    await page.mouse.up();
    await expect(editor).toHaveAttribute('data-objects', /^unidades:1,edificios:1,recursos:[3-9]$/);
    await expect(page.getByRole('status')).toHaveText('El mapa está bien.');

    // Mover el aldeano y luego borrarlo.
    await page.keyboard.press('m');
    await page.mouse.move(cx + 250, cy - 20);
    await page.mouse.down();
    await page.mouse.move(cx + 300, cy + 100, { steps: 5 });
    await page.mouse.up();
    await page.keyboard.press('x');
    await page.mouse.click(cx + 300, cy + 80);
    await expect(editor).toHaveAttribute('data-objects', /^unidades:0,edificios:1,recursos:/);
  });

  test('jugadores, regiones y objetivos de una misión', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute(
      'data-mission',
      'jugadores:2,regiones:0,objetivos:0,derrota:0',
    );
    const vp = page.viewportSize()!;
    const cx = vp.width / 2;
    const cy = vp.height / 2;

    // Un centro urbano para cada uno.
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(cx - 200, cy);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(cx + 200, cy);

    const missionButton = page.getByRole('button', { name: 'Jugadores y misión' });
    await missionButton.click();
    await expect(missionButton).toHaveAttribute('aria-pressed', 'true');
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await expect(panel).toBeVisible();

    // Una región arrastrando: se le pone nombre en el panel nada más dibujarla.
    await page.keyboard.press('r');
    await page.mouse.move(cx - 40, cy - 150);
    await page.mouse.down();
    await page.mouse.move(cx + 40, cy - 100, { steps: 4 });
    await page.mouse.up();
    const regionName = panel.getByLabel('Nombre de la región zona-1');
    await expect(regionName).toBeFocused();
    await page.keyboard.type('El vado');
    await page.keyboard.press('Enter');

    // Objetivos: el texto sale solo y sigue a los nombres.
    await panel.getByLabel('Tipo de objetivo').selectOption({ label: 'Llegar a una región' });
    await panel.getByRole('button', { name: 'Añadir objetivo' }).click();
    await expect(panel.getByLabel('Texto del objetivo 1')).toHaveValue('Llega a El vado');
    await panel.getByLabel('Tipo de objetivo').selectOption({ label: 'Derrotar a un jugador' });
    await panel.getByRole('button', { name: 'Añadir objetivo' }).click();
    await panel.getByLabel('Nombre del jugador 2').fill('Los lobos');
    await expect(panel.getByLabel('Texto del objetivo 2')).toHaveValue('Derrota a Los lobos');

    // Un jugador más, y quitarlo (no tiene nada).
    await panel.getByRole('button', { name: 'Añadir jugador' }).click();
    await expect(editor).toHaveAttribute(
      'data-mission',
      'jugadores:3,regiones:1,objetivos:2,derrota:0',
    );
    await panel.locator('[data-key="jugador-3-quitar"]').click();
    await expect(editor).toHaveAttribute(
      'data-mission',
      'jugadores:2,regiones:1,objetivos:2,derrota:0',
    );
    await expect(page.getByRole('status')).toHaveText('El mapa está bien.');
  });

  test('bandos y tropas de inicio: un aliado de la IA con cinco soldados de una vez', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await expect(panel.getByText('Bando 1 (el tuyo)')).toBeVisible();
    await expect(panel.getByText('Lo llevas tú (juega la misión)')).toBeVisible();

    // Un aliado en tu bando, llevado por la IA en normal.
    await panel.getByRole('button', { name: '+ Jugador en el bando 1' }).click();
    await expect(panel.getByLabel('Bando del jugador 3')).toHaveValue('1');
    await panel.locator('[data-key="jugador-3-ia"]').selectOption({ label: 'IA normal' });

    // Empieza en la Etapa Serrana (con la Nueva Era ya pasada).
    const age = panel.getByLabel('Edad en la que empieza el jugador 3');
    await expect(age).toHaveValue('pasado-profundo');
    await age.selectOption({ label: 'Etapa Serrana' });
    await expect(age).toHaveValue('etapa-serrana');

    // Sus tropas: cinco soldados de un clic, en formación.
    await panel.locator('[data-key="jugador-3-poner"]').click();
    await expect(page.getByRole('radio', { name: 'Poner (P)' })).toBeChecked();
    await expect(page.getByLabel('Dueño')).toHaveValue('3');
    await pickObject(page, 'Soldado');
    await page.getByLabel('Cuántas').fill('5');
    await page.getByLabel('Cuántas').press('Tab');
    const vp = page.viewportSize()!;
    await page.mouse.click(vp.width / 2, vp.height / 2);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:5,edificios:0,recursos:0');
    const forces = panel.getByRole('list', { name: 'Con qué empieza Jugador 3' });
    await expect(forces.getByRole('button', { name: 'Ver: Soldado × 5' })).toBeVisible();

    // Quitar todas las de un tipo, y se deshace.
    await forces.getByRole('button', { name: 'Quitar todas: Soldado' }).click();
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:0,recursos:0');
    await page.keyboard.press('Control+z');
    await expect(editor).toHaveAttribute('data-objects', 'unidades:5,edificios:0,recursos:0');
  });

  test('plantilla de misión: defensa por oleadas, con sus regiones, objetivo y triggers', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.getByText('Plantilla de misión', { exact: true }).click();
    await panel.getByLabel('Plantilla de misión').selectOption({ label: 'Defensa por oleadas' });
    await expect(panel.getByText('Aguanta 15 minutos', { exact: false })).toBeVisible();
    await panel.getByRole('button', { name: 'Poner la plantilla' }).click();
    await expect(editor).toHaveAttribute(
      'data-mission',
      'jugadores:2,regiones:2,objetivos:1,derrota:0',
    );
    await expect(panel.getByText('Puesta: Defensa por oleadas', { exact: false })).toBeVisible();
    await expect(panel.getByText('Triggers (2)')).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('El mapa está bien.');
    // Se deshace de una vez.
    await page.keyboard.press('Control+z');
    await expect(editor).toHaveAttribute(
      'data-mission',
      'jugadores:2,regiones:0,objetivos:0,derrota:0',
    );
  });

  test('deshacer y rehacer, guardar y abrir, exportar e importar', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    const cx = vp.width / 2;
    const cy = vp.height / 2;
    const undo = page.getByRole('button', { name: 'Deshacer' });
    const redo = page.getByRole('button', { name: 'Rehacer' });
    await expect(undo).toBeDisabled();

    // Un trazo de agua es un paso; se deshace con el botón y se rehace con Ctrl+Y.
    await page.keyboard.press('6');
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 150, cy, { steps: 6 });
    await page.mouse.up();
    const painted = await editor.getAttribute('data-terrain');
    expect(painted).not.toBe('h:2304');
    await undo.click();
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await expect(redo).toBeEnabled();
    await page.keyboard.press('Control+y');
    await expect(editor).toHaveAttribute('data-terrain', painted!);

    // Un árbol, y Ctrl+Z lo quita.
    await page.keyboard.press('p');
    await pickObject(page, 'Árbol');
    await page.mouse.click(cx - 200, cy - 100);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:0,recursos:1');
    await page.keyboard.press('Control+z');
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:0,recursos:0');
    await page.keyboard.press('Control+y');

    // Guardar con nombre y volver a abrirlo después de recargar.
    const name = page.locator('.editor-bar').getByLabel('Nombre');
    await name.fill('Charca');
    await expect(page.locator('.editor-saved')).toHaveText('Sin guardar');
    await page.keyboard.press('Control+s');
    await expect(page.locator('.editor-saved')).toHaveText('Guardado');
    await page.reload();
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await page.locator('.editor-menu summary').click();
    await page.getByRole('button', { name: 'Abrir…' }).click();
    const open = page.getByRole('dialog', { name: 'Abrir mapa' });
    await open.getByRole('button', { name: 'Abrir Charca' }).click();
    await expect(open).toBeHidden();
    await expect(editor).toHaveAttribute('data-terrain', painted!);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:0,recursos:1');
    await expect(name).toHaveValue('Charca');

    // Exportar descarga el mapa en JSON.
    await page.locator('.editor-menu summary').click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar JSON' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('charca.json');
    const exported = JSON.parse(
      await (
        await file.createReadStream()
      )
        .toArray()
        .then((c) => Buffer.concat(c).toString('utf8')),
    );
    expect(exported).toMatchObject({ format: 'age-of-serrano/mapa', name: 'Charca' });

    // Importar uno de 32 x 32.
    exported.name = 'Importado';
    exported.width = 32;
    exported.height = 32;
    exported.terrain = Array.from({ length: 32 }, () => 'a'.repeat(32));
    exported.heights = Array.from({ length: 33 }, () => '2'.repeat(33));
    exported.nodes = [];
    await page.locator('.editor-menu input[type="file"]').setInputFiles({
      name: 'importado.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(exported)),
    });
    await expect(editor).toHaveAttribute('data-size', '32x32');
    await expect(editor).toHaveAttribute('data-terrain', 'a:1024');
    await expect(name).toHaveValue('Importado');
    await expect(undo).toBeDisabled();
  });

  test('probar el mapa: una partida en él y de vuelta al editor como estaba', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    const vp = page.viewportSize()!;
    const cx = vp.width / 2;
    const cy = vp.height / 2;

    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');

    // Un poco de agua y un centro urbano para cada jugador, sin guardar.
    await page.keyboard.press('6');
    await page.mouse.click(cx + 200, cy);
    await expect(editor).toHaveAttribute('data-terrain', /p:9/);
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(cx - 200, cy);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(cx, cy - 150);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:2,recursos:0');
    await expect(page.getByRole('status')).toHaveText('El mapa está bien.');

    await page.getByRole('button', { name: 'Probar el mapa' }).click();
    const start = page.getByRole('button', { name: 'Toca para probar el mapa' });
    await expect(start).toBeVisible();
    await start.click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'prueba-editor');

    // Desde la pausa se vuelve al editor con el mapa tal cual, sin guardar.
    await page.getByRole('button', { name: 'Menú' }).click();
    await page.getByRole('button', { name: 'Volver al editor' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:2,recursos:0');
    await expect(editor).toHaveAttribute('data-terrain', /p:9/);
    await expect(page.locator('.editor-saved')).toHaveText('Sin guardar');

    // Con un problema no se puede probar: dice qué hay que arreglar.
    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Derrota' }).click();
    await panel.getByRole('button', { name: 'Añadir derrota' }).click();
    const asked = page.waitForEvent('dialog');
    const clicked = page.getByRole('button', { name: 'Probar el mapa' }).click();
    const alert = await asked;
    expect(alert.message()).toContain('Para probarlo, antes hay que arreglar');
    expect(alert.message()).toContain('ningún objetivo');
    await alert.dismiss();
    await clicked;
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
  });

  test('las mascotas: de la naturaleza, se ponen en el editor y el mapa se puede probar', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    const vp = page.viewportSize()!;
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(vp.width / 2 - 200, vp.height / 2);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(vp.width / 2, vp.height / 2 - 150);
    // Gansito y Nero, sin dueño: pasearán solos.
    await pickObject(page, 'Gansito');
    await page.getByLabel('Dueño').selectOption('0');
    await page.mouse.click(vp.width / 2 + 80, vp.height / 2 + 80);
    await pickObject(page, 'Nero');
    await page.getByLabel('Dueño').selectOption('0');
    await page.mouse.click(vp.width / 2 + 160, vp.height / 2 + 80);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:2,edificios:2,recursos:0');
    await expect(page.getByRole('status')).toHaveText('El mapa está bien.');

    await page.getByRole('button', { name: 'Probar el mapa' }).click();
    await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
  });

  test('un trigger con un mensaje: se escribe en el panel y salta al probar el mapa', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    const cx = vp.width / 2;
    const cy = vp.height / 2;
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(cx - 200, cy);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(cx + 100, cy - 150);

    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Triggers' }).click();
    await panel.getByRole('button', { name: 'Añadir trigger' }).click();
    await panel.getByLabel('Añadir acción').selectOption({ label: 'Mensaje' });
    await panel.getByRole('button', { name: 'Añadir acción' }).click();
    await panel.getByLabel('Mensaje de la acción 1 del trigger 1').fill('¡Bienvenidos al valle!');
    await expect(panel.locator('.editor-summary')).toHaveText(
      'Cuando empiece la partida: avisa "¡Bienvenidos al valle!".',
    );
    await expect(editor).toHaveAttribute('data-triggers', 'triggers:1,variables:0');
    await expect(page.getByRole('status').first()).toHaveText('El mapa está bien.');

    await page.getByRole('button', { name: 'Probar el mapa' }).click();
    await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(page.getByText('¡Bienvenidos al valle!')).toBeVisible();
  });

  test('un diálogo con un personaje del mapa: se escribe en el panel y sale al probar el mapa', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    const cx = vp.width / 2;
    const cy = vp.height / 2;
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(cx - 200, cy);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(cx + 100, cy - 150);

    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Personajes' }).click();
    await panel.getByLabel('Nombre del personaje nuevo').fill('Vigía');
    await panel.getByRole('button', { name: 'Añadir personaje' }).click();
    await panel.getByLabel('Retrato').selectOption({ label: 'Como aldeano' });
    await expect(editor).toHaveAttribute('data-dialogs', 'personajes:1,dialogos:0');

    await panel.locator('summary', { hasText: 'Diálogos' }).click();
    await panel.getByRole('button', { name: 'Añadir diálogo' }).click();
    await panel.getByLabel('Quién dice la línea 1 del diálogo 1').selectOption('vigia');
    await panel.getByLabel('Texto de la línea 1 del diálogo 1').fill('¡Humo en el norte!');
    await panel.getByLabel('Nombre del personaje vigia').fill('Vigía Tomás');
    // El nombre nuevo sale en la lista de quién habla sin rehacer el panel.
    await expect(
      panel.getByLabel('Quién dice la línea 1 del diálogo 1').locator('option:checked'),
    ).toHaveText('Vigía Tomás');

    await panel.locator('summary', { hasText: 'Triggers' }).click();
    await panel.getByRole('button', { name: 'Añadir trigger' }).click();
    await panel.getByLabel('Añadir acción').selectOption({ label: 'Diálogo' });
    await panel.getByRole('button', { name: 'Añadir acción' }).click();
    await expect(editor).toHaveAttribute('data-dialogs', 'personajes:1,dialogos:1');
    await expect(page.getByRole('status').first()).toHaveText('El mapa está bien.');

    await page.getByRole('button', { name: 'Probar el mapa' }).click();
    await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    const dialog = page.getByRole('log', { name: 'Diálogo' });
    await expect(dialog).toContainText('Vigía Tomás');
    await expect(dialog).toContainText('¡Humo en el norte!');
  });
});

test.describe('paquete de misión', () => {
  test('sube una voz y un retrato, exporta el paquete y en otro navegador sale con ellos', async ({
    page,
    browser,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    // Larga: el editor en dos navegadores (cada uno carga todos los dibujos) y la partida; en CI
    // pasa de 30 s.
    test.slow();
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    await page.keyboard.press('p');
    await pickObject(page, 'Centro urbano');
    await page.mouse.click(vp.width / 2 - 200, vp.height / 2);
    await page.getByLabel('Dueño').selectOption('2');
    await page.mouse.click(vp.width / 2 + 100, vp.height / 2 - 150);
    await page.locator('.editor-bar').getByLabel('Nombre').fill('Con voces');

    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Personajes' }).click();
    await panel.getByLabel('Nombre del personaje nuevo').fill('Abuela');
    await panel.getByRole('button', { name: 'Añadir personaje' }).click();
    await panel.getByLabel('Retrato').selectOption({ label: 'Imagen de pixel art' });
    await panel.getByLabel('Subir el retrato de Abuela').setInputFiles('e2e/fixtures/retrato.png');

    await panel.locator('summary', { hasText: 'Diálogos' }).click();
    await panel.getByRole('button', { name: 'Añadir diálogo' }).click();
    await panel.getByLabel('Quién dice la línea 1 del diálogo 1').selectOption('abuela');
    await panel.getByLabel('Texto de la línea 1 del diálogo 1').fill('¡A comer!');
    await panel
      .getByLabel('Subir la voz de la línea 1 del diálogo 1')
      .setInputFiles('e2e/fixtures/voz.m4a');
    // Sin nombre de voz, se queda con el sugerido.
    await expect(panel.getByLabel('Audio de la línea 1 del diálogo 1')).toHaveValue(
      'con-voces-dialogo-1-01',
    );
    await panel.locator('summary', { hasText: 'Triggers' }).click();
    await panel.getByRole('button', { name: 'Añadir trigger' }).click();
    await panel.getByLabel('Añadir acción').selectOption({ label: 'Diálogo' });
    await panel.getByRole('button', { name: 'Añadir acción' }).click();
    await expect(page.getByRole('status').first()).toHaveText('El mapa está bien.');

    await page.locator('.editor-menu summary').click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar paquete (ZIP)' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('con-voces.zip');
    // Como búfer: con la ruta, Chromium no lee archivos de carpetas con tildes (test-results/…misión…).
    const zip = Buffer.concat(await (await file.createReadStream()).toArray());

    // En un navegador sin nada guardado, se importa y la misión sale con su voz y su retrato.
    // (Cerrar el editor de antes: dos partidas con WebGL por software a la vez van lentas.)
    await page.close();
    const other = await browser.newContext({ viewport: vp });
    const fresh = await other.newPage();
    await fresh.goto('/?editor');
    const freshEditor = fresh.locator('#editor');
    await expect(freshEditor).toHaveAttribute('data-terrain', 'h:2304');
    await fresh
      .locator('.editor-menu input[type="file"]')
      .setInputFiles({ name: 'con-voces.zip', mimeType: 'application/zip', buffer: zip });
    await expect(freshEditor).toHaveAttribute('data-dialogs', 'personajes:1,dialogos:1');
    await expect(fresh.locator('.editor-bar').getByLabel('Nombre')).toHaveValue('Con voces');

    await fresh.getByRole('button', { name: 'Probar el mapa' }).click();
    await fresh.getByRole('button', { name: 'Toca para probar el mapa' }).click();
    // La primera carga en un navegador nuevo trae todo de cero: más margen.
    await expect(fresh.locator('body')).toHaveAttribute('data-scene', 'partida', {
      timeout: 15_000,
    });
    const dialog = fresh.getByRole('log', { name: 'Diálogo' });
    await expect(dialog).toContainText('¡A comer!');
    await expect(dialog).toHaveAttribute('data-audio', /^blob:/);
    await expect(dialog.locator('.dialog-portrait')).toHaveAttribute('src', /^blob:/);
    await other.close();
  });
});
