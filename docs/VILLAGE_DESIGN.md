# Aldea y respeto: propuesta de diseño

**Estado:** propuesta, pendiente de que la apruebe el autor. No se programa nada de la Fase 9 hasta entonces.

Lo que sigue es lo más sencillo que cumple lo pedido. Cada punto lleva entre corchetes lo que hay que decidir y las preguntas van juntas al final.

## En una frase

Entre algunas misiones de la campaña, un paso "aldea" lleva a la aldea del jugador:

- es un mapa pequeño, siempre el mismo;
- se construyen y mejoran edificios que producen recursos solos;
- el héroe se pasea por ella;
- las tiendas de guerra mejoran unidades para las misiones;
- el mercado de abastecimiento convierte parte de lo producido en **respeto**, una cifra de la campaña que desbloquea cosas.

## 1. Cuándo se visita

- Un paso nuevo en las campañas, `{ "type": "aldea" }`, que el autor pone donde quiera entre misiones. En el editor de campañas se añade con "Añadir aldea". Ya está previsto en el formato de campaña: los pasos tienen tipo.
- Al llegar a ese paso se abre la aldea; **"Seguir con la campaña"** pasa a la misión siguiente.
- Un paso de aldea ya abierto se puede volver a visitar desde el menú de campaña, como una misión ganada.

## 2. Producción: por misiones, no por reloj

- **Propuesta:** la aldea produce por **jornadas**. Cada misión ganada desde la última visita es una jornada. Al entrar sale "Desde tu última visita: +120 de oro, +80 de madera, +5 de respeto" y se recoge con un toque.
- **Por qué no por horas de verdad, como en Clash of Clans:**
  - en un juego sin conexión y para jugar en familia, esperar no aporta nada;
  - adelantando el reloj del iPad se hace trampa;
  - la simulación no puede usar la hora; esta lógica quedaría fuera de ella igualmente, pero las jornadas son deterministas y se prueban con tests.
- [Decidir: jornadas por misión ganada (propuesta) o tiempo real con un tope.]

## 3. Recursos

- La aldea tiene sus propios oro, madera y comida, y el **respeto**. Son de la campaña y no se mezclan con los de cada misión, que empiezan como diga su mapa.
- [Decidir: si además la aldea puede mandar algo de abastecimiento a la misión siguiente, como recursos de más al empezar. Propuesta: no, al menos al principio.]

## 4. Edificios

Todo por datos, en `src/data/village.json`: costes, producción por nivel, casillas y desde qué nivel se puede construir.

| Edificio | Qué hace | Niveles |
|---|---|---|
| Casa del héroe | El centro de la aldea. Su nivel es el de la aldea y limita el de los demás | 1 a 5 |
| Granja, aserradero y mina | Producen comida, madera y oro por jornada; cada nivel, más | 1 a 5 |
| Almacén | Hasta cuánto se guarda de cada recurso | 1 a 5 |
| Tienda de guerra | Mejora un tipo de unidad para las misiones (apartado 6) | 1 a 3 |
| Mercado de abastecimiento | Edificio avanzado (desde el nivel 3 de la casa del héroe). Cada jornada convierte en respeto un porcentaje de lo producido (por ejemplo, el 10 %, y más con cada nivel) | 1 a 3 |
| Decoración | Estatuas, flores, banderas, fuentes. Solo para que quede bonita | — |

- **Construir y mejorar:** se paga con los recursos de la aldea y queda hecho al momento. [Decidir: al momento (propuesta) o tardando jornadas.]
- **Colocar:** en una cuadrícula como la de las misiones. Los edificios se mueven tocándolos y arrastrándolos, con el mismo fantasma verde o rojo que al construir en la partida.

## 5. El héroe en la aldea

- El héroe de la campaña se pasea por la aldea:
  - tocar el suelo lo lleva allí;
  - tocar un edificio lo lleva a la puerta y abre su panel (mejorar, recoger, mover).
- No hay combate en la aldea.
- Depende de los héroes, que siguen pendientes (Fase 4). Mientras no estén, el panel se abre al tocar el edificio y no se ve ningún héroe.

