# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 3 | 3 | 0 | 35,5 |
| Espejo normal en mapas aleatorios | 6 | 2 | 3 | 1 | 27,5 |
| Difícil contra normal | 6 | 1 | 5 | 0 | 29,9 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 21,8 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 23,4 |
| Razas en Valle (normal contra normal) | 144 | 70 | 57 | 17 | 34,4 |

## Por dificultad

Victorias de cada dificultad contra cada otra (las partidas sin ganador no cuentan).

| Dificultad | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| difícil | fácil | 3 | 3 | 0 |
| difícil | normal | 6 | 4 | 2 |
| fácil | difícil | 3 | 0 | 3 |
| fácil | normal | 6 | 0 | 6 |
| normal | difícil | 6 | 2 | 4 |
| normal | fácil | 6 | 6 | 0 |

## Por raza

Victorias de cada raza contra cada otra, en las partidas entre razas distintas (las partidas sin ganador no cuentan).

| Raza | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| Lohloboh | Querberos | 24 | 8 | 14 |
| Lohloboh | Sergones | 24 | 9 | 11 |
| Lohloboh | Sevix | 24 | 11 | 10 |
| Querberos | Lohloboh | 24 | 14 | 8 |
| Querberos | Sergones | 24 | 11 | 12 |
| Querberos | Sevix | 24 | 5 | 13 |
| Sergones | Lohloboh | 24 | 11 | 9 |
| Sergones | Querberos | 24 | 12 | 11 |
| Sergones | Sevix | 24 | 12 | 11 |
| Sevix | Lohloboh | 24 | 10 | 11 |
| Sevix | Querberos | 24 | 13 | 5 |
| Sevix | Sergones | 24 | 11 | 12 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 8912 | 7073 | 0,8 |
| Pistolero | 1992 | 1599 | 0,8 |
| Lancero | 1909 | 1274 | 0,7 |
| BlodPum | 1803 | 1467 | 0,8 |
| Colmillar | 1599 | 1383 | 0,9 |
| Orbital | 1593 | 1355 | 0,9 |
| Soldado | 1215 | 2678 | 2,2 |
| Punta Asteroidal | 1145 | 703 | 0,6 |
| Colmillo Alto | 983 | 691 | 0,7 |
| Sangriento | 749 | 561 | 0,7 |
| Acólito Despertado | 559 | 470 | 0,8 |
| SixSeven | 508 | 411 | 0,8 |
| Can | 468 | 399 | 0,9 |
| Durotan | 397 | 341 | 0,9 |
| Milo | 397 | 0 | 0,0 |
| Jinete | 323 | 232 | 0,7 |
| VINAGRE | 197 | 165 | 0,8 |
| Titoh | 190 | 169 | 0,9 |
| Yeti | 184 | 156 | 0,8 |
| PortaPlagas | 152 | 88 | 0,6 |
| OCNO | 129 | 67 | 0,5 |
| Jinete de Caos | 113 | 84 | 0,7 |
| Carterista | 8 | 2 | 0,3 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 4,1 (9) | – |
| normal | 6,2 (324) | 15,6 (289) |
| difícil | 5,8 (9) | 15,2 (7) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 144,7 | 100,1 | 127,7 |
| normal | 157,6 | 182,4 | 121,1 |
| difícil | 170,1 | 157,1 | 65,4 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | jugador 2 | 36,5 | 18 / 18 | 17 / 24 | 0 / 17 |
| Valle, normal contra normal (semilla 2) | jugador 1 | 29,2 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, normal contra normal (semilla 3) | jugador 2 | 32,5 | 18 / 18 | 13 / 20 | 0 / 7 |
| Valle, normal contra normal (semilla 4) | jugador 1 | 40,0 | 18 / 18 | 24 / 13 | 11 / 0 |
| Valle, normal contra normal (semilla 5) | jugador 1 | 39,6 | 18 / 18 | 24 / 12 | 11 / 0 |
| Valle, normal contra normal (semilla 6) | jugador 2 | 35,0 | 18 / 18 | 14 / 24 | 0 / 15 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 1 | 38,9 | 18 / 18 | 24 / 20 | 13 / 0 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 1 | 31,3 | 18 / 18 | 22 / 12 | 10 / 0 |
| Aleatorio 96 (semilla 3), normal contra normal | jugador 2 | 18,7 | 16 / 18 | 9 / 23 | 0 / 16 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 2 | 15,7 | 16 / 18 | 9 / 18 | 0 / 15 |
| Aleatorio 96 (semilla 5), normal contra normal | nadie | 45,0 | 18 / 18 | 20 / 17 | 15 / 12 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 2 | 15,5 | 16 / 18 | 9 / 19 | 0 / 15 |
| Valle, dificil contra normal (semilla 1) | jugador 2 | 29,6 | 18 / 18 | 11 / 24 | 0 / 16 |
| Valle, normal contra dificil (semilla 2) | jugador 2 | 35,3 | 18 / 26 | 12 / 32 | 0 / 25 |
| Valle, dificil contra normal (semilla 3) | jugador 1 | 44,5 | 24 / 18 | 29 / 15 | 14 / 0 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 29,1 | 18 / 26 | 20 / 32 | 0 / 12 |
| Valle, dificil contra normal (semilla 5) | jugador 2 | 20,5 | 18 / 18 | 11 / 23 | 0 / 15 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 20,5 | 18 / 18 | 11 / 33 | 0 / 13 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 17,5 | 18 / 10 | 17 / 10 | 15 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 22,0 | 10 / 18 | 10 / 22 | 0 / 15 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 12,8 | 18 / 10 | 12 / 10 | 12 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 26,1 | 10 / 18 | 10 / 24 | 0 / 15 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 28,5 | 18 / 10 | 24 / 10 | 14 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 23,8 | 10 / 18 | 10 / 22 | 0 / 15 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 23,8 | 26 / 10 | 32 / 10 | 22 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 24,5 | 10 / 26 | 10 / 40 | 0 / 24 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 21,9 | 26 / 10 | 31 / 10 | 22 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 1 | 29,6 | 18 / 18 | 21 / 11 | 15 / 0 |
| Valle, Lohloboh contra Sergones (semilla 2) | nadie | 45,0 | 18 / 18 | 17 / 11 | 10 / 10 |
| Valle, Sergones contra Lohloboh (semilla 3) | jugador 2 | 43,4 | 18 / 18 | 21 / 24 | 0 / 17 |
| Valle, Lohloboh contra Sergones (semilla 4) | jugador 1 | 37,9 | 18 / 18 | 24 / 13 | 15 / 0 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 1 | 31,7 | 18 / 18 | 24 / 14 | 17 / 0 |
| Valle, Lohloboh contra Sergones (semilla 6) | jugador 1 | 32,6 | 18 / 18 | 22 / 13 | 10 / 0 |
| Valle, Sergones contra Lohloboh (semilla 7) | jugador 1 | 41,5 | 18 / 18 | 24 / 17 | 17 / 0 |
| Valle, Lohloboh contra Sergones (semilla 8) | jugador 2 | 43,4 | 16 / 18 | 19 / 24 | 0 / 12 |
| Valle, Sergones contra Lohloboh (semilla 9) | jugador 1 | 20,3 | 18 / 15 | 18 / 10 | 16 / 0 |
| Valle, Lohloboh contra Sergones (semilla 10) | nadie | 45,0 | 17 / 18 | 20 / 22 | 7 / 15 |
| Valle, Sergones contra Lohloboh (semilla 11) | jugador 2 | 23,4 | 18 / 16 | 11 / 24 | 0 / 9 |
| Valle, Lohloboh contra Sergones (semilla 12) | jugador 1 | 38,1 | 18 / 18 | 24 / 13 | 17 / 0 |
| Valle, Sergones contra Lohloboh (semilla 13) | nadie | 45,0 | 18 / 18 | 18 / 18 | 13 / 13 |
| Valle, Lohloboh contra Sergones (semilla 14) | jugador 2 | 25,1 | 16 / 18 | 10 / 19 | 0 / 15 |
| Valle, Sergones contra Lohloboh (semilla 15) | jugador 1 | 33,1 | 18 / 17 | 24 / 10 | 16 / 0 |
| Valle, Lohloboh contra Sergones (semilla 16) | jugador 2 | 31,3 | 18 / 18 | 15 / 16 | 0 / 14 |
| Valle, Sergones contra Lohloboh (semilla 17) | jugador 2 | 25,6 | 18 / 16 | 11 / 24 | 0 / 9 |
| Valle, Lohloboh contra Sergones (semilla 18) | nadie | 45,0 | 18 / 18 | 12 / 16 | 11 / 13 |
| Valle, Sergones contra Lohloboh (semilla 19) | jugador 2 | 31,6 | 18 / 16 | 11 / 24 | 0 / 9 |
| Valle, Lohloboh contra Sergones (semilla 20) | jugador 2 | 39,2 | 18 / 18 | 10 / 24 | 0 / 16 |
| Valle, Sergones contra Lohloboh (semilla 21) | jugador 2 | 27,1 | 18 / 16 | 11 / 23 | 0 / 9 |
| Valle, Lohloboh contra Sergones (semilla 22) | jugador 2 | 34,8 | 17 / 18 | 12 / 17 | 0 / 13 |
| Valle, Sergones contra Lohloboh (semilla 23) | jugador 2 | 30,3 | 18 / 18 | 14 / 20 | 0 / 12 |
| Valle, Lohloboh contra Sergones (semilla 24) | jugador 2 | 38,0 | 18 / 18 | 20 / 19 | 0 / 12 |
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 23,0 | 18 / 16 | 21 / 10 | 15 / 0 |
| Valle, Querberos contra Sergones (semilla 2) | jugador 2 | 33,1 | 18 / 18 | 13 / 24 | 0 / 16 |
| Valle, Sergones contra Querberos (semilla 3) | jugador 2 | 39,9 | 18 / 18 | 21 / 14 | 0 / 9 |
| Valle, Querberos contra Sergones (semilla 4) | jugador 1 | 34,8 | 18 / 18 | 24 / 15 | 16 / 0 |
| Valle, Sergones contra Querberos (semilla 5) | jugador 1 | 28,1 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 6) | jugador 2 | 29,3 | 16 / 18 | 15 / 24 | 0 / 16 |
| Valle, Sergones contra Querberos (semilla 7) | jugador 2 | 34,3 | 18 / 18 | 21 / 22 | 0 / 12 |
| Valle, Querberos contra Sergones (semilla 8) | jugador 1 | 37,7 | 18 / 18 | 24 / 13 | 13 / 0 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 1 | 14,7 | 18 / 15 | 16 / 10 | 13 / 0 |
| Valle, Querberos contra Sergones (semilla 10) | jugador 1 | 33,8 | 16 / 18 | 24 / 15 | 9 / 0 |
| Valle, Sergones contra Querberos (semilla 11) | jugador 2 | 33,3 | 18 / 16 | 13 / 25 | 0 / 10 |
| Valle, Querberos contra Sergones (semilla 12) | jugador 1 | 35,8 | 18 / 18 | 24 / 15 | 16 / 0 |
| Valle, Sergones contra Querberos (semilla 13) | jugador 1 | 36,4 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Sergones (semilla 14) | nadie | 45,0 | 18 / 18 | 22 / 21 | 0 / 4 |
| Valle, Sergones contra Querberos (semilla 15) | jugador 1 | 33,7 | 18 / 16 | 21 / 10 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 16) | jugador 1 | 34,7 | 18 / 18 | 24 / 13 | 10 / 0 |
| Valle, Sergones contra Querberos (semilla 17) | jugador 2 | 37,4 | 18 / 16 | 14 / 23 | 0 / 9 |
| Valle, Querberos contra Sergones (semilla 18) | jugador 2 | 28,3 | 18 / 18 | 14 / 16 | 0 / 10 |
| Valle, Sergones contra Querberos (semilla 19) | jugador 2 | 29,4 | 18 / 17 | 11 / 24 | 0 / 11 |
| Valle, Querberos contra Sergones (semilla 20) | jugador 2 | 23,7 | 18 / 18 | 12 / 24 | 0 / 15 |
| Valle, Sergones contra Querberos (semilla 21) | jugador 1 | 28,8 | 18 / 18 | 24 / 10 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 22) | jugador 1 | 35,6 | 16 / 18 | 24 / 15 | 9 / 0 |
| Valle, Sergones contra Querberos (semilla 23) | jugador 1 | 35,6 | 18 / 18 | 24 / 12 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 24) | jugador 2 | 32,6 | 15 / 18 | 13 / 24 | 0 / 17 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 39,9 | 18 / 16 | 24 / 13 | 14 / 0 |
| Valle, Sevix contra Sergones (semilla 2) | jugador 1 | 24,7 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Sergones contra Sevix (semilla 3) | jugador 2 | 40,9 | 18 / 18 | 15 / 24 | 0 / 13 |
| Valle, Sevix contra Sergones (semilla 4) | jugador 1 | 31,9 | 18 / 18 | 24 / 20 | 6 / 0 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 2 | 41,8 | 18 / 18 | 15 / 24 | 0 / 15 |
| Valle, Sevix contra Sergones (semilla 6) | jugador 2 | 33,2 | 16 / 18 | 11 / 21 | 0 / 15 |
| Valle, Sergones contra Sevix (semilla 7) | jugador 2 | 32,1 | 18 / 18 | 14 / 24 | 0 / 16 |
| Valle, Sevix contra Sergones (semilla 8) | jugador 2 | 31,5 | 18 / 18 | 19 / 20 | 0 / 4 |
| Valle, Sergones contra Sevix (semilla 9) | jugador 1 | 22,1 | 18 / 16 | 21 / 10 | 16 / 0 |
| Valle, Sevix contra Sergones (semilla 10) | jugador 1 | 42,9 | 18 / 18 | 24 / 14 | 11 / 0 |
| Valle, Sergones contra Sevix (semilla 11) | jugador 2 | 32,2 | 18 / 18 | 11 / 21 | 0 / 9 |
| Valle, Sevix contra Sergones (semilla 12) | jugador 2 | 29,0 | 16 / 18 | 14 / 24 | 0 / 16 |
| Valle, Sergones contra Sevix (semilla 13) | jugador 2 | 36,7 | 18 / 18 | 16 / 24 | 0 / 16 |
| Valle, Sevix contra Sergones (semilla 14) | jugador 2 | 29,9 | 16 / 18 | 14 / 15 | 0 / 10 |
| Valle, Sergones contra Sevix (semilla 15) | jugador 2 | 42,7 | 18 / 18 | 14 / 24 | 0 / 16 |
| Valle, Sevix contra Sergones (semilla 16) | jugador 2 | 34,6 | 18 / 18 | 17 / 18 | 0 / 4 |
| Valle, Sergones contra Sevix (semilla 17) | jugador 1 | 29,5 | 18 / 15 | 24 / 11 | 16 / 0 |
| Valle, Sevix contra Sergones (semilla 18) | nadie | 45,0 | 18 / 18 | 21 / 17 | 0 / 2 |
| Valle, Sergones contra Sevix (semilla 19) | jugador 2 | 28,6 | 18 / 16 | 11 / 21 | 0 / 9 |
| Valle, Sevix contra Sergones (semilla 20) | jugador 2 | 35,6 | 17 / 18 | 13 / 24 | 0 / 17 |
| Valle, Sergones contra Sevix (semilla 21) | jugador 1 | 30,1 | 18 / 18 | 24 / 14 | 16 / 0 |
| Valle, Sevix contra Sergones (semilla 22) | jugador 2 | 30,0 | 15 / 18 | 10 / 24 | 0 / 16 |
| Valle, Sergones contra Sevix (semilla 23) | jugador 2 | 41,6 | 18 / 18 | 18 / 24 | 0 / 15 |
| Valle, Sevix contra Sergones (semilla 24) | jugador 2 | 27,9 | 15 / 18 | 10 / 24 | 0 / 16 |
| Valle, Lohloboh contra Querberos (semilla 1) | jugador 2 | 43,5 | 18 / 18 | 16 / 24 | 0 / 16 |
| Valle, Querberos contra Lohloboh (semilla 2) | jugador 1 | 30,9 | 18 / 18 | 23 / 10 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 3) | jugador 1 | 32,7 | 18 / 18 | 24 / 12 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 4) | jugador 2 | 31,4 | 18 / 18 | 19 / 24 | 0 / 15 |
| Valle, Lohloboh contra Querberos (semilla 5) | jugador 2 | 42,9 | 18 / 18 | 16 / 24 | 0 / 16 |
| Valle, Querberos contra Lohloboh (semilla 6) | jugador 1 | 30,8 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Lohloboh contra Querberos (semilla 7) | jugador 1 | 28,6 | 18 / 18 | 20 / 12 | 14 / 0 |
| Valle, Querberos contra Lohloboh (semilla 8) | jugador 1 | 29,2 | 18 / 17 | 19 / 11 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 1 | 41,1 | 18 / 18 | 24 / 10 | 17 / 0 |
| Valle, Querberos contra Lohloboh (semilla 10) | jugador 1 | 31,5 | 18 / 18 | 23 / 10 | 16 / 0 |
| Valle, Lohloboh contra Querberos (semilla 11) | jugador 2 | 33,3 | 18 / 18 | 20 / 22 | 0 / 8 |
| Valle, Querberos contra Lohloboh (semilla 12) | jugador 1 | 28,2 | 18 / 17 | 22 / 11 | 16 / 0 |
| Valle, Lohloboh contra Querberos (semilla 13) | jugador 1 | 30,8 | 18 / 18 | 18 / 13 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 14) | jugador 1 | 31,4 | 18 / 18 | 24 / 14 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 15) | jugador 2 | 37,2 | 18 / 18 | 18 / 24 | 0 / 15 |
| Valle, Querberos contra Lohloboh (semilla 16) | jugador 1 | 31,6 | 18 / 18 | 19 / 16 | 0 / 0 |
| Valle, Lohloboh contra Querberos (semilla 17) | jugador 1 | 39,6 | 18 / 18 | 24 / 16 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 18) | jugador 2 | 29,3 | 18 / 18 | 18 / 14 | 0 / 5 |
| Valle, Lohloboh contra Querberos (semilla 19) | nadie | 45,0 | 18 / 18 | 19 / 24 | 8 / 14 |
| Valle, Querberos contra Lohloboh (semilla 20) | jugador 1 | 38,3 | 18 / 18 | 22 / 10 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 21) | nadie | 45,0 | 18 / 18 | 17 / 14 | 13 / 12 |
| Valle, Querberos contra Lohloboh (semilla 22) | jugador 2 | 29,2 | 18 / 18 | 17 / 15 | 0 / 8 |
| Valle, Lohloboh contra Querberos (semilla 23) | jugador 2 | 28,9 | 18 / 18 | 16 / 22 | 0 / 16 |
| Valle, Querberos contra Lohloboh (semilla 24) | jugador 1 | 33,5 | 18 / 18 | 23 / 11 | 17 / 0 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 1 | 33,9 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 2) | jugador 1 | 27,9 | 18 / 18 | 24 / 11 | 14 / 0 |
| Valle, Lohloboh contra Sevix (semilla 3) | jugador 2 | 33,0 | 18 / 18 | 17 / 16 | 0 / 12 |
| Valle, Sevix contra Lohloboh (semilla 4) | jugador 1 | 38,9 | 18 / 18 | 23 / 14 | 12 / 0 |
| Valle, Lohloboh contra Sevix (semilla 5) | jugador 2 | 34,6 | 18 / 18 | 15 / 18 | 0 / 12 |
| Valle, Sevix contra Lohloboh (semilla 6) | nadie | 45,0 | 18 / 18 | 18 / 24 | 4 / 15 |
| Valle, Lohloboh contra Sevix (semilla 7) | jugador 1 | 33,5 | 18 / 18 | 24 / 12 | 17 / 0 |
| Valle, Sevix contra Lohloboh (semilla 8) | jugador 1 | 30,2 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Lohloboh contra Sevix (semilla 9) | jugador 1 | 34,0 | 18 / 18 | 21 / 15 | 14 / 0 |
| Valle, Sevix contra Lohloboh (semilla 10) | jugador 2 | 29,5 | 18 / 18 | 18 / 23 | 0 / 15 |
| Valle, Lohloboh contra Sevix (semilla 11) | jugador 2 | 42,8 | 18 / 18 | 18 / 24 | 0 / 13 |
| Valle, Sevix contra Lohloboh (semilla 12) | nadie | 45,0 | 18 / 18 | 24 / 15 | 13 / 6 |
| Valle, Lohloboh contra Sevix (semilla 13) | jugador 1 | 40,8 | 18 / 18 | 24 / 16 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 14) | jugador 2 | 30,3 | 18 / 18 | 15 / 16 | 0 / 7 |
| Valle, Lohloboh contra Sevix (semilla 15) | jugador 1 | 32,4 | 18 / 18 | 23 / 17 | 14 / 0 |
| Valle, Sevix contra Lohloboh (semilla 16) | nadie | 45,0 | 18 / 18 | 22 / 17 | 12 / 2 |
| Valle, Lohloboh contra Sevix (semilla 17) | jugador 1 | 28,6 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Sevix contra Lohloboh (semilla 18) | jugador 1 | 31,2 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Lohloboh contra Sevix (semilla 19) | jugador 1 | 34,0 | 18 / 18 | 18 / 11 | 8 / 0 |
| Valle, Sevix contra Lohloboh (semilla 20) | jugador 1 | 30,0 | 18 / 18 | 24 / 12 | 15 / 0 |
| Valle, Lohloboh contra Sevix (semilla 21) | jugador 2 | 29,3 | 18 / 18 | 16 / 16 | 0 / 12 |
| Valle, Sevix contra Lohloboh (semilla 22) | jugador 2 | 31,1 | 18 / 18 | 19 / 24 | 0 / 16 |
| Valle, Lohloboh contra Sevix (semilla 23) | jugador 1 | 33,7 | 18 / 18 | 23 / 11 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 24) | jugador 1 | 31,4 | 18 / 18 | 21 / 16 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 1) | nadie | 45,0 | 18 / 18 | 17 / 15 | 13 / 14 |
| Valle, Sevix contra Querberos (semilla 2) | jugador 1 | 31,9 | 18 / 18 | 20 / 11 | 10 / 0 |
| Valle, Querberos contra Sevix (semilla 3) | jugador 2 | 32,8 | 18 / 18 | 15 / 24 | 0 / 16 |
| Valle, Sevix contra Querberos (semilla 4) | nadie | 45,0 | 18 / 18 | 15 / 17 | 15 / 11 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 2 | 37,7 | 18 / 18 | 17 / 24 | 0 / 15 |
| Valle, Sevix contra Querberos (semilla 6) | jugador 1 | 28,7 | 18 / 18 | 24 / 13 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 7) | nadie | 45,0 | 18 / 18 | 16 / 18 | 13 / 14 |
| Valle, Sevix contra Querberos (semilla 8) | jugador 1 | 27,6 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 31,7 | 18 / 18 | 24 / 10 | 16 / 0 |
| Valle, Sevix contra Querberos (semilla 10) | jugador 1 | 35,8 | 18 / 18 | 18 / 13 | 12 / 0 |
| Valle, Querberos contra Sevix (semilla 11) | jugador 1 | 36,3 | 18 / 18 | 22 / 16 | 16 / 0 |
| Valle, Sevix contra Querberos (semilla 12) | jugador 1 | 40,6 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 13) | jugador 2 | 33,3 | 18 / 18 | 17 / 24 | 0 / 14 |
| Valle, Sevix contra Querberos (semilla 14) | jugador 1 | 38,8 | 18 / 18 | 24 / 17 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 15) | nadie | 45,0 | 18 / 18 | 18 / 15 | 12 / 12 |
| Valle, Sevix contra Querberos (semilla 16) | nadie | 45,0 | 18 / 18 | 20 / 16 | 14 / 8 |
| Valle, Querberos contra Sevix (semilla 17) | jugador 1 | 32,7 | 18 / 18 | 23 / 11 | 16 / 0 |
| Valle, Sevix contra Querberos (semilla 18) | jugador 1 | 31,0 | 18 / 18 | 24 / 12 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 19) | jugador 2 | 33,8 | 18 / 18 | 16 / 22 | 0 / 8 |
| Valle, Sevix contra Querberos (semilla 20) | jugador 1 | 34,2 | 18 / 18 | 24 / 12 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 21) | jugador 1 | 28,3 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Sevix contra Querberos (semilla 22) | nadie | 45,0 | 18 / 18 | 19 / 13 | 16 / 8 |
| Valle, Querberos contra Sevix (semilla 23) | jugador 1 | 36,1 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Sevix contra Querberos (semilla 24) | jugador 1 | 33,0 | 18 / 18 | 24 / 11 | 16 / 0 |
