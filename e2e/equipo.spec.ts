import { expect, test } from '@playwright/test';

/**
 * El panel del equipo en el propio ordenador: sin Firebase, quien ejecuta el
 * juego lo gestiona y se guarda en el navegador (en la web va a Firestore).
 */
test.describe('equipo', () => {
  test('el autor invita, cambia permisos y quita; sigue ahí al volver', async ({ page }) => {
    const touch = Boolean(test.info().project.use.hasTouch);
    const press = async (locator: ReturnType<typeof page.getByRole>) => {
      if (touch) await locator.tap();
      else await locator.click();
    };
    page.on('dialog', (dialog) => void dialog.accept());

    // Desde la portada.
    await page.goto('/');
    const open = page.getByRole('button', { name: 'Equipo' });
    await expect(open).toBeVisible();
    await press(open);
    const panel = page.getByRole('region', { name: 'Equipo', exact: true });
    await expect(panel).toBeVisible();
    await expect(panel.getByText('Aún no hay nadie en el equipo.')).toBeVisible();

    // Sin nombre no deja.
    const invite = page.getByRole('form', { name: 'Invitar' });
    await invite.getByLabel('Correo de Google').fill('Ana.Garcia@Gmail.com');
    await press(invite.getByRole('button', { name: 'Invitar' }));
    await expect(panel.getByRole('status')).toHaveText('Ponle un nombre para reconocerlo.');

    await invite.getByLabel('Nombre').fill('Ana');
    await invite.getByLabel('Niveles (nuevo)').check();
    await press(invite.getByRole('button', { name: 'Invitar' }));
    await expect(panel.getByRole('status')).toHaveText(
      'Ana ya está en el equipo: voces y niveles.',
    );
    const list = panel.getByRole('region', { name: 'En el equipo' });
    await expect(list.getByText('ana.garcia@gmail.com')).toBeVisible();

    // Cambiar un permiso se guarda al momento.
    await list.getByLabel('Ver la campaña (Ana)').check();
    await expect(panel.getByRole('status')).toHaveText(
      'Guardado: Ana, voces, niveles y ver la campaña.',
    );

    // Sigue ahí al volver a entrar.
    await page.reload();
    await expect(list.getByText('ana.garcia@gmail.com')).toBeVisible();
    await expect(list.getByLabel('Ver la campaña (Ana)')).toBeChecked();
    await expect(list.getByLabel('Voces (Ana)')).toBeChecked();

    await press(list.getByRole('button', { name: 'Quitar a Ana' }));
    await expect(panel.getByRole('status')).toHaveText('Ana ya no está en el equipo.');
    await expect(panel.getByText('Aún no hay nadie en el equipo.')).toBeVisible();

    await press(panel.getByRole('button', { name: 'Volver a la portada' }));
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
  });
});
