import { expect, type Page, test } from '@playwright/test';

/** Abre una copia de un mapa del juego y la guarda como mapa propio. */
async function saveGameMap(page: Page, name: string) {
  await page.locator('.editor-menu summary').click();
  await page.getByRole('button', { name: 'Abrir…' }).click();
  const open = page.getByRole('dialog', { name: 'Abrir mapa' });
  await open
    .getByRole('list', { name: 'Mapas del juego' })
    .getByRole('button', { name: `Abrir ${name}` })
    .click();
  await expect(page.locator('.editor-bar').getByLabel('Nombre')).toHaveValue(name);
  await page.keyboard.press('Control+s');
  await expect(page.locator('.editor-saved')).toHaveText('Guardado');
}

async function openCampaigns(page: Page) {
  await page.locator('.editor-menu summary').click();
  await page.getByRole('button', { name: 'Campañas…' }).click();
  return page.getByRole('dialog', { name: 'Campañas' });
}

test.describe('campañas en el editor', () => {
  test('se hace una campaña con mapas guardados, se ordena, se juega y se lleva a otro navegador', async ({
    page,
    browser,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    await expect(page.locator('#editor')).toHaveAttribute('data-terrain', 'h:2304');
    await saveGameMap(page, 'Misión de ejemplo');
    await saveGameMap(page, 'Prueba');

    const dialog = await openCampaigns(page);
    await expect(dialog).toContainText('No hay ninguna campaña.');
    await dialog.getByRole('button', { name: 'Nueva campaña' }).click();
    await dialog.getByLabel('Nombre').fill('Mi campaña');
    await dialog.getByLabel('Nombre').press('Tab');
    await expect(dialog.getByLabel('Campaña', { exact: true })).toHaveValue(/.+/);
    await expect(dialog.getByRole('option', { name: 'Mi campaña' })).toBeAttached();
    for (const map of ['Misión de ejemplo', 'Prueba']) {
      await dialog.getByLabel('Mapa guardado').selectOption({ label: map });
      await dialog.getByRole('button', { name: '+ Añadir el guardado' }).click();
    }
    const missions = dialog
      .getByRole('list', { name: 'Misiones de la campaña' })
      .getByRole('listitem');
    await expect(missions).toHaveCount(2);
    await dialog.getByRole('button', { name: 'Subir: Prueba' }).click();
    await expect(missions.first()).toContainText('Prueba');
    await expect(missions.last()).toContainText('Misión de ejemplo');

    // El paquete: la campaña con sus dos mapas.
    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Exportar paquete (ZIP)' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('mi-campana.zip');
    const zip = Buffer.concat(await (await file.createReadStream()).toArray());
    await expect(dialog.getByRole('status')).toHaveText('Paquete descargado.');

    // Jugarla: la primera misión en la partida, y de vuelta al editor.
    await dialog.getByRole('button', { name: '▶ Jugar la campaña' }).click();
    await page.getByRole('button', { name: 'Toca para empezar la misión 1' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'prueba');
    await page.getByRole('button', { name: 'Menú' }).click();
    await page.getByRole('button', { name: 'Volver al editor' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
    await expect(page.locator('.editor-bar').getByLabel('Nombre')).toHaveValue('Prueba');
    const again = await openCampaigns(page);
    await expect(
      again.getByRole('list', { name: 'Misiones de la campaña' }).getByRole('listitem'),
    ).toHaveCount(2);

    // En otro navegador, sin nada guardado: se importa con sus misiones en orden.
    const other = await browser.newContext({ viewport: page.viewportSize()! });
    const fresh = await other.newPage();
    await fresh.goto('/?editor');
    await expect(fresh.locator('#editor')).toHaveAttribute('data-terrain', 'h:2304');
    const imported = await openCampaigns(fresh);
    await imported.getByLabel('Paquete de campaña').setInputFiles({
      name: 'mi-campana.zip',
      mimeType: 'application/zip',
      buffer: zip,
    });
    await expect(imported.getByRole('status')).toHaveText(
      'Campaña importada: Mi campaña (2 misiones).',
    );
    const freshMissions = imported
      .getByRole('list', { name: 'Misiones de la campaña' })
      .getByRole('listitem');
    await expect(freshMissions.first()).toContainText('Prueba');
    await expect(freshMissions.last()).toContainText('Misión de ejemplo');
    await other.close();
  });

  test('se añaden la misión abierta y una nueva, y cada una se abre para cambiarla', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    await expect(page.locator('#editor')).toHaveAttribute('data-terrain', 'h:2304');
    const dialog = await openCampaigns(page);
    // Sin campañas, la guía de cómo se hace está abierta.
    await expect(dialog.getByText('¿Cómo se hace una campaña?')).toBeVisible();
    await expect(dialog.getByText('Cada misión es un mapa del editor')).toBeVisible();
    await dialog.getByRole('button', { name: 'Nueva campaña' }).click();
    await expect(dialog).toContainText('Aún no tiene misiones');

    // Una misión nueva: se guarda, se añade y se abre con su texto y sus objetivos a la vista.
    await dialog.getByRole('button', { name: '+ Misión nueva' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('.editor-bar').getByLabel('Nombre')).toHaveValue('Misión 1');
    await expect(page.locator('.editor-saved')).toHaveText('Guardado');
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await expect(panel.getByRole('button', { name: 'Añadir objetivo' })).toBeVisible();

    // La abierta (un mapa del juego): se guarda al añadirla.
    await page.locator('.editor-menu summary').click();
    await page.getByRole('button', { name: 'Abrir…' }).click();
    await page
      .getByRole('dialog', { name: 'Abrir mapa' })
      .getByRole('list', { name: 'Mapas del juego' })
      .getByRole('button', { name: 'Abrir Misión de ejemplo' })
      .click();
    const again = await openCampaigns(page);
    await again.getByRole('button', { name: '+ Añadir la abierta: Misión de ejemplo' }).click();
    await expect(again.getByRole('status')).toHaveText('Añadida: Misión de ejemplo (misión 2).');
    await expect(page.locator('.editor-saved')).toHaveText('Guardado');
    const missions = again
      .getByRole('list', { name: 'Misiones de la campaña' })
      .getByRole('listitem');
    await expect(missions).toHaveCount(2);
    await expect(missions.first()).toContainText('sin objetivos');
    await expect(missions.last()).toContainText('32 x 32 · 4 objetivos');
    await expect(missions.last()).toContainText('Una misión corta para probar el formato');

    // "Editar" abre esa misión en el editor.
    await again.getByRole('button', { name: 'Editar: Misión 1' }).click();
    await expect(again).toBeHidden();
    await expect(page.locator('.editor-bar').getByLabel('Nombre')).toHaveValue('Misión 1');
  });

  test('con un mapa que el juego no acepta, dice qué arreglar antes de jugarla', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    await expect(page.locator('#editor')).toHaveAttribute('data-terrain', 'h:2304');
    // Un mapa con una derrota y sin ningún objetivo: así el juego no lo acepta como misión.
    await page.locator('.editor-bar').getByLabel('Nombre').fill('Vacío');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Jugadores y misión' }).click();
    const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
    await panel.locator('summary', { hasText: 'Derrota' }).click();
    await panel.getByRole('button', { name: 'Añadir derrota' }).click();
    await page.keyboard.press('Control+s');
    await expect(page.locator('.editor-saved')).toHaveText('Guardado');
    const dialog = await openCampaigns(page);
    await dialog.getByRole('button', { name: 'Nueva campaña' }).click();
    await dialog.getByLabel('Mapa guardado').selectOption({ label: 'Vacío' });
    await dialog.getByRole('button', { name: '+ Añadir el guardado' }).click();
    await dialog.getByRole('button', { name: '▶ Jugar la campaña' }).click();
    await expect(dialog.getByRole('status')).toContainText('Antes hay que arreglar:');
    await expect(dialog.getByRole('status')).toContainText('Misión 1 (vacio)');
    await expect(dialog.getByRole('status')).toContainText('ningún objetivo');
    await expect(dialog).toBeVisible();
  });
});
