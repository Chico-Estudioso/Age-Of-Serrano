import { expect, test } from '@playwright/test';

test.describe('editor de niveles', () => {
  test('en el iPad (táctil) no sale: es solo para escritorio', async ({ page }) => {
    test.skip(!test.info().project.use.hasTouch, 'solo en el perfil táctil');
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editor de niveles' })).toBeHidden();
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
    await page.getByRole('button', { name: 'Mapa nuevo' }).click();
    const dialog = page.getByRole('dialog', { name: 'Mapa nuevo' });
    await dialog.getByLabel('Nombre').fill('Desierto');
    await dialog.getByLabel('Ancho').selectOption('32');
    await dialog.getByLabel('Alto').selectOption('32');
    await dialog.getByLabel('Terreno').selectOption({ label: 'Arena' });
    await dialog.getByLabel('Altura').fill('3');
    await dialog.getByRole('button', { name: 'Crear' }).click();
    await expect(dialog).toBeHidden();
    await expect(editor).toHaveAttribute('data-size', '32x32');
    await expect(editor).toHaveAttribute('data-terrain', 'a:1024');
    await expect(editor).toHaveAttribute('data-max-height', '3');
    await expect(page.locator('.editor-bar').getByLabel('Nombre')).toHaveValue('Desierto');

    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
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
    await page.getByLabel('Objeto').selectOption({ label: 'Centro urbano' });
    await expect(page.getByLabel('Dueño')).toHaveValue('1');
    await page.mouse.click(cx, cy);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:1,recursos:0');

    // Otro encima no se puede: lo dice y no lo pone.
    await page.mouse.move(cx + 10, cy + 5);
    await expect(page.locator('.editor-hint')).toContainText('No se puede poner ahí');
    await page.mouse.click(cx + 10, cy + 5);
    await expect(editor).toHaveAttribute('data-objects', 'unidades:0,edificios:1,recursos:0');

    // Un aldeano al lado y una fila de árboles arrastrando.
    await page.getByLabel('Objeto').selectOption({ label: 'Aldeano' });
    await page.mouse.click(cx + 250, cy);
    await page.getByLabel('Objeto').selectOption({ label: 'Árbol' });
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
    await page.getByLabel('Objeto').selectOption({ label: 'Centro urbano' });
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
});
