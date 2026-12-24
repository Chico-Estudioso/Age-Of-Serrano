import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { readZip } from '../src/editor/zip';
import { beep, phrases, skipCinematic } from './helpers';

/**
 * El panel de administrador (`?admin`, docs/PANEL_ADMIN.md), en el propio
 * ordenador (localhost: el autor), con todo guardado en el navegador.
 */

const ALDEA = readFileSync(
  new URL('../src/data/campaigns/durotan/la-aldea-tomada.json', import.meta.url),
);

/**
 * Un micrófono de mentira (un tono, para que el medidor se mueva) y dos en la
 * lista; las restricciones pedidas quedan en `window.pedido` para mirarlas.
 */
async function fakeMicrophone(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const devices = [
      { deviceId: 'mesa', groupId: 'a', kind: 'audioinput', label: 'Micrófono de mesa' },
      { deviceId: 'cascos', groupId: 'b', kind: 'audioinput', label: 'Cascos' },
    ];
    let context: AudioContext | null = null;
    const media = navigator.mediaDevices;
    media.enumerateDevices = () =>
      Promise.resolve(devices.map((d) => ({ ...d, toJSON: () => d })) as MediaDeviceInfo[]);
    media.getUserMedia = (constraints) => {
      (window as unknown as { pedido: unknown }).pedido = constraints;
      context ??= new AudioContext();
      void context.resume();
      const tone = context.createOscillator();
      tone.frequency.value = 220;
      const level = context.createGain();
      level.gain.value = 0.3;
      const out = context.createMediaStreamDestination();
      tone.connect(level).connect(out);
      tone.start();
      return Promise.resolve(out.stream);
    };
  });
}

function section(page: Page, name: string) {
  return page.getByRole('navigation', { name: 'Apartados del panel' }).getByRole('button', {
    name: new RegExp(`^${name}`),
  });
}

async function importAldea(page: Page): Promise<void> {
  await section(page, 'Niveles').click();
  await page.getByLabel('Importar…', { exact: true }).setInputFiles({
    name: 'aldea-tomada.json',
    mimeType: 'application/json',
    buffer: ALDEA,
  });
  await expect(page.getByRole('status')).toHaveText('Mapa importado: «La aldea tomada».');
}

