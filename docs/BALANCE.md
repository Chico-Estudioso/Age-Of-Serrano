# Equilibrio

Cómo se equilibra el juego con partidas IA contra IA sin pantalla, qué se ha encontrado y qué se ha cambiado. Los números de la última tanda están en [`docs/balance/informe.md`](balance/informe.md), que genera la herramienta.

## La herramienta

`npm run balance` juega partidas enteras de la IA contra la IA con la simulación de verdad (`tools/balance/`), sin dibujar nada, y escribe el informe. Tarda unos minutos y no va con `npm test`; un test rápido (`tests/balance.test.ts`) comprueba que el simulador y el informe funcionan.

- Grupos de partidas:
  - espejo normal contra normal en Valle;
  - espejo normal en mapas aleatorios del generador (96 y 64);
  - difícil contra normal, normal contra fácil y difícil contra fácil, la mitad de las partidas con cada uno en cada lado;
  - cada pareja de razas en Valle, normal contra normal: cada semilla dos veces, con las razas cambiadas de lado, y repartidas entre cuatro giros del mapa (`tools/balance/turned.ts`).
- Cada partida dura como mucho 60 minutos de juego (45 hasta diciembre de 2026); si nadie ha ganado, cuenta como "sin ganador".
- Opciones (variables de entorno):
  - `BALANCE_GAMES`: partidas por grupo (6);
  - `BALANCE_RACE_GAMES`: partidas por pareja de razas (6);
  - `BALANCE_MINUTES`: minutos como mucho (60);
  - `BALANCE_ONLY`: solo los grupos cuyo título lo contenga (por ejemplo, `BALANCE_ONLY=Razas`, unos 5 minutos);
  - `BALANCE_OUT`: dónde escribir el informe.
- El informe trae:
  - victorias por grupo y por lado;
  - victorias de cada dificultad contra cada otra;
  - victorias de cada raza contra cada otra;
  - lo que hace cada raza en las partidas entre razas (de media por partida): edades, tecnologías, aldeanos y militares, recursos sin gastar, bajas propias y del rival, y qué tropa entrena y pierde;
  - unidades entrenadas y perdidas por tipo;
  - minuto medio de cada edad;
  - una fila por partida.
- Es determinista: la misma versión da el mismo informe.

Para medir algo con más detalle (más partidas, un mapa con los lados cambiados) se puede escribir otro `*.sim.ts` en `tools/balance/` usando `playMatch` de `tools/balance/match.ts`.

## Lo encontrado y cambiado (Fase 4)

### Un lado del mapa ganaba casi siempre

En Valle, que es simétrico respecto al centro (terreno, alturas, recursos y unidades), las partidas normal contra normal las ganaba casi siempre el jugador de abajo a la derecha: 9 de las 11 decididas en 24 partidas con los lados cambiados la mitad de las veces. Se separaron las causas con experimentos (cambiar los lados, cambiar el orden en que se crean las cosas, cambiar el turno de pensar de la IA, batallas iguales y simétricas en un mapa llano) y salieron tres sesgos:

1. **Combate:** quien moría a mitad de tick ya no devolvía su golpe, así que en un duelo igualado ganaba el que iba antes en la lista de unidades. Ahora los golpes de un tick son a la vez.
2. **Combate:** cada unidad mira si hay enemigos cada 10 ticks, en una fase que salía de su id. La creada justo después miraba siempre un tick antes, y si los dos jugadores entrenan en el mismo tick, la del segundo siempre empezaba a pegar primero. Ahora la fase sale del id mezclado.
3. **IA:** buscaba sitio para construir recorriendo la rejilla en orden fijo, desde arriba a la izquierda. Un lado construía detrás de su centro urbano y el otro delante, hacia el rival, y ese ganaba. Ahora ordena los sitios por distancia y, a igual distancia, primero detrás del centro urbano, medido respecto a la dirección del centro del mapa: los dos lados construyen igual.

Con los arreglos, en las mismas 24 partidas gana 7 arriba a la izquierda y 6 abajo a la derecha. Y en 20 batallas iguales por tipo de unidad, desplazando los ids, el lado creado antes gana entre 8 y 13 (antes, hasta 16 de 20).

### La difícil no aprovechaba su economía

Con la IA construyendo igual en los dos lados, la difícil dejó de ganar a la normal (1 a 1). El informe mostró que guardaba de media 358 de madera y 474 de comida sin gastar: recogía más de lo que sus dos cuarteles podían convertir en ejército. Con tres cuarteles gana a la normal 4 a 0 (2 sin ganador) y a la fácil 3 a 0, y lo que guarda baja a lo de la normal.

### Lo que queda abierto

- **Partidas sin ganador:** muchas partidas entre iguales llegan a los 45 minutos sin que nadie destruya al otro (4 de 6 en Valle). Las de distinta dificultad sí acaban. Se probaron sin éxito, con 12 partidas cada uno:
  - más oro;
  - más comida;
  - preferir las unidades con bonus contra edificios.

  Ninguno mejoró las tablas y alguno las empeoró. Se volverá a mirar con las razas.
- **Pocos soldados:** la IA entrena muchos lanceros y arqueros y pocos soldados (unos 300 contra 1600 y 1800), que son lo único que derriba edificios bien (un lancero hace 0,67 de daño por segundo al centro urbano, un soldado 2,8). No es por el oro: el informe de recursos no muestra que le falte.
- **Valores provisionales:** las unidades son humanas y provisionales. El equilibrio de verdad será entre razas (Sergones y Lohloboh), cuando el autor las defina.

### IA con héroes, habilidades y ahorro (octubre de 2026)

La IA ya entrena héroes, usa sus habilidades, investiga tecnologías y guarda para granjas y casas. En Valle, la difícil llega a la Etapa Serrana hacia el minuto 14, cuando antes no pasaba de la Nueva Era en 15 minutos (se quedaba sin madera para granjas). Con todo eso, la difícil empezó a perder contra la normal: ahorraba 1800 de comida y oro para el Futuro Arcano, que aún solo trae tecnologías, y se quedaba sin ejército. Ahora se queda en la Etapa Serrana, como la normal, y vuelve a ganarle.

## Las cuatro razas (octubre de 2026)

Cada pareja de razas en Valle, normal contra normal, 6 partidas por pareja (3 con cada raza en cada lado). Entonces las tropas eran iguales en las cuatro razas (con los números de las de los Sergones), así que lo que cambiaba eran las características y los héroes. Desde noviembre cada raza tiene sus números: ver "Razas con números propios", más abajo.

**Con los números del diseño**, los Sevix ganaban 9 partidas y perdían 1, y los Sergones ganaban 1 y perdían 9:

