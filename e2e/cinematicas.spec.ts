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

  test('el editor de cinemáticas: línea de tiempo, arrastrar, elegir en el mapa y verla en la partida', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/?editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    const vp = page.viewportSize()!;
    await page.keyboard.press('p');
    await page.getByLabel('Objeto').selectOption({ label: 'Centro urbano' });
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
});