test.describe('panel de administrador', () => {
  test.beforeEach(({ page }) => {
    page.on(
      'dialog',
      (dialog) =>
        void (dialog.type() === 'prompt' ? dialog.accept('La aldea liberada') : dialog.accept()),
    );
  });

  test('en el iPad se abre desde la portada, sin editor', async ({ page }) => {
    test.skip(!test.info().project.use.hasTouch, 'solo en el perfil táctil');
    await page.goto('/');
    await page.getByRole('button', { name: 'Panel de administrador' }).tap();
    await expect(page.getByRole('heading', { name: 'Panel de administrador' })).toBeVisible();
    await section(page, 'Niveles').tap();
    await expect(page.getByRole('heading', { name: 'Niveles', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Abrir el editor' })).toHaveCount(0);
  });

  test.describe('en el ordenador', () => {
    test.skip(({ hasTouch }) => Boolean(hasTouch), 'el editor es de escritorio');

    test('importar, duplicar, renombrar, exportar y borrar mapas', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Panel de administrador' }).click();
      await expect(page).toHaveURL(/\?admin=$/);
      await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();

      await importAldea(page);
      const maps = page.getByRole('list', { name: 'Tus mapas' });
      await expect(maps.getByRole('listitem')).toHaveCount(1);
      await expect(maps).toContainText('Misión · 3 cinemáticas · 2 diálogos');
      await expect(maps).toContainText('Se puede jugar');

      await maps.getByLabel('Más acciones de La aldea tomada').click();
      await maps.getByRole('button', { name: 'Duplicar' }).click();
      await expect(page.getByRole('status')).toHaveText(
        '«La aldea tomada» duplicado como «La aldea tomada (copia)».',
      );
      await expect(maps.getByRole('listitem')).toHaveCount(2);

      const download = page.waitForEvent('download');
      await maps.getByLabel('Más acciones de La aldea tomada (copia)').click();
      await maps.getByRole('button', { name: 'Exportar JSON' }).click();
      expect((await download).suggestedFilename()).toBe('la-aldea-tomada-copia.json');

      await maps.getByLabel('Más acciones de La aldea tomada (copia)').click();
      await maps.getByRole('button', { name: 'Renombrar…' }).click();
      await expect(page.getByRole('status')).toHaveText('Ahora se llama «La aldea liberada».');

      await maps.getByLabel('Más acciones de La aldea liberada').click();
      await maps.getByRole('button', { name: 'Borrar…' }).click();
      await expect(page.getByRole('status')).toHaveText('«La aldea liberada» borrado.');
      await expect(maps.getByRole('listitem')).toHaveCount(1);

      // Un mapa del juego se copia a los tuyos.
      await page.getByText('Mapas del juego').click();
      await page.getByRole('button', { name: 'Copiar «Prueba» a mis mapas' }).click();
      await expect(page.getByRole('status')).toHaveText(
        'Copiado a tus mapas como «Prueba (copia)».',
      );
      await page.getByPlaceholder('Buscar por nombre').fill('prue');
      await expect(maps.getByRole('listitem')).toHaveCount(1);
      await expect(maps).toContainText('Prueba (copia)');
    });

    test('las líneas sin voz se graban o se suben y entran en su mapa', async ({ page }) => {
      await page.goto('/?admin');
      await importAldea(page);
      await expect(section(page, 'Audio')).toContainText('17');

      await section(page, 'Cinemáticas').click();
      await expect(
        page.getByRole('list', { name: 'Cinemáticas de La aldea tomada' }).getByRole('listitem'),
      ).toHaveCount(3);

      await section(page, 'Audio').click();
      await page.getByLabel('Qué líneas').selectOption('sin-voz');
      const lines = page.getByRole('list', { name: 'Líneas' });
      await expect(lines.getByRole('listitem')).toHaveCount(17);
      const first = lines.getByRole('listitem').first();
      // Las de la campaña ya traen su nombre de voz: falta grabarla.
      await expect(first).toContainText('Falta la voz');
      await first.getByLabel('Subir la voz de Narrador').setInputFiles({
        name: 'narrador.wav',
        mimeType: 'audio/wav',
        buffer: beep(),
      });
      await expect(page.getByRole('status')).toContainText('Voz guardada: Narrador');
      await expect(lines.getByRole('listitem')).toHaveCount(16);
      await expect(section(page, 'Audio')).toContainText('16');
      const files = page.getByRole('list', { name: 'Archivos en este navegador' });
      await expect(files).toContainText(/voces\/la-aldea-tomada-.+-01\.m4a/);
      await expect(files).toContainText('Voz (WAV)');
      await expect(files).toContainText('La usa: La aldea tomada');

      // La voz queda en el mapa: con voz, y en su paquete.
      await page.getByLabel('Qué líneas').selectOption('con-voz');
      await expect(lines.getByRole('listitem')).toHaveCount(1);
      await expect(lines).toContainText('Con voz');
      await section(page, 'Niveles').click();
      const download = page.waitForEvent('download');
      await page.getByLabel('Más acciones de La aldea tomada').click();
      await page.getByRole('button', { name: 'Exportar paquete (ZIP)' }).click();
      const file = await download;
      const zip = Buffer.concat(await (await file.createReadStream()).toArray());
      const names = (await readZip(new Uint8Array(zip))).map((e) => e.name);
      expect(names.some((n) => /^voces\/la-aldea-tomada-.+-01\.wav$/.test(n))).toBe(true);
    });

    test('el estudio graba con pausa, con el micrófono elegido, y deja ajustar el volumen', async ({
      page,
    }) => {
      await fakeMicrophone(page);
      await page.goto('/?admin=audio');
      await importAldea(page);
      await section(page, 'Audio').click();
      await page.getByLabel('Qué líneas').selectOption('sin-voz');
      const lines = page.getByRole('list', { name: 'Líneas' });
      await expect(lines.getByRole('listitem')).toHaveCount(17);
      await lines.getByRole('button', { name: 'Grabar la línea de Narrador' }).first().click();

      const studio = page.getByRole('dialog', { name: 'Estudio de grabación' });
      await expect(studio).toBeVisible();
      await expect(studio).toContainText('Narrador:');
      const mic = studio.getByRole('combobox', { name: /^Micrófono/ });
      await expect(mic.locator('option')).toHaveText([
        'El del sistema',
        'Micrófono de mesa',
        'Cascos',
      ]);
      await mic.selectOption({ label: 'Cascos' });
      await expect
        .poll(() => page.evaluate(() => JSON.stringify((window as { pedido?: unknown }).pedido)))
        .toContain('"exact":"cascos"');
      const meter = studio.getByRole('meter', { name: 'Nivel del micrófono' });
      await expect
        .poll(async () => Number(await meter.getAttribute('aria-valuenow')))
        .toBeGreaterThan(50);

      // Grabar, pausar, seguir y parar: una sola toma.
      await studio.getByRole('button', { name: '● Grabar' }).click();
      await expect(studio.getByRole('status')).toContainText('Grabando');
      await expect(mic).toBeDisabled();
      await page.waitForTimeout(400);
      await studio.getByRole('button', { name: '❚❚ Pausar' }).click();
      await expect(studio.getByRole('status')).toContainText('En pausa');
      const paused = await studio.locator('.voice-studio-clock').textContent();
      await page.waitForTimeout(300);
      await expect(studio.locator('.voice-studio-clock')).toHaveText(paused!);
      await studio.getByRole('button', { name: '▶ Seguir' }).click();
      await page.waitForTimeout(400);
      await studio.getByRole('button', { name: '■ Parar' }).click();

      // La toma: recorte y volumen, y se guarda como WAV del juego.
      await expect(studio.getByRole('status')).toContainText('Ya está');
      const volume = studio.getByLabel('Volumen');
      await expect(volume).toBeVisible();
      await volume.fill('-3');
      await expect(studio.locator('output')).toHaveText('−3 dB');
      await expect(studio.getByText(/^De 0:0/)).toBeVisible();
      await studio.getByRole('button', { name: 'Guardar' }).click();
      await expect(studio).toHaveCount(0);
      await expect(page.getByRole('status')).toContainText('Voz guardada: Narrador');
      await expect(lines.getByRole('listitem')).toHaveCount(16);
      await expect(page.getByRole('list', { name: 'Archivos en este navegador' })).toContainText(
        'Voz (WAV)',
      );
      // El micrófono elegido se recuerda para la próxima vez.
      expect(await page.evaluate(() => localStorage.getItem('age-of-serrano/microfono'))).toBe(
        'cascos',
      );
    });

    test('una voz ya grabada se edita: silencios, trozos, ruido y volumen, y se puede deshacer', async ({
      page,
    }) => {
      const status = page.getByRole('status');
      await page.goto('/?admin');
      await importAldea(page);
      await section(page, 'Audio').click();
      const first = page.getByRole('list', { name: 'Líneas' }).getByRole('listitem').first();
      const text = first.getByRole('textbox');
      await expect(first.getByRole('button', { name: /^Editar la voz de/ })).toHaveCount(0);
      // Dos frases con ruido de fondo y casi dos segundos entre ellas.
      await first.getByLabel(/^Subir la voz de/).setInputFiles({
        name: 'voz.wav',
        mimeType: 'audio/wav',
        buffer: phrases(),
      });
      await expect(status).toContainText('Voz guardada');

      const studio = page.getByRole('dialog', { name: 'Estudio de grabación' });
      const edit = first.getByRole('button', { name: /^Editar la voz de/ });
      const said = studio.getByRole('status');
      const press = (name: string) => studio.getByRole('button', { name, exact: true }).click();
      const length = async () => {
        const range = await studio.getByText(/^De 0:/).textContent();
        const [, minutes, seconds] = /dura (\d+):([\d,]+)$/.exec(range!)!;
        return Number(minutes) * 60 + Number(seconds!.replace(',', '.'));
      };

      // Se abre tal como está, sin pedir el micrófono y sin nada que guardar.
      await edit.click();
      await expect(said).toContainText('La voz guardada');
      const whole = await length();
      expect(whole).toBeCloseTo(5, 0);
      await expect(studio.getByRole('button', { name: 'Guardar' })).toBeDisabled();
      await expect(studio.getByRole('button', { name: '↶ Deshacer' })).toBeDisabled();

      // Quitar silencios quita de verdad la pausa larga, y se puede deshacer.
      await press('Quitar silencios');
      await expect(said).toContainText(
        /^Silencios quitados: 2,\d s menos \(y una pausa larga, más corta\)/,
      );
      const short = await length();
      expect(short).toBeLessThan(whole - 2);
      await press('Quitar silencios');
      await expect(said).toHaveText('No hay silencios que quitar.');
      await press('↶ Deshacer');
      expect(await length()).toBe(whole);
      await press('Quitar silencios');

      // Un trozo elegido en la onda se escucha, se silencia o se corta.
      const wave = studio.locator('.voice-wave');
      const box = (await wave.boundingBox())!;
      const drag = async (from: number, to: number) => {
        await page.mouse.move(box.x + box.width * from, box.y + 50);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * to, box.y + 50, { steps: 4 });
        await page.mouse.up();
      };
      await expect(studio.getByRole('button', { name: 'Cortar' })).toBeDisabled();
      await drag(0.6, 0.8);
      await expect(studio.getByText(/^Trozo de 0:/)).toBeVisible();
      await expect(studio.getByRole('button', { name: '▶ Escuchar el trozo' })).toBeVisible();
      await press('Silenciar');
      await expect(said).toContainText('En silencio: ');
      expect(await length()).toBe(short);
      await drag(0.6, 0.8);
      await press('Cortar');
      await expect(said).toContainText(/^Cortado: 0,\d s menos/);
      const cut = await length();
      expect(cut).toBeLessThan(short - 0.3);

      // El ruido y el volumen.
      await studio.getByLabel('Quitar el ruido de fondo').selectOption('Normal');
      await expect(said).toContainText('Ruido de fondo quitado');
      await studio.getByLabel('Volumen').fill('-12');
      await expect(studio.locator('output')).toHaveText('−12 dB');
      await press('Igualar volumen');
      await expect(said).toContainText('Volumen igualado al de las demás voces');
      await expect(studio.locator('output')).not.toHaveText('−12 dB');
      await press('Guardar');
      await expect(studio).toHaveCount(0);
      await expect(status).toContainText('Voz cambiada');
      await expect(status).toContainText('La de antes está en la papelera');

      // Al volver a abrirla está como se guardó; y si se cambió el texto, sigue avisando.
      await edit.click();
      await expect(said).toContainText('La voz guardada');
      expect(await length()).toBeCloseTo(cut, 0);
      await press('Cancelar');
      await text.fill('Otra frase distinta.');
      await text.press('Enter');
      await expect(first).toContainText('Dice otro texto');
      await edit.click();
      await expect(said).toContainText('La voz guardada');
      await studio.getByLabel('Volumen').fill('3');
      await press('Guardar');
      await expect(status).toContainText('Voz cambiada');
      await expect(first).toContainText('Dice otro texto');
    });

    test('la copia de seguridad se lleva todo a otro navegador', async ({ page, browser }) => {
      await page.goto('/?admin');
      await importAldea(page);
      await section(page, 'Inicio').click();
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Exportar todo (ZIP)' }).click();
      const file = await download;
      expect(file.suggestedFilename()).toMatch(/^age-of-serrano-copia-\d{4}-\d{2}-\d{2}\.zip$/);
      const zip = Buffer.concat(await (await file.createReadStream()).toArray());

      const other = await browser.newContext({ viewport: page.viewportSize()! });
      const there = await other.newPage();
      there.on('dialog', (dialog) => void dialog.accept());
      await there.goto('/?admin');
      await expect(there.getByRole('heading', { name: 'Inicio' })).toBeVisible();
      await there.getByLabel('Importar una copia…').setInputFiles({
        name: file.suggestedFilename(),
        mimeType: 'application/zip',
        buffer: zip,
      });
      await expect(there.getByRole('status')).toHaveText(
        'Copia importada: 1 mapa, 0 campañas y 0 archivos.',
      );
      await section(there, 'Niveles').click();
      await expect(there.getByRole('list', { name: 'Tus mapas' })).toContainText('La aldea tomada');
      await other.close();
    });

    test('la música se sube en el panel y suena en la portada y en una misión', async ({
      page,
    }) => {
      await page.goto('/?admin=audio');
      await page.getByLabel('Subir música').setInputFiles({
        name: 'Calma total.wav',
        mimeType: 'audio/wav',
        buffer: beep(),
      });
      await expect(page.getByRole('status')).toHaveText('Música guardada: calma-total.');
      const music = page.getByRole('list', { name: 'Música' });
      await expect(music.getByText('calma-total', { exact: true })).toBeVisible();
      await expect(music).toContainText('Música (WAV)');
      await expect(music).toContainText('Sin usar');
      // Las voces, retratos e ilustraciones van aparte.
      await expect(page.getByRole('list', { name: 'Archivos en este navegador' })).toContainText(
        'No hay voces, retratos ni ilustraciones',
      );

      await page.getByLabel('Música de la portada').selectOption('pista:calma-total');
      await expect(page.getByRole('status')).toHaveText('En la portada sonará «calma-total».');
      await expect(page.getByLabel('Volumen de la música de la portada')).toHaveValue('80');
      await expect(music).toContainText('Suena en: la portada');

      // En la portada empieza con el primer toque y se va al empezar la partida.
      await page.getByRole('button', { name: 'Volver a la portada' }).click();
      const body = page.locator('body');
      await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
      // El botón ya viene en el HTML: sin esperar al programa, el toque se perdería.
      await page.waitForLoadState();
      await expect(body).not.toHaveAttribute('data-menu-music');
      await page.locator('#game').click({ position: { x: 10, y: 10 } });
      await expect(body).toHaveAttribute('data-menu-music', 'calma-total');
      await page.getByRole('button', { name: 'Toca para empezar' }).click();
      await expect(body).toHaveAttribute('data-scene', 'partida');
      await expect(body).not.toHaveAttribute('data-menu-music');

      // Como música de una misión: en el editor, Mapa → Música, y al probarla suena.
      await page.goto('/?admin=niveles');
      await page.getByText('Mapas del juego').click();
      await page.getByRole('button', { name: 'Copiar «Prueba» a mis mapas' }).click();
      await page.getByRole('button', { name: 'Editar «Prueba (copia)»' }).click();
      await expect(body).toHaveAttribute('data-scene', 'editor');
      await page.getByRole('button', { name: 'Jugadores y misión' }).click();
      const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
      await panel.locator('summary', { hasText: 'Música' }).click();
      await panel.locator('[data-key="mapa-musica"]').selectOption('pista:calma-total');
      await expect(panel.locator('[data-key="mapa-volumen"]')).toHaveValue('80');
      await page.getByRole('button', { name: 'Probar el mapa' }).click();
      await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
      await expect(body).toHaveAttribute('data-scene', 'partida');
      // La del navegador (un blob), no la sintetizada del juego.
      await expect(page.locator('#game')).toHaveAttribute('data-music', /^pista:blob:/);
      await expect(body).not.toHaveAttribute('data-menu-music');
    });

    test('una cinemática con su música: la de la misión calla y vuelve donde iba al acabar', async ({
      page,
    }) => {
      await page.goto('/?admin=niveles');
      await page.getByText('Mapas del juego').click();
      await page.getByRole('button', { name: 'Copiar «Prueba» a mis mapas' }).click();
      await page.getByRole('button', { name: 'Editar «Prueba (copia)»' }).click();
      const body = page.locator('body');
      await expect(body).toHaveAttribute('data-scene', 'editor');

      // El mapa, con una cinemática al empezar que pone su propia música y la baja con la voz.
      await page.locator('.editor-menu summary').click();
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Exportar JSON' }).click();
      const map = JSON.parse(
        Buffer.concat(await (await (await download).createReadStream()).toArray()).toString(),
      );
      map.cinematics = [
        {
          id: 'llegada',
          name: 'Llegada',
          actors: [],
          events: [
            { type: 'camera', at: 0, x: 16, y: 16 },
            { type: 'track', at: 0, track: 'tension', volume: 0.9, fade: 1, duck: 0.3 },
            { type: 'line', at: 1, duration: 20, character: 'narrador', text: 'Llegan.' },
          ],
        },
      ];
      map.triggers = [
        {
          id: 'ver',
          event: { type: 'start' },
          actions: [{ type: 'cinematic', cinematic: 'llegada' }],
        },
      ];
      await page.locator('.editor-menu input[type="file"]').setInputFiles({
        name: 'con-cinematica.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(map)),
      });
      await expect(page.locator('#editor')).toHaveAttribute(
        'data-triggers',
        'triggers:1,variables:0',
      );

      // Las dos pistas, subidas desde el editor: la última queda de música del mapa.
      await page.getByRole('button', { name: 'Jugadores y misión' }).click();
      const panel = page.getByRole('complementary', { name: 'Jugadores y misión' });
      await panel.locator('summary', { hasText: 'Música' }).click();
      for (const name of ['Tension.wav', 'Mision.wav']) {
        await panel.getByLabel('Subir la música del mapa').setInputFiles({
          name,
          mimeType: 'audio/wav',
          buffer: beep(),
        });
      }
      await expect(panel.locator('[data-key="mapa-musica"]')).toHaveValue('pista:mision');

      await page.getByRole('button', { name: 'Probar el mapa' }).click();
      await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
      await expect(body).toHaveAttribute('data-scene', 'partida');
      const game = page.locator('#game');
      await expect(page.getByRole('dialog', { name: 'Cinemática' })).toBeVisible();
      await expect(game).toHaveAttribute('data-cinematic-music', /^pista:blob:/);
      await expect(game).toHaveAttribute('data-music', 'nada');

      // Al saltarla se va la suya y vuelve la de la misión.
      await skipCinematic(page);
      await expect(game).toHaveAttribute('data-cinematic-music', 'nada');
      await expect(game).toHaveAttribute('data-music', /^pista:blob:/);
    });

    test('el texto de una línea se cambia en Audio y en el estudio, y sigue al poner la campaña al día', async ({
      page,
    }) => {
      await fakeMicrophone(page);
      await page.goto('/?admin=campanas');
      await page.getByText('Campañas del juego').click();
      const copy = page.getByRole('button', {
        name: 'Copiar «Campaña de ejemplo» a mis campañas',
      });
      await copy.click();
      await expect(page.getByRole('status')).toContainText('Copiada a tus campañas');

      await section(page, 'Audio').click();
      await page.getByLabel('De qué mapa').selectOption({ label: 'La llegada' });
      const first = page.getByRole('list', { name: 'Líneas' }).getByRole('listitem').first();
      const text = first.getByRole('textbox', { name: 'Texto de la línea de Narrador' });
      await expect(text).toHaveValue(/^Esta es la campaña de ejemplo/);
      await expect(first).toContainText('Solo subtítulo');

      // En la lista: se guarda con Intro, y la línea ya tiene nombre de voz.
      await text.fill('Bienvenido a la campaña de ejemplo.');
      await text.press('Enter');
      await expect(page.getByRole('status')).toHaveText(
        'Texto cambiado: Narrador, «Bienvenido a la campaña de ejemplo.».',
      );
      await expect(text).toHaveValue('Bienvenido a la campaña de ejemplo.');
      await expect(first).toContainText('Falta la voz');
      await expect(
        page.getByRole('button', { name: 'Copiar los textos cambiados (1)' }),
      ).toBeVisible();

      // Vacío no vale: vuelve a lo que había.
      await text.fill('   ');
      await text.press('Enter');
      await expect(page.getByRole('status')).toHaveText(
        'El texto de una línea no puede quedar vacío.',
      );
      await expect(text).toHaveValue('Bienvenido a la campaña de ejemplo.');

      // En el estudio: el mismo texto, y al cambiarlo cambia también en la lista.
      await first.getByRole('button', { name: 'Grabar la línea de Narrador' }).click();
      const studio = page.getByRole('dialog', { name: 'Estudio de grabación' });
      const inStudio = studio.getByRole('textbox', { name: 'Texto de la línea' });
      await expect(inStudio).toHaveValue('Bienvenido a la campaña de ejemplo.');
      await inStudio.fill('Bienvenida, Durotan, a la campaña de ejemplo.');
      await studio.getByRole('button', { name: 'Cancelar' }).click();
      await expect(studio).toHaveCount(0);
      await expect(page.getByRole('status')).toHaveText(
        'Texto cambiado: Narrador, «Bienvenida, Durotan, a la campaña de ejemplo.».',
      );
      await expect(text).toHaveValue('Bienvenida, Durotan, a la campaña de ejemplo.');

      // Al volver a traer la campaña del juego, tu texto se queda.
      await section(page, 'Campañas').click();
      await page.getByLabel('Más acciones de «Campaña de ejemplo» del juego').click();
      await page.getByRole('button', { name: 'Volver a traerla del juego' }).click();
      await expect(page.getByRole('status')).toContainText('las voces y tus textos siguen ahí.');
      await section(page, 'Audio').click();
      await page.getByLabel('De qué mapa').selectOption({ label: 'La llegada' });
      await expect(text).toHaveValue('Bienvenida, Durotan, a la campaña de ejemplo.');
    });

    test('si cambia el texto de una línea ya grabada, avisa de que su voz dice otra cosa', async ({
      page,
    }) => {
      const status = page.getByRole('status');
      await page.goto('/?admin');
      await importAldea(page);
      await section(page, 'Audio').click();
      const lines = page.getByRole('list', { name: 'Líneas' }).getByRole('listitem');
      const first = lines.first();
      const text = first.getByRole('textbox');
      const said = await text.inputValue();
      await first.getByLabel(/^Subir la voz de/).setInputFiles({
        name: 'voz.wav',
        mimeType: 'audio/wav',
        buffer: beep(),
      });
      await expect(status).toContainText('Voz guardada');
      await expect(first).not.toContainText('Dice otro texto');

      // Con otro texto, lo dice la línea, el estado y «Lo que falta».
      await text.fill('Aquí ya no queda nadie.');
      await text.press('Enter');
      await expect(status).toContainText('Su voz sigue diciendo lo de antes');
      await expect(first).toContainText('Dice otro texto');
      await expect(first).toContainText(`La voz dice: «${said}»`);
      await section(page, 'Inicio').click();
      const todo = page.getByRole('listitem').filter({ hasText: '1 voz dice otro texto' });
      await todo.getByRole('button', { name: 'Revisar' }).click();
      await expect(page.getByLabel('Qué líneas')).toHaveValue('otro-texto');
      await expect(lines).toHaveCount(1);

      // Se acuerda al volver a abrir el panel, y «Vale así» lo da por bueno.
      await page.reload();
      await page.getByLabel('Qué líneas').selectOption('otro-texto');
      await expect(lines).toHaveCount(1);
      await first.getByRole('button', { name: /vale para el texto de ahora$/ }).click();
      await expect(status).toContainText('Vale así');
      await expect(page.getByText('Ninguna línea es así.')).toBeVisible();
      await page.getByLabel('Qué líneas').selectOption('con-voz');
      await expect(lines).toHaveCount(1);
      await expect(first).not.toContainText('Dice otro texto');
    });

    test('poner al día junta tus cambios con los del juego y pregunta lo que cambiasteis los dos', async ({
      page,
    }) => {
      await page.goto('/?admin=campanas');
      await page.getByText('Campañas del juego').click();
      await page
        .getByRole('button', { name: 'Copiar «Campaña de ejemplo» a mis campañas' })
        .click();
      await expect(page.getByRole('status')).toContainText('Copiada a tus campañas');

      // En «La llegada» cambias la descripción (solo tú) y el trigger «bienvenida»;
      // como si el juego también hubiera cambiado ese trigger desde tu copia, se
      // toca su huella. Y el juego trae una versión nueva.
      const firstMap = await page.evaluate(async () => {
        const key = 'age-of-serrano/editor-campanas';
        const drafts = JSON.parse(localStorage.getItem(key)!) as {
          missions: string[];
          source: { version: string; game: Record<string, Record<string, string>> };
        }[];
        const draft = drafts[0]!;
        const id = draft.missions[0]!;
        draft.source.version = 'antigua';
        draft.source.game[id]!['trigger:bienvenida'] = '00000000';
        localStorage.setItem(key, JSON.stringify(drafts));
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('age-of-serrano-mapas');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const row = await new Promise<{ id: string; json: string }>((resolve) => {
          const req = db.transaction('mapas').objectStore('mapas').get(id);
          req.onsuccess = () => resolve(req.result as { id: string; json: string });
        });
        const map = JSON.parse(row.json) as {
          description: string;
          triggers: { id: string; name: string }[];
        };
        map.description = 'Mi descripción';
        map.triggers.find((t) => t.id === 'bienvenida')!.name = 'La bienvenida mía';
        await new Promise<void>((resolve) => {
          const tx = db.transaction('mapas', 'readwrite');
          tx.objectStore('mapas').put({ id, json: JSON.stringify(map) });
          tx.oncomplete = () => resolve();
        });
        return id;
      });
      await page.reload();
      await page.getByText('Campañas del juego').click();
      await page
        .getByRole('button', { name: 'Poner al día mi copia de «Campaña de ejemplo»' })
        .click();

      // Solo pregunta por el trigger: la descripción la cambiaste solo tú.
      const dialog = page.getByRole('dialog', { name: 'Poner al día «Campaña de ejemplo»' });
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText('Estas partes las habéis cambiado los dos');
      const pieces = dialog.locator('fieldset');
      await expect(pieces).toHaveCount(1);
      const piece = dialog.getByRole('group', { name: 'Trigger «Bienvenida»' });
      await expect(piece).toContainText('Cambia: nombre.');
      await expect(piece).toContainText('«La bienvenida mía»: 0 condiciones y 1 acción');
      // Empieza con lo del juego elegido; te quedas con lo tuyo.
      await expect(piece.getByRole('radio', { name: /^Lo del juego/ })).toBeChecked();
      await piece.getByRole('radio', { name: /^Lo tuyo/ }).check();
      await dialog.getByRole('button', { name: 'Poner al día' }).click();
      await expect(dialog).toHaveCount(0);
      await expect(page.getByRole('status')).toHaveText(
        'Puesta al día: «Campaña de ejemplo» (0 mapas cambiados y 0 nuevos; se quedan 2 cambios tuyos). Ya está al día con la del juego; las voces y tus textos siguen ahí. En Inicio hay una copia de cómo estaba.',
      );
      await expect(page.getByLabel('Tu copia de «Campaña de ejemplo» está al día')).toBeVisible();

      const stored = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('age-of-serrano-mapas');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const row = await new Promise<{ json: string }>((resolve) => {
          const req = db.transaction('mapas').objectStore('mapas').get(id);
          req.onsuccess = () => resolve(req.result as { json: string });
        });
        const map = JSON.parse(row.json) as {
          description: string;
          triggers: { id: string; name: string }[];
        };
        return { description: map.description, name: map.triggers[0]!.name };
      }, firstMap);
      expect(stored).toEqual({ description: 'Mi descripción', name: 'La bienvenida mía' });

      // «Volver a traerla del juego» lo compara todo: salen las dos y se puede volver a lo del juego.
      await page.getByLabel('Más acciones de «Campaña de ejemplo» del juego').click();
      await page.getByRole('button', { name: 'Volver a traerla del juego' }).click();
      await expect(dialog).toContainText('Estas son las partes en que tu copia es distinta');
      await expect(dialog.locator('fieldset')).toHaveCount(2);
      await expect(dialog).toContainText('Cambia: descripción.');
      await dialog.getByRole('button', { name: 'Cancelar' }).click();
      await expect(page.getByRole('status')).toHaveText(
        '«Campaña de ejemplo» sigue como estaba: no se ha puesto al día.',
      );
    });

    test('nada se pierde: papelera, copias automáticas y mapas que faltan al poner al día', async ({
      page,
    }) => {
      const status = page.getByRole('status');
      const voices = page.getByRole('list', { name: 'Archivos en este navegador' });
      await page.goto('/?admin=campanas');
      await page.getByText('Campañas del juego').click();
      await page
        .getByRole('button', { name: 'Copiar «Campaña de ejemplo» a mis campañas' })
        .click();
      await expect(status).toContainText('Copiada a tus campañas');

      // Una voz grabada para «La llegada» y un texto cambiado.
      await section(page, 'Audio').click();
      await page.getByLabel('De qué mapa').selectOption({ label: 'La llegada' });
      const line = page.getByRole('list', { name: 'Líneas' }).getByRole('listitem').first();
      await line.getByLabel(/^Subir la voz de/).setInputFiles({
        name: 'voz.wav',
        mimeType: 'audio/wav',
        buffer: beep(),
      });
      await expect(status).toContainText('Voz guardada');
      await expect(voices).toContainText('La usa: La llegada');

      // Se borra el mapa: la voz se queda, y dice de quién es.
      const removeMap = async (name: string) => {
        await section(page, 'Niveles').click();
        await page.getByLabel(`Más acciones de ${name}`, { exact: true }).click();
        await page.getByRole('button', { name: 'Borrar…' }).click();
        await expect(status).toHaveText(`«${name}» borrado.`);
      };
      await removeMap('La llegada');
      await section(page, 'Audio').click();
      await expect(voices).toContainText('Falta su mapa');
      // El mapa que estaba elegido ya no está: salen las líneas de todos.
      await expect(page.getByLabel('De qué mapa')).toHaveValue('');
      await expect(page.getByRole('heading', { name: 'Líneas (5 de 5)' })).toBeVisible();
      await expect(voices).toContainText('Es de «La llegada», del juego');

      // Y se borra también la voz: las dos cosas, a la papelera.
      await voices.getByRole('button', { name: 'Borrar…' }).click();
      await expect(status).toContainText('.m4a borrado.');
      await section(page, 'Inicio').click();
      await page.getByText(/^Papelera \(2/).click();
      const trash = page.getByRole('list', { name: 'Papelera' });
      await expect(trash.getByRole('listitem')).toHaveCount(2);
      await page.getByRole('button', { name: 'Recuperar el archivo que falta' }).click();
      await expect(status).toContainText('Recuperado: voces/');
      await expect(trash.getByRole('listitem')).toHaveCount(1);

      // La campaña dice qué mapa le falta y lo recupera de la papelera.
      await section(page, 'Campañas').click();
      const steps = page.getByRole('list', { name: 'Pasos de «Campaña de ejemplo»' });
      await expect(steps.getByRole('listitem').first()).toContainText('ya no está en Niveles');
      await steps.getByRole('button', { name: 'Recuperar «La llegada»' }).click();
      await expect(status).toHaveText('De vuelta en «Campaña de ejemplo»: «La llegada».');
      await expect(steps.getByRole('listitem').first()).toContainText('Voces: 1 de');

      // Al poner al día con dos mapas borrados, avisa y vuelven los dos: uno de la
      // papelera y el otro (con la papelera vacía) del juego.
      await removeMap('El cuartel');
      await section(page, 'Inicio').click();
      await page.getByRole('button', { name: 'Vaciar la papelera' }).click();
      await expect(status).toHaveText('Papelera vacía.');
      await removeMap('El asalto');
      await page.evaluate(() => {
        const key = 'age-of-serrano/editor-campanas';
        const drafts = JSON.parse(localStorage.getItem(key)!) as { source?: { version: string } }[];
        for (const d of drafts) if (d.source) d.source.version = 'antigua';
        localStorage.setItem(key, JSON.stringify(drafts));
      });
      await page.reload();
      await section(page, 'Campañas').click();
      await page.getByText('Campañas del juego').click();
      const asked = page.waitForEvent('dialog');
      await page
        .getByRole('button', { name: 'Poner al día mi copia de «Campaña de ejemplo»' })
        .click();
      const question = (await asked).message();
      expect(question).toContain('le faltan 2 mapas');
      expect(question).toContain('«El cuartel»: vuelve como está en el juego');
      expect(question).toContain('«El asalto»: vuelve de la papelera');
      await expect(status).toContainText('Puesta al día: «Campaña de ejemplo»');
      await expect(steps.getByRole('listitem')).toHaveText([
        /La llegada\s*Misión 1/,
        /El cuartel\s*Misión 2/,
        /El asalto\s*Misión 3/,
      ]);

      // Y hay una copia de cómo estaba antes: se vuelve a ella.
      await section(page, 'Inicio').click();
      await page.getByText('Copias automáticas (1)').click();
      const copies = page.getByRole('list', { name: 'Copias automáticas' });
      await expect(copies).toContainText('Antes de poner al día «Campaña de ejemplo»');
      await copies.getByRole('button', { name: /^Volver a la copia/ }).click();
      await expect(status).toContainText('Todo vuelve a estar como el');
      await section(page, 'Campañas').click();
      await expect(steps.getByRole('listitem').nth(1)).toContainText('ya no está en Niveles');
    });

    test('las campañas se montan en el panel: copiar, ordenar, escenas, añadir y jugar', async ({
      page,
    }) => {
      await page.goto('/?admin=campanas');
      await page.getByText('Campañas del juego').click();
      await page
        .getByRole('button', { name: 'Copiar «Campaña de ejemplo» a mis campañas' })
        .click();
      await expect(page.getByRole('status')).toHaveText(
        'Copiada a tus campañas: «Campaña de ejemplo» (3 pasos). Sus mapas están en Niveles.',
      );
      const campaigns = page.getByRole('list', { name: 'Tus campañas' });
      const steps = campaigns.getByRole('list', { name: 'Pasos de «Campaña de ejemplo»' });
      await expect(steps.getByRole('listitem')).toHaveText([
        /La llegada\s*Misión 1/,
        /El cuartel\s*Misión 2/,
        /El asalto\s*Misión 3/,
      ]);
      await expect(campaigns).toContainText('Se puede jugar');
      await expect(campaigns).toContainText('Voces: 0 de');

      // Recién copiada, está al día: abajo no ofrece ponerla al día.
      const upToDate = page.getByLabel('Tu copia de «Campaña de ejemplo» está al día');
      const refresh = page.getByRole('button', {
        name: 'Poner al día mi copia de «Campaña de ejemplo»',
      });
      await expect(upToDate).toBeVisible();
      await expect(refresh).toHaveCount(0);

      // Si el juego cambia la campaña (aquí, como si la copia fuera de una versión
      // anterior), vuelve el botón; al ponerla al día, en su sitio y sin repetir
      // sus mapas, vuelve a estar al día.
      await page.evaluate(() => {
        const key = 'age-of-serrano/editor-campanas';
        const drafts = JSON.parse(localStorage.getItem(key)!) as { source?: { version: string } }[];
        for (const d of drafts) if (d.source) d.source.version = 'antigua';
        localStorage.setItem(key, JSON.stringify(drafts));
      });
      await page.reload();
      await page.getByText('Campañas del juego').click();
      await expect(
        page.getByText('El juego trae cambios desde tu última puesta al día.'),
      ).toBeVisible();
      await refresh.click();
      await expect(page.getByRole('status')).toHaveText(
        'Puesta al día: «Campaña de ejemplo» (0 mapas cambiados y 0 nuevos). Ya está al día con la del juego; las voces y tus textos siguen ahí. En Inicio hay una copia de cómo estaba.',
      );
      await expect(upToDate).toBeVisible();
      await expect(refresh).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Jugar «Campaña de ejemplo»' })).toHaveCount(1);
      await expect(steps.getByRole('listitem')).toHaveCount(3);

      // Bajar un paso: cambia el orden y el foco sigue en su botón.
      await steps.getByRole('button', { name: 'Bajar «La llegada»' }).click();
      await expect(steps.getByRole('listitem').first()).toContainText('El cuartel');
      await expect(steps.getByRole('button', { name: 'Bajar «La llegada»' })).toBeFocused();
      await steps.getByRole('button', { name: 'Subir «La llegada»' }).click();
      await expect(steps.getByRole('listitem').first()).toContainText('La llegada');

      // Una escena no cuenta como misión; la aldea, solo en misiones.
      await steps.getByRole('checkbox', { name: '«El cuartel» es una escena' }).check();
      await expect(steps.getByRole('listitem')).toHaveText([
        /La llegada\s*Misión 1/,
        /El cuartel\s*Escena/,
        /El asalto\s*Misión 2/,
      ]);
      await expect(
        steps.getByRole('checkbox', { name: '«El cuartel» lleva a la aldea al ganarla' }),
      ).toHaveCount(0);
      await steps
        .getByRole('checkbox', { name: '«El asalto» lleva a la aldea al ganarla' })
        .check();
      await expect(steps.getByRole('listitem').last()).toContainText('lleva a la aldea');
      await expect(campaigns).toContainText('2 misiones y 1 escena');

      // Una campaña nueva con un mapa guardado (desde aquí o desde Niveles).
      await page.getByRole('button', { name: 'Nueva campaña' }).click();
      await expect(page.getByRole('status')).toHaveText(
        'Campaña «La aldea liberada» creada: añádele tus mapas guardados.',
      );
      await expect(page.getByLabel('Mapa para añadir a «La aldea liberada»')).toBeFocused();
      await page.getByLabel('Mapa para añadir a «La aldea liberada»').selectOption('El asalto');
      await page.getByRole('button', { name: 'Añadir a «La aldea liberada»' }).click();
      await expect(page.getByRole('status')).toHaveText(
        '«El asalto» añadido a «La aldea liberada» (paso 1).',
      );
      await section(page, 'Niveles').click();
      const maps = page.getByRole('list', { name: 'Tus mapas' });
      await maps.getByLabel('Más acciones de La llegada').click();
      await maps.getByRole('button', { name: 'Añadir a la campaña «La aldea liberada»' }).click();
      await section(page, 'Campañas').click();
      const mine = campaigns.getByRole('list', { name: 'Pasos de «La aldea liberada»' });
      await expect(mine.getByRole('listitem')).toHaveText([/El asalto/, /La llegada/]);
      await mine.getByLabel('Más acciones de El asalto').click();
      await mine.getByRole('button', { name: 'Quitar de la campaña' }).click();
      await expect(page.getByRole('status')).toHaveText(
        '«El asalto» quitado de «La aldea liberada». El mapa sigue en Niveles.',
      );
      await expect(mine.getByRole('listitem')).toHaveText([/La llegada\s*Misión 1/]);

      // Se juega desde el panel y se vuelve a él.
      await page.getByRole('button', { name: 'Jugar «Campaña de ejemplo»' }).click();
      await page.getByRole('button', { name: 'Toca para empezar la misión 1' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
      await page
        .getByRole('dialog', { name: 'La llegada' })
        .getByRole('button', { name: 'Empezar' })
        .click();
      await page.getByRole('button', { name: 'Menú' }).click();
      await page.getByRole('button', { name: 'Volver al panel' }).click();
      await expect(page).toHaveURL(/\?admin=campanas$/);
      await expect(
        campaigns.getByRole('list', { name: 'Pasos de «Campaña de ejemplo»' }),
      ).toBeVisible();
    });

    test('lo que se abre desde el panel vuelve a él: el editor y la prueba', async ({ page }) => {
      await page.goto('/?admin=niveles');
      await page.getByText('Mapas del juego').click();
      await page.getByRole('button', { name: 'Copiar «Prueba» a mis mapas' }).click();
      await expect(page.getByRole('status')).toHaveText(
        'Copiado a tus mapas como «Prueba (copia)».',
      );

      await page.getByRole('button', { name: 'Editar «Prueba (copia)»' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
      await expect(page.locator('.editor-name input')).toHaveValue('Prueba (copia)');
      await expect(page.locator('.editor-saved')).toHaveText('Guardado');
      await page.getByRole('button', { name: 'Salir' }).click();
      await expect(page).toHaveURL(/\?admin=niveles$/);
      await expect(page.getByRole('heading', { name: 'Niveles', exact: true })).toBeVisible();

      await page.getByRole('button', { name: 'Probar «Prueba (copia)»' }).click();
      await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
      await page.getByRole('button', { name: 'Menú' }).click();
      await page.getByRole('button', { name: 'Volver al panel' }).click();
      await expect(page).toHaveURL(/\?admin=niveles$/);
      await expect(page.getByRole('heading', { name: 'Niveles', exact: true })).toBeVisible();

      // Desde la portada, el editor vuelve a la portada como siempre.
      await page.getByRole('button', { name: 'Volver a la portada' }).click();
      await page.getByRole('button', { name: 'Editor de niveles' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
      await page.getByRole('button', { name: 'Salir' }).click();
      await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    });
  });
});
