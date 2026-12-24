import { expect, test } from '@playwright/test';
import { ANA, inviteAna, press } from './equipo-ayuda';

/** Demos: el autor le deja unas misiones a una persona, y ella las juega y da su opinión. */
test.describe('equipo: demos', () => {
  test('dejarle las misiones de su personaje, jugar una y volver al equipo', async ({ page }) => {
    await inviteAna(page, 'Elma');
    const row = page.getByRole('listitem').filter({ hasText: ANA });
    await press(row.getByText('Dejarle misiones para jugar'));
    await press(row.getByRole('button', { name: /^Marcar las de Elma \(\d+\)$/ }));
    const list = row.getByRole('group', { name: 'Misiones para Ana' });
    const n = await list.getByRole('checkbox', { checked: true }).count();
    expect(n).toBeGreaterThan(1);
    await press(row.getByRole('button', { name: 'Guardar las misiones de Ana' }));
    await expect(page.getByRole('status')).toHaveText(
      `Ana puede jugar ${n} misiones desde su enlace.`,
    );
    await expect(row.getByText(`Misiones para jugar (${n})`)).toBeVisible();
    await expect(row.getByLabel('Invitación para Ana', { exact: true })).toHaveValue(
      /También te he dejado para jugar «La guarida de Elma»/,
    );

    await page.goto(`/?equipo&como=${ANA}`);
    await press(page.getByRole('button', { name: 'Saltar la guía' }));
    const demos = page.getByRole('group', { name: 'Para jugar' });
    await expect(demos.getByRole('article')).toHaveCount(n);

    // Contarle qué le ha parecido, con la misión ya puesta.
    await press(demos.getByRole('button', { name: 'Dar tu opinión de «La guarida de Elma»' }));
    const ideas = page.getByRole('group', { name: 'Ideas y sugerencias' });
    await expect(ideas.getByText('Sobre «La guarida de Elma»')).toBeVisible();
    await expect(ideas.getByLabel('Tu idea')).toBeFocused();
    await ideas.getByLabel('Tu idea').fill('Muy chula');
    await press(ideas.getByRole('button', { name: 'Enviar la idea al autor' }));
    await expect(ideas.getByText(/^La guarida de Elma · /)).toBeVisible();

    // Jugarla: es la suya y, al salir, vuelve al equipo.
    await press(demos.getByRole('button', { name: 'Jugar «La guarida de Elma»' }));
    await press(page.getByRole('button', { name: 'Toca para empezar la misión 1' }));
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'la-guarida-de-elma');
    const start = page.getByRole('dialog', { name: 'La guarida de Elma' });
    await expect(start.getByText(`Misión 1 de ${n}`)).toBeVisible();
    await press(start.getByRole('button', { name: 'Empezar' }));
    // La cinemática del principio se salta.
    await page.keyboard.press('Escape');
    await press(page.getByRole('button', { name: 'Menú' }));
    await press(page.getByRole('button', { name: 'Volver al equipo' }));
    await expect(demos.getByRole('article')).toHaveCount(n);
  });
});
