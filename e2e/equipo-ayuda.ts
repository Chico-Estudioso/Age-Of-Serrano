import { expect, type Locator, type Page, test } from '@playwright/test';

/** Lo que comparten las pruebas del equipo (en el propio ordenador, sin Firebase: `?como=`). */

export const ANA = 'ana@ejemplo.com';

export const touch = (): boolean => Boolean(test.info().project.use.hasTouch);
export const press = (target: Locator): Promise<void> => (touch() ? target.tap() : target.click());

/** Invita a Ana con ese personaje. Devuelve cuántas líneas tiene. */
export async function inviteAna(page: Page, role: string): Promise<number> {
  await page.goto('/?equipo');
  const form = page.getByRole('form', { name: 'Invitar' });
  await form.getByLabel('Correo de Google').fill(ANA);
  await form.getByLabel('Nombre').fill('Ana');
  const option = form.getByLabel('Personaje').locator('option', { hasText: `${role} ·` });
  const lines = Number(/· (\d+) líneas/.exec((await option.textContent()) ?? '')?.[1]);
  await form.getByLabel('Personaje').selectOption(role);
  await press(form.getByRole('button', { name: 'Invitar' }));
  await expect(page.getByRole('status')).toHaveText(
    `Ana pone la voz de ${role}: ${lines} líneas. Mándale la invitación.`,
  );
  return lines;
}
