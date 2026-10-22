# Estrategia de pruebas

No hay iPad disponible por ahora. Capas:
1. Simulación: Vitest, determinista con semilla.
2. Carga sin pantalla: 300 unidades, presupuesto de ms por tick (a fijar en Fase 1).
3. Entrada táctil: Playwright con WebKit y perfil de iPad, eventos táctiles sintéticos.
4. Capturas de pantalla de escenas clave.
5. Presupuestos conservadores de memoria, texturas y número de unidades.
6. Lo no verificable se anota en ROADMAP.md, "Pendiente de validar en iPad real", y se pasa en docs/IPAD_CHECKLIST.md cuando haya dispositivo.
La emulación de WebKit no sustituye a un iPad real.

## Cómo se ejecutan

- Unitarios: `npm test`. Viven junto al código (`src/**/*.test.ts`) o en `tests/`.
- Determinismo: `src/sim/world.test.ts` ejecuta 2000 ticks con órdenes aleatorias (sacadas del RNG con semilla) y compara la huella del estado; `src/sim/snapshot.test.ts` guarda a mitad de partida, recarga desde JSON y comprueba que el final es idéntico al de la partida sin cortes.
- Arquitectura: `tests/architecture.test.ts` comprueba que la regla de ESLint impide a `src/sim` importar render, input, ui, editor, audio o PixiJS, y usar `Math.random`, `Date` o APIs del navegador. Además, `src/sim/tsconfig.json` compila la simulación sin los tipos del DOM.
- Arte: `tests/art-atlas.test.ts` comprueba que cada atlas de `public/art/` tiene todas las animaciones, direcciones y fotogramas de `tools/art/config.json`, con su capa de equipo y su ancla.
- E2E: `npm run test:e2e`, contra el build de producción (`vite preview`). Proyectos:
  - `chromium-escritorio`: Chrome de escritorio con ratón.
  - `webkit-ipad`: WebKit con perfil de iPad 10.ª gen en horizontal (1180 x 820, táctil). Playwright no trae ese perfil; se deriva del iPad (gen 7).
- IA: `tests/ai.test.ts` juega partidas enteras sin pantalla: la IA desarrolla su economía, ataca a quien no se defiende, la difícil crece más que la fácil y una partida IA contra IA de 15 minutos en Valle es determinista y acaba en ataques.
- Escaramuza: `src/sim/outcome.test.ts` comprueba la victoria y la derrota por conquista, `src/game/skirmish.test.ts` lee y escribe lo elegido en la dirección y genera el mapa aleatorio, y `e2e/escaramuza.spec.ts` usa el menú de verdad (mapa aleatorio pequeño, semilla y rival) y comprueba "¡Victoria!" y "Derrota" cargando una partida guardada a la que se le ha quitado todo a un jugador.
- Editor: `src/editor/map-doc.test.ts` comprueba el mapa nuevo (válido para el juego), el pincel, pintar terreno, subir, bajar y allanar, y poner, mover y quitar cosas con los motivos por los que no caben; `e2e/editor.spec.ts` abre el editor en Chromium de escritorio, pinta agua con su tecla, sube una casilla, cambia el pincel y hace un mapa nuevo de arena (lo comprueba con `data-terrain`, `data-max-height` y `data-size` de `#editor`); en otra prueba escribe el nombre sin cambiar de herramienta, pone un centro urbano, no deja poner otro encima, pone un aldeano y una fila de árboles arrastrando, y mueve y borra el aldeano (con `data-objects`). Otra prueba hace una misión: un centro urbano para cada jugador, abre "Jugadores y misión", dibuja una región y le pone nombre, añade objetivos de llegar y de derrotar (comprueba que su texto sigue a los nombres), y añade y quita un jugador (con `data-mission`). Otra deshace y rehace un trazo y un árbol (con los botones y con Ctrl+Z / Ctrl+Y), guarda con Ctrl+S, recarga y vuelve a abrir el mapa, lo exporta (comprueba el archivo descargado) e importa otro de 32 x 32; la de mapa nuevo comprueba que pregunta antes de tirar cambios sin guardar. Otra prueba el mapa: pinta agua, pone un centro urbano para cada jugador, pulsa "▶ Probar", empieza la partida en él (`data-map="prueba-editor"`), vuelve al editor desde la pausa con el mapa sin guardar, y comprueba que con un problema no deja probarlo. `src/game/editor-test.test.ts` comprueba el paso del mapa por la sesión del navegador. `src/editor/history.test.ts` y `src/editor/map-store.test.ts` comprueban el historial y el almacén de mapas. `src/editor/mission-doc.test.ts` comprueba jugadores, regiones, objetivos (con sus textos automáticos) y derrota. En el perfil del iPad comprueba que el botón del editor no sale.
- Misiones: `src/data/map-format.test.ts` comprueba el formato v2 (migración desde la 1, valores por defecto, ida y vuelta, y cada error de regiones, objetivos y derrota), `src/sim/mission.test.ts` cada tipo de objetivo, la victoria, cada derrota y que la misión se guarda con la partida, `src/game/mission-text.test.ts` los textos, y `e2e/mision.spec.ts` juega la misión de ejemplo: el menú de escaramuza, la pantalla de la misión, los objetivos en el menú y el aviso al cumplir uno (dando oro a la partida guardada).
- Equilibrio: `npm run balance` (fuera de `npm test`, tarda unos minutos) juega partidas IA contra IA y escribe `docs/balance/informe.md`; ver `docs/BALANCE.md`. `tests/balance.test.ts` comprueba con partidas cortas que el simulador cuenta bien, que es determinista y que el informe sale. `src/sim/combat.test.ts` comprueba que dos unidades iguales que se atacan caen a la vez.
- Sonido: en Node no hay Web Audio, así que `src/audio/fake-context.ts` es un contexto de mentira que guarda lo programado. `src/data/audio.test.ts` valida los sonidos y la música, `src/audio/*.test.ts` el sintetizador (capas, tope de voces, volúmenes), la música (frases, grados, tiempos, silencios) y los volúmenes guardados, `src/game/sound-watcher.test.ts` qué suena con cada cosa que pasa en la partida y `src/game/game-audio.test.ts` la mezcla según la pantalla, las esperas y los avisos. `e2e/sonido.spec.ts` comprueba los deslizadores del menú y que se recuerdan, y en Chromium que elegir una unidad suena (`data-sounds` cuenta los sonidos). Cómo suena de verdad se escucha a mano; los niveles se midieron renderizando todo con un `OfflineAudioContext` en Chromium.
- Partidas guardadas: `src/game/saves.test.ts` guarda a mitad de partida, carga y comprueba que sigue igual que sin cortar, además de la lista, el borrado y las partidas de otra versión; `e2e/partidas.spec.ts` usa IndexedDB de verdad (menú, pausa, guardar, cargar desde el menú, "Continuar partida" y borrar).
- Gestos: `src/input/gestures.test.ts` cubre todos los gestos de ratón y táctiles con tiempos simulados. `e2e/camara.spec.ts` lanza Pointer Events táctiles sintéticos (dos dedos, pellizco y un dedo) y comprueba la cámara a través del atributo `data-camera` del lienzo.
- En las sesiones en la nube solo está instalado Chromium: ahí se lanza `npx playwright test --project=chromium-escritorio`, y WebKit se ejecuta en CI.

