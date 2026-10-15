import { expect, type Page, test } from '@playwright/test';

export async function startGame(page: Page): Promise<void> {
  await page.goto('/?mapa=prueba');
  const start = page.getByRole('button', { name: 'Toca para empezar' });
  if (test.info().project.use.hasTouch) await start.tap();
  else await start.click();
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
  await expect(page.locator('#game')).toHaveAttribute('data-selection', '0');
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
