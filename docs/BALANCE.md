# Equilibrio

Cómo se equilibra el juego con partidas IA contra IA sin pantalla, qué se ha encontrado y qué se ha cambiado. Los números de la última tanda están en [`docs/balance/informe.md`](balance/informe.md), que genera la herramienta.

## La herramienta

`npm run balance` juega partidas enteras de la IA contra la IA con la simulación de verdad (`tools/balance/`), sin dibujar nada, y escribe el informe. Tarda unos minutos y no va con `npm test`; un test rápido (`tests/balance.test.ts`) comprueba que el simulador y el informe funcionan.

- Grupos de partidas:
  - espejo normal contra normal en Valle;
  - espejo normal en mapas aleatorios del generador (96 y 64);
  - difícil contra normal, normal contra fácil y difícil contra fácil, la mitad de las partidas con cada uno en cada lado.
- Cada partida dura como mucho 45 minutos de juego; si nadie ha ganado, cuenta como "sin ganador".
- Opciones (variables de entorno):
  - `BALANCE_GAMES`: partidas por grupo (6);
  - `BALANCE_MINUTES`: minutos como mucho (45);
  - `BALANCE_OUT`: dónde escribir el informe.
- El informe trae:
  - victorias por grupo y por lado;
  - victorias de cada dificultad contra cada otra;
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

La IA ya entrena héroes, usa sus habilidades y guarda para granjas y casas. En Valle, la difícil llega ahora a la Etapa Serrana hacia el minuto 18, cuando antes no pasaba de la Nueva Era en 15 minutos (se quedaba sin madera para granjas). Los números de abajo son de antes: se vuelven a sacar con el equilibrio de las cuatro razas.

### Números de la última tanda

| | Resultado |
|---|---|
| Difícil contra normal | 4 victorias, 0 derrotas, 2 sin ganador |
| Difícil contra fácil | 3 victorias, 0 derrotas |
| Normal contra fácil | 6 victorias, 0 derrotas |
| Espejo normal (Valle y aleatorios) | 2 y 4 victorias por lado, 6 sin ganador |
| Edad Nueva Era | minuto 6 (fácil), 6,8 (normal) y 7,3 (difícil) |
| Etapa Serrana | minuto 20,3 (normal) y 25,3 (difícil) |

El resto, en [`docs/balance/informe.md`](balance/informe.md).