- Oficio no le servía de nada a la IA, que no investigaba tecnologías. Aunque las investigue, una característica de economía pesa menos en las peleas que las otras tres, que funcionan desde el primer minuto.
- Los escudos de los Sevix se recargaban enteros entre pelea y pelea. Sus tropas duraban el doble: llegaban a tener 24 militares a la vez y los Sergones 12, entrenando más o menos lo mismo.
- El Yeti (480 de vida y 16 de daño), el primer héroe de los Sevix, era mucho más fuerte que los primeros de las otras razas.

**Cambios**, probados de uno en uno con `BALANCE_ONLY=Razas`:

| Característica | Antes | Ahora |
|---|---|---|
| Oficio (Sergones) | tecnologías un 20 % más baratas y rápidas | tecnologías y avances de edad a mitad de precio y de tiempo |
| Constructores (Sergones) | edificios +25 % de vida | +50 % |
| Manada (Lohloboh) | +5 % por unidad cerca, hasta +25 % | +6 %, hasta +30 % |
| Cosecha de almas (Querberos) | 5 de oro | 3 de oro |
| Escudos (Sevix) | 25 % de la vida; espera 5 s, se recarga en 2 s | 12 %; espera 10 s, se recarga en 8 s |
| Yeti (héroe Sevix) | 480 de vida, 16 de daño | 400 de vida, 14 de daño |

**Resultado** (las partidas sin ganador no cuentan):

| Raza | Victorias | Derrotas |
|---|---|---|
| Lohloboh | 7 | 5 |
| Querberos | 4 | 2 |
| Sergones | 3 | 5 |
| Sevix | 4 | 6 |

18 de las 36 partidas acaban sin ganador; los Sergones contra los Querberos, las 6 (con los edificios de los Sergones más duros, nadie derriba al otro). Ninguna raza domina, pero con 6 partidas por pareja una diferencia de 2 victorias es ruido.

**Lo que queda abierto:**

- El jugador 1 gana más en Valle entre razas (13 contra 5), aunque cada raza juega la mitad de las veces en cada lado. En el espejo normal de Valle no pasa.
- Hecho en noviembre: ver "Razas con números propios".

## Razas con números propios (noviembre de 2026)

Hasta ahora las tropas de las cuatro razas tenían los números de las de los Sergones. Ahora cada raza tiene su carácter, sin cambiar lo que cada papel gana y pierde (la tabla de contadores y su test de duelos se cumplen en las cuatro).

Con las formaciones (un grupo va al paso del más lento) el equilibrio cambió mucho: la velocidad de los Lohloboh se notaba menos y los Sergones, con un 10 % más de vida, ganaban casi todo. Se probaron ocho variantes con `BALANCE_ONLY=Razas BALANCE_RACE_GAMES=12` (12 partidas por pareja, 72 en total). Lo que más pesa es el daño de la tropa a distancia, la que más se entrena: el Pistolero con 6 o con 7 de daño cambia a los Sergones de 7-19 a 18-10.

| Variante | Lohloboh | Querberos | Sergones | Sevix |
|---|---|---|---|---|
| Primera propuesta (Sergones +10 % de vida y más daño; Lohloboh rápidos y con menos armadura; Querberos con más daño y un 10 % menos de vida) | 9-23 | 11-14 | 19-7 | 15-10 |
| Sergones con los números de base | 14-15 | 12-10 | 7-19 | 19-8 |
| Y el Pistolero con 7 de daño | 10-21 | 13-10 | 18-10 | 13-13 |
| **Y los Lohloboh un 25 % más rápidos (la elegida)** | **14-17** | **12-11** | **16-12** | **12-14** |

**Los números elegidos:**

| Raza | Carácter |
|---|---|
| Sergones | Las tropas de referencia; el Pistolero hace 7 de daño (las otras tropas a distancia, 6). Su fuerza está en Oficio y Constructores |
| Lohloboh | Sus tropas y su barco, un 25 % más rápidos |
| Querberos | El Acólito Despertado, el BlodPum, el PortaPlagas y su barco hacen 1 de daño más; el Acólito tiene 53 de vida (y no 60) para que la tropa a distancia le siga ganando con margen |
| Sevix | El Orbital y su barco, 6 de alcance (y no 5) |

Ninguna pareja pasa de 6-3 y ninguna raza baja del 45 % de victorias. Con 12 partidas por pareja, una diferencia de 2 o 3 victorias sigue siendo ruido.

### Números de la última tanda

Ya con formaciones, veteranía y los números propios de cada raza (12 partidas por pareja de razas):

| | Resultado |
|---|---|
| Difícil contra normal | 4 victorias, 2 derrotas |
| Difícil contra fácil | 3 victorias, 0 derrotas |
| Normal contra fácil | 6 victorias, 0 derrotas |
| Espejo normal (Valle y aleatorios) | 3 y 8 victorias por lado, 1 sin ganador (con 6 partidas en cada mapa, es ruido; antes eran 4 y 3) |
| Entre razas (normal contra normal, Valle) | Lohloboh 14-17, Querberos 12-11, Sergones 16-12, Sevix 12-14; 18 de 72 sin ganador |
| Edad Nueva Era | minuto 4,1 (fácil), 6,1 (normal) y 5,8 (difícil) |
| Etapa Serrana | minuto 15 (normal) y 13,5 (difícil) |

El resto, en [`docs/balance/informe.md`](balance/informe.md).

## Asentamientos y expansión de la IA (noviembre de 2026)

Con los asentamientos abandonados, la IA normal y la difícil levantan un segundo centro urbano (300 de madera y 200 de oro). La primera versión ahorraba para él desde el minuto 12 (10 en difícil) y desequilibró las razas: ahorrar 500 a la vez que para la Etapa Serrana retrasaba mucho a todas menos a los Sergones, que con el Oficio pagan las edades a mitad de precio. Se probaron estas variantes con `BALANCE_ONLY=Razas BALANCE_RACE_GAMES=12` (72 partidas en Valle, normal contra normal):

