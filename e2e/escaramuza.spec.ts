import { expect, type Locator, test } from '@playwright/test';
import { wipeOut } from './helpers';

async function press(button: Locator) {
  if (test.info().project.use.hasTouch) await button.tap();
  else await button.click();
}

test.describe('escaramuza', () => {
  test('el menú elige mapa aleatorio, tamaño, semilla, rival y razas', async ({ page }) => {
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Escaramuza' }));
    const menu = page.getByRole('dialog', { name: 'Escaramuza' });
    await expect(menu).toBeVisible();

    // El tamaño y la semilla solo salen con el mapa aleatorio.
    const size = menu.getByRole('radio', { name: 'Pequeño (64)' });
    await expect(size).toBeHidden();
    await menu.getByRole('radio', { name: 'Aleatorio' }).check();
    await expect(size).toBeVisible();
    await size.check();
    await menu.getByRole('spinbutton', { name: 'Semilla' }).fill('7');
    await menu.getByRole('radio', { name: 'Fácil' }).check();
    // Debajo de la raza, lo que tiene de especial.
    await expect(menu.locator('.skirmish-race-help')).toContainText('Oficio:');
    await menu
      .getByRole('group', { name: 'Tu raza' })
      .getByRole('radio', { name: 'Lohloboh (hombres lobo)' })
      .check();
    await expect(menu.locator('.skirmish-race-help')).toContainText(
      'Regeneración (desde la edad Etapa Serrana):',
    );
    await menu
      .getByRole('group', { name: 'Raza del rival' })
      .getByRole('radio', { name: 'Sevix (extraterrestres)' })
      .check();
    await press(menu.getByRole('button', { name: 'Empezar' }));

    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'aleatorio');
    const params = new URL(page.url()).searchParams;
    expect(Object.fromEntries(params)).toEqual({
      mapa: 'aleatorio',
      tamano: '64',
      semilla: '7',
      ia: 'facil',
      raza: 'lohloboh',
      'raza-rival': 'sevix',
    });
    // El jugador empieza con su centro urbano.
    await expect(page.locator('#game')).toHaveAttribute('data-buildings', '1');
  });

  test('cancelar no empieza nada', async ({ page }) => {
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Escaramuza' }));
    const menu = page.getByRole('dialog', { name: 'Escaramuza' });
    await press(menu.getByRole('button', { name: 'Cancelar' }));
    await expect(menu).toBeHidden();
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
  });

  test('sin nada del rival se gana; seguir mirando quita la pausa', async ({ page }) => {
    await page.goto('/?mapa=prueba&ia=no');
    await press(page.getByRole('button', { name: 'Toca para empezar' }));
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    const game = page.locator('#game');
    await expect(game).not.toHaveAttribute('data-outcome', /.+/);

    await press(page.getByRole('button', { name: 'Menú' }));
    const pause = page.getByRole('dialog', { name: 'Partida en pausa' });
    await press(pause.getByRole('button', { name: 'Guardar partida' }));
    await expect(pause.getByRole('status')).toHaveText('Partida guardada.');
    await wipeOut(page, 2);

    await page.goto('/?mapa=prueba&ia=no');
    await press(page.getByRole('button', { name: 'Continuar partida' }));
    const end = page.getByRole('dialog', { name: '¡Victoria!' });
    await expect(end).toBeVisible();
    await expect(game).toHaveAttribute('data-outcome', 'victoria');
    await expect(game).toHaveAttribute('data-paused', 'true');

    await press(end.getByRole('button', { name: 'Seguir mirando' }));
    await expect(end).toBeHidden();
    await expect(game).toHaveAttribute('data-paused', 'false');
  });

  test('sin nada propio se pierde y se vuelve al inicio', async ({ page }) => {
    await page.goto('/?mapa=prueba&ia=no');
    await press(page.getByRole('button', { name: 'Toca para empezar' }));
    await press(page.getByRole('button', { name: 'Menú' }));
    const pause = page.getByRole('dialog', { name: 'Partida en pausa' });
    await press(pause.getByRole('button', { name: 'Guardar partida' }));
    await expect(pause.getByRole('status')).toHaveText('Partida guardada.');
    await wipeOut(page, 1);

    await page.goto('/?mapa=prueba&ia=no');
    await press(page.getByRole('button', { name: 'Continuar partida' }));
    const end = page.getByRole('dialog', { name: 'Derrota' });
    await expect(end).toBeVisible();
    await expect(page.locator('#game')).toHaveAttribute('data-outcome', 'derrota');

    await press(end.getByRole('button', { name: 'Volver al inicio' }));
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await expect(page.locator('body')).not.toHaveAttribute('data-scene', 'partida');
  });
});
