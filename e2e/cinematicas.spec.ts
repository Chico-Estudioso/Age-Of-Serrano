import { expect, test } from '@playwright/test';

test.describe('cinemáticas', () => {
  test('una cinemática al empezar: para la partida, se ve con su subtítulo y un toque la salta', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'se prepara en el editor, de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    await page.keyboard.press('p');
    await page.getByLabel('Objeto').selectOption({ label: 'Centro urbano' });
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
          { type: 'move', at: 0, duration: 20, actor: 'heroe', x: 28.5, y: 28.5 },
          { type: 'line', at: 0, duration: 20, character: 'narrador', text: 'Llega el héroe.' },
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

    await cinematic.click();
    await expect(cinematic).toBeHidden();
    await expect(game).toHaveAttribute('data-cinematic', '');
    await expect(game).toHaveAttribute('data-cinematics', '1');
    await expect(page.locator('.hud')).toBeVisible();
  });
});
