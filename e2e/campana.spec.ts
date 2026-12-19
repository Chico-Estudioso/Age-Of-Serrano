import { expect, type Locator, test } from '@playwright/test';
import { fingerDrag, screenOf, skipCinematic, wipeOut } from './helpers';

async function press(target: Locator) {
  if (test.info().project.use.hasTouch) await target.tap();
  else await target.click();
}

test.describe('campaña', () => {
  test('las misiones se abren en orden: ganar la primera abre la segunda', async ({ page }) => {
    const touch = Boolean(test.info().project.use.hasTouch);
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Campaña', exact: true }));
    const menu = page.getByRole('dialog', { name: 'Campaña' });
    const missions = menu
      .getByRole('list', { name: 'Misiones de Campaña de ejemplo' })
      .getByRole('listitem');
    await expect(missions).toHaveCount(3);
    await expect(menu.getByRole('button', { name: 'Jugar: El cuartel' })).toBeDisabled();
    await press(menu.getByRole('button', { name: 'Jugar: La llegada' }));
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    const brief = page.getByRole('dialog', { name: 'La llegada' });
    await expect(brief).toContainText('Campaña de ejemplo · Misión 1 de 3');
    await press(brief.getByRole('button', { name: 'Empezar' }));

    // Todos al claro, junto al bosque.
    const game = page.locator('#game');
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await expect(game).not.toHaveAttribute('data-selection', '0');
    const claro = await screenOf(page, 13.5, 3.5, 1);
    if (touch) await page.touchscreen.tap(claro.x, claro.y);
    else await page.mouse.click(claro.x, claro.y, { button: 'right' });

    // Al llegar se gana: primero su cinemática y después la victoria. Un toque sin querer
    // no la salta (solo enseña la leyenda); manteniendo pulsado, sí.
    const cinematic = page.getByRole('dialog', { name: 'Cinemática' });
    await expect(cinematic).toBeVisible({ timeout: 30_000 });
    await press(cinematic);
    await expect(cinematic).toContainText('Mantén pulsado para saltar la cinemática');
    await expect(cinematic).toBeVisible();
    await skipCinematic(page);
    const end = page.getByRole('dialog', { name: '¡Victoria!' });
    await expect(end).toBeVisible();
    await press(end.getByRole('button', { name: 'Siguiente misión' }));
    await press(page.getByRole('button', { name: 'Toca para empezar la misión 2' }));
    await expect(page.getByRole('dialog', { name: 'El cuartel' })).toContainText('Misión 2 de 3');

    // En el menú: la primera, ganada (se puede repetir); la segunda, abierta; la tercera, no.
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Campaña', exact: true }));
    await expect(missions.first()).toContainText('Ganada');
    await expect(menu.getByRole('button', { name: 'Repetir: La llegada' })).toBeEnabled();
    await expect(menu.getByRole('button', { name: 'Jugar: El cuartel' })).toBeEnabled();
    await expect(menu.getByRole('button', { name: 'Jugar: El asalto' })).toBeDisabled();
  });

  test('una misión guardada sigue siendo de la campaña: al perderla, «Reintentar» la empieza otra vez', async ({
    page,
  }) => {
    await page.goto('/?campana=ejemplo&mision=1');
    await press(page.getByRole('button', { name: 'Toca para empezar la misión 1' }));
    await press(
      page.getByRole('dialog', { name: 'La llegada' }).getByRole('button', { name: 'Empezar' }),
    );
    await press(page.getByRole('button', { name: 'Menú' }));
    const pause = page.getByRole('dialog', { name: 'Partida en pausa' });
    await press(pause.getByRole('button', { name: 'Guardar partida' }));
    await expect(pause.getByRole('status')).toHaveText('Partida guardada.');
    await wipeOut(page, 1);

    // Desde la portada sin campaña: "Continuar partida" la carga y sabe de qué campaña es.
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Continuar partida' }));
    const end = page.getByRole('dialog', { name: 'Derrota' });
    await expect(end).toBeVisible();
    await press(end.getByRole('button', { name: 'Reintentar' }));
    await expect(page.getByRole('button', { name: 'Toca para empezar la misión 1' })).toBeVisible();
    expect(new URL(page.url()).searchParams.get('campana')).toBe('ejemplo');
  });

  test('una misión que no existe avisa y deja la portada como siempre', async ({ page }) => {
    await page.goto('/?campana=ejemplo&mision=9');
    await expect(page.getByRole('status')).toHaveText('Esa misión de campaña no existe.');
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    expect(new URL(page.url()).searchParams.has('campana')).toBe(false);
  });
});
