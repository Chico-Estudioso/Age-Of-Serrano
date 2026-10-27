# Equilibrio

Cómo se equilibra el juego con partidas IA contra IA sin pantalla, qué se ha encontrado y qué se ha cambiado. Los números de la última tanda están en [`docs/balance/informe.md`](balance/informe.md), que genera la herramienta.

## La herramienta

`npm run balance` juega partidas enteras de la IA contra la IA con la simulación de verdad (`tools/balance/`), sin dibujar nada, y escribe el informe. Tarda unos minutos y no va con `npm test`; un test rápido (`tests/balance.test.ts`) comprueba que el simulador y el informe funcionan.

- Grupos de partidas:
  - espejo normal contra normal en Valle;
  - espejo normal en mapas aleatorios del generador (96 y 64);
  - difícil contra normal, normal contra fácil y difícil contra fácil, la mitad de las partidas con cada uno en cada lado;
  - cada pareja de razas en Valle, normal contra normal, la mitad con cada raza en cada lado.
- Cada partida dura como mucho 45 minutos de juego; si nadie ha ganado, cuenta como "sin ganador".
- Opciones (variables de entorno):
  - `BALANCE_GAMES`: partidas por grupo (6);
  - `BALANCE_RACE_GAMES`: partidas por pareja de razas (6);
  - `BALANCE_MINUTES`: minutos como mucho (45);
  - `BALANCE_ONLY`: solo los grupos cuyo título lo contenga (por ejemplo, `BALANCE_ONLY=Razas`, unos 5 minutos);
  - `BALANCE_OUT`: dónde escribir el informe.
- El informe trae:
  - victorias por grupo y por lado;
  - victorias de cada dificultad contra cada otra;
  - victorias de cada raza contra cada otra;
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

Cada pareja de razas en Valle, normal contra normal, 6 partidas por pareja (3 con cada raza en cada lado). Las tropas son iguales en las cuatro razas (de momento con los números de las de los Sergones), así que lo que cambia son las características y los héroes.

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
- Cuando cada raza tenga sus tropas propias (no las de los Sergones), habrá que repetir todo esto.

### Números de la última tanda

| | Resultado |
|---|---|
| Difícil contra normal | 5 victorias, 1 derrota |
| Difícil contra fácil | 3 victorias, 0 derrotas |
| Normal contra fácil | 6 victorias, 0 derrotas |
| Espejo normal (Valle y aleatorios) | 4 y 3 victorias por lado, 5 sin ganador |
| Entre razas (normal contra normal, Valle) | Lohloboh 7-5, Querberos 4-2, Sergones 3-5, Sevix 4-6; 18 de 36 sin ganador |
| Edad Nueva Era | minuto 4,1 (fácil), 6 (normal) y 5,8 (difícil) |
| Etapa Serrana | minuto 14,8 (normal) y 13,5 (difícil) |

El resto, en [`docs/balance/informe.md`](balance/informe.md).