| Variante | Lohloboh | Querberos | Sergones | Sevix |
|---|---|---|---|---|
| Sin expansión (la IA de antes, con el Valle nuevo) | 16-19 | 15-13 | 20-9 | 8-18 |
| Ahorra para el centro urbano desde el minuto 12 | 8-23 | 10-20 | 27-7 | 17-12 |
| Igual, desde el minuto 16 | 13-22 | 12-22 | 26-7 | 16-16 |
| Igual, pero solo con su ejército hecho | 9-21 | 10-13 | 16-7 | 17-11 |
| Igual, sin que el ahorro frene las tropas (no llega a expandirse nunca) | 11-20 | 19-8 | 11-17 | 16-12 |
| Desde el minuto 12, con los Lohloboh un 35 % más rápidos | 15-18 | 9-22 | 26-6 | 14-18 |
| Lo mismo y Constructores con un 25 % más de vida (y no 50 %) | 15-19 | 9-22 | 28-4 | 12-19 |
| Lo mismo y el Pistolero con 6 de daño (sin tocar Constructores) | 16-19 | 7-25 | 29-6 | 15-17 |
| No ahorra para el centro urbano mientras ahorra para la edad | 16-19 | 15-18 | 23-9 | 12-20 |
| **Solo con todas sus edades (la elegida)** | **14-15** | **13-19** | **16-12** | **16-13** |

Ni el daño del Pistolero ni Constructores eran la causa: era ahorrar a la vez para la edad y para el centro urbano. Con la elegida, la IA se expande en 9 de cada 12 partidas, hacia el minuto 20, y la difícil sigue ganando a la normal (14 a 4 en 20 partidas en Valle; antes de los asentamientos, 13 a 6). Los números de las razas no cambian.

### Números de esta tanda

Con la expansión elegida (12 partidas por pareja de razas; el informe entero, en [`docs/balance/informe.md`](balance/informe.md)):

| | Resultado |
|---|---|
| Difícil contra normal | 5 victorias, 1 derrota (en 20 partidas aparte, 14 a 4) |
| Difícil contra fácil | 3 victorias, 0 derrotas |
| Normal contra fácil | 6 victorias, 0 derrotas |
| Espejo normal (Valle y aleatorios) | 3-3 en Valle y 2-3 en los aleatorios, 1 sin ganador |
| Entre razas (normal contra normal, Valle) | Lohloboh 14-15, Querberos 13-19, Sergones 16-12, Sevix 16-13; 13 de 72 sin ganador |
| Etapa Serrana | minuto 15,4 (normal) y 14,3 (difícil) |

Los Querberos se quedan en el 41 % (3-8 contra Sergones y contra Sevix). Con 12 partidas por pareja puede ser ruido: sin expansión, con el mismo Valle, los Sevix salían al 31 %. Si se repite en la próxima tanda, hay que mirar a los Querberos.

## Los Querberos (noviembre de 2026)

Tras los asentamientos, los Querberos se quedaban por debajo (13-19 con 12 partidas por pareja). Para no confundir el ruido con lo de verdad, esta vez se midió con 24 partidas por pareja (`BALANCE_ONLY=Razas BALANCE_RACE_GAMES=24`, 144 partidas en Valle): las 12 de siempre (semillas 1 a 12) y 12 más. Así se vio que era real: un 39 %, con 6-15 contra los Sergones y 7-15 contra los Sevix, las dos razas con la tropa a distancia más fuerte.

| Variante (porcentaje de victorias) | Lohloboh | Querberos | Sergones | Sevix |
|---|---|---|---|---|
| Como estaba (almas: 3 de oro a 5 casillas) | 50 % | 39 % | 59 % | 52 % |
| Almas: 4 de oro | 48 % | 43 % | 57 % | 51 % |
| Almas: 5 de oro | 46 % | 52 % | 57 % | 43 % |
| Almas: 4 de oro y el BlodPum con 49 de vida (y no 45) | 49 % | 56 % | 51 % | 42 % |
| Almas: 4 de oro y el PortaPlagas con 125 de vida (y no 110) | 48 % | 50 % | 54 % | 46 % |
| **Almas: 4 de oro a 7 casillas (la elegida)** | **50 %** | **47 %** | **52 %** | **50 %** |

Con 12 partidas por pareja también se probaron el Sangriento con 6 de daño y el Sacrificio curando 100 (y no 60): no cambiaron nada. El Acólito no puede tener más vida: con 56, la tropa a distancia ya no le gana con margen y no se cumple la tabla de contadores. Con la elegida, los Querberos empatan con los Sergones (10-11) y ganan a los Lohloboh (13-10), aunque siguen perdiendo contra los Sevix (9-14). El informe ([`docs/balance/informe.md`](balance/informe.md)) pasa a tener 24 partidas por pareja de razas.

## El jugador 1 entre razas (noviembre de 2026)

Con 24 partidas por pareja de razas, el jugador 1 (arriba a la izquierda en Valle) ganaba 87 de las 138 decididas (63 %), aunque cada raza juega la mitad de las veces en cada lado. Valle sigue siendo simétrico (terreno, alturas, recursos, asentamientos y unidades), así que se buscó con experimentos (`*.sim.ts` aparte, con `playMatch`):

- **Las semillas casi no cambiaban nada.** La IA no usa el azar de la partida (solo lo usan los animales): con los lados cambiados, las 20 semillas daban exactamente la misma partida (20 a 0) y, en la orientación normal, unas pocas distintas. El 63 % contaba partidas casi repetidas.
- **Las decidía un detalle de orden.** La economía era igual en los dos lados (las mismas edades al mismo minuto), pero el jugador 1 entrenaba más tropas y ganaba las 6 partidas de prueba. Pensar los dos en el mismo tick no lo arreglaba (5 de 6); invertir la lista de jugadores lo dejaba 3-3 y crear antes las cosas del jugador 2, 6-0 para el 1: con todo igual, cualquier detalle de orden inclinaba siempre igual la misma partida.

**Arreglo:** cada IA piensa en una fase que sale de mezclar la semilla con su id (`aiPhaseFor` en `src/sim/world.ts`), sin gastar del azar de la partida (los animales hacen lo mismo que antes). Antes la fase salía solo del id. Las partidas guardadas antes no tienen la fase y piensan como entonces.

| Medida | Antes | Después |
|---|---|---|
| Espejo de Sergones en Valle, 20 semillas: partidas distintas | casi todas iguales (con los lados cambiados, 1) | 18 y 19 de 20 |
| Espejo de Sergones en Valle (jugador 1 / jugador 2 / sin ganador) | 7 / 11 / 2 | 9 / 10 / 1 |
| Razas en Valle, 144 partidas: gana el jugador 1 / el 2 | 87 / 51 (63 %) | 70 / 57 (55 %, dentro del ruido) |

Las dificultades siguen en orden (difícil contra normal 4-2, normal contra fácil 6-0, difícil contra fácil 3-0) y el informe ([`docs/balance/informe.md`](balance/informe.md)) se ha vuelto a generar entero. Las razas quedan así (porcentaje de victorias en las decididas): Lohloboh 44 %, Querberos 48 %, Sergones 53 % y Sevix 55 %. Los Querberos siguen perdiendo contra los Sevix (5-13) y ganando a los Lohloboh (14-8).

