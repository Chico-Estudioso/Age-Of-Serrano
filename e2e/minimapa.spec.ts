import { expect, type Page, test } from '@playwright/test';
import { fingerDrag, startGame } from './helpers';

/** Un dedo sintético que mantiene pulsado un punto del minimapa (relativo a su esquina). */
async function longPressMinimap(page: Page, x: number, y: number, ms: number): Promise<void> {
  await page.evaluate(
    async ([px, py, wait]) => {
      const canvas = document.querySelector('.hud-minimap canvas')!;
      const r = canvas.getBoundingClientRect();
      const fire = (type: string) =>
        canvas.dispatchEvent(
          new PointerEvent(type, {
            pointerId: 7,
            pointerType: 'touch',
            isPrimary: true,
            clientX: r.left + px!,
            clientY: r.top + py!,
            bubbles: true,
            cancelable: true,
          }),
        );
      fire('pointerdown');
      await new Promise((resolve) => setTimeout(resolve, wait));
      fire('pointerup');
    },
    [x, y, ms],
  );
}

test.describe('minimapa', () => {
  test('tocar el minimapa lleva la cámara a ese punto', async ({ page }) => {
    await startGame(page);
    const minimap = page.getByRole('img', { name: 'Minimapa' });
    await expect(minimap).toBeVisible();
    const game = page.locator('#game');
    const before = await game.getAttribute('data-camera');
    // Esquina de abajo del rombo: el otro extremo del mapa.
    const box = (await minimap.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height * 0.9;
    if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(game).not.toHaveAttribute('data-camera', before!);
  });

  test('mantener pulsado el minimapa manda la selección allí', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    const game = page.locator('#game');
    await expect(game).toHaveAttribute('data-selection', '5');
    const before = await game.getAttribute('data-camera');
    await longPressMinimap(page, 150, 70, 700);
    await expect(game).not.toHaveAttribute('data-moving', '0');
    // Mantener pulsado ordena sin mover la cámara.
    await expect(game).toHaveAttribute('data-camera', before!);
  });

  test('con ratón, clic derecho en el minimapa manda la selección', async ({ page }) => {
    test.skip(!!test.info().project.use.isMobile, 'El perfil de iPad no tiene ratón');
    await startGame(page);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    const box = (await page.getByRole('img', { name: 'Minimapa' }).boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.6, { button: 'right' });
    await expect(page.locator('#game')).not.toHaveAttribute('data-moving', '0');
  });
});
