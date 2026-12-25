import { expect, test } from '@playwright/test';
import { fingerDrag, screenOf, startGame, tapAt } from './helpers';

test.describe('HUD', () => {
  test('aparece al empezar con los recursos iniciales y la población ocupada y máxima', async ({
    page,
  }) => {
    await page.goto('/?mapa=prueba');
    await expect(page.locator('#hud')).toBeHidden();
    await startGame(page);
    const resources = page.getByRole('status', { name: 'Recursos' });
    await expect(resources).toBeVisible();
    await expect(resources.getByLabel('Oro: 100')).toBeVisible();
    await expect(resources.getByLabel('Madera: 200')).toBeVisible();
    await expect(resources.getByLabel('Comida: 200')).toBeVisible();
    await expect(resources.getByLabel('Población: 8 de 15')).toBeVisible();
  });

  test('panel de selección y botonera; el botón Parar detiene al grupo', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    const touch = !!test.info().project.use.hasTouch;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '8');

    const panel = page.getByRole('region', { name: 'Selección' });
    await expect(panel.getByText('8 unidades')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Soldado, 5' })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Aldeano, 3' })).toBeVisible();
    const toolbar = page.getByRole('toolbar', { name: 'Órdenes' });
    const stop = toolbar.getByRole('button', { name: /Parar/ });
    await expect(stop).toBeEnabled();
    await expect(toolbar.getByRole('button', { name: /Atacar y mover/ })).toBeEnabled();

    // Orden lejos a la derecha y, mientras van, Parar.
    const x = vp.width * 0.95;
    const y = vp.height * 0.4;
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y, { button: 'right' });
    const game = page.locator('#game');
    await expect(game).not.toHaveAttribute('data-moving', '0');
    if (touch) await stop.tap();
    else await stop.click();
    await expect(game).toHaveAttribute('data-moving', '0', { timeout: 1500 });
  });

  test('al pasar el ratón por un icono sale su tarjeta, y al quitarlo se va', async ({ page }) => {
    test.skip(!!test.info().project.use.hasTouch, 'con el dedo, en tactil.spec.ts');
    await startGame(page);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    const card = page.getByRole('tooltip');
    await expect(card).toBeHidden();
    const stop = page
      .getByRole('toolbar', { name: 'Órdenes' })
      .getByRole('button', { name: 'Parar' });
    // El botón es un dibujo: su nombre y lo que hace están en la tarjeta.
    await expect(stop.locator('img')).toHaveAttribute('src', 'art/iconos/parar.png');
    await stop.hover();
    await expect(card).toContainText('Parar');
    await expect(card).toContainText('Detener lo que esté haciendo');
    await page.getByRole('button', { name: 'Ejército' }).hover();
    await expect(card).toContainText('Seleccionar todo el ejército');
    await page.mouse.move(vp.width / 2, vp.height / 2);
    await expect(card).toBeHidden();
  });

  test('con teclado, la letra de la botonera ejecuta la orden', async ({ page }) => {
    test.skip(!!test.info().project.use.isMobile, 'El perfil de iPad no tiene teclado');
    await startGame(page);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await page.mouse.click(vp.width * 0.95, vp.height * 0.4, { button: 'right' });
    const game = page.locator('#game');
    await expect(game).not.toHaveAttribute('data-moving', '0');
    await page.keyboard.press('s');
    await expect(game).toHaveAttribute('data-moving', '0', { timeout: 1500 });
  });

  test('tocar un tipo del panel deja solo ese tipo', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    const group = page.getByRole('button', { name: 'Soldado, 5' });
    if (test.info().project.use.hasTouch) await group.tap();
    else await group.click();
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '5');
  });

  test('fichas: al elegir un edificio dice qué entrena, y la guía del menú lo cuenta todo', async ({
    page,
  }) => {
    await startGame(page);
    const touch = !!test.info().project.use.hasTouch;
    const press = async (locator: ReturnType<typeof page.getByRole>) => {
      if (touch) await locator.tap();
      else await locator.click();
    };
    // El centro urbano: es un edificio, se deja de todo y entrena aldeanos.
    const center = await screenOf(page, 4.5, 9.5, 1);
    await tapAt(page, center.x, center.y - 20);
    const panel = page.getByRole('region', { name: 'Selección' });
    await expect(panel.getByRole('heading', { name: 'Centro urbano' })).toBeVisible();
    await expect(panel.getByText('Edificio', { exact: true })).toBeVisible();
    await expect(panel.getByText('Entrena')).toBeVisible();

    // La guía, desde el menú de pausa: el cuartel, el establo y el lancero con sus fichas.
    await press(page.getByRole('button', { name: 'Menú' }));
    await press(
      page.getByRole('dialog', { name: 'Partida en pausa' }).getByRole('button', { name: 'Guía' }),
    );
    const guide = page.getByRole('dialog', { name: 'Guía' });
    await expect(guide).toBeVisible();
    await press(guide.getByRole('button', { name: 'Cuartel', exact: true }));
    const sheet = guide.getByRole('region', { name: 'Ficha' });
    await expect(sheet.getByRole('heading', { name: 'Cuartel' })).toBeVisible();
    await expect(sheet).toContainText('Soldado, Lancero y Escudero');
    // El jinete, en el establo.
    await press(guide.getByRole('button', { name: 'Establo', exact: true }));
    await expect(sheet.getByRole('heading', { name: 'Establo' })).toBeVisible();
    await expect(sheet).toContainText('Jinete');
    await press(guide.getByRole('tab', { name: 'Tropas' }));
    await press(guide.getByRole('button', { name: 'Lancero', exact: true }));
    await expect(sheet).toContainText('Fuerte contra');
    await expect(sheet).toContainText('caballería');
    // Volver deja el menú abierto.
    await press(guide.getByRole('button', { name: 'Volver' }));
    await expect(guide).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Partida en pausa' })).toBeVisible();
  });
});