**Queda por mirar** (visto en diciembre: «La ventaja de un lado en Valle», al final)**:** con los lados de Valle cambiados (el jugador 1 abajo a la derecha), en el espejo de Sergones el jugador 1 gana 15 de 19. En la orientación de siempre está igualado, así que hay algo pequeño del lado y algo del orden que, con los lados cambiados, se suman. Antes no se veía porque todas esas partidas eran la misma.


## La IA usa todo (diciembre de 2026)

Con la Fase 13 llegaron la torre, el campo de tiro y el establo, la herrería, el mercado, el taller de asedio, la fortaleza y 40 tecnologías. Por decisión del autor, la IA usa todo en cualquier dificultad y la dificultad solo cambia cuánto y cuándo (ver `docs/DECISIONS.md`). Para medir se usó un `*.sim.ts` aparte que reparte las partidas en cuatro procesos; 12 partidas por grupo o por pareja de razas, la mitad con cada uno en cada lado.

### Lo que se encontró antes de tocar nada

Con la IA de antes y todo lo nuevo:

- **Los Sergones ganaban casi todo:** 22 de las 23 partidas decididas entre razas (los Querberos, 2 de 23). El Oficio (tecnologías y edades a mitad de precio y de tiempo) valía poco con 8 tecnologías y mucho con 40: llegaban a la Etapa Serrana 5 minutos antes que los demás.
- **La normal se quedaba sin madera:** ninguna IA levantaba almacenes, así que sus leñadores andaban cada vez más lejos, y levantaba el campo de tiro y el establo muy pronto. En una de 12 partidas perdió contra la fácil.
- **Las diez mejoras del almacén y del granero no las investigaba nadie**, porque la IA no levantaba esos edificios.

### Lo que se probó

| Variante | Resultado |
|---|---|
| Torres: tres en difícil, dos en normal | Difícil contra normal: 11 de 12 sin ganador. Nadie derriba al otro |
| Sin torres | Difícil 8-2 contra normal y normal 12-0 contra fácil: 2 de 24 sin ganador |
| Una torre por bando, por delante del centro urbano (hacia el centro del mapa) | Pocas tablas, pero entre razas los Sevix ganaban el 79 % y el jugador de abajo a la derecha casi el doble de partidas (38 contra 22) |
| Una torre por bando, detrás del centro urbano | Sin ventaja de lado (31 contra 29) |
| La difícil al Futuro Arcano en cuanto puede | Pierde contra la normal (0-5, 7 sin ganador): ahorra 1800 de comida y oro y se queda sin ejército, como en octubre |
| La difícil al Futuro Arcano solo con su ejército hecho | 11-1 contra la normal, pero 12 de 24 sin ganador (con la fortaleza nadie la derriba) |
| La difícil en la Etapa Serrana | 14-3 contra la normal, 7 de 24 sin ganador |
| Oficio un 25 % (y no la mitad) | Sergones del 96 % al 53 % |
| Además, escudos de los Sevix 8 %, 10 % o Escudos mayores ×1,25; Teletransporte más lento; el Orbital con 5 de alcance | Con la torre por delante, los Sevix no bajaban del 69 %: el problema era la torre |
| Además, Manada más floja, más oro por alma, las tecnologías de los Lohloboh más flojas | Cambios de 2 o 3 partidas por pareja: ruido |
| La difícil con 60 militares como mucho (y no 40) | 12-4 contra la normal, 8 de 24 sin ganador |
| Y atacando con 20 (y no con 14) | 14-7, 3 de 24 sin ganador (la elegida) |

**Lo elegido:**

- una torre por bando, detrás;
- la difícil en la Etapa Serrana, con 36 aldeanos y 60 militares, atacando con 20;
- la normal con 26 aldeanos;
- el Oficio al 25 %.

Las partidas duran más (de media unos 49 minutos entre razas), así que las simulaciones pasan a durar como mucho 60 minutos: con 45, la mitad de las partidas entre razas acababan sin ganador.

Además, a petición del autor, la torre de vigilancia es algo más débil al mejorarla: **Saeteras** da la flecha de más solo a la fortaleza (ver `docs/DECISIONS.md`).

### El informe oficial

Con todo lo anterior y la torre rebajada, `BALANCE_RACE_GAMES=24 npm run balance` (24 partidas por pareja de razas, 144 en total; tarda unos 52 minutos):

| Raza | Victorias (sin contar las tablas) |
|---|---|
| Lohloboh | 39 de 60 (65 %) |
| Sergones | 36 de 66 (55 %) |
| Sevix | 31 de 64 (48 %) |
| Querberos | 16 de 58 (28 %) |

- Dificultades: la difícil gana 5-1 a la normal y 3-0 a la fácil; la normal, 6-0 a la fácil.
- 22 de las 144 partidas entre razas acaban sin ganador (15 %), con una media de 48 minutos.
- En espejo, el lado no decide: 2-4 en el Valle y 3-2 (y una sin ganador) en mapas aleatorios.

### Lo que queda abierto

- **Lohloboh y Querberos:** con lo elegido, los Lohloboh ganan el 65 % y los Querberos el 28 % (14-4 entre ellos, en 24 partidas). Ningún cambio pequeño lo arregló de forma clara y las tropas de raza del templo (sanador, criatura y élite) lo van a mover otra vez, así que se ajusta con ellas.
- Las razas son muy sensibles a cualquier detalle: mover la torre de delante a detrás cambió los Sevix contra los Lohloboh de 10-1 a 2-8. Con 12 partidas por pareja, una diferencia de 2 o 3 victorias es ruido.

## El templo y los sanadores (diciembre de 2026)

Con el templo, la IA normal levanta uno en la Nueva Era y entrena un sanador por cada cinco militares, hasta dos (cuatro en difícil). Se midió con 12 partidas por pareja de razas en Valle, normal contra normal (72 partidas por variante, la mitad con cada raza en cada lado). Porcentaje de victorias en las decididas:

| Variante | Sergones | Lohloboh | Sevix | Querberos |
|---|---|---|---|---|
| Sin templo ni sanadores (como antes) | 53 % | 68 % | 46 % | 31 % |
| **Con el templo, sanadores iguales (lo que queda)** | **86 %** | **50 %** | **35 %** | **25 %** |
| Curan 2 cada 2 s (y no 3 cada 1,5) | 80 % | 57 % | 40 % | 24 % |
| Un sanador por cada 8 militares, uno como mucho | 74 % | 50 % | 48 % | 26 % |
| El templo, solo en su última edad | 70 % | 72 % | 35 % | 21 % |
| El templo, el último de los edificios (después de la torre) | 69 % | 53 % | 57 % | 17 % |
| El Sanitas cura 2 cada 2 s y el Matasanos 4 cada 1,5 s | 79 % | 55 % | 34 % | 27 % |
| Lo mismo y el Üngüentista también 2 cada 2 s | 84 % | 48 % | 37 % | 29 % |
| El Sanitas cura 1 cada 1,5 s; el Matasanos y el Nebuloso, 4 | 70 % | 57 % | 40 % | 25 % |
| El templo con 900 de vida (y no 1500) | 84 % | 51 % | 37 % | 23 % |
| Los sanadores no acompañan al ejército | 78 % | 62 % | 41 % | 20 % |
| Los Sergones sin templo; los demás, con él | 59 % | 60 % | 41 % | 37 % |