## 6. Tiendas de guerra

- Cada tienda mejora un tipo de unidad: infantería, arquería, caballería o barcos.
- Cada nivel da un bonus pequeño, por ejemplo +5 % de vida y +5 % de ataque, hasta 3 niveles.
- Al empezar cada misión de la campaña, las mejoras compradas se aplican como **tecnologías ya investigadas** del jugador. Es el sistema de tecnologías que ya existe, con sus efectos por datos, así que no hace falta tocar el combate.
- [Decidir: qué tiendas hay y qué mejora cada una.]

## 7. Respeto

- Es una cifra de la campaña que solo produce el mercado de abastecimiento y que se guarda con ella.
- **Propuesta:** el respeto no se gasta. Funciona como una reputación que sube, y al pasar de ciertas cifras desbloquea cosas, por ejemplo: con 100, el héroe tiene una habilidad nueva.
- Lo que desbloquea lo decide el autor (lo dijo así). Va por datos: una lista de "con N de respeto, X".
- Se ve en la barra de recursos de la aldea y en el menú de campaña.
- [Decidir: si se gasta o solo sube, y qué desbloquea.]

## 8. Guardado

- **Estado de campaña:** el progreso, que ya existe, más la aldea:
  - jornadas sin recoger;
  - recursos de la aldea;
  - edificios (tipo, sitio y nivel);
  - respeto;
  - mejoras de las tiendas.
- Se guarda en el navegador junto a las partidas guardadas, **versionado y con migraciones**, como los mapas y las partidas.
- Va también en la exportación de partidas: si iOS borra lo del navegador, no se pierde la aldea.
- La lógica es de funciones puras y deterministas, con sus tests. No usa la hora, igual que la simulación.

## 9. Pantalla

- Un mapa isométrico pequeño (por ejemplo, 24 x 24), dibujado con el mismo motor que las misiones.
- Barra de recursos arriba, con el respeto.
- Abajo, el panel del edificio elegido.
- Botón "Seguir con la campaña".
- Pensada para el dedo primero, como el resto.
- **Arte:** al principio, los edificios que ya hay. Los nuevos (aserradero, tienda de guerra, mercado, decoraciones) se hacen como plantillas de cajas con skin, como los demás (`docs/ARTISTAS.md`), para que los pueda pintar el colaborador.

## 10. Editor

- En el editor de campañas, "Añadir aldea" pone el paso de aldea.
- La aldea en sí no se edita: es del jugador. Lo que se ajusta (costes, producción, umbrales de respeto) está en `src/data/village.json`.

## Fuera de alcance

Ataques a la aldea, otros jugadores, compras, temporizadores de horas reales, constructores limitados, gemas o cualquier moneda de pago, y misiones dentro de la aldea.

## Preguntas para el autor

1. ¿Producción por jornadas (misiones ganadas, propuesta) o por tiempo real?
2. El respeto: ¿solo sube (propuesta) o se gasta? ¿Qué desbloquea y con cuánto?
3. ¿Recursos de la aldea separados de los de las misiones (propuesta), o que la aldea pueda mandar abastecimiento a la misión siguiente?
4. ¿Qué tiendas de guerra hay y qué mejora cada una?
5. Construir y mejorar: ¿al momento (propuesta) o tardando jornadas?
6. ¿Una aldea por campaña (propuesta) o una para todas?
7. ¿Qué decoraciones quieres? Pueden llevar guiños familiares, como mascotas o estatuas.

## Plan por PRs (cuando se apruebe)

1. Formato: el paso `aldea` en la campaña, el estado de la aldea versionado y `village.json`, con la lógica pura y sus tests (producir, construir, mejorar, convertir en respeto).
2. Pantalla de la aldea: dibujarla, construir, mejorar, mover, recoger y seguir con la campaña.
3. Tiendas de guerra aplicadas en las misiones, y los umbrales de respeto.
4. Editor de campañas ("Añadir aldea"), e2e y lista de comprobación en iPad.
