# Changelog

Formato: Keep a Changelog. Versionado semántico.

## [Sin publicar]
- Estructura inicial de documentación y prompts del proyecto en `docs/prompts/`.
- Hook de inicio de sesión que fija la identidad de git del autor en sesiones en la nube.
- Decisiones iniciales: un jugador, relieve y agua navegable con barcos.
- ROADMAP ampliado: táctil desde el principio, formato de mapa y estado serializable en la Fase 1, formaciones, HUD, minimapa, edades, guardado, sonido, escaramuza, frenos de coste y login opcional.
- Fase 0: proyecto Vite + TypeScript estricto + PixiJS v8 con ESLint, Prettier, Vitest y Playwright (Chromium escritorio y WebKit iPad).
- Regla automática que aísla `src/sim` de render, entrada, interfaz, PixiJS, el DOM, `Math.random` y `Date`, con su test.
- PWA instalable con pantalla "Toca para empezar", desbloqueo de audio y aviso de versión nueva.
- CI en cada PR y despliegue automático a Firebase Hosting en cada fusión a `main`, con presupuesto de tamaño del build.
- Pantalla inicial provisional: título, rombo isométrico y versión del build.
- El despliegue comprueba que la URL pública sirve el juego del commit recién fusionado.
- Fase 0.5: pipeline de arte con Blender headless (render isométrico en 8 direcciones, 5 guardadas y 3 reflejadas), posprocesado a paleta fija con contorno y capa de color de equipo, y atlas para PixiJS.
- Primer soldado animado y primera casa, mostrados en el juego con 3 colores de equipo sobre suelo isométrico.
- Colores de equipo como datos validados con zod (`src/data/teams.json`).
- Comparativa de dos estilos en `docs/art-poc/`.
- Fase 1: simulación determinista a 20 ticks/s con RNG con semilla (sfc32), órdenes de mover y parar, y movimiento en línea recta.
- Estado de la partida serializable a JSON con huella para comparar; cargar y continuar da exactamente el mismo resultado.
- Unidades definidas por datos (`src/data/units.json`) validadas con zod.
- Reloj de paso fijo con interpolación para el bucle del juego.
- La regla de arquitectura prohíbe en `src/sim` las funciones de Math cuyo resultado depende del navegador.
- Formato de mapa versionado (JSON validado con zod y mensajes en español) con migraciones, terrenos por datos, alturas por esquina y agua somera y profunda. Guía en `docs/MAP_FORMAT.md`.
- La simulación respeta el terreno: las unidades de tierra no entran en agua profunda ni roca.
- Mapa de prueba de 32 x 32 con lago, colinas y camino.
- Esquema de controles táctil y de ratón y teclado (`docs/CONTROLS.md`).
- Plan del kit de arte para colaboradores (Fase 2.5) en el ROADMAP.
- El juego arranca una partida en el mapa de prueba: terreno con relieve (sombreado por pendiente), agua y orilla, y soldados de dos equipos que andan con animación e interpolación sobre las colinas.
- Proyección isométrica con alturas, selección de punto bajo el cursor que tiene en cuenta el relieve, y orden de dibujo por profundidad.
- Bucle de juego de paso fijo conectado a la simulación. Mientras no hay controles, órdenes de demostración mueven unidades al azar.
- Capa de entrada abstracta: ratón, dedo y Apple Pencil producen las mismas acciones (toque, doble toque, mantener pulsado, caja, orden, mover cámara, zoom) según `docs/CONTROLS.md`.
- Cámara: dos dedos la mueven y pellizcar hace zoom en iPad; en ordenador, ratón en el borde, botón central, flechas y rueda. Zoom por niveles enteros para que el pixel art se vea nítido.
- Caja de selección visible al arrastrar con un dedo o con el ratón (seleccionar llega en la Fase 2).
- Niebla de guerra calculada en la simulación por jugador (oculto, explorado, visible), activable por mapa y guardada con la partida. En pantalla oscurece el terreno con bordes suaves y oculta las unidades enemigas que no ves.
- Test de estrés con 300 unidades y presupuesto de rendimiento por tick (media < 2 ms, p95 < 5 ms; medido 0,14 ms).
- Panel de depuración (`?debug` o F3) con FPS, coste del tick y unidades, y modo `?estres=N` para medir el rendimiento en el iPad.
- Fase 2: selección con toque, clic, caja (un dedo o ratón), doble toque (todas las del tipo en pantalla), mantener pulsado o mayúsculas (añadir o quitar) y Esc.
- Órdenes de mover con toque contextual en iPad o clic derecho, en formación de rejilla con cada hueco para la unidad más cercana, y parar con S. Anillo de selección y marca de destino.
- Las órdenes de demostración solo quedan en el modo de estrés.
- Caminos: las unidades rodean agua, roca y muros por el camino más corto (A* con línea recta cuando se puede). Si el destino no es alcanzable, van al punto más cercano de la orilla.
- Los barcos tienen sus propios caminos por el agua (agua somera y profunda).
- Las órdenes de grupo comparten un único camino y forman al llegar mirando hacia donde marchaban, con las primeras en llegar delante.
- Evitación: las unidades no se amontonan, las paradas se apartan al paso de las que se mueven y dos que van de frente se cruzan.
- Las búsquedas caras se reparten entre varios ticks con un presupuesto fijo, para que el juego no dé tirones.
- El panel de depuración muestra cuántas unidades esperan su camino.
- Test de estrés también en un mapa con lagos y muros.
