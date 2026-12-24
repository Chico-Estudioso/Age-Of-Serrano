# Aldea y respeto: diseño

**Estado:** aprobado por el autor el 2026-10-26, con sus respuestas a las preguntas de la propuesta. El 2026-11-04 decidió lo que faltaba del apartado 9: la aldea se guarda en la nube (Firestore) y solo con la sesión de Google iniciada.

Es lo más sencillo que cumple lo pedido. Los nombres, decoraciones y personajes con guiño familiar los pone el autor: van en `docs/FAMILY_EASTER_EGGS.md`.

## En una frase

Entre algunas misiones de la campaña, un paso "aldea" lleva a la aldea del jugador:

- es un mapa pequeño, siempre el mismo y para todas las campañas;
- se construyen y mejoran edificios que producen recursos solos;
- el héroe se pasea por ella;
- las tiendas de guerra mejoran unidades y desbloquean tecnologías para las misiones;
- el mercado de abastecimiento convierte parte de lo producido en **respeto**, que desbloquea personajes.

## 1. Cuándo se visita

- **Cambiado al programarlo (2026-11-04):** en vez de un paso aparte, cada misión de la campaña puede llevar **"Aldea al ganarla"** (`"aldea": true`): al ganarla se pasa por la aldea antes de la siguiente. Para quien juega es lo mismo (la aldea sale entre las misiones que diga el autor) y no cambia la numeración de las misiones ("Misión 2 de 3", el progreso guardado, las direcciones). En el editor de campañas es una casilla en cada misión.
- Al llegar a ese paso se abre la aldea; **"Seguir con la campaña"** pasa a la misión siguiente.
- La aldea también se puede abrir desde la portada en cualquier momento, con la sesión iniciada (apartado 9).

## 2. Producción: por jornadas

**Números (2026-11-04, en `src/data/village.json`):** una granja de nivel 1 da 160 de comida por jornada y una de nivel 5, 600; el aserradero, lo mismo en madera; la mina, de 100 a 400 de oro. Sin almacén caben 1200 de cada recurso; con él, de 2400 a 16 000. El mercado convierte el 10, el 15 o el 20 % de lo producido y da un punto de respeto por cada 2 recursos. Los personajes salen con 20, 60, 110 y 1000 de respeto: una aldea normal (que mejora la casa cuando puede y tiene un edificio de cada) saca los tres primeros hacia las misiones 7, 8 y 9, y el último hacia la 16, de las 26 que se espera que tenga el juego entero (`fullGameMissions`: el prólogo y los actos 1 y 2 de Durotan, y la campaña de ejemplo). Hasta el 2026-12-17 eran 170 y 12 misiones. Si se añaden campañas, el test lo vuelve a comprobar con las que haya.


**Decidido:** la aldea produce por **jornadas**. Cada misión ganada, de cualquier campaña, desde la última visita es una jornada.

- Al entrar sale "Desde tu última visita: +120 de oro, +80 de madera, +5 de respeto" y se recoge con un toque.
- No hay que esperar horas reales ni sirve adelantar el reloj del aparato.
- Las jornadas son deterministas y se prueban con tests.

## 3. Recursos

**Decidido:** la aldea tiene sus propios oro, madera y comida, más el **respeto**.

- No se mezclan con los de cada misión, que empiezan como diga su mapa.
- La aldea no manda abastecimiento a las misiones.

## 4. Edificios

Todo por datos, en `src/data/village.json`: costes, producción por nivel, casillas y desde qué nivel se puede construir.

| Edificio | Qué hace | Niveles |
|---|---|---|
| Casa del héroe | El centro de la aldea. Su nivel es el de la aldea y limita el de los demás | 1 a 5 |
| Granja, aserradero y mina | Producen comida, madera y oro por jornada; cada nivel, más | 1 a 5 |
| Almacén | Hasta cuánto se guarda de cada recurso | 1 a 5 |
| Tiendas de guerra | Una por tipo de unidad que haga falta (apartado 5) | 1 y 2 |
| Mercado de abastecimiento | Edificio avanzado, desde el nivel 3 de la casa del héroe. Cada jornada convierte en respeto un porcentaje de lo producido (por ejemplo, el 10 %), más con cada nivel | 1 a 3 |
| Decoraciones | Estatuas, mascotas, fuentes… con guiños familiares (`docs/FAMILY_EASTER_EGGS.md`). Solo adornan | — |

- **Decidido:** construir y mejorar es **al momento**: se paga y ya está.
- **Colocar:** en una cuadrícula como la de las misiones. Los edificios se mueven tocándolos y arrastrándolos, con el fantasma verde o rojo de la partida.

## 5. Tiendas de guerra

**Decidido:** hay **todas las tiendas que hagan falta**, una por tipo de unidad (infantería, arquería, caballería, barcos… y las de cada raza cuando lleguen). Cada una tiene dos niveles:

1. **Mejora general breve de la unidad** en todas las misiones, por ejemplo +5 % de vida y +5 % de ataque. Al empezar la misión se aplica como una tecnología ya investigada: el sistema de tecnologías que ya existe, sin tocar el combate.
2. **Una tecnología desbloqueada:** desde entonces se puede investigar en las misiones, en su edificio. Por ejemplo, "Edad de Diamante serrano", que deja el equipo de esas unidades de diamante.

Las mejoras de equipo (armas y escudos de bronce, plata, oro, diamante…) **se ven en las unidades**: el metal cambia de color con la mejora.

## 6. Respeto y personajes desbloqueables

**Decidido:** el respeto **no se gasta**. Es una cifra que solo sube y, al pasar de ciertos umbrales, **desbloquea personajes**.

