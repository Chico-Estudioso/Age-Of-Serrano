# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 1 | 4 | 1 | 36,0 |
| Espejo normal en mapas aleatorios | 6 | 2 | 4 | 0 | 26,9 |
| Difícil contra normal | 6 | 1 | 5 | 0 | 29,0 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 20,8 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 23,2 |
| Razas en Valle (normal contra normal) | 72 | 36 | 18 | 18 | 34,8 |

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
| Lohloboh | Querberos | 12 | 4 | 5 |
| Lohloboh | Sergones | 12 | 5 | 6 |
| Lohloboh | Sevix | 12 | 5 | 6 |
| Querberos | Lohloboh | 12 | 5 | 4 |
| Querberos | Sergones | 12 | 4 | 4 |
| Querberos | Sevix | 12 | 3 | 3 |
| Sergones | Lohloboh | 12 | 6 | 5 |
| Sergones | Querberos | 12 | 4 | 4 |
| Sergones | Sevix | 12 | 6 | 3 |
| Sevix | Lohloboh | 12 | 6 | 5 |
| Sevix | Querberos | 12 | 3 | 3 |
| Sevix | Sergones | 12 | 3 | 6 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 4160 | 2632 | 0,6 |
| Lancero | 2389 | 1694 | 0,7 |
| Pistolero | 1320 | 1121 | 0,8 |
| Punta Asteroidal | 1313 | 1030 | 0,8 |
| Sangriento | 1071 | 840 | 0,8 |
| Colmillo Alto | 1043 | 730 | 0,7 |
| BlodPum | 818 | 771 | 0,9 |
| Orbital | 736 | 684 | 0,9 |
| Colmillar | 723 | 679 | 0,9 |
| Soldado | 578 | 1423 | 2,5 |
| Acólito Despertado | 333 | 286 | 0,9 |
| Durotan | 276 | 247 | 0,9 |
| Milo | 276 | 0 | 0,0 |
| Jinete | 274 | 207 | 0,8 |
| SixSeven | 252 | 231 | 0,9 |
| Can | 218 | 201 | 0,9 |
| VINAGRE | 118 | 109 | 0,9 |
| Titoh | 116 | 111 | 1,0 |
| Yeti | 111 | 100 | 0,9 |
| PortaPlagas | 95 | 69 | 0,7 |
| OCNO | 57 | 48 | 0,8 |
| Jinete de Caos | 44 | 32 | 0,7 |
| Carterista | 13 | 7 | 0,5 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 4,1 (9) | – |
| normal | 6,1 (180) | 15,0 (163) |
| difícil | 5,8 (9) | 13,5 (7) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 121,9 | 95,7 | 128,1 |
| normal | 146,3 | 146,5 | 154,8 |
| difícil | 181,2 | 49,2 | 92,1 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | jugador 2 | 28,5 | 17 / 18 | 13 / 24 | 0 / 16 |
| Valle, normal contra normal (semilla 2) | nadie | 45,0 | 18 / 18 | 14 / 13 | 17 / 15 |
| Valle, normal contra normal (semilla 3) | jugador 2 | 44,4 | 18 / 18 | 12 / 24 | 0 / 17 |
| Valle, normal contra normal (semilla 4) | jugador 2 | 28,4 | 17 / 18 | 13 / 24 | 0 / 16 |
| Valle, normal contra normal (semilla 5) | jugador 1 | 40,5 | 18 / 18 | 24 / 12 | 18 / 0 |
| Valle, normal contra normal (semilla 6) | jugador 2 | 29,4 | 17 / 18 | 13 / 24 | 0 / 16 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 2 | 21,3 | 16 / 18 | 9 / 24 | 0 / 17 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 2 | 28,4 | 18 / 18 | 9 / 24 | 0 / 17 |
| Aleatorio 96 (semilla 3), normal contra normal | jugador 1 | 38,6 | 18 / 18 | 24 / 12 | 18 / 0 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 2 | 22,6 | 16 / 18 | 9 / 23 | 0 / 18 |
| Aleatorio 96 (semilla 5), normal contra normal | jugador 1 | 33,5 | 18 / 18 | 24 / 13 | 17 / 0 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 2 | 16,8 | 16 / 18 | 9 / 17 | 0 / 16 |
| Valle, dificil contra normal (semilla 1) | jugador 2 | 20,1 | 18 / 18 | 11 / 24 | 0 / 16 |
| Valle, normal contra dificil (semilla 2) | jugador 2 | 30,8 | 18 / 26 | 12 / 40 | 0 / 25 |
| Valle, dificil contra normal (semilla 3) | jugador 1 | 34,1 | 26 / 18 | 40 / 13 | 25 / 0 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 30,7 | 18 / 26 | 12 / 40 | 0 / 25 |
| Valle, dificil contra normal (semilla 5) | jugador 2 | 26,7 | 18 / 18 | 11 / 24 | 0 / 17 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 31,3 | 18 / 26 | 12 / 40 | 0 / 25 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 23,3 | 18 / 10 | 23 / 10 | 17 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 21,0 | 10 / 18 | 10 / 23 | 0 / 16 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 13,5 | 18 / 10 | 12 / 10 | 14 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 26,2 | 10 / 18 | 10 / 24 | 0 / 18 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 15,2 | 18 / 10 | 13 / 10 | 15 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 25,8 | 10 / 18 | 10 / 24 | 0 / 17 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 22,4 | 26 / 10 | 32 / 10 | 23 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 22,0 | 10 / 26 | 10 / 37 | 0 / 23 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 25,3 | 26 / 10 | 36 / 10 | 24 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 1 | 28,7 | 18 / 18 | 24 / 10 | 17 / 0 |
| Valle, Lohloboh contra Sergones (semilla 2) | jugador 2 | 31,9 | 16 / 18 | 14 / 24 | 0 / 16 |
| Valle, Sergones contra Lohloboh (semilla 3) | jugador 2 | 25,2 | 18 / 16 | 12 / 24 | 0 / 9 |
| Valle, Lohloboh contra Sergones (semilla 4) | jugador 2 | 19,2 | 15 / 18 | 10 / 23 | 0 / 15 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 1 | 25,9 | 18 / 18 | 24 / 10 | 18 / 0 |
| Valle, Lohloboh contra Sergones (semilla 6) | jugador 1 | 31,8 | 18 / 18 | 24 / 12 | 16 / 0 |
| Valle, Sergones contra Lohloboh (semilla 7) | jugador 2 | 38,0 | 18 / 18 | 14 / 24 | 0 / 16 |
| Valle, Lohloboh contra Sergones (semilla 8) | jugador 2 | 29,0 | 18 / 18 | 11 / 24 | 0 / 17 |
| Valle, Sergones contra Lohloboh (semilla 9) | jugador 1 | 15,8 | 18 / 15 | 19 / 10 | 15 / 0 |
| Valle, Lohloboh contra Sergones (semilla 10) | jugador 1 | 33,3 | 18 / 18 | 24 / 13 | 17 / 0 |
| Valle, Sergones contra Lohloboh (semilla 11) | jugador 2 | 38,1 | 18 / 18 | 13 / 24 | 0 / 17 |
| Valle, Lohloboh contra Sergones (semilla 12) | nadie | 45,0 | 18 / 18 | 17 / 13 | 16 / 15 |
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 25,9 | 18 / 17 | 24 / 11 | 18 / 0 |
| Valle, Querberos contra Sergones (semilla 2) | jugador 1 | 36,9 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Sergones contra Querberos (semilla 3) | nadie | 45,0 | 18 / 18 | 13 / 15 | 15 / 16 |
| Valle, Querberos contra Sergones (semilla 4) | jugador 1 | 33,9 | 18 / 18 | 24 / 12 | 18 / 0 |
| Valle, Sergones contra Querberos (semilla 5) | jugador 2 | 36,3 | 18 / 18 | 12 / 24 | 0 / 18 |
| Valle, Querberos contra Sergones (semilla 6) | jugador 1 | 43,8 | 18 / 18 | 25 / 14 | 17 / 0 |
| Valle, Sergones contra Querberos (semilla 7) | jugador 1 | 42,7 | 18 / 16 | 24 / 14 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 8) | nadie | 45,0 | 18 / 18 | 13 / 15 | 14 / 15 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 1 | 16,3 | 18 / 15 | 20 / 10 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 10) | nadie | 45,0 | 18 / 18 | 13 / 13 | 15 / 13 |
| Valle, Sergones contra Querberos (semilla 11) | nadie | 45,0 | 18 / 18 | 14 / 14 | 16 / 14 |
| Valle, Querberos contra Sergones (semilla 12) | jugador 2 | 17,4 | 15 / 18 | 10 / 21 | 0 / 15 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 28,8 | 18 / 18 | 24 / 10 | 17 / 0 |
| Valle, Sevix contra Sergones (semilla 2) | jugador 2 | 38,8 | 18 / 18 | 12 / 24 | 0 / 17 |
| Valle, Sergones contra Sevix (semilla 3) | jugador 2 | 26,7 | 18 / 16 | 12 / 21 | 0 / 9 |
| Valle, Sevix contra Sergones (semilla 4) | nadie | 45,0 | 18 / 18 | 14 / 16 | 14 / 15 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 1 | 20,3 | 18 / 15 | 23 / 10 | 16 / 0 |
| Valle, Sevix contra Sergones (semilla 6) | jugador 1 | 38,4 | 18 / 18 | 24 / 13 | 16 / 0 |
| Valle, Sergones contra Sevix (semilla 7) | jugador 1 | 29,2 | 18 / 18 | 24 / 10 | 17 / 0 |
| Valle, Sevix contra Sergones (semilla 8) | jugador 2 | 41,0 | 18 / 18 | 13 / 24 | 0 / 17 |
| Valle, Sergones contra Sevix (semilla 9) | jugador 1 | 16,4 | 18 / 15 | 20 / 10 | 15 / 0 |
| Valle, Sevix contra Sergones (semilla 10) | nadie | 45,0 | 18 / 18 | 13 / 15 | 13 / 15 |
| Valle, Sergones contra Sevix (semilla 11) | jugador 2 | 38,4 | 18 / 18 | 14 / 24 | 0 / 16 |
| Valle, Sevix contra Sergones (semilla 12) | nadie | 45,0 | 18 / 18 | 14 / 14 | 15 / 13 |
| Valle, Lohloboh contra Querberos (semilla 1) | jugador 2 | 36,3 | 18 / 18 | 13 / 24 | 0 / 16 |
| Valle, Querberos contra Lohloboh (semilla 2) | jugador 1 | 23,2 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 3) | jugador 1 | 25,4 | 18 / 18 | 23 / 11 | 16 / 0 |
| Valle, Querberos contra Lohloboh (semilla 4) | jugador 1 | 25,0 | 18 / 17 | 22 / 11 | 15 / 0 |
| Valle, Lohloboh contra Querberos (semilla 5) | nadie | 45,0 | 18 / 18 | 24 / 11 | 17 / 4 |
| Valle, Querberos contra Lohloboh (semilla 6) | nadie | 45,0 | 18 / 18 | 11 / 16 | 13 / 16 |
| Valle, Lohloboh contra Querberos (semilla 7) | nadie | 45,0 | 18 / 18 | 17 / 11 | 16 / 11 |
| Valle, Querberos contra Lohloboh (semilla 8) | jugador 1 | 29,9 | 18 / 18 | 24 / 10 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 1 | 29,6 | 18 / 18 | 24 / 12 | 17 / 0 |
| Valle, Querberos contra Lohloboh (semilla 10) | jugador 1 | 30,2 | 18 / 18 | 19 / 10 | 15 / 0 |
| Valle, Lohloboh contra Querberos (semilla 11) | jugador 1 | 35,8 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Querberos contra Lohloboh (semilla 12) | jugador 2 | 33,9 | 18 / 18 | 12 / 24 | 0 / 17 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 2 | 33,9 | 18 / 18 | 11 / 24 | 0 / 16 |
| Valle, Sevix contra Lohloboh (semilla 2) | jugador 1 | 31,7 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Lohloboh contra Sevix (semilla 3) | jugador 1 | 42,3 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 4) | jugador 1 | 33,2 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Lohloboh contra Sevix (semilla 5) | nadie | 45,0 | 18 / 18 | 13 / 13 | 14 / 14 |
| Valle, Sevix contra Lohloboh (semilla 6) | jugador 1 | 37,9 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Lohloboh contra Sevix (semilla 7) | jugador 1 | 29,2 | 18 / 18 | 19 / 11 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 8) | jugador 1 | 30,6 | 18 / 18 | 24 / 10 | 16 / 0 |
| Valle, Lohloboh contra Sevix (semilla 9) | jugador 1 | 32,4 | 18 / 18 | 24 / 10 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 10) | jugador 2 | 43,4 | 18 / 18 | 15 / 24 | 0 / 17 |
| Valle, Lohloboh contra Sevix (semilla 11) | jugador 1 | 44,3 | 18 / 18 | 24 / 13 | 15 / 0 |
| Valle, Sevix contra Lohloboh (semilla 12) | jugador 1 | 27,9 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 1) | nadie | 45,0 | 18 / 18 | 16 / 15 | 15 / 14 |
| Valle, Sevix contra Querberos (semilla 2) | nadie | 45,0 | 18 / 18 | 24 / 12 | 17 / 7 |
| Valle, Querberos contra Sevix (semilla 3) | jugador 1 | 28,3 | 18 / 17 | 23 / 11 | 16 / 0 |
| Valle, Sevix contra Querberos (semilla 4) | jugador 1 | 33,6 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 1 | 30,0 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Sevix contra Querberos (semilla 6) | jugador 2 | 41,9 | 18 / 18 | 14 / 24 | 0 / 17 |
| Valle, Querberos contra Sevix (semilla 7) | nadie | 45,0 | 18 / 18 | 14 / 13 | 16 / 13 |
| Valle, Sevix contra Querberos (semilla 8) | jugador 1 | 29,4 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 2 | 27,7 | 18 / 18 | 11 / 24 | 0 / 17 |
| Valle, Sevix contra Querberos (semilla 10) | nadie | 45,0 | 18 / 18 | 15 / 11 | 16 / 14 |
| Valle, Querberos contra Sevix (semilla 11) | nadie | 45,0 | 18 / 18 | 13 / 18 | 15 / 16 |
| Valle, Sevix contra Querberos (semilla 12) | nadie | 45,0 | 18 / 18 | 15 / 11 | 15 / 15 |
