import { expect, type Page, test } from '@playwright/test';

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

async function startGame(page: Page): Promise<void> {
  await page.goto('/?mapa=prueba');
  const start = page.getByRole('button', { name: 'Toca para empezar' });
  if (test.info().project.use.hasTouch) await start.tap();
  else await start.click();
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
  await expect(page.locator('#game')).toHaveAttribute('data-camera', /.+/);
}

async function camera(page: Page): Promise<CameraState> {
  const raw = (await page.locator('#game').getAttribute('data-camera')) ?? '';
  const [x, y, zoom] = raw.split(',').map(Number);
  return { x: x ?? NaN, y: y ?? NaN, zoom: zoom ?? NaN };
}

type Step = { kind: 'down' | 'move' | 'up'; id: number; x: number; y: number };

/** Dedos sintéticos (Pointer Events táctiles) sobre el lienzo. */
async function touches(page: Page, steps: Step[]): Promise<void> {
  await page.evaluate((list) => {
    const canvas = document.querySelector('#game canvas')!;
    const rect = canvas.getBoundingClientRect();
    for (const s of list) {
      canvas.dispatchEvent(
        new PointerEvent(`pointer${s.kind}`, {
          pointerId: s.id,
          pointerType: 'touch',
          isPrimary: s.id === 1,
          clientX: rect.left + s.x,
          clientY: rect.top + s.y,
          bubbles: true,
          cancelable: true,
        }),
      );
    }
  }, steps);
  // Deja pasar un fotograma: los tests que esperan un cambio además lo sondean.
  await page.waitForTimeout(100);
}

function twoFingerDrag(dx: number, dy: number, spread = 0): Step[] {
  const steps: Step[] = [
    { kind: 'down', id: 1, x: 400, y: 400 },
    { kind: 'down', id: 2, x: 600, y: 400 },
  ];
  for (let k = 1; k <= 5; k++) {
    const f = k / 5;
    steps.push({ kind: 'move', id: 1, x: 400 + dx * f - spread * f, y: 400 + dy * f });
    steps.push({ kind: 'move', id: 2, x: 600 + dx * f + spread * f, y: 400 + dy * f });
  }
  steps.push({ kind: 'up', id: 1, x: 0, y: 0 }, { kind: 'up', id: 2, x: 0, y: 0 });
  return steps;
}

test.describe('cámara táctil', () => {
  test('dos dedos arrastran la cámara', async ({ page }) => {
    await startGame(page);
    const before = await camera(page);
    await touches(page, twoFingerDrag(120, 60));
    // El mundo sigue a los dedos: la cámara va en sentido contrario.
    await expect.poll(async () => (await camera(page)).x).toBeLessThan(before.x);
    const after = await camera(page);
    expect(after.y).toBeLessThan(before.y);
    expect(after.zoom).toBe(before.zoom);
  });

  test('pellizcar abriendo los dedos acerca', async ({ page }) => {
    await startGame(page);
    const before = await camera(page);
    await touches(page, twoFingerDrag(0, 0, 150));
    await expect.poll(async () => (await camera(page)).zoom).toBeGreaterThan(before.zoom);
  });

  test('un dedo no mueve la cámara (dibuja la caja de selección)', async ({ page }) => {
    await startGame(page);
    const before = await camera(page);
    await touches(page, [
      { kind: 'down', id: 1, x: 300, y: 300 },
      { kind: 'move', id: 1, x: 400, y: 380 },
      { kind: 'move', id: 1, x: 500, y: 450 },
      { kind: 'up', id: 1, x: 500, y: 450 },
    ]);
    const after = await camera(page);
    expect([after.x, after.y]).toEqual([before.x, before.y]);
  });

  test('con el esquema alternativo, un dedo mueve la cámara (y se recuerda)', async ({ page }) => {
    await startGame(page);
    const tap = async (name: string) => {
      const target = page.getByRole('button', { name });
      if (test.info().project.use.hasTouch) await target.tap();
      else await target.click();
    };
    await tap('Menú');
    const scheme = page.getByLabel('Un dedo mueve la cámara', { exact: false });
    await expect(scheme).not.toBeChecked();
    await scheme.check();
    await tap('Volver a la partida');

    const before = await camera(page);
    await touches(page, [
      { kind: 'down', id: 1, x: 500, y: 450 },
      { kind: 'move', id: 1, x: 450, y: 420 },
      { kind: 'move', id: 1, x: 380, y: 380 },
      { kind: 'up', id: 1, x: 380, y: 380 },
    ]);
    // El mundo sigue al dedo: la cámara va en sentido contrario.
    await expect.poll(async () => (await camera(page)).x).toBeGreaterThan(before.x);
    expect((await camera(page)).y).toBeGreaterThan(before.y);
    // Sin caja: no se ha elegido nada.
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '0');

    await page.reload();
    await startGame(page);
    await tap('Menú');
    await expect(page.getByLabel('Un dedo mueve la cámara', { exact: false })).toBeChecked();
  });
});