- **Qué son:** unidades especiales, como un guardia veterano o un arquero de élite, cada una con su guiño familiar si el autor quiere. **Pueden reemplazar a otra al entrenar:** con el personaje desbloqueado, en el cuartel (y en los demás edificios) se puede entrenar en lugar de la unidad a la que sustituye.
- **Cómo se elige:** en la aldea, en la tienda de guerra de ese tipo de unidad, se elige qué versión se entrena en las misiones, la normal o el personaje. En la misión, el botón de la botonera entrena la elegida. [Propuesta de cómo se elige; el resto está decidido.]
- **Cuánto hace falta:** los umbrales se ponen para que **al llegar al final del juego esté todo desbloqueado**. Un test comprueba que el respeto que se consigue jugando todas las campañas, con una aldea normal, llega al último umbral.
- Va por datos: una lista de "con N de respeto, el personaje X, que sustituye a Y".
- Se ve en la barra de recursos de la aldea y en el menú de campaña.

## 7. El héroe en la aldea

- El héroe se pasea por la aldea:
  - tocar el suelo lo lleva allí;
  - tocar un edificio lo lleva a la puerta y abre su panel (mejorar, recoger, mover).
- No hay combate en la aldea.
- Depende de los héroes, que siguen pendientes (Fase 4). Mientras no estén, el panel se abre al tocar el edificio y no se ve ningún héroe.

## 8. Guardado

El estado de la aldea:

- jornadas sin recoger;
- recursos;
- edificios (tipo, sitio y nivel);
- respeto;
- tiendas de guerra y personaje elegido para cada unidad.

Va **versionado y con migraciones**, como los mapas y las partidas. La lógica es de funciones puras y deterministas, con sus tests, y no usa la hora, igual que la simulación.

## 9. Sesión iniciada

**Decidido:** una sola aldea, **la misma para todas las campañas**, y **solo con la sesión iniciada**.

- La aldea va ligada a la cuenta: cada cuenta, una aldea. Sin sesión iniciada se juegan las campañas, pero el paso de aldea se salta y no se acumula respeto.
- Encaja con lo que ya estaba previsto en el ROADMAP (apartado "Opcional"): cuentas que da el autor, con Firebase Auth, que es gratis en el plan Spark.

**Decidido (2026-11-04):**

- La cuenta es la de Google con la que ya se inicia sesión en el juego (Firebase Authentication).
- La aldea se guarda **en la nube, con Firestore** (gratis en Spark dentro de sus límites): la misma en el iPad y en el ordenador. Cada cuenta solo puede leer y escribir la suya (reglas de seguridad de Firestore).
- **Solo con la sesión iniciada:** sin ella, el paso de aldea se salta y no se acumula respeto.
- Sin conexión, con la sesión iniciada antes, la aldea se juega con la copia que guarda el aparato y se sincroniza al volver la conexión.

**Hecho (2026-11-04):** un documento por cuenta, `aldeas/{uid}`, con todo el estado de la aldea en un campo de texto (`estado`), por la API REST de Firestore con el token de la sesión (sin el SDK de Firestore). Las reglas están en `firestore.rules`. El aparato guarda una copia: al abrir la aldea manda la de la nube, salvo que lo último que se guardó en el aparato no llegara a subir (sin conexión); entonces se sube y manda la del aparato. Si dos aparatos la cambian sin conexión, queda la que suba la última. Para activarlo, el autor crea la base de datos y publica las reglas (README, "La aldea en la nube").

## 10. Pantalla

- Un mapa isométrico pequeño, más grande que el de la propuesta porque es una aldea para todo el juego (por ejemplo, 32 x 32). Se dibuja con el mismo motor que las misiones.
- Barra de recursos arriba, con el respeto.
- Abajo, el panel del edificio elegido.
- Botón "Seguir con la campaña".
- Pensada para el dedo primero.
- **Arte:** al principio, los edificios que ya hay. Los nuevos (aserradero, tiendas, mercado, decoraciones) se hacen como plantillas de cajas con skin, como los demás (`docs/ARTISTAS.md`).

## 11. Editor

- En el editor de campañas, "Añadir aldea" pone el paso de aldea.
- La aldea en sí no se edita: es del jugador. Lo que se ajusta (costes, producción, umbrales de respeto, personajes) está en `src/data/village.json`.

## Fuera de alcance

Ataques a la aldea, otros jugadores, compras, temporizadores de horas reales, constructores limitados, gemas o cualquier moneda de pago, y misiones dentro de la aldea.

## Plan por PRs

1. **Formato:** el paso `aldea` en la campaña, el estado de la aldea versionado y `village.json`, con la lógica pura y sus tests (producir, construir, mejorar, respeto y umbrales).
2. **Pantalla de la aldea:** dibujarla, construir, mejorar, mover, recoger y seguir con la campaña.
3. **Tiendas de guerra:** mejoras y tecnologías aplicadas en las misiones; personajes desbloqueados que sustituyen a su unidad al entrenar. Hecho: las mejoras de cada tienda valen como tecnologías ya investigadas (ataque, armadura y, a nivel 2, equipo de diamante, que va por encima del de las tecnologías) para las tropas de sus clases, sin los héroes, y el personaje elegido sale en el botón de su tropa. Solo en las misiones de campaña nuevas; una partida guardada lleva lo que tenía al empezar.
4. **Sesión y guardado de la aldea** en la cuenta, cuando esté concretado el apartado 9.
5. **Editor de campañas** ("Añadir aldea"), e2e y lista de comprobación en iPad.