Lo que sale:

- El templo de los Sergones es lo que les da la ventaja: sin el suyo (y con el de los demás) quedan en el 59 %.
- No es lo que cura el Sanitas: curando un tercio que los otros sanadores siguen en el 70 %.
- Tampoco es la vida del templo, ni que los sanadores vayan con el ejército, ni cuántos sanadores entrena la IA.
- Con 12 partidas por pareja, una diferencia de 2 o 3 victorias es ruido. Las de arriba son de 10 a 30 puntos y salen en todas las variantes.

**Lo que queda:** los sanadores siguen iguales en las cuatro razas, y el templo, como estaba (en la Nueva Era, antes de la torre). No se ha encontrado un cambio pequeño que lo arregle sin dejar a los Sergones sin templo, que va contra la regla de que la IA usa todo. Las criaturas del templo y las tropas de élite van a mover el equilibrio otra vez, así que se reajusta todo junto cuando estén, con el informe oficial (`docs/balance/informe.md`, que es de antes del templo) generado de nuevo.

## Las criaturas del templo (diciembre de 2026)

Medido igual que el templo: 12 partidas por pareja de razas en Valle, normal contra normal. Porcentaje de victorias en las decididas:

| Variante | Sergones | Lohloboh | Sevix | Querberos | Criaturas entrenadas | Partidas decididas | Duración media |
|---|---|---|---|---|---|---|---|
| Con las criaturas, sin ahorrar para ellas | 87 % | 50 % | 35 % | 26 % | 11 | 57 de 72 | 48,1 min |
| **La IA ahorra para su criatura (lo que queda)** | **92 %** | **50 %** | **37 %** | **20 %** | **214** | **71 de 72** | **40,9 min** |

Lo que sale:

- Sin ahorrar, la IA casi nunca sacaba una criatura: siempre gastaba antes el oro en tropa barata y no llegaba a juntar 150. Ahora, si puede entrenarla, guarda para ella (como para la edad), y salen casi tres por partida y raza.
- Con las criaturas, las partidas se deciden: el ejército que las lleva rompe la base contraria antes del minuto 60.
- El Quejo de los Sergones es la criatura que menos muere (0,3 pérdidas por cada una entrenada; el Cerberin y el Antropomorfo, 0,6, y el Sevillista, 0,7). Su aturdimiento se suma a la ventaja que ya les daba el templo.

**Lo que queda:** la IA ahorra para su criatura, y el equilibrio entre razas se reajusta todo junto en la siguiente tarea (los Sergones ganan demasiado y los Querberos, demasiado poco).

## Reajuste de las razas con el templo, las criaturas y la élite (diciembre de 2026)

Con el templo y las criaturas, los Sergones ganaban el 92 % y los Querberos el 20 %. Se probaron nueve variantes, cada una con 12 partidas por pareja de razas en Valle, normal contra normal (72 partidas). Porcentaje de victorias en las decididas:

| Variante | Sergones | Lohloboh | Sevix | Querberos |
|---|---|---|---|---|
| Punto de partida (la IA ya ahorra para su criatura) | 92 % | 50 % | 37 % | 20 % |
| 1. El Quejo aturde 1 s (no 2) y el Oficio, un 15 % (no 25 %) | 83 % | 50 % | 46 % | 20 % |
| 2. Lo de 1 y la Cosecha de almas da 6 de oro (no 4) | 80 % | 47 % | 39 % | 34 % |
| 3. Lo de 2 y el Sanitas cura 2 (no 3) | 78 % | 47 % | 39 % | 36 % |
| 4. Lo de 2 con el Oficio en un 10 % | 61 % | 62 % | 44 % | 34 % |
| 5. Lo de 4 y Constructores, un 25 % (no 50 %) | 54 % | 64 % | 43 % | 39 % |
| 6. Lo de 4 y el Pistolero con 6 de daño (no 7) | 64 % | 53 % | 42 % | 42 % |
| 7. Lo de 6 y Constructores, un 25 % | 47 % | 60 % | 46 % | 47 % |
| **8. Lo de 7 y los escudos sevix del 15 % (no 12 %): lo elegido** | **49 %** | **54 %** | **50 %** | **47 %** |
| 9. Lo de 7 y la Manada, un 5 % por unidad hasta un 25 % (no 6 % y 30 %) | 59 % | 44 % | 50 % | 47 % |

Lo que sale:

- Lo que movía a los Sergones era el Oficio. Con unas 40 tecnologías, un 25 % de descuento en todas (y en las edades) es mucho. Con el templo, además, tienen por primera vez algo que cura: las otras tres razas ya tenían el suyo (la Regeneración, el Sacrificio y los escudos).
- El Quejo y el Sanitas apenas cambiaban nada: el Quejo se queda en 1 s de aturdimiento, y los cuatro sanadores siguen iguales.
- Entre Lohloboh, Sevix y Querberos ya estaba casi igualado. A los Querberos les faltaba oro: con 6 por alma se ponen a la altura.
- Con 12 partidas por pareja, 2 o 3 victorias de diferencia son ruido. Las variantes 7, 8 y 9 quedan todas entre el 44 % y el 60 %. La 8 es la más pareja.

**Lo elegido:** el Oficio de los Sergones, un 10 % (con la Escuela de oficios, un 28 %); Constructores, un 25 % más de vida (con la Cantería serrana, un 50 %); el Pistolero, 6 de daño como las otras tropas a distancia; el Quejo aturde 1 s; la Cosecha de almas da 6 de oro (con la Cosecha mayor, 9: se multiplica por 1,5 y no por 1,75, para que salga entero); y los escudos sevix son del 15 % de la vida (con Escudos mayores, del 22,5 %). Lo mide el informe oficial (`docs/balance/informe.md`), generado de nuevo con `npm run balance` y 24 partidas por pareja:

| Raza | Ganadas | Perdidas | Porcentaje |
|---|---|---|---|
| Sergones | 76 | 62 | 55 % |
| Lohloboh | 82 | 60 | 58 % |
| Sevix | 72 | 70 | 51 % |
| Querberos | 52 | 90 | 37 % |

