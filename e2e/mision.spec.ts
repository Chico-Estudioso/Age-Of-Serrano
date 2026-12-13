import { expect, type Locator, type Page, test } from '@playwright/test';

async function press(button: Locator) {
  if (test.info().project.use.hasTouch) await button.tap();
  else await button.click();
}

/** Da recursos al jugador 1 en la partida guardada (para cumplir un objetivo sin jugar). */
/**
 * Dónde queda, respecto al diálogo, la columna de los avisos y las instrucciones de arriba:
 * al lado (a su derecha) o debajo. Se mide de una vez, sin esperar a que salga un aviso
 * (cada uno dura 4 segundos).
 */
function topLayout(page: Page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('.dialog-box')!.getBoundingClientRect();
    const center = document.querySelector('.top-center')!.getBoundingClientRect();
    return {
      dialogShown: dialog.width > 0,
      beside: center.left >= dialog.right,
      below: center.top >= dialog.bottom,
      noticeInside: document.querySelector('.top-center .notice') !== null,
    };
  });
}

async function giveGold(page: Page, amount: number) {
  await page.evaluate(async (gold) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('age-of-serrano');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tx = db.transaction('estados', 'readwrite');
    const store = tx.objectStore('estados');
    const all = await new Promise<{ id: string; snapshot: string }[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as { id: string; snapshot: string }[]);
      req.onerror = () => reject(req.error);
    });
    for (const state of all) {
      const snapshot = JSON.parse(state.snapshot) as {
        world: { players: { id: number; resources: Record<string, number> }[] };
      };
      snapshot.world.players[0]!.resources.oro = gold;
      store.put({ ...state, snapshot: JSON.stringify(snapshot) });
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, amount);
}

test.describe('misiones', () => {
  test('la misión de ejemplo: su pantalla, sus objetivos y el aviso al cumplir uno', async ({
    page,
  }) => {
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Escaramuza' }));
    const menu = page.getByRole('dialog', { name: 'Escaramuza' });
    // En una misión, el rival lo pone el mapa.
    await expect(menu.getByRole('radio', { name: 'Fácil' })).toBeVisible();
    await menu.getByRole('radio', { name: 'Misión de ejemplo (misión)' }).check();
    await expect(menu.getByRole('radio', { name: 'Fácil' })).toBeHidden();
    await expect(menu.getByRole('group', { name: 'Tu raza' })).toBeHidden();
    await expect(
      menu.getByText('el rival, las razas y lo que hay que hacer los pone el mapa'),
    ).toBeVisible();
    await press(menu.getByRole('button', { name: 'Empezar', exact: true }));

    const game = page.locator('#game');
    const brief = page.getByRole('dialog', { name: 'Misión de ejemplo' });
    await expect(brief).toBeVisible();
    await expect(game).toHaveAttribute('data-paused', 'true');
    const goals = brief.getByRole('list', { name: 'Objetivos de la misión' }).getByRole('listitem');
    await expect(goals).toHaveCount(4);
    await expect(goals.nth(3)).toContainText('(secundario)');
    await expect(brief.getByText('Se acaba el tiempo en el minuto 40.')).toBeVisible();
    await press(brief.getByRole('button', { name: 'Empezar' }));
    await expect(brief).toBeHidden();
    await expect(game).toHaveAttribute('data-paused', 'false');
    await expect(game).toHaveAttribute('data-objectives', '0/4');
    // El trigger de bienvenida avisa al empezar.
    await expect(game).toHaveAttribute('data-messages', '1');
    await expect(page.getByText('Explora el valle')).toBeVisible();
    // Y lanza un diálogo del narrador; un toque pasa a la línea siguiente.
    const dialog = page.getByRole('log', { name: 'Diálogo' });
    await expect(dialog).toContainText('Narrador');
    await expect(dialog).toContainText('Este valle es tuyo');
    // El aviso y el diálogo no se tapan: los avisos van al lado del diálogo si caben (en
    // horizontal) y, si no (en vertical), debajo.
    expect(await topLayout(page)).toMatchObject({
      dialogShown: true,
      beside: true,
      noticeInside: true,
    });
    // Se toca ya: cada línea pasa sola cuando da tiempo a leerla (esta, unos 7 s), y en un equipo
    // lento girar la pantalla tarda tanto que el toque se saltaría la segunda.
    await press(dialog);
    await expect(dialog).toContainText('Construye un cuartel');
    await expect(game).toHaveAttribute('data-dialogs', '2');
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: size.height, height: size.width });
    expect(await topLayout(page)).toMatchObject({ dialogShown: true, below: true });
    await page.setViewportSize(size);

    // El menú de la partida enseña los objetivos; se guarda para darle oro.
    await press(page.getByRole('button', { name: 'Menú' }));
    const pause = page.getByRole('dialog', { name: 'Partida en pausa' });
    await expect(
      pause.getByRole('list', { name: 'Objetivos de la misión' }).getByRole('listitem'),
    ).toHaveCount(4);
    await press(pause.getByRole('button', { name: 'Guardar partida' }));
    await expect(pause.getByRole('status')).toHaveText('Partida guardada.');
    await giveGold(page, 500);

    // Al cargarla no sale otra vez la pantalla de la misión; el objetivo del oro se cumple.
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Continuar partida' }));
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(brief).toBeHidden();
    await expect(page.getByText('Objetivo cumplido: Reúne 300 de oro')).toBeVisible();
    await expect(game).toHaveAttribute('data-objectives', '1/4');
    await press(page.getByRole('button', { name: 'Menú' }));
    const done = pause
      .getByRole('list', { name: 'Objetivos de la misión' })
      .getByRole('listitem')
      .filter({ hasText: 'Reúne 300 de oro' });
    await expect(done).toHaveAttribute('data-done', 'true');
  });
});
