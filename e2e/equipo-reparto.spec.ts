import { expect, type Locator, type Page, test } from '@playwright/test';
import { fakeMicrophone, toneWav } from './microfono';

/**
 * El reparto: al invitar a alguien se le da un personaje de la campaña con todas
 * sus líneas; en la portada ve cuántas le quedan y la primera vez una guía con
 * flechas le enseña a grabar. En el propio ordenador, sin Firebase (`?como=`).
 */

const ANA = 'ana@ejemplo.com';

const touch = (): boolean => Boolean(test.info().project.use.hasTouch);
const press = (target: Locator): Promise<void> => (touch() ? target.tap() : target.click());

/** Invita a Ana con ese personaje. Devuelve cuántas líneas tiene. */
async function inviteAna(page: Page, role: string): Promise<number> {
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

test.describe('equipo: reparto', () => {
  test('invitar con un personaje: todas sus líneas, la invitación y la guía', async ({ page }) => {
    page.on('dialog', (dialog) => void dialog.accept());
    const lines = await inviteAna(page, 'Elma');
    expect(lines).toBeGreaterThan(10);
    const list = page.getByRole('region', { name: 'En el equipo' });
    await expect(list.getByText(`Elma · 0 de ${lines} enviadas`)).toBeVisible();
    const invitation = await list.getByLabel('Invitación para Ana', { exact: true }).inputValue();
    expect(invitation).toContain(`la voz de Elma en Age of Serrano (${lines} líneas)`);
    expect(invitation).toContain('/?equipo\n');
    expect(invitation).toContain(ANA);

    // Ana, en la portada: cuántas le quedan; de ahí, a grabarlas.
    await page.goto(`/?como=${ANA}`);
    await press(page.getByRole('button', { name: `Tienes ${lines} líneas de voz sin grabar` }));
    const mine = page.getByRole('region', { name: 'Tus voces' });
    await expect(mine.getByText('Pones la voz de Elma.', { exact: false })).toBeVisible();

    // La guía sale sola, avanza y se puede saltar.
    const guide = page.getByRole('group', { name: 'Guía' });
    await expect(guide.getByText('Aquí ves cuántas líneas te quedan')).toBeVisible();
    await press(guide.getByRole('button', { name: 'Siguiente' }));
    await expect(guide.getByText('Esta es la línea que toca.')).toBeVisible();
    await press(guide.getByRole('button', { name: 'Saltar la guía' }));
    await expect(guide).toHaveCount(0);

    // Subir un audio y enviarlo: una menos, y sale la siguiente. (En el WebKit de
    // las pruebas no hay cómo descodificar audio.)
    const sent = touch() ? 0 : 1;
    if (sent > 0) {
      const card = mine.getByRole('article');
      const first = await card.getAttribute('aria-label');
      await mine.getByLabel(/^Archivo de/).setInputFiles({
        name: 'elma.wav',
        mimeType: 'audio/wav',
        buffer: toneWav(),
      });
      await press(card.getByRole('button', { name: /^Enviar/ }));
      await expect(page.getByRole('status')).toHaveText(`Enviada. Te quedan ${lines - 1}.`);
      await expect(card).not.toHaveAttribute('aria-label', first!);
    }

    // Al volver no sale la guía, pero se puede pedir.
    await page.reload();
    await expect(mine.getByText(`Tienes ${lines - sent} líneas de voz sin grabar`)).toBeVisible();
    await expect(guide).toHaveCount(0);
    await press(mine.getByRole('button', { name: 'Ver la guía' }));
    await expect(guide.getByText('Aquí ves cuántas líneas te quedan')).toBeVisible();

    // El autor ve cuántas lleva; al quitar a Ana, Elma queda libre.
    await page.goto('/?equipo');
    await expect(list.getByText(`Elma · ${sent} de ${lines} enviadas`)).toBeVisible();
    await press(list.getByRole('button', { name: 'Quitar a Ana' }));
    await expect(page.getByRole('status')).toHaveText('Ana ya no está en el equipo.');
    await expect(page.getByRole('heading', { name: `Para revisar (${sent})` })).toBeVisible();
    await expect(page.getByRole('heading', { name: `Todas las voces (${sent})` })).toBeVisible();
  });

  test('la guía lleva de «Grabar» a «Enviar» pulsando lo que señala', async ({ page }) => {
    test.skip(touch(), 'el WebKit de las pruebas no graba');
    await fakeMicrophone(page);
    const lines = await inviteAna(page, 'Elma');
    await page.goto(`/?equipo&como=${ANA}`);
    const guide = page.getByRole('group', { name: 'Guía' });
    const next = guide.getByRole('button', { name: 'Siguiente' });
    await next.click();
    await next.click();
    await expect(guide.getByText('Pulsa «Grabar».')).toBeVisible();
    await page.getByRole('button', { name: 'Grabar la línea de Elma' }).click();

    const studio = page.getByRole('dialog', { name: 'Estudio de grabación' });
    await expect(guide.getByText('Di algo para probar')).toBeVisible();
    // Cerrar el estudio sin grabar vuelve al paso de antes; ir por delante también vale.
    await page.keyboard.press('Escape');
    await expect(guide.getByText('Pulsa «Grabar».')).toBeVisible();
    await page.getByRole('button', { name: 'Grabar la línea de Elma' }).click();
    await studio.getByRole('button', { name: '● Grabar' }).click();
    await expect(guide.getByText('Cuando acabes, pulsa «Parar».')).toBeVisible();
    await page.waitForTimeout(400); // algo que se oiga
    await studio.getByRole('button', { name: '■ Parar' }).click();
    await expect(guide.getByText('Escúchate.')).toBeVisible();
    await next.click();
    await expect(guide.getByText('¿No te convence?')).toBeVisible();
    await next.click();
    await expect(guide.getByText('Si te gusta, pulsa «Enviar».')).toBeVisible();
    await studio.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByRole('status')).toHaveText(`Enviada. Te quedan ${lines - 1}.`);
    await expect(guide.getByText('Aquí están todas tus líneas')).toBeVisible();
    await guide.getByRole('button', { name: 'Entendido' }).click();
    await expect(guide).toHaveCount(0);
  });

  test('pasar un personaje a otra persona, y darle uno a quien ya está', async ({ page }) => {
    test.skip(touch(), 'la parte del autor es de escritorio');
    page.on('dialog', (dialog) => void dialog.accept());
    const lines = await inviteAna(page, 'Titoh');
    const form = page.getByRole('form', { name: 'Invitar' });
    await form.getByLabel('Correo de Google').fill('bea@ejemplo.com');
    await form.getByLabel('Nombre').fill('Bea');
    await form.getByLabel('Voces (nuevo)').uncheck();
    await form.getByLabel('Niveles (nuevo)').check();
    await form.getByRole('button', { name: 'Invitar' }).click();
    const bea = page.getByRole('listitem').filter({ hasText: 'bea@ejemplo.com' });
    await bea.getByText('Darle un personaje').click();
    await expect(bea.locator('option', { hasText: 'Titoh' })).toHaveText(
      `Titoh · ${lines} líneas (lo hace Ana)`,
    );
    await bea.getByLabel('Personaje').selectOption('Titoh');
    await bea.getByRole('button', { name: 'Dárselo a Bea' }).click();
    await expect(bea.getByText(`Titoh · 0 de ${lines} enviadas`)).toBeVisible();
    // Con un personaje, el permiso de voces se le da solo.
    await expect(bea.getByLabel('Voces (Bea)')).toBeChecked();
    await page.goto(`/?equipo&como=${ANA}`);
    await expect(page.getByText('Aún no tienes ningún personaje.', { exact: false })).toBeVisible();
  });
});

test.describe('equipo: el enlace de la invitación', () => {
  // Las peticiones del service worker no pasan por `page.route`.
  test.use({ serviceWorkers: 'block' });

  test('quien abre el enlace sin haber entrado puede entrar ahí mismo', async ({
    page,
    baseURL,
  }) => {
    // Como en la web de verdad: otro dominio, con la configuración de Firebase.
    await page.route('https://juego.prueba/**', async (route) => {
      const url = route.request().url().replace('https://juego.prueba', baseURL!);
      if (url.endsWith('/__/firebase/init.json')) {
        await route.fulfill({
          json: { apiKey: 'prueba', authDomain: 'juego.prueba', projectId: 'prueba' },
        });
        return;
      }
      await route.fulfill({ response: await route.fetch({ url }) });
    });
    await page.goto('https://juego.prueba/?equipo');
    const welcome = page.getByRole('region', { name: 'El equipo de Age of Serrano' });
    await expect(welcome.getByRole('button', { name: 'Entrar con Google' })).toBeVisible();
    await expect(welcome.getByText('Usa el correo con el que te han invitado.')).toBeVisible();
    await press(welcome.getByRole('button', { name: 'Volver a la portada' }));
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
});