Con 24 partidas por pareja, los Querberos quedan por debajo de lo que daban las 12: pierden 17-7 contra los Lohloboh y 15-8 contra los Sergones. Las otras tres razas quedan entre el 51 % y el 58 %. Lo demás sigue en orden: difícil gana a normal 3-0 (otras 3 sin ganador), normal a fácil 6-0 y difícil a fácil 3-0.

Para subir a los Querberos se probó esto, cada variante con el informe completo (24 partidas por pareja), salvo las dos últimas, que solo repiten las partidas entre razas:

| Variante | Sergones | Lohloboh | Sevix | Querberos |
|---|---|---|---|---|
| **Lo elegido** | **55 %** | **58 %** | **51 %** | **37 %** |
| La Cosecha de almas da 8 de oro (no 6; con la Cosecha mayor, 12) | 64 % | 58 % | 44 % | 35 % |
| El BlodPum con 49 de vida (no 45) | 57 % | 57 % | 50 % | 36 % |
| Las dos cosas | 61 % | 59 % | 47 % | 32 % |
| El Acólito Despertado con 60 de vida (no 53) | 56 % | 56 % | 51 % | 38 % |
| Lo mismo y la Cosecha de almas a 9 casillas (no 7) | 56 % | 56 % | 51 % | 38 % |
| Lo mismo y el Sangriento con 6 de daño (no 5) | 57 % | 60 % | 51 % | 31 % |
| La IA sacrifica menos (o nunca) | – | – | – | 32 % |
| La Cosecha mayor multiplica por 2 (no por 1,5) | – | – | – | 35 % |

Lo que sale:

- Ninguna sube a los Querberos de verdad. El Acólito con más vida es la única que no los baja, y no vale: con más de 53 de vida rompe la tabla de contadores (ver «Los Querberos», noviembre de 2026).
- No les falta oro. Con 8 de oro por alma pierden más contra los Sergones (21-2, antes 15-8). En noviembre, el oro por alma era lo que los movía; ahora no.
- Tampoco es el Sacrificio: sacrificar menos los baja.
- Ya estaban abajo antes del templo y de las tropas nuevas (entre el 28 % y el 31 %), así que no es cosa de ellas.

**Lo que queda:** lo elegido. La raza que más gana baja del 92 % al 58 %, y la que menos sube del 20 % al 37 %. Para los Querberos hace falta saber primero qué falla: la herramienta tiene que contar, para cada raza, qué entrena, qué pierde y cuándo llega a cada edad. Queda como tarea aparte en `ROADMAP.md`.

## Los Querberos, por dentro (diciembre de 2026)

El informe trae ahora una sección «Cada raza»: lo que hace cada raza en las partidas entre razas, de media por partida. Con 24 partidas por pareja:

| | Lohloboh | Querberos | Sergones | Sevix |
|---|---|---|---|---|
| Victorias | 57 % | 36 % | 55 % | 52 % |
| Tecnologías al acabar | 18,1 | 14,0 | 19,3 | 18,4 |
| Militares a la vez, como mucho | 20,5 | 16,9 | 20,8 | 21,3 |
| Militares que mata por cada uno que pierde | 0,9 | 1,1 | 1,0 | 1,0 |
| Aldeanos que pierde / que mata | 31,2 / 39,5 | 41,3 / 29,1 | 41,4 / 37,3 | 36,2 / 44,2 |
| Edificios que pierde / que derriba | 18,7 / 22,2 | 24,4 / 16,4 | 19,7 / 23,3 | 21,5 / 22,4 |
| Oro / madera / comida sin gastar | 166 / 167 / 184 | 218 / 129 / 142 | 178 / 162 / 169 | 180 / 209 / 237 |

Y minuto a minuto (otra medición: 8 partidas contra los Lohloboh, 8 contra los Sergones):

- Hasta el minuto 16 van igual que los demás: mismos aldeanos, misma tropa, mismas edades.
- En el primer choque (minutos 16 a 20) pierden unos 4 aldeanos y los Lohloboh ninguno. Es una media: de cuatro partidas miradas una a una, en tres no perdieron ninguno y en la otra el ejército contrario entró en la base y mató a 16. En el minuto 20 tienen 21 aldeanos; los demás, 26.
- Desde ahí recogen menos y, en el minuto 28, llevan unas 5 tecnologías menos.

Lo que sale:

- Pelean igual de bien o mejor (1,1 bajas enemigas por cada una suya), pero con menos tropa y menos tecnologías, y protegen peor a sus aldeanos.
- Les sobra oro y les falta comida y madera. Son la única raza con más arqueros que lanceros (14,2 BlodPum y 8,5 Sangrientos por partida; los Lohloboh, 11,3 y 18,4): el arquero cuesta oro.
- Sus dos tecnologías de raza solo dan más oro por alma: la Cosecha mayor, más oro, y Hambre de almas, más radio, que no cambia nada (el radio de 7 a 9 dio lo mismo). Las de las otras razas mejoran la pelea o la economía: la Manada y la Regeneración, los escudos y la construcción sola, el Oficio y la vida de los edificios.
- El Sacrificio no es: la IA lo usa unas 3 veces por partida, desde el minuto 30. Lo que sí estaba mal es que se sacrificaban varios aldeanos a la vez por los mismos heridos (hasta 5 en el mismo minuto); ahora solo uno por cada grupo. No cambia el equilibrio (36 %, antes 37 %).
- Tampoco es el recurso: con las almas dando comida en vez de oro (6 o 8 por alma) bajan al 26-27 %.

Con 72 partidas por raza, el porcentaje de cada una se mueve unos 6 puntos arriba o abajo por azar. Las variantes de números de este mes (oro por alma, vida, daño, sacrificio) dejan a los Querberos entre el 31 % y el 38 %, es decir, sin cambio claro.

**Lo que queda:** no es un número. Hace falta un cambio de diseño: que sus tecnologías de raza (sobre todo Hambre de almas) hagan algo que sirva en la pelea, o algo parecido. Lo decidió el autor: ver la sección siguiente.

## Las almas curan (diciembre de 2026)

El autor eligió que Hambre de almas sirviera en la pelea: que cada alma cosechada cure a los querberos de alrededor. Se probaron estas variantes, cada una con 24 partidas por pareja de los Querberos en Valle, normal contra normal (72 partidas):

