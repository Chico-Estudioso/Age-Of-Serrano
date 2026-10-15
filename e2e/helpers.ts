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

/** Punto de pantalla de un punto del mapa (casillas) a altura `h`, según la cámara de la partida. */
export async function screenOf(page: Page, x: number, y: number, h: number) {
  const camera = await page.locator('#game').getAttribute('data-camera');
  const [cx, cy, zoom] = camera!.split(',').map(Number) as [number, number, number];
  const vp = page.viewportSize()!;
  // Casilla de 96 x 48 píxeles de mundo; cada nivel de altura sube 18.
  const wx = (x - y) * 48;
  const wy = (x + y) * 24 - h * 18;
  return { x: (wx - cx) * zoom + vp.width / 2, y: (wy - cy) * zoom + vp.height / 2 };
}

export async function tapAt(page: Page, x: number, y: number) {
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
