import { expect, type Locator, type Page, test } from '@playwright/test';
import { fingerDrag, screenOf, startGame, tapAt } from './helpers';

/** Un dedo sintético que se apoya en el centro de `target` (`down`) o se levanta (`up`, con su clic). */
async function finger(target: Locator, phase: 'down' | 'up') {
  await target.evaluate((el, phase) => {
    const r = el.getBoundingClientRect();
    const init = {
      pointerId: 7,
      pointerType: 'touch',
      isPrimary: true,
      clientX: r.left + r.width / 2,
      clientY: r.top + r.height / 2,
      bubbles: true,
      cancelable: true,
    };
    if (phase === 'down') {
      el.dispatchEvent(new PointerEvent('pointerdown', init));
      return;
    }
    el.dispatchEvent(new PointerEvent('pointerup', init));
    // Al levantar el dedo el navegador manda también el clic.
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }, phase);
}

/** Lo que se puede tocar y mide menos de 44 x 44 puntos (las casillas cuentan con su fila). */
async function smallTargets(page: Page, scope: string): Promise<string[]> {
  return page.evaluate((scope) => {
    const targets = document.querySelectorAll<HTMLElement>(
      `${scope} :is(button, select, input, [role="button"])`,
    );
    const small: string[] = [];
    for (const el of targets) {
      if (el.getClientRects().length === 0 || getComputedStyle(el).visibility === 'hidden') {
        continue;
      }
      const input = el instanceof HTMLInputElement;
      const box = ((input && el.closest('label')) || el).getBoundingClientRect();
      if (box.width < 44 || box.height < 44) {
        const name = el.getAttribute('aria-label') || el.textContent?.trim() || el.className;
        small.push(`${name}: ${Math.round(box.width)} x ${Math.round(box.height)}`);
      }
    }
    return small;
  }, scope);
}

test.describe('táctil', () => {
  test('mantener pulsado un botón de la botonera enseña su ayuda sin pulsarlo', async ({
    page,
  }) => {
    await startGame(page);
    const resources = page.getByRole('status', { name: 'Recursos' });
    const center = await screenOf(page, 4.5, 9.5, 1);
    await tapAt(page, center.x, center.y - 20);
    const toolbar = page.getByRole('toolbar', { name: 'Órdenes' });
    const villager = toolbar.getByRole('button', { name: /Aldeano/ });
    await expect(villager).toBeVisible();
    const help = page.getByRole('tooltip');

    await finger(villager, 'down');
    await expect(help).toBeVisible();
    await expect(help).toContainText('Aldeano');
    await finger(villager, 'up');
    // No ha entrenado nada: sigue la comida de antes.
    await expect(resources.getByLabel('Comida: 200')).toBeVisible();
    await expect(help).toBeHidden({ timeout: 5000 });

    // También lo que aún no se puede (la Carretilla pide la Nueva Era): dice por qué.
    const cart = toolbar.getByRole('button', { name: /Carretilla/ });
    await expect(cart).toBeDisabled();
    await finger(cart, 'down');
    await expect(help).toContainText('Disponible desde la edad Nueva Era');
    await finger(cart, 'up');

    // Y un toque corto sigue pulsando.
    if (test.info().project.use.hasTouch) await villager.tap();
    else await villager.click();
    await expect(resources.getByLabel('Comida: 150')).toBeVisible();
  });

  test('en el iPad todo lo que se toca mide al menos 44 puntos', async ({ page }) => {
    test.skip(!test.info().project.use.hasTouch, 'perfil de iPad');
    await page.goto('/?mapa=prueba');
    expect(await smallTargets(page, '.start-menu')).toEqual([]);
    await page.getByRole('button', { name: 'Campaña', exact: true }).tap();
    expect(await smallTargets(page, 'dialog[open]')).toEqual([]);
    await page
      .getByRole('dialog', { name: 'Campaña' })
      .getByRole('button', { name: 'Cerrar' })
      .tap();

    await startGame(page);
    expect(await smallTargets(page, '#hud')).toEqual([]);
    // Con un edificio (su botonera y su cola) y con un grupo (un botón por tipo).
    const center = await screenOf(page, 4.5, 9.5, 1);
    await tapAt(page, center.x, center.y - 20);
    await page
      .getByRole('toolbar', { name: 'Órdenes' })
      .getByRole('button', { name: /Aldeano/ })
      .tap();
    await expect(page.getByRole('button', { name: /^Aldeano, / })).toBeVisible();
    expect(await smallTargets(page, '#hud')).toEqual([]);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await expect(page.getByRole('button', { name: 'Soldado, 5' })).toBeVisible();
    expect(await smallTargets(page, '#hud')).toEqual([]);

    // El menú, con una partida guardada (cargar, exportar y borrar).
    await page.getByRole('button', { name: 'Menú' }).tap();
    const menu = page.getByRole('dialog', { name: 'Partida en pausa' });
    await menu.getByRole('button', { name: 'Guardar partida' }).tap();
    await expect(menu.getByRole('button', { name: 'Exportar' })).toBeVisible();
    expect(await smallTargets(page, 'dialog[open]')).toEqual([]);
  });

  test('los paneles del HUD no se tapan, con el iPad en horizontal ni en vertical', async ({
    page,
  }) => {
    await startGame(page);
    // Sin nada elegido, la botonera dice qué hacer en lugar de enseñar huecos vacíos.
    const idle = page.locator('.hud-idle');
    await expect(idle).toBeVisible();
    await expect(idle).toHaveText('Elige una unidad o un edificio para darle órdenes');
    const center = await screenOf(page, 4.5, 9.5, 1);
    await tapAt(page, center.x, center.y - 20);
    await expect(page.getByRole('region', { name: 'Selección' })).toContainText('Centro urbano');
    await expect(idle).toBeHidden();
    const overlaps = () =>
      page.evaluate(() => {
        const panels = [
          '.hud-resources',
          '.hud-selection',
          '.hud-commands',
          '.hud-quick',
          '.hud-minimap',
        ];
        const boxes = panels.map(
          (s) => [s, document.querySelector(s)!.getBoundingClientRect()] as const,
        );
        const found: string[] = [];
        for (const [i, [a, ra]] of boxes.entries()) {
          for (const [b, rb] of boxes.slice(i + 1)) {
            const apart =
              ra.right <= rb.left ||
              rb.right <= ra.left ||
              ra.bottom <= rb.top ||
              rb.bottom <= ra.top;
            if (!apart) found.push(`${a} y ${b}`);
          }
        }
        return found;
      });
    await page.setViewportSize({ width: 1180, height: 820 });
    expect(await overlaps()).toEqual([]);
    await page.setViewportSize({ width: 820, height: 1180 });
    expect(await overlaps()).toEqual([]);
  });
});
