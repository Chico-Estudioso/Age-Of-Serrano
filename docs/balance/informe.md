# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 3 | 3 | 0 | 32,0 |
| Espejo normal en mapas aleatorios | 6 | 2 | 3 | 1 | 24,4 |
| Difícil contra normal | 6 | 2 | 4 | 0 | 33,0 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 20,6 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 26,5 |
| Razas en Valle (normal contra normal) | 144 | 83 | 46 | 15 | 33,6 |

## Por dificultad

Victorias de cada dificultad contra cada otra (las partidas sin ganador no cuentan).

| Dificultad | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| difícil | fácil | 3 | 3 | 0 |
| difícil | normal | 6 | 5 | 1 |
| fácil | difícil | 3 | 0 | 3 |
| fácil | normal | 6 | 0 | 6 |
| normal | difícil | 6 | 1 | 5 |
| normal | fácil | 6 | 6 | 0 |

## Por raza

Victorias de cada raza contra cada otra, en las partidas entre razas distintas (las partidas sin ganador no cuentan).

| Raza | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| Lohloboh | Querberos | 24 | 10 | 13 |
| Lohloboh | Sergones | 24 | 9 | 12 |
| Lohloboh | Sevix | 24 | 14 | 8 |
| Querberos | Lohloboh | 24 | 13 | 10 |
| Querberos | Sergones | 24 | 10 | 11 |
| Querberos | Sevix | 24 | 9 | 14 |
| Sergones | Lohloboh | 24 | 12 | 9 |
| Sergones | Querberos | 24 | 11 | 10 |
| Sergones | Sevix | 24 | 9 | 10 |
| Sevix | Lohloboh | 24 | 8 | 14 |
| Sevix | Querberos | 24 | 14 | 9 |
| Sevix | Sergones | 24 | 10 | 9 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 8654 | 6845 | 0,8 |
| Pistolero | 1875 | 1524 | 0,8 |
| Lancero | 1873 | 1297 | 0,7 |
| BlodPum | 1676 | 1420 | 0,8 |
| Orbital | 1537 | 1325 | 0,9 |
| Colmillar | 1535 | 1338 | 0,9 |
| Soldado | 1273 | 2700 | 2,1 |
| Punta Asteroidal | 1042 | 751 | 0,7 |
| Colmillo Alto | 1009 | 619 | 0,6 |
| Sangriento | 723 | 466 | 0,6 |
| Acólito Despertado | 624 | 517 | 0,8 |
| SixSeven | 515 | 431 | 0,8 |
| Can | 421 | 335 | 0,8 |
| Durotan | 382 | 332 | 0,9 |
| Milo | 382 | 0 | 0,0 |
| Jinete | 319 | 240 | 0,8 |
| Titoh | 205 | 175 | 0,9 |
| VINAGRE | 198 | 164 | 0,8 |
| Yeti | 191 | 165 | 0,9 |
| PortaPlagas | 170 | 80 | 0,5 |
| Jinete de Caos | 116 | 61 | 0,5 |
| OCNO | 110 | 74 | 0,7 |
| Carterista | 15 | 10 | 0,7 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 4,1 (9) | – |
| normal | 6,2 (324) | 15,4 (291) |
| difícil | 5,8 (9) | 14,3 (9) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 130,7 | 96,8 | 125,7 |
| normal | 159,0 | 177,7 | 121,2 |
| difícil | 157,7 | 93,9 | 74,4 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | jugador 1 | 30,1 | 18 / 18 | 22 / 19 | 8 / 0 |
| Valle, normal contra normal (semilla 2) | jugador 1 | 28,4 | 18 / 18 | 21 / 20 | 14 / 0 |
| Valle, normal contra normal (semilla 3) | jugador 1 | 33,1 | 18 / 18 | 24 / 12 | 11 / 0 |
| Valle, normal contra normal (semilla 4) | jugador 2 | 30,5 | 18 / 18 | 20 / 17 | 0 / 8 |
| Valle, normal contra normal (semilla 5) | jugador 2 | 37,2 | 18 / 18 | 21 / 22 | 0 / 13 |
| Valle, normal contra normal (semilla 6) | jugador 2 | 32,7 | 17 / 18 | 15 / 22 | 0 / 15 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 2 | 19,8 | 16 / 18 | 9 / 21 | 0 / 17 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 1 | 15,5 | 16 / 17 | 9 / 12 | 8 / 0 |
| Aleatorio 96 (semilla 3), normal contra normal | nadie | 45,0 | 18 / 18 | 21 / 24 | 7 / 16 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 2 | 15,4 | 16 / 18 | 9 / 19 | 0 / 14 |
| Aleatorio 96 (semilla 5), normal contra normal | jugador 1 | 35,3 | 18 / 18 | 24 / 13 | 16 / 0 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 2 | 15,7 | 16 / 18 | 9 / 19 | 0 / 15 |
| Valle, dificil contra normal (semilla 1) | jugador 2 | 39,2 | 26 / 18 | 11 / 24 | 0 / 16 |
| Valle, normal contra dificil (semilla 2) | jugador 2 | 31,3 | 18 / 26 | 17 / 37 | 0 / 10 |
| Valle, dificil contra normal (semilla 3) | jugador 1 | 29,9 | 26 / 18 | 32 / 15 | 23 / 0 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 34,8 | 18 / 26 | 17 / 40 | 0 / 25 |
| Valle, dificil contra normal (semilla 5) | jugador 1 | 29,9 | 26 / 18 | 31 / 15 | 23 / 0 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 32,7 | 18 / 26 | 14 / 40 | 0 / 26 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 15,6 | 18 / 10 | 15 / 10 | 15 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 20,9 | 10 / 18 | 10 / 20 | 0 / 15 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 15,3 | 18 / 10 | 15 / 10 | 15 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 20,4 | 10 / 18 | 10 / 22 | 0 / 14 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 24,7 | 18 / 10 | 22 / 10 | 15 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 27,0 | 10 / 18 | 10 / 24 | 0 / 15 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 27,4 | 26 / 10 | 28 / 10 | 23 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 24,4 | 10 / 26 | 10 / 25 | 0 / 23 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 27,7 | 26 / 10 | 40 / 10 | 24 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 2 | 31,5 | 18 / 18 | 13 / 22 | 0 / 15 |
| Valle, Lohloboh contra Sergones (semilla 2) | jugador 1 | 36,5 | 18 / 18 | 22 / 11 | 9 / 0 |
| Valle, Sergones contra Lohloboh (semilla 3) | jugador 1 | 24,3 | 18 / 16 | 24 / 10 | 16 / 0 |
| Valle, Lohloboh contra Sergones (semilla 4) | nadie | 45,0 | 18 / 18 | 15 / 14 | 0 / 3 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 2 | 30,6 | 18 / 18 | 17 / 24 | 0 / 16 |
| Valle, Lohloboh contra Sergones (semilla 6) | jugador 2 | 20,2 | 15 / 18 | 10 / 22 | 0 / 16 |
| Valle, Sergones contra Lohloboh (semilla 7) | jugador 2 | 35,3 | 18 / 18 | 17 / 24 | 0 / 16 |
| Valle, Lohloboh contra Sergones (semilla 8) | jugador 2 | 20,1 | 15 / 18 | 10 / 22 | 0 / 16 |
| Valle, Sergones contra Lohloboh (semilla 9) | jugador 1 | 21,6 | 18 / 15 | 21 / 10 | 16 / 0 |
| Valle, Lohloboh contra Sergones (semilla 10) | nadie | 45,0 | 18 / 18 | 16 / 11 | 7 / 8 |
| Valle, Sergones contra Lohloboh (semilla 11) | nadie | 45,0 | 18 / 18 | 24 / 16 | 12 / 13 |
| Valle, Lohloboh contra Sergones (semilla 12) | jugador 1 | 33,0 | 18 / 18 | 24 / 13 | 16 / 0 |
| Valle, Sergones contra Lohloboh (semilla 13) | jugador 1 | 45,0 | 18 / 18 | 22 / 19 | 15 / 0 |
| Valle, Lohloboh contra Sergones (semilla 14) | jugador 1 | 30,3 | 18 / 18 | 21 / 18 | 13 / 0 |
| Valle, Sergones contra Lohloboh (semilla 15) | jugador 2 | 24,4 | 18 / 16 | 11 / 24 | 0 / 9 |
| Valle, Lohloboh contra Sergones (semilla 16) | jugador 2 | 33,8 | 18 / 18 | 16 / 24 | 0 / 17 |
| Valle, Sergones contra Lohloboh (semilla 17) | jugador 2 | 34,6 | 18 / 18 | 13 / 23 | 0 / 15 |
| Valle, Lohloboh contra Sergones (semilla 18) | jugador 2 | 34,0 | 18 / 18 | 16 / 22 | 0 / 14 |
| Valle, Sergones contra Lohloboh (semilla 19) | jugador 1 | 15,9 | 18 / 15 | 18 / 10 | 14 / 0 |
| Valle, Lohloboh contra Sergones (semilla 20) | jugador 2 | 35,1 | 18 / 18 | 15 / 21 | 0 / 12 |
| Valle, Sergones contra Lohloboh (semilla 21) | jugador 2 | 28,3 | 18 / 18 | 11 / 22 | 0 / 15 |
| Valle, Lohloboh contra Sergones (semilla 22) | jugador 2 | 28,4 | 16 / 18 | 12 / 18 | 0 / 13 |
| Valle, Sergones contra Lohloboh (semilla 23) | jugador 1 | 30,8 | 18 / 18 | 24 / 10 | 15 / 0 |
| Valle, Lohloboh contra Sergones (semilla 24) | jugador 2 | 20,3 | 15 / 18 | 10 / 24 | 0 / 15 |
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 33,9 | 18 / 18 | 18 / 16 | 12 / 0 |
| Valle, Querberos contra Sergones (semilla 2) | jugador 2 | 27,9 | 18 / 18 | 13 / 24 | 0 / 16 |
| Valle, Sergones contra Querberos (semilla 3) | jugador 2 | 38,4 | 18 / 18 | 17 / 20 | 0 / 4 |
| Valle, Querberos contra Sergones (semilla 4) | nadie | 45,0 | 18 / 18 | 22 / 20 | 0 / 0 |
| Valle, Sergones contra Querberos (semilla 5) | nadie | 45,0 | 18 / 18 | 20 / 16 | 12 / 11 |
| Valle, Querberos contra Sergones (semilla 6) | jugador 1 | 34,7 | 18 / 18 | 24 / 12 | 16 / 0 |
| Valle, Sergones contra Querberos (semilla 7) | jugador 1 | 32,3 | 18 / 18 | 24 / 18 | 9 / 0 |
| Valle, Querberos contra Sergones (semilla 8) | jugador 1 | 36,7 | 18 / 18 | 24 / 18 | 14 / 0 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 1 | 16,1 | 18 / 15 | 18 / 10 | 14 / 0 |
| Valle, Querberos contra Sergones (semilla 10) | jugador 2 | 35,3 | 18 / 18 | 13 / 24 | 0 / 18 |
| Valle, Sergones contra Querberos (semilla 11) | jugador 1 | 30,3 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 12) | jugador 1 | 34,7 | 18 / 18 | 20 / 16 | 12 / 0 |
| Valle, Sergones contra Querberos (semilla 13) | jugador 2 | 39,7 | 18 / 16 | 14 / 23 | 0 / 8 |
| Valle, Querberos contra Sergones (semilla 14) | jugador 1 | 44,8 | 18 / 18 | 24 / 18 | 16 / 0 |
| Valle, Sergones contra Querberos (semilla 15) | jugador 2 | 31,6 | 18 / 17 | 15 / 24 | 0 / 10 |
| Valle, Querberos contra Sergones (semilla 16) | jugador 1 | 32,2 | 16 / 18 | 24 / 12 | 15 / 0 |
| Valle, Sergones contra Querberos (semilla 17) | jugador 1 | 33,1 | 18 / 17 | 21 / 11 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 18) | jugador 1 | 39,5 | 18 / 18 | 24 / 15 | 17 / 0 |
| Valle, Sergones contra Querberos (semilla 19) | jugador 1 | 20,6 | 18 / 15 | 22 / 10 | 15 / 0 |
| Valle, Querberos contra Sergones (semilla 20) | nadie | 45,0 | 18 / 18 | 16 / 21 | 13 / 16 |
| Valle, Sergones contra Querberos (semilla 21) | jugador 2 | 39,2 | 18 / 18 | 16 / 24 | 0 / 14 |
| Valle, Querberos contra Sergones (semilla 22) | jugador 2 | 23,0 | 15 / 18 | 10 / 24 | 0 / 15 |
| Valle, Sergones contra Querberos (semilla 23) | jugador 1 | 29,4 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 24) | jugador 2 | 32,8 | 16 / 18 | 20 / 15 | 0 / 12 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 45,0 | 18 / 18 | 24 / 12 | 17 / 0 |
| Valle, Sevix contra Sergones (semilla 2) | jugador 1 | 36,2 | 18 / 18 | 24 / 13 | 10 / 0 |
| Valle, Sergones contra Sevix (semilla 3) | jugador 1 | 16,2 | 18 / 15 | 17 / 10 | 14 / 0 |
| Valle, Sevix contra Sergones (semilla 4) | jugador 1 | 39,5 | 18 / 18 | 21 / 22 | 0 / 0 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 2 | 33,0 | 18 / 18 | 15 / 17 | 0 / 7 |
| Valle, Sevix contra Sergones (semilla 6) | jugador 2 | 22,1 | 16 / 18 | 13 / 21 | 0 / 16 |
| Valle, Sergones contra Sevix (semilla 7) | nadie | 45,0 | 18 / 18 | 18 / 21 | 14 / 13 |
| Valle, Sevix contra Sergones (semilla 8) | nadie | 45,0 | 18 / 18 | 19 / 16 | 14 / 15 |
| Valle, Sergones contra Sevix (semilla 9) | jugador 1 | 22,1 | 18 / 15 | 19 / 10 | 16 / 0 |
| Valle, Sevix contra Sergones (semilla 10) | jugador 1 | 31,0 | 18 / 18 | 23 / 20 | 8 / 0 |
| Valle, Sergones contra Sevix (semilla 11) | nadie | 45,0 | 18 / 18 | 12 / 17 | 8 / 9 |
| Valle, Sevix contra Sergones (semilla 12) | nadie | 45,0 | 18 / 18 | 17 / 24 | 6 / 15 |
| Valle, Sergones contra Sevix (semilla 13) | jugador 1 | 35,0 | 18 / 18 | 22 / 12 | 16 / 0 |
| Valle, Sevix contra Sergones (semilla 14) | jugador 2 | 33,1 | 18 / 18 | 16 / 24 | 0 / 5 |
| Valle, Sergones contra Sevix (semilla 15) | jugador 2 | 27,4 | 18 / 16 | 11 / 21 | 0 / 9 |
| Valle, Sevix contra Sergones (semilla 16) | jugador 2 | 33,3 | 16 / 18 | 15 / 20 | 0 / 13 |
| Valle, Sergones contra Sevix (semilla 17) | jugador 2 | 31,9 | 18 / 18 | 20 / 24 | 0 / 14 |
| Valle, Sevix contra Sergones (semilla 18) | jugador 1 | 38,4 | 18 / 18 | 24 / 17 | 16 / 0 |
| Valle, Sergones contra Sevix (semilla 19) | jugador 1 | 19,3 | 18 / 15 | 21 / 10 | 16 / 0 |
| Valle, Sevix contra Sergones (semilla 20) | jugador 1 | 31,0 | 18 / 18 | 24 / 12 | 11 / 0 |
| Valle, Sergones contra Sevix (semilla 21) | jugador 1 | 33,0 | 18 / 18 | 24 / 10 | 16 / 0 |
| Valle, Sevix contra Sergones (semilla 22) | nadie | 45,0 | 18 / 18 | 16 / 14 | 10 / 14 |
| Valle, Sergones contra Sevix (semilla 23) | jugador 2 | 33,1 | 18 / 18 | 16 / 24 | 0 / 18 |
| Valle, Sevix contra Sergones (semilla 24) | jugador 1 | 37,6 | 18 / 18 | 24 / 15 | 16 / 0 |
| Valle, Lohloboh contra Querberos (semilla 1) | jugador 1 | 40,9 | 18 / 18 | 24 / 17 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 2) | jugador 1 | 28,2 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Lohloboh contra Querberos (semilla 3) | jugador 1 | 29,2 | 18 / 18 | 20 / 13 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 4) | jugador 1 | 30,5 | 18 / 18 | 20 / 14 | 10 / 0 |
| Valle, Lohloboh contra Querberos (semilla 5) | jugador 1 | 27,4 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 6) | jugador 1 | 31,1 | 18 / 17 | 22 / 11 | 16 / 0 |
| Valle, Lohloboh contra Querberos (semilla 7) | jugador 1 | 44,9 | 18 / 18 | 22 / 11 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 8) | jugador 1 | 26,3 | 18 / 18 | 19 / 10 | 16 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 2 | 33,5 | 18 / 18 | 15 / 19 | 0 / 0 |
| Valle, Querberos contra Lohloboh (semilla 10) | jugador 1 | 25,6 | 18 / 18 | 23 / 10 | 14 / 0 |
| Valle, Lohloboh contra Querberos (semilla 11) | jugador 1 | 34,1 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Lohloboh (semilla 12) | nadie | 45,0 | 18 / 18 | 18 / 16 | 12 / 13 |
| Valle, Lohloboh contra Querberos (semilla 13) | jugador 2 | 30,7 | 18 / 18 | 16 / 23 | 0 / 17 |
| Valle, Querberos contra Lohloboh (semilla 14) | jugador 1 | 41,8 | 18 / 18 | 25 / 17 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 15) | jugador 1 | 34,1 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Lohloboh (semilla 16) | jugador 1 | 34,6 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 17) | jugador 1 | 38,3 | 18 / 18 | 16 / 17 | 13 / 0 |
| Valle, Querberos contra Lohloboh (semilla 18) | jugador 1 | 30,8 | 18 / 17 | 24 / 11 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 19) | jugador 1 | 44,7 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Querberos contra Lohloboh (semilla 20) | jugador 1 | 33,5 | 18 / 18 | 22 / 10 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 21) | jugador 1 | 28,9 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 22) | jugador 1 | 32,1 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 23) | jugador 1 | 32,1 | 18 / 18 | 21 / 12 | 14 / 0 |
| Valle, Querberos contra Lohloboh (semilla 24) | jugador 1 | 35,9 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 1 | 26,9 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Sevix contra Lohloboh (semilla 2) | jugador 1 | 31,1 | 18 / 18 | 18 / 11 | 12 / 0 |
| Valle, Lohloboh contra Sevix (semilla 3) | jugador 2 | 39,6 | 18 / 18 | 17 / 24 | 0 / 14 |
| Valle, Sevix contra Lohloboh (semilla 4) | jugador 2 | 35,3 | 18 / 18 | 18 / 18 | 0 / 13 |
| Valle, Lohloboh contra Sevix (semilla 5) | jugador 1 | 37,7 | 18 / 18 | 22 / 16 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 6) | nadie | 45,0 | 18 / 18 | 17 / 17 | 13 / 14 |
| Valle, Lohloboh contra Sevix (semilla 7) | jugador 1 | 26,8 | 18 / 18 | 23 / 11 | 15 / 0 |
| Valle, Sevix contra Lohloboh (semilla 8) | jugador 1 | 34,2 | 18 / 18 | 24 / 10 | 16 / 0 |
| Valle, Lohloboh contra Sevix (semilla 9) | jugador 1 | 31,9 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 10) | jugador 2 | 39,8 | 18 / 18 | 14 / 22 | 0 / 8 |
| Valle, Lohloboh contra Sevix (semilla 11) | jugador 2 | 36,7 | 18 / 18 | 19 / 20 | 0 / 13 |
| Valle, Sevix contra Lohloboh (semilla 12) | nadie | 45,0 | 18 / 18 | 17 / 24 | 2 / 12 |
| Valle, Lohloboh contra Sevix (semilla 13) | jugador 2 | 32,5 | 18 / 18 | 17 / 13 | 0 / 12 |
| Valle, Sevix contra Lohloboh (semilla 14) | jugador 2 | 34,3 | 18 / 18 | 11 / 24 | 0 / 16 |
| Valle, Lohloboh contra Sevix (semilla 15) | jugador 1 | 30,2 | 18 / 18 | 23 / 11 | 15 / 0 |
| Valle, Sevix contra Lohloboh (semilla 16) | jugador 2 | 33,1 | 18 / 18 | 17 / 24 | 0 / 15 |
| Valle, Lohloboh contra Sevix (semilla 17) | jugador 1 | 31,8 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 18) | jugador 2 | 29,0 | 18 / 18 | 19 / 15 | 0 / 11 |
| Valle, Lohloboh contra Sevix (semilla 19) | jugador 1 | 33,7 | 18 / 18 | 24 / 13 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 20) | jugador 1 | 37,3 | 18 / 18 | 24 / 10 | 16 / 0 |
| Valle, Lohloboh contra Sevix (semilla 21) | jugador 2 | 31,2 | 18 / 18 | 17 / 15 | 0 / 5 |
| Valle, Sevix contra Lohloboh (semilla 22) | jugador 2 | 35,2 | 18 / 18 | 19 / 17 | 0 / 6 |
| Valle, Lohloboh contra Sevix (semilla 23) | jugador 2 | 32,1 | 18 / 18 | 17 / 13 | 0 / 8 |
| Valle, Sevix contra Lohloboh (semilla 24) | jugador 2 | 35,0 | 18 / 18 | 19 / 24 | 0 / 15 |
| Valle, Querberos contra Sevix (semilla 1) | nadie | 45,0 | 18 / 18 | 24 / 16 | 16 / 4 |
| Valle, Sevix contra Querberos (semilla 2) | jugador 1 | 30,2 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 3) | jugador 1 | 32,5 | 18 / 18 | 24 / 12 | 11 / 0 |
| Valle, Sevix contra Querberos (semilla 4) | jugador 1 | 37,5 | 18 / 18 | 22 / 11 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 1 | 28,1 | 18 / 18 | 19 / 14 | 14 / 0 |
| Valle, Sevix contra Querberos (semilla 6) | jugador 1 | 40,9 | 18 / 18 | 23 / 11 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 7) | jugador 2 | 40,1 | 18 / 18 | 15 / 24 | 0 / 16 |
| Valle, Sevix contra Querberos (semilla 8) | jugador 1 | 30,9 | 18 / 18 | 17 / 13 | 13 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 33,0 | 18 / 18 | 24 / 12 | 16 / 0 |
| Valle, Sevix contra Querberos (semilla 10) | jugador 1 | 29,3 | 18 / 18 | 24 / 11 | 14 / 0 |
| Valle, Querberos contra Sevix (semilla 11) | jugador 1 | 28,6 | 18 / 17 | 24 / 11 | 16 / 0 |
| Valle, Sevix contra Querberos (semilla 12) | jugador 1 | 36,0 | 18 / 18 | 24 / 15 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 13) | jugador 1 | 28,7 | 18 / 18 | 22 / 11 | 17 / 0 |
| Valle, Sevix contra Querberos (semilla 14) | jugador 1 | 29,0 | 18 / 18 | 18 / 17 | 11 / 0 |
| Valle, Querberos contra Sevix (semilla 15) | jugador 2 | 29,9 | 18 / 18 | 18 / 20 | 0 / 15 |
| Valle, Sevix contra Querberos (semilla 16) | jugador 1 | 30,9 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 17) | jugador 1 | 37,8 | 18 / 18 | 24 / 15 | 15 / 0 |
| Valle, Sevix contra Querberos (semilla 18) | jugador 1 | 36,3 | 18 / 18 | 24 / 13 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 19) | jugador 1 | 36,2 | 18 / 18 | 23 / 11 | 17 / 0 |
| Valle, Sevix contra Querberos (semilla 20) | jugador 2 | 32,9 | 18 / 18 | 11 / 24 | 0 / 16 |
| Valle, Querberos contra Sevix (semilla 21) | jugador 2 | 38,4 | 18 / 18 | 18 / 24 | 0 / 16 |
| Valle, Sevix contra Querberos (semilla 22) | jugador 1 | 35,5 | 18 / 18 | 23 / 11 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 23) | jugador 1 | 28,2 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Sevix contra Querberos (semilla 24) | jugador 1 | 29,0 | 18 / 18 | 24 / 11 | 13 / 0 |