## Presupuestos

| Qué | Límite | Dónde se comprueba |
|---|---|---|
| Tamaño total del build (`dist/`) | 30 MB | `npm run check:size`, en CI y antes de cada despliegue |
| Coste por tick con 300 unidades (mapa 128 x 128, niebla, órdenes continuas, caminos y evitación) | Media < 2 ms y p95 < 5 ms | `tests/stress.test.ts`, en CI, en dos mapas y en una batalla (150 soldados contra 150 que atacan y mueven el uno contra el otro). Medido en un contenedor de 4 núcleos con el combate: campo abierto 0,59 ms de media; con lagos y muros 0,98 ms de media y 2,6 ms de p95 (sin combate, en la misma máquina, 0,54 y 0,83); la batalla, 0,32 ms de media |
| Búsqueda de caminos por tick | 4000 casillas expandidas (unos 1,2 ms); lo que no cabe espera al tick siguiente | `PATH_BUDGET_PER_TICK` en `src/sim/movement.ts`; la cola no debe crecer (`tests/stress.test.ts`) |
| FPS con 300 unidades | Objetivo 60, mínimo 30 | A mano en el iPad con `?estres=300` (panel de depuración) |

## Panel de depuración y modo de estrés

- `?debug` en la URL (o la tecla F3) muestra FPS, coste medio del tick, número de unidades, unidades esperando su camino y número de tick.
- `?estres=N` añade N soldados (hasta 1000) repartidos entre los jugadores, con órdenes continuas, y activa el panel. Ejemplo: https://age-of-serrano.web.app/?estres=300
- `?ia=facil`, `?ia=normal` (lo normal), `?ia=dificil` o `?ia=no` elige la dificultad del rival, o lo deja quieto (lo mismo que el menú de escaramuza). El modo de estrés no usa IA.
- `?mapa=aleatorio&tamano=64&semilla=7` juega en un mapa del generador (tamaños 64, 96 y 128), como el menú de escaramuza.
- `?mapa=prueba` usa el mapa pequeño de 32 x 32 en lugar del grande (Valle, 96 x 96). Los tests e2e lo usan siempre, salvo el de arranque, que comprueba que sin `?mapa=` sale Valle.
- El presupuesto del tick es holgado a propósito (unas 2,5 veces lo medido en el peor mapa) para que el test no falle en máquinas de CI lentas; si algún día se acerca, hay que optimizar antes de seguir.
- Triggers: `src/sim/triggers.test.ts` comprueba cada evento (empezar, tiempo y repetir, entrar en una región sin contar a los que ya estaban, morir, edificio acabado, recurso), las condiciones, crear unidades y mandarlas a otra región, activar y desactivar, enseñar un objetivo escondido, ganar o perder por un trigger, y que todo sale igual al guardar y cargar a medias (misma huella). `src/data/map-format.test.ts` comprueba la lectura de triggers con sus valores por defecto, la migración de la versión 2 y los errores (regiones, jugadores, variables, tipos y triggers desconocidos, objetivos escondidos que nadie enseña). `e2e/mision.spec.ts` comprueba el aviso del trigger de bienvenida de la misión de ejemplo.
- Editor de triggers: `src/editor/trigger-doc.test.ts` comprueba variables (nombres, valores, quitar), añadir, cambiar, ordenar y quitar triggers, que cada evento, condición y acción nueva deja el mapa válido, lo que no se puede sin regiones, variables u objetivos, y el trigger en palabras. `e2e/editor.spec.ts` escribe un trigger con un mensaje en el panel, comprueba su resumen, prueba el mapa y ve el aviso en la partida.
