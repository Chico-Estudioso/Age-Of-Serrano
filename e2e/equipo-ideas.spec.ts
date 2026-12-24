import { expect, test } from '@playwright/test';
import { ANA, press } from './equipo-ayuda';

/** Ideas y sugerencias: cualquiera del equipo las manda desde su enlace y el autor las contesta. */
test.describe('equipo: ideas', () => {
  test('mandar una idea sin tener permisos, y ver qué contesta el autor', async ({ page }) => {
    page.on('dialog', (dialog) => void dialog.accept());
    await page.goto('/?equipo');
    const form = page.getByRole('form', { name: 'Invitar' });
    await form.getByLabel('Correo de Google').fill(ANA);
    await form.getByLabel('Nombre').fill('Ana');
    await form.getByLabel('Voces (nuevo)').uncheck();
    await press(form.getByRole('button', { name: 'Invitar' }));
    const status = page.getByRole('status');
    await expect(status).toHaveText('Ana ya está en el equipo: solo mandar ideas.');

    await page.goto(`/?equipo&como=${ANA}`);
    const mine = page.getByRole('group', { name: 'Ideas y sugerencias' });
    const send = mine.getByRole('button', { name: 'Enviar la idea al autor' });
    await press(send);
    await expect(status).toHaveText('Escribe primero la idea.');
    for (const idea of ['Que Elma tenga un lobo pequeño', 'Esta me la pienso']) {
      await mine.getByLabel('Tu idea').fill(idea);
      await press(send);
      await expect(mine.getByText(idea)).toBeVisible();
      await expect(mine.getByLabel('Tu idea')).toHaveValue('');
    }
    // Mientras no la lea el autor, se puede borrar.
    await press(mine.getByRole('button', { name: 'Borrar la idea «Esta me la pienso»' }));
    await expect(status).toHaveText('Idea borrada.');

    // Al autor le sale en la portada; la contesta y la da por hecha.
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Tienes 1 cosa del equipo por revisar' }));
    const ideas = page.getByRole('group', { name: 'Ideas del equipo' });
    await expect(ideas.getByRole('heading', { name: 'Ideas del equipo (1)' })).toBeVisible();
    await press(ideas.getByRole('button', { name: 'Contestar a la idea de Ana' }));
    await ideas.getByLabel('Qué le contestas a Ana:').fill('Me gusta, va');
    await press(ideas.getByRole('button', { name: 'Contestar', exact: true }));
    await expect(status).toHaveText('Contestado a Ana: lo verá en su enlace.');
    await expect(ideas.getByRole('heading', { name: 'Ideas del equipo (0)' })).toBeVisible();
    await press(ideas.getByText('Ya leídas (1)'));
    await press(ideas.getByRole('button', { name: 'Marcar como hecha la idea de Ana' }));
    await expect(status).toHaveText('Hecha: Ana lo verá en su enlace.');

    await page.goto(`/?equipo&como=${ANA}`);
    await expect(mine.getByText('El autor te contesta: Me gusta, va')).toBeVisible();
    await expect(mine.getByText('Hecha', { exact: true })).toBeVisible();
    await expect(mine.getByRole('button', { name: /^Borrar/ })).toHaveCount(0);
  });
});
