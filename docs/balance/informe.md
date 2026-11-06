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
| Razas en Valle (normal contra normal) | 72 | 41 | 18 | 13 | 33,6 |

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
| Lohloboh | Querberos | 12 | 3 | 7 |
| Lohloboh | Sergones | 12 | 5 | 4 |
| Lohloboh | Sevix | 12 | 6 | 4 |
| Querberos | Lohloboh | 12 | 7 | 3 |
| Querberos | Sergones | 12 | 3 | 8 |
| Querberos | Sevix | 12 | 3 | 8 |
| Sergones | Lohloboh | 12 | 4 | 5 |
| Sergones | Querberos | 12 | 8 | 3 |
| Sergones | Sevix | 12 | 4 | 4 |
| Sevix | Lohloboh | 12 | 4 | 6 |
| Sevix | Querberos | 12 | 8 | 3 |
| Sevix | Sergones | 12 | 4 | 4 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 4975 | 3863 | 0,8 |
| Pistolero | 1311 | 1039 | 0,8 |
| Lancero | 1292 | 850 | 0,7 |
| Soldado | 876 | 1648 | 1,9 |
| BlodPum | 781 | 682 | 0,9 |
| Orbital | 746 | 652 | 0,9 |
| Colmillar | 713 | 618 | 0,9 |
| Punta Asteroidal | 611 | 443 | 0,7 |
| Colmillo Alto | 593 | 396 | 0,7 |
| Sangriento | 337 | 207 | 0,6 |
| Acólito Despertado | 301 | 255 | 0,8 |
| SixSeven | 268 | 233 | 0,9 |
| Durotan | 252 | 214 | 0,8 |
| Milo | 252 | 0 | 0,0 |
| Jinete | 234 | 181 | 0,8 |
| Can | 207 | 167 | 0,8 |
| Titoh | 96 | 81 | 0,8 |
| Yeti | 89 | 78 | 0,9 |
| VINAGRE | 88 | 75 | 0,9 |
| PortaPlagas | 60 | 24 | 0,4 |
| OCNO | 58 | 32 | 0,6 |
| Jinete de Caos | 50 | 26 | 0,5 |
| Carterista | 15 | 10 | 0,7 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 4,1 (9) | – |
| normal | 6,1 (180) | 15,4 (164) |
| difícil | 5,8 (9) | 14,3 (9) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 130,7 | 96,8 | 125,7 |
| normal | 157,0 | 182,1 | 119,7 |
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
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 30,2 | 18 / 18 | 24 / 13 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 2) | jugador 2 | 27,7 | 18 / 18 | 13 / 24 | 0 / 16 |
| Valle, Sergones contra Querberos (semilla 3) | jugador 1 | 29,9 | 18 / 18 | 24 / 14 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 4) | jugador 2 | 32,3 | 18 / 18 | 21 / 18 | 0 / 14 |
| Valle, Sergones contra Querberos (semilla 5) | jugador 1 | 31,2 | 18 / 18 | 20 / 17 | 15 / 0 |
| Valle, Querberos contra Sergones (semilla 6) | jugador 1 | 35,6 | 18 / 18 | 24 / 12 | 16 / 0 |
| Valle, Sergones contra Querberos (semilla 7) | jugador 2 | 32,5 | 18 / 18 | 22 / 20 | 0 / 10 |
| Valle, Querberos contra Sergones (semilla 8) | nadie | 45,0 | 18 / 18 | 12 / 19 | 12 / 16 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 1 | 16,1 | 18 / 15 | 18 / 10 | 14 / 0 |
| Valle, Querberos contra Sergones (semilla 10) | jugador 2 | 29,5 | 18 / 18 | 13 / 24 | 0 / 17 |
| Valle, Sergones contra Querberos (semilla 11) | jugador 1 | 38,5 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, Querberos contra Sergones (semilla 12) | jugador 1 | 32,1 | 18 / 18 | 20 / 20 | 7 / 0 |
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
| Valle, Lohloboh contra Querberos (semilla 1) | nadie | 45,0 | 18 / 18 | 20 / 23 | 11 / 15 |
| Valle, Querberos contra Lohloboh (semilla 2) | jugador 1 | 27,9 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Lohloboh contra Querberos (semilla 3) | nadie | 45,0 | 18 / 18 | 20 / 17 | 13 / 12 |
| Valle, Querberos contra Lohloboh (semilla 4) | jugador 1 | 28,2 | 18 / 18 | 20 / 14 | 14 / 0 |
| Valle, Lohloboh contra Querberos (semilla 5) | jugador 1 | 28,0 | 18 / 18 | 23 / 11 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 6) | jugador 1 | 33,0 | 18 / 17 | 23 / 11 | 16 / 0 |
| Valle, Lohloboh contra Querberos (semilla 7) | jugador 1 | 35,5 | 18 / 18 | 24 / 16 | 14 / 0 |
| Valle, Querberos contra Lohloboh (semilla 8) | jugador 1 | 26,6 | 18 / 18 | 21 / 10 | 16 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 2 | 29,9 | 18 / 18 | 15 / 19 | 0 / 8 |
| Valle, Querberos contra Lohloboh (semilla 10) | jugador 1 | 26,1 | 18 / 18 | 19 / 10 | 15 / 0 |
| Valle, Lohloboh contra Querberos (semilla 11) | jugador 1 | 31,9 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Lohloboh (semilla 12) | jugador 1 | 31,3 | 18 / 18 | 21 / 12 | 10 / 0 |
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
| Valle, Querberos contra Sevix (semilla 1) | jugador 2 | 29,7 | 18 / 18 | 12 / 24 | 0 / 16 |
| Valle, Sevix contra Querberos (semilla 2) | jugador 1 | 29,0 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 3) | nadie | 45,0 | 18 / 18 | 24 / 16 | 13 / 3 |
| Valle, Sevix contra Querberos (semilla 4) | jugador 1 | 30,8 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 1 | 40,4 | 18 / 18 | 24 / 15 | 15 / 0 |
| Valle, Sevix contra Querberos (semilla 6) | jugador 1 | 34,3 | 18 / 18 | 24 / 11 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 7) | jugador 2 | 30,5 | 18 / 18 | 16 / 24 | 0 / 15 |
| Valle, Sevix contra Querberos (semilla 8) | jugador 1 | 34,9 | 18 / 18 | 23 / 16 | 15 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 41,4 | 18 / 18 | 24 / 17 | 14 / 0 |
| Valle, Sevix contra Querberos (semilla 10) | jugador 1 | 31,8 | 18 / 18 | 21 / 12 | 11 / 0 |
| Valle, Querberos contra Sevix (semilla 11) | jugador 1 | 32,2 | 18 / 17 | 22 / 11 | 16 / 0 |
| Valle, Sevix contra Querberos (semilla 12) | jugador 1 | 30,1 | 18 / 18 | 24 / 11 | 15 / 0 |
