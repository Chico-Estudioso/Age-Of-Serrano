# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 2 | 1 | 3 | 43,9 |
| Espejo normal en mapas aleatorios | 6 | 2 | 2 | 2 | 30,2 |
| Difícil contra normal | 6 | 2 | 4 | 0 | 31,3 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 21,5 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 24,0 |
| Razas en Valle (normal contra normal) | 36 | 13 | 5 | 18 | 41,6 |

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
| Lohloboh | Querberos | 6 | 1 | 3 |
| Lohloboh | Sergones | 6 | 3 | 1 |
| Lohloboh | Sevix | 6 | 3 | 1 |
| Querberos | Lohloboh | 6 | 3 | 1 |
| Querberos | Sergones | 6 | 0 | 0 |
| Querberos | Sevix | 6 | 1 | 1 |
| Sergones | Lohloboh | 6 | 1 | 3 |
| Sergones | Querberos | 6 | 0 | 0 |
| Sergones | Sevix | 6 | 2 | 2 |
| Sevix | Lohloboh | 6 | 1 | 3 |
| Sevix | Querberos | 6 | 1 | 1 |
| Sevix | Sergones | 6 | 2 | 2 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 2730 | 1681 | 0,6 |
| Lancero | 2725 | 2112 | 0,8 |
| Pistolero | 1029 | 918 | 0,9 |
| Punta Asteroidal | 943 | 749 | 0,8 |
| Sangriento | 919 | 784 | 0,9 |
| Colmillo Alto | 882 | 636 | 0,7 |
| Soldado | 523 | 1077 | 2,1 |
| BlodPum | 376 | 364 | 1,0 |
| Orbital | 359 | 358 | 1,0 |
| Colmillar | 345 | 340 | 1,0 |
| Durotan | 223 | 210 | 0,9 |
| Milo | 223 | 0 | 0,0 |
| Jinete | 214 | 192 | 0,9 |
| Acólito Despertado | 199 | 182 | 0,9 |
| SixSeven | 161 | 159 | 1,0 |
| Can | 142 | 136 | 1,0 |
| VINAGRE | 71 | 64 | 0,9 |
| Titoh | 65 | 64 | 1,0 |
| PortaPlagas | 65 | 61 | 0,9 |
| Yeti | 60 | 59 | 1,0 |
| OCNO | 45 | 45 | 1,0 |
| Jinete de Caos | 38 | 33 | 0,9 |
| Carterista | 15 | 13 | 0,9 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 4,1 (9) | – |
| normal | 6,0 (108) | 14,8 (104) |
| difícil | 5,8 (9) | 13,5 (8) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 102,7 | 94,4 | 114,7 |
| normal | 129,1 | 209,4 | 198,9 |
| difícil | 158,4 | 54,3 | 109,0 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | nadie | 45,0 | 18 / 18 | 14 / 15 | 15 / 16 |
| Valle, normal contra normal (semilla 2) | jugador 1 | 43,5 | 18 / 18 | 24 / 13 | 18 / 0 |
| Valle, normal contra normal (semilla 3) | jugador 1 | 44,3 | 18 / 18 | 24 / 12 | 18 / 0 |
| Valle, normal contra normal (semilla 4) | nadie | 45,0 | 18 / 18 | 13 / 24 | 4 / 16 |
| Valle, normal contra normal (semilla 5) | jugador 2 | 40,5 | 18 / 18 | 11 / 24 | 0 / 18 |
| Valle, normal contra normal (semilla 6) | nadie | 45,0 | 18 / 18 | 17 / 15 | 14 / 12 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 1 | 39,5 | 18 / 18 | 24 / 12 | 17 / 0 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 1 | 14,1 | 16 / 17 | 9 / 12 | 8 / 0 |
| Aleatorio 96 (semilla 3), normal contra normal | nadie | 45,0 | 18 / 18 | 14 / 18 | 13 / 16 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 2 | 21,1 | 16 / 18 | 9 / 21 | 0 / 17 |
| Aleatorio 96 (semilla 5), normal contra normal | nadie | 45,0 | 18 / 18 | 14 / 13 | 16 / 14 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 2 | 16,7 | 16 / 18 | 9 / 20 | 0 / 15 |
| Valle, dificil contra normal (semilla 1) | jugador 2 | 23,8 | 18 / 18 | 11 / 24 | 0 / 17 |
| Valle, normal contra dificil (semilla 2) | jugador 2 | 32,5 | 18 / 26 | 12 / 40 | 0 / 26 |
| Valle, dificil contra normal (semilla 3) | jugador 1 | 31,9 | 26 / 18 | 40 / 11 | 25 / 0 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 33,6 | 18 / 26 | 12 / 40 | 0 / 25 |
| Valle, dificil contra normal (semilla 5) | jugador 1 | 30,8 | 26 / 18 | 40 / 12 | 25 / 0 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 35,4 | 18 / 26 | 12 / 40 | 0 / 25 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 14,2 | 18 / 10 | 13 / 10 | 15 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 26,4 | 10 / 18 | 10 / 22 | 0 / 16 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 25,1 | 18 / 10 | 24 / 10 | 17 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 26,5 | 10 / 18 | 10 / 24 | 0 / 18 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 16,9 | 18 / 10 | 17 / 10 | 16 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 19,9 | 10 / 18 | 10 / 20 | 0 / 15 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 23,8 | 26 / 10 | 36 / 10 | 24 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 23,1 | 10 / 26 | 10 / 36 | 0 / 24 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 25,0 | 26 / 10 | 34 / 10 | 22 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 2 | 41,0 | 18 / 18 | 13 / 24 | 0 / 17 |
| Valle, Lohloboh contra Sergones (semilla 2) | nadie | 45,0 | 18 / 18 | 20 / 11 | 16 / 9 |
| Valle, Sergones contra Lohloboh (semilla 3) | jugador 2 | 44,1 | 18 / 18 | 12 / 24 | 0 / 17 |
| Valle, Lohloboh contra Sergones (semilla 4) | nadie | 45,0 | 18 / 18 | 15 / 12 | 16 / 13 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 2 | 39,6 | 18 / 18 | 12 / 24 | 0 / 17 |
| Valle, Lohloboh contra Sergones (semilla 6) | jugador 2 | 35,6 | 18 / 18 | 12 / 24 | 0 / 18 |
| Valle, Sergones contra Querberos (semilla 1) | nadie | 45,0 | 18 / 18 | 21 / 13 | 16 / 9 |
| Valle, Querberos contra Sergones (semilla 2) | nadie | 45,0 | 18 / 18 | 12 / 14 | 15 / 16 |
| Valle, Sergones contra Querberos (semilla 3) | nadie | 45,0 | 18 / 18 | 14 / 14 | 16 / 16 |
| Valle, Querberos contra Sergones (semilla 4) | nadie | 45,0 | 18 / 18 | 15 / 13 | 16 / 13 |
| Valle, Sergones contra Querberos (semilla 5) | nadie | 45,0 | 18 / 18 | 22 / 13 | 15 / 9 |
| Valle, Querberos contra Sergones (semilla 6) | nadie | 45,0 | 18 / 18 | 17 / 12 | 16 / 13 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 36,6 | 18 / 18 | 24 / 12 | 17 / 0 |
| Valle, Sevix contra Sergones (semilla 2) | jugador 1 | 44,8 | 18 / 18 | 24 / 12 | 17 / 0 |
| Valle, Sergones contra Sevix (semilla 3) | nadie | 45,0 | 18 / 18 | 13 / 21 | 11 / 16 |
| Valle, Sevix contra Sergones (semilla 4) | nadie | 45,0 | 18 / 18 | 24 / 14 | 17 / 2 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 1 | 43,5 | 18 / 18 | 24 / 13 | 17 / 0 |
| Valle, Sevix contra Sergones (semilla 6) | jugador 1 | 34,9 | 18 / 18 | 24 / 12 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 1) | jugador 1 | 24,7 | 18 / 18 | 22 / 11 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 2) | jugador 1 | 40,5 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 3) | jugador 2 | 32,4 | 18 / 18 | 11 / 24 | 0 / 17 |
| Valle, Querberos contra Lohloboh (semilla 4) | jugador 1 | 25,3 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Lohloboh contra Querberos (semilla 5) | nadie | 45,0 | 18 / 18 | 24 / 11 | 17 / 8 |
| Valle, Querberos contra Lohloboh (semilla 6) | nadie | 45,0 | 18 / 18 | 14 / 13 | 15 / 12 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 1 | 39,4 | 18 / 18 | 24 / 12 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 2) | jugador 1 | 42,3 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Lohloboh contra Sevix (semilla 3) | jugador 1 | 38,2 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Sevix contra Lohloboh (semilla 4) | nadie | 45,0 | 18 / 18 | 13 / 22 | 10 / 15 |
| Valle, Lohloboh contra Sevix (semilla 5) | jugador 1 | 40,6 | 18 / 18 | 24 / 12 | 17 / 0 |
| Valle, Sevix contra Lohloboh (semilla 6) | nadie | 45,0 | 18 / 18 | 14 / 13 | 15 / 14 |
| Valle, Querberos contra Sevix (semilla 1) | nadie | 45,0 | 18 / 18 | 14 / 12 | 15 / 13 |
| Valle, Sevix contra Querberos (semilla 2) | nadie | 45,0 | 18 / 18 | 16 / 11 | 16 / 13 |
| Valle, Querberos contra Sevix (semilla 3) | nadie | 45,0 | 18 / 18 | 13 / 14 | 16 / 15 |
| Valle, Sevix contra Querberos (semilla 4) | nadie | 45,0 | 18 / 18 | 24 / 11 | 17 / 2 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 1 | 43,3 | 18 / 18 | 24 / 11 | 17 / 0 |
| Valle, Sevix contra Querberos (semilla 6) | jugador 1 | 41,1 | 18 / 18 | 24 / 11 | 17 / 0 |