| Cura cada alma | Hambre de almas, investigada de media | Querberos | Contra Sergones | Contra Lohloboh | Contra Sevix |
|---|---|---|---|---|---|
| Nada (antes) | – | 36 % | 8-15 | 7-16 | 10-14 |
| 5, solo con Hambre de almas (y la IA la pone la primera de su lista) | minuto 42, en 25 partidas | 36 % | 8-15 | 7-16 | 10-14 |
| 10, solo con Hambre de almas y esta en la Nueva Era | minuto 23, en 59 | 39 % | 8-16 | 7-17 | 13-11 |
| 5; con Hambre de almas, 10 | minuto 41, en 26 | 40 % | 6-17 | 8-16 | 14-9 |
| 8; con Hambre de almas, 12 | minuto 41, en 27 | 43 % | 9-14 | 8-16 | 13-9 |
| 10; con Hambre de almas, 20 | minuto 41, en 36 | 50 % | 9-15 | 11-13 | 16-8 |
| **10; con Hambre de almas, 15, en otras 72 partidas (semillas 25 a 48)** | minuto 39, en 28 | **46 %** | 8-15 | 11-12 | 13-10 |

Lo que sale:

- Solo con la tecnología no cambia nada, aunque la IA la ponga la primera de su lista. Llega hacia el minuto 42 y las partidas se deciden antes, en el primer choque. Ponerla en la Nueva Era cambia muy poco.
- Desde el principio, los sube, y más cuanto más curan. Es lo único de todo lo probado este mes que los sube.
- En difícil no hacía falta y no se nota: 14-10 con la cura y 12-8 sin ella (y 4 sin ganador), con 8 partidas por pareja y ejércitos de unos 42.

**Lo elegido:** cada alma cura 10 desde el principio y 15 con Hambre de almas, que sigue cosechándolas hasta a 10 casillas y media.

Además, el autor pidió un poco más de daño para **VINAGRE**, el primer héroe querbero: 11 (antes 9). Queda entre los otros dos héroes que atacan de lejos, la Perla (8) y el Gominolo (12). En las mismas 39 partidas contra Sergones y Lohloboh, con la cura puesta, los Querberos pasan de 15-24 a 19-20.

Con las dos cosas, el informe oficial (`docs/balance/informe.md`, 24 partidas por pareja) queda así:

| Raza | Ganadas | Perdidas | Porcentaje | Antes |
|---|---|---|---|---|
| Querberos | 38 | 33 | 54 % | 36 % |
| Lohloboh | 36 | 35 | 51 % | 57 % |
| Sergones | 35 | 35 | 50 % | 55 % |
| Sevix | 32 | 38 | 46 % | 52 % |

- Los Querberos empatan con los Lohloboh (12-12) y con los Sergones (12-12) y ganan a los Sevix (14-9).
- Llegan a tener casi tanta tropa como los demás (19,6 militares a la vez, antes 16,9), pierden menos aldeanos (36, antes 41,3) e investigan más (16,3 tecnologías, antes 14).
- Los otros grupos salen igual que antes: difícil gana a normal 3-0 (otras 3 sin ganador), normal a fácil 6-0 y difícil a fácil 3-0.

**Lo que queda:** nada pendiente entre razas. Todas están entre el 46 % y el 54 %, dentro de los 6 puntos que se mueven por azar. (Con la ventaja de un lado quitada ya no es así: ver el apartado siguiente.)

## La ventaja de un lado en Valle (diciembre de 2026)

En las 144 partidas entre razas del informe, el jugador 1 (arriba a la izquierda) ganaba 83 y el 2, 58, con cada raza la mitad de las veces en cada lado. En otras 144, con cuatro giros de Valle, 98 y 39.

**Cómo se buscó.** Espejos de la misma raza, mirando la economía por minuto en cada lado: el de arriba a la izquierda recogía un 6 % más en el minuto 12, en todas las semillas y también con los jugadores cambiados de sitio. Con los dos pensando a la vez, se buscó el primer tick en que un lado deja de ser el reflejo del otro: el del primer aldeano que sale del centro urbano.

**La causa.** Las unidades salían siempre por la esquina de abajo en pantalla del edificio. Para el de arriba a la izquierda, eso es hacia el centro del mapa; para el de abajo a la derecha, hacia el borde. Además, de las tres casillas de esa esquina que están a la misma distancia se quedaba con la primera de la rejilla, que tampoco es la reflejada.

**El arreglo.** La IA saca sus unidades por la esquina que mira al centro del mapa, y los empates se resuelven igual en los dos lados. Las de una persona siguen saliendo por abajo en pantalla, donde el edificio no las tapa.

| Medida | Antes | Después |
|---|---|---|
| Lo que recoge de más el de arriba a la izquierda en el minuto 12 (espejos) | 201 de 3000 | 17 de 3175 |
| Razas en cuatro giros de Valle, 144 partidas: gana el jugador 1 / el 2 | 98 / 39 | 70 / 72 |
| Más militares a la vez, jugador 1 / jugador 2 | 22,0 / 18,1 | 19,7 / 19,8 |
| Razas en Valle sin girar, 144 partidas: gana el jugador 1 / el 2 | 83 / 58 | 79 / 62 |

- **Por qué se gira el mapa.** En un solo mapa, las partidas de la IA contra la IA empiezan casi calcadas (cambia solo la fase en la que piensa cada una), así que un detalle mínimo las inclina todas igual: sin girar salió un 12-0 y un 2-9 entre parejas de razas parecidas. Las 24 partidas por pareja valían por muchas menos. Desde ahora el informe reparte las semillas entre cuatro giros.
- **Lo que queda en cada mapa.** Un giro suelto puede seguir inclinado (de 10-26 a 25-11 según cuál), pero no siempre hacia el mismo jugador. También se probó a reflejar el orden en que se miran las casillas alrededor de un sitio y los empates de los caminos: los dos lados dan entonces las mismas órdenes hasta el minuto 6 y después se separan por el redondeo de los decimales. Lo que recoge cada uno no se acerca más que con el arreglo solo, así que no se ha puesto.
- **La difícil** gana ahora a la normal las 6 partidas (antes 3 y otras 3 sin ganador). Los demás grupos, igual.

**Lo que ha salido a la luz.** La ventaja del lado decidía tantas partidas que tapaba la de las razas. En el informe nuevo, los Sergones ganan el 68 %, los Querberos el 51 %, los Lohloboh el 44 % y los Sevix el 37 %; sumando las 144 partidas de Valle sin girar, el 66 %, el 56 %, el 38 % y el 40 %. Los reajustes de diciembre se midieron con la ventaja puesta, así que hay que repasarlos con la medida nueva.

## Reajuste de las razas sin la ventaja de un lado (diciembre de 2026)

Con la ventaja de un lado quitada, los Sergones ganaban el 68 % y los Sevix el 37 %. Se probaron cuatro variantes, cada una con 24 partidas por pareja en los cuatro giros de Valle, normal contra normal (144 partidas; cada raza juega 72). Porcentaje de victorias en las decididas:

