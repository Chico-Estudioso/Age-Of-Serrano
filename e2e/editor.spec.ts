import { expect, test } from '@playwright/test';

test.describe('editor de niveles', () => {
  test('en el iPad (táctil) no sale: es solo para escritorio', async ({ page }) => {
    test.skip(!test.info().project.use.hasTouch, 'solo en el perfil táctil');
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editor de niveles' })).toBeHidden();
  });

  test('pinta terreno y agua, sube alturas y hace un mapa nuevo', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    await page.goto('/');
    await page.getByRole('button', { name: 'Editor de niveles' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
    const editor = page.locator('#editor');
    await expect(editor).toHaveAttribute('data-size', '48x48');
    await expect(editor).toHaveAttribute('data-terrain', 'h:2304');
    await expect(page.getByRole('status')).toHaveText('El mapa está bien.');

    // Agua profunda con su tecla y un clic en el centro: el pincel de 3 x 3.
    const vp = page.viewportSize()!;
    await page.keyboard.press('6');
    await expect(page.getByRole('radio', { name: 'Agua profunda (6)' })).toBeChecked();
    await page.mouse.click(vp.width / 2, vp.height / 2);
    await expect(editor).toHaveAttribute('data-terrain', 'h:2295,p:9');

    // Subir: cada clic, un nivel.
    await page.getByRole('radio', { name: 'Subir (S)' }).check();
    await page.mouse.click(vp.width / 2 + 200, vp.height / 2);
    await expect(editor).toHaveAttribute('data-max-height', '2');
    await page.keyboard.press(']');
    await expect(page.getByRole('radio', { name: '5 x 5' })).toBeChecked();

    // Mapa nuevo de arena, 32 x 32, a altura 3.
    await page.getByRole('button', { name: 'Mapa nuevo' }).click();
    const dialog = page.getByRole('dialog', { name: 'Mapa nuevo' });
    await dialog.getByLabel('Nombre').fill('Desierto');
    await dialog.getByLabel('Ancho').selectOption('32');
    await dialog.getByLabel('Alto').selectOption('32');
    await dialog.getByLabel('Terreno').selectOption({ label: 'Arena' });
    await dialog.getByLabel('Altura').fill('3');
    await dialog.getByRole('button', { name: 'Crear' }).click();
    await expect(dialog).toBeHidden();
    await expect(editor).toHaveAttribute('data-size', '32x32');
    await expect(editor).toHaveAttribute('data-terrain', 'a:1024');
    await expect(editor).toHaveAttribute('data-max-height', '3');
    await expect(page.locator('.editor-bar').getByLabel('Nombre')).toHaveValue('Desierto');

    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
  });
});
