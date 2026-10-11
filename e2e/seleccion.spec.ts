import { expect, type Page, test } from '@playwright/test';

async function startGame(page: Page): Promise<void> {
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Toca para empezar' });
  if (test.info().project.use.hasTouch) await start.tap();
  else await start.click();
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
  await expect(page.locator('#game')).toHaveAttribute('data-selection', '0');
}

/** Un dedo sintético arrastrando de (x0, y0) a (x1, y1) sobre el lienzo. */
async function fingerDrag(page: Page, x0: number, y0: number, x1: number, y1: number) {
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

test.describe('selección', () => {
  test('un dedo arrastrando selecciona las unidades de la caja', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    // La cámara empieza centrada en mis unidades: una caja grande alrededor del centro.
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.8);
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '5');
  });

  test('con ratón: caja para seleccionar y clic en el suelo para deseleccionar', async ({
    page,
  }) => {
    test.skip(!!test.info().project.use.isMobile, 'El perfil de iPad no tiene ratón');
    await startGame(page);
    const vp = page.viewportSize()!;
    await page.mouse.move(vp.width * 0.2, vp.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(vp.width * 0.8, vp.height * 0.8, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '5');
    // Escape deselecciona.
    await page.keyboard.press('Escape');
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '0');
  });
});