| Variante | Sergones | Lohloboh | Sevix | Querberos |
|---|---|---|---|---|
| Punto de partida | 68 % | 44 % | 37 % | 51 % |
| A. El Oficio, un 5 % (no 10 %), y los escudos sevix, del 20 % (no 15 %) | 43 % | 50 % | 49 % | 57 % |
| B. El Oficio, un 5 %; Constructores, un 10 % (no 25 %), y los escudos, del 18 % | 44 % | 49 % | 48 % | 59 % |
| C. El Oficio, un 8 %, y los escudos, del 20 % | 43 % | 49 % | 51 % | 58 % |
| **D. El Oficio, un 7 %; los escudos, del 20 %, y cada alma cura 8 (no 10): lo elegido** | **54 %** | **51 %** | **50 %** | **46 %** |
| D otra vez, con otras semillas (13 a 24) | 50 % | 47 % | 42 % | 60 % |
| **D, las 288 partidas juntas** | **52 %** | **49 %** | **46 %** | **53 %** |

Lo que sale:

- El Oficio sigue siendo lo que más mueve a los Sergones, y los escudos, a los Sevix. Constructores apenas cuenta: la variante B sale como la A.
- En A, B y C los Querberos se quedaban arriba (57 a 59 %), así que las almas curan un poco menos.
- **Cuánto hay de azar.** La misma variante, con otras semillas, mueve a los Querberos del 46 % al 60 % y a los Sevix del 50 % al 42 %. Con 72 partidas por raza, 6 puntos es lo normal y de vez en cuando son 12. Por eso la variante elegida se ha jugado dos veces, y lo que vale es la suma. A, B y C se jugaron una sola vez, así que no es seguro que sean peores.
- Por parejas, en las 288: Lohloboh contra Querberos, 25-20; contra Sergones, 22-26, y contra Sevix, 20-24; Querberos contra Sergones, 23-23, y contra Sevix, 30-17; y Sergones contra Sevix, 22-21. La única que se separa es Querberos contra Sevix.

**Lo elegido:** el Oficio de los Sergones, un 7 % (con la Escuela de oficios, un 26 %); los escudos sevix, del 20 % de la vida (con Escudos mayores, del 30 %); y cada alma cura 8 (con Hambre de almas, 13). Las cuatro razas quedan entre el 46 % y el 53 %. El informe oficial (`docs/balance/informe.md`) lleva la primera tanda.

**Lo que queda:** mirar Querberos contra Sevix si se vuelve a tocar alguna de las dos, y las partidas de personas de verdad: esto mide a la IA contra la IA.

## Las tropas por era (diciembre de 2026)

Con las ocho tropas nuevas (`docs/TROPAS_POR_ERA.md`) había que comprobar tres cosas: que la IA las use, que las razas sigan parejas y si compensa que la IA llegue al Futuro Arcano. Partidas normal contra normal en los cuatro giros de Valle, con las mismas semillas en cada variante.

**La IA casi no sacaba las de apoyo.** El Aullador y el Dron de escudo iban al final de su lista y no le quedaba con qué pagarlos: en 19 de 36 partidas los Lohloboh no sacaron ningún Aullador, y en «La colonia» no salía ni un Dron en 20 minutos. Ahora van por delante de los edificios y del ejército, y guarda para ellos.

| Regla | Partidas | Sergones | Lohloboh | Sevix | Querberos |
|---|---|---|---|---|---|
| Al final de la lista | 72 | 54 % | 43 % | 56 % | 47 % |
| Las primeras, desde 4 militares | 24 | 83 % | 33 % | 18 % | 64 % |
| Las primeras, una por cada 8 militares (solo contra los Sergones) | 36 | 69 % | 17 % | 25 % | 50 % |
| Igual, con el Aullador y el Dron más baratos y duros | 144 | 56 % | 41 % | 53 % | 50 % |
| **Y el aullido a 6 casillas y del 25 %: lo elegido** | **144** | **49 %** | **51 %** | **51 %** | **49 %** |

- **Desde 4 militares** se les morían y la IA los reponía antes que nada: los Sevix entrenaban 42 militares por partida en vez de 55.
- **No valían lo que costaban.** En peleas a igual coste (unas 18 tropas por bando), los lobos pasaban de ganar con el 16 % de la vida a empatar si uno era un Aullador, y los Sevix, del 18 % al 8 % con un Dron. Con los números nuevos, uno ya no resta en ejércitos de ese tamaño; en los de la mitad, todavía sí. Dos no compensan: el aura no se suma.
- **Lo elegido:** el Aullador, 50 de comida y 20 de oro (antes 70 y 50) y 95 de vida (antes 75), y su aullido llega a 6 casillas (antes 4) y da un 25 % de fuerza (antes 15 %); el Dron de escudo, 30 de madera y 40 de oro (antes 40 y 70), 80 de vida (antes 55) y más armadura contra el corte (20 %) y la perforación (40 %).
- **El aullido** funcionaba, pero llegaba a pocos lobos a la vez. Que el Aullador fuera más lento, para ir detrás de la manada, no cambiaba nada claro.
- **El Escudero se queda igual.** Solo, pierde contra Canes y jinetes y gana a los pistoleros y a los Orbitales, a igual coste. Con menos armadura contra la perforación (70 % en vez de 85 %) también perdía contra los pistoleros, que es para lo que está.

**La IA sigue en la Etapa Serrana.** Se probaron dos formas de que llegara al Futuro Arcano, con 24 partidas cada una:

| La IA | Llegan | Sin ganador | Duración media |
|---|---|---|---|
| Se queda en la Etapa Serrana (con las de apoyo desde 4 militares) | 0 de 48 | 1 | 45 min |
| Avanza solo si le sobra, sin ahorrar | 0 de 48 | 10 | 52 min |
| Ahorra para ella desde el minuto 28, si tiene ejército para atacar | 38 de 48, hacia el minuto 39 | 4 | 50 min |

La segunda no sirve de comparación en lo demás: tenía un fallo que le impedía levantar otro centro urbano. La tercera llega cuando la partida se acaba: en las 24 entrenó 16 tropas de esa era entre las dos IA, a cambio de partidas más largas y con menos ganador. Con tan pocas partidas la diferencia puede ser azar, pero lo que se gana es muy poco.

El informe oficial (`docs/balance/informe.md`) lleva la variante elegida: ninguna pareja pasa de 14-10. Con 72 partidas por raza el azar mueve unos 6 puntos, así que «parejas» quiere decir entre el 43 % y el 57 %.