test.describe('cámara con ratón y teclado', () => {
  test.skip(
    () => !!test.info().project.use.isMobile,
    'El perfil de iPad no tiene ratón ni teclado físico',
  );

  test('la rueda cambia el zoom', async ({ page }) => {
    await startGame(page);
    const before = await camera(page);
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, -100);
    await expect.poll(async () => (await camera(page)).zoom).toBeGreaterThan(before.zoom);
  });

  test('arrastrar con el botón central mueve la cámara', async ({ page }) => {
    await startGame(page);
    const before = await camera(page);
    await page.mouse.move(600, 400);
    await page.mouse.down({ button: 'middle' });
    await page.mouse.move(700, 450, { steps: 5 });
    await page.mouse.up({ button: 'middle' });
    await expect.poll(async () => (await camera(page)).x).toBeLessThan(before.x);
  });

  test('las flechas mueven la cámara', async ({ page }) => {
    await startGame(page);
    await page.mouse.move(600, 400);
    const before = await camera(page);
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(300);
    await page.keyboard.up('ArrowRight');
    expect((await camera(page)).x).toBeGreaterThan(before.x);
  });

  test('con el ratón en el borde, la cámara se mueve aunque esté encima de la interfaz', async ({
    page,
  }) => {
    await startGame(page);
    const bar = (await page.locator('.hud-resources').boundingBox())!;
    // Dentro del margen del borde de arriba (12 px), y encima de la barra de recursos.
    const x = bar.x + bar.width / 2;
    const y = Math.ceil(bar.y) + 2;
    expect(y).toBeLessThan(12);
    const over = await page.evaluate(
      ([px, py]) => document.elementFromPoint(px!, py!)?.closest('.hud') !== null,
      [x, y],
    );
    expect(over).toBe(true);
    await page.mouse.move(x, y);
    const before = await camera(page);
    await expect.poll(async () => (await camera(page)).y).toBeLessThan(before.y);
    // Al volver al centro, se para.
    await page.mouse.move(600, 400);
    await page.waitForTimeout(150);
    const stopped = await camera(page);
    await page.waitForTimeout(300);
    expect((await camera(page)).y).toBe(stopped.y);
  });

  test('la portada recomienda la pantalla completa, con su tecla y un botón', async ({ page }) => {
    await page.goto('/?mapa=prueba');
    const tip = page.locator('#fullscreen-tip');
    await expect(tip).toBeVisible();
    await expect(tip).toContainText('Se juega mejor a pantalla completa');
    await tip.getByRole('button', { name: '⛶ Pantalla completa (F11)' }).click();
    // A pantalla completa, el consejo sobra.
    await expect(tip).toBeHidden();
    expect(await page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
    await page.evaluate(() => document.exitFullscreen());
    await expect(tip).toBeVisible();
  });

  test('el menú de pausa pone y quita la pantalla completa', async ({ page }) => {
    await startGame(page);
    await page.getByRole('button', { name: 'Menú' }).click();
    const toggle = page.getByRole('button', { name: '⛶ Pantalla completa (F11)' });
    await expect(toggle).toBeVisible();
    await toggle.click();
    const exit = page.getByRole('button', { name: 'Salir de pantalla completa' });
    await expect(exit).toBeVisible();
    await exit.click();
    await expect(toggle).toBeVisible();
    expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
  });
});

test.describe('pantalla completa en el iPad', () => {
  test.skip(() => !test.info().project.use.isMobile, 'Solo en el perfil de iPad');

  test('en el iPad no se recomienda la pantalla completa', async ({ page }) => {
    await page.goto('/?mapa=prueba');
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await expect(page.locator('#fullscreen-tip')).toHaveCount(0);
  });
});
