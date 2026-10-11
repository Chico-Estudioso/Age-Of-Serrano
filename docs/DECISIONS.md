# Registro de decisiones

| Fecha | Decisión | Motivo |
|---|---|---|
| 2026-10-09 | Web primero: TypeScript + Vite + PixiJS, PWA en iPad | Sin Mac; el port a navegador sale gratis |
| 2026-10-09 | Hosting en Firebase Hosting plan Spark | Gratis; Blaze solo si hace falta, con alertas de presupuesto |
| 2026-10-09 | Vista isométrica pura 2:1 | Fidelidad con Age of Empires/Mythology |
| 2026-10-09 | Arte: 3D low-poly renderizado a sprites de 8 direcciones, baja resolución y paleta limitada | No hay artista; automatizable |
| 2026-10-09 | Niebla de guerra obligatoria | Pilar del género |
| 2026-10-09 | 4 razas antes de 1.0: 2 primero (Fase 4), 2 después (Fase 8) | Validar motor con 2 |
| 2026-10-09 | Editor solo escritorio; el juego funciona en escritorio y táctil | El autor trabaja en PC |
| 2026-10-09 | Sin iPad por ahora: validar con Playwright WebKit iPad + tests + presupuestos | Dispositivo no disponible |
| 2026-10-09 | Aldea y respeto como módulo posterior (Fase 9) | Reducir riesgo de alcance |
| 2026-10-10 | Solo un jugador antes de 1.0: campaña y escaramuzas contra la IA | Reducir alcance; el determinismo sirve para tests, IA contra IA y repeticiones, sin aritmética de punto fijo |
| 2026-10-10 | Terreno con relieve (alturas) y agua navegable con muelles, barcos pesqueros y unidades navales | Decisión del autor; afecta a proyección, profundidad y pathfinding desde la Fase 1 |
| 2026-10-10 | Commits con la identidad noreply de GitHub del autor, fijada por hook en sesiones en la nube | Privacidad del email; las sesiones en la nube traen otra identidad |
| 2026-10-10 | Flujo: `main` + ramas `feat/*`, `fix/*`, `chore/*`, `docs/*`, una PR por tarea; Conventional Commits en español | Historial limpio y revisable |
| 2026-10-10 | Prompts del kit guardados en `docs/prompts/` | Cada sesión en la nube parte solo del repo |
| 2026-10-10 | Con avance de edades; nombres provisionales estilo Age of Mythology hasta que el autor dé los suyos | Pilar de la saga; al ir por datos, renombrar no toca código |
| 2026-10-10 | El agente fusiona sus PRs (squash) cuando CI está en verde; el autor revisa después | Avanzar sin esperas entre PRs |
| 2026-10-10 | Frenos de coste: seguir en Spark sin facturación (no puede cobrar), desplegar solo Hosting y presupuesto de tamaño del build en CI | Evitar sorpresas y no agotar la transferencia diaria gratuita |
| 2026-10-10 | URL pública aceptada; login obligatorio solo si hace falta más adelante | Decisión del autor |
| 2026-10-10 | Táctil desde el principio; formato de mapa y estado serializable en la Fase 1; HUD, minimapa, sonido, escaramuza y guardado añadidos al ROADMAP | Evitar rehacer trabajo y cerrar el Nivel A con una partida completa |
| 2026-10-10 | TypeScript 6.0 (no 7) | typescript-eslint aún no admite TypeScript 7 |
| 2026-10-10 | Playwright fijado en 1.56.1 | Coincide con los navegadores preinstalados en las sesiones en la nube; subir cuando el entorno se actualice |
| 2026-10-10 | Node 22 (`.nvmrc`) en local y en CI | Mismo entorno en todas partes |
| 2026-10-10 | PWA con actualización "prompt": aviso "Hay una versión nueva" y el jugador decide | Nunca recargar en mitad de una partida |
| 2026-10-10 | Manifiesto en pantalla completa y horizontal; PixiJS con WebGL | Un RTS se juega en horizontal; WebGL es lo más compatible en iPad |
| 2026-10-10 | Presupuesto del build: 30 MB | Transferencia diaria limitada en Spark; la PWA cachea el juego tras la primera descarga |
| 2026-10-10 | Iconos provisionales generados por script (`tools/make-icons.mjs`) | Sin dependencias ni assets externos hasta tener arte |
| 2026-10-11 | Blender como módulo de Python (`bpy` 5.2) y render con Cycles en CPU | Se instala con pip en cualquier máquina; EEVEE y Workbench necesitan GPU |
| 2026-10-11 | Modelos de la prueba de concepto hechos por código (`tools/art/models.py`) | Sin licencias de terceros; las webs de modelos CC0 no son accesibles desde la nube |
| 2026-10-11 | Color de equipo en una capa gris aparte que el juego tiñe | Un único atlas sirve para todos los equipos: menos memoria en el iPad |
| 2026-10-11 | 5 direcciones guardadas y 3 reflejadas en el juego | Ahorra un 37 % de atlas; el reflejo cambia de mano escudo y espada, aceptable |
| 2026-10-11 | Paleta "Serrano 32" e iluminación plana (sol + relleno, sin luz ambiente) | Caras de tono uniforme, sin moteado ni bandas al cuantizar |
| 2026-10-11 | Simulación a 20 ticks/s con RNG sfc32 y números de coma flotante, usando solo operaciones exactas de Math (sqrt, floor, abs, imul…) | Determinismo entre navegadores sin la complejidad de la coma fija (no hay multijugador) |
| 2026-10-11 | El mundo son datos planos (sin clases); las reglas de las unidades se pasan a `step` aparte | Guardar y cargar es serializar a JSON; los tests pueden inyectar reglas propias |
| 2026-10-11 | La simulación solo cambia mediante órdenes (`move`, `stop`…) aplicadas al inicio del tick | Base para repeticiones, IA y triggers con el mismo camino |
| 2026-10-11 | Nueva carpeta `src/game` para el bucle de paso fijo y la orquestación | Ni la simulación ni el render deben conocerse entre sí |
| 2026-10-11 | Mapa en JSON con el terreno como filas de letras y las alturas como filas de dígitos por esquina | Legible y editable a mano, compacto, y el mismo formato vale para el estado guardado |
| 2026-10-11 | Alturas por esquina de casilla (0-9) en lugar de por casilla | Pendientes suaves como en Age of Empires II sin casillas especiales de rampa |
| 2026-10-11 | Agua somera transitable a pie y por barcos; profunda solo barcos | Vados y costas jugables, como en la saga |
| 2026-10-11 | Documentos versionados con migraciones encadenadas (`src/data/migrations.ts`) | Mapas y partidas antiguos siguen funcionando tras actualizar el juego |
| 2026-10-11 | Mensajes de validación de zod en español (`z.locales.es`) | El autor verá errores de mapas comprensibles en el editor |
| 2026-10-11 | Táctil: un dedo dibuja la caja de selección, dos dedos mueven la cámara, pellizcar hace zoom; el esquema contrario queda como opción | Seleccionar grupos es lo más frecuente en un RTS; decisión del autor |
| 2026-10-11 | Móviles fuera del soporte oficial por ahora | Pantalla demasiado pequeña; decisión del autor |
| 2026-10-11 | Arte de colaboradores en `art/` con una carpeta por asset; lo dibujado a mano tiene prioridad sobre el render | Sustituir un archivo y listo |
| 2026-10-11 | Herramienta recomendada para colaborar: Blockbench (modelos de cajas y skins estilo Minecraft) más un editor de píxeles para retoques | El colaborador conoce las skins de Minecraft; los modelos de la prueba ya son de cajas |
| 2026-10-11 | En ordenador, la cámara se mueve con el ratón (borde y botón central) y las letras son atajos: cuadrícula de órdenes `QWER/ASDF/ZXCV` | Propuesta del autor; atajos coherentes con los botones visibles |
| 2026-10-11 | Terreno como mallas de color por vértice (shader propio de PixiJS), en trozos de 32 x 32 casillas | Relieve con pendientes reales en una sola llamada de dibujo por trozo; rápido en iPad |
| 2026-10-11 | Cada nivel de altura sube 12 px; tono plano por triángulo en escalones de 0,1 según la pendiente | Relieve legible y coherente con el estilo de los sprites |
| 2026-10-11 | Orden de dibujo por la posición en el suelo (x + y), sin contar la altura | Pintor isométrico clásico; las unidades sobre colinas se ordenan bien |
| 2026-10-11 | Entrada con Pointer Events y un reconocedor de gestos puro (`src/input/gestures.ts`) | Un solo código para ratón, dedo y lápiz, probado sin navegador |
| 2026-10-11 | Zoom por niveles 0,5 / 1 / 2 / 3 / 4; el pellizco acumula hasta saltar de nivel | El pixel art solo se ve nítido a escalas enteras |
| 2026-10-11 | Zoom inicial con la misma escala física en todas las pantallas (zoom 1 en iPad, cuya pantalla ya es x2; zoom 2 en pantallas normales) | Las unidades se ven del mismo tamaño en iPad y en el ordenador |
| 2026-10-11 | Niebla con "sellos" de revisión por casilla y jugador (visible = vista en la revisión actual, explorada = vista alguna vez) | No hay que borrar nada en cada tick; barato con muchas unidades y fácil de guardar |
| 2026-10-11 | La niebla se dibuja oscureciendo los colores del terreno por esquina (media de 4 casillas), 5 veces por segundo y solo en los trozos que cambian | Sigue el relieve exactamente, bordes suaves y poco trabajo para la GPU del iPad |
| 2026-10-11 | Presupuesto del tick con 300 unidades: media < 2 ms y p95 < 5 ms en CI | Un tick dura 50 ms; con lo medido (0,14 ms) sobra margen para IA, pathfinding y combate |
| 2026-10-11 | Modo `?estres=N` y panel de depuración en la propia web publicada | Sin iPad a mano: el autor podrá medir el rendimiento real solo con abrir un enlace |
| 2026-10-11 | La selección es estado de la interfaz (`src/game`), no de la simulación | No afecta al determinismo ni al guardado; cada jugador tiene la suya |
| 2026-10-11 | Las órdenes de grupo se reparten en una rejilla alrededor del destino, cada hueco para la unidad más cercana | Evita que el grupo se amontone en un punto y que las unidades se crucen |
| 2026-10-11 | Zona táctil de una unidad: 24 x 44 px de mundo alrededor de los pies; si se solapan, gana la de delante | Fácil de tocar con el dedo y coherente con lo que se ve |
