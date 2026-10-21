# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 0 | 2 | 4 | 43,8 |
| Espejo normal en mapas aleatorios | 6 | 2 | 2 | 2 | 36,3 |
| Difícil contra normal | 6 | 1 | 3 | 2 | 35,7 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 29,6 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 23,5 |

## Por dificultad

Victorias de cada dificultad contra cada otra (las partidas sin ganador no cuentan).

| Dificultad | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| difícil | fácil | 3 | 3 | 0 |
| difícil | normal | 6 | 4 | 0 |
| fácil | difícil | 3 | 0 | 3 |
| fácil | normal | 6 | 0 | 6 |
| normal | difícil | 6 | 0 | 4 |
| normal | fácil | 6 | 6 | 0 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Arquero | 1784 | 1563 | 0,9 |
| Lancero | 1625 | 1266 | 0,8 |
| Aldeano | 1077 | 621 | 0,6 |
| Soldado | 304 | 530 | 1,7 |
| Jinete | 154 | 131 | 0,9 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 6,0 (9) | – |
| normal | 6,8 (36) | 20,3 (35) |
| difícil | 7,3 (9) | 25,3 (5) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 165,0 | 74,2 | 77,9 |
| normal | 243,1 | 156,2 | 218,0 |
| difícil | 247,1 | 158,1 | 213,9 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | nadie | 45,0 | 18 / 18 | 11 / 13 | 12 / 14 |
| Valle, normal contra normal (semilla 2) | nadie | 45,0 | 18 / 18 | 15 / 14 | 15 / 15 |
| Valle, normal contra normal (semilla 3) | jugador 2 | 40,2 | 18 / 18 | 13 / 24 | 0 / 16 |
| Valle, normal contra normal (semilla 4) | jugador 2 | 42,5 | 18 / 18 | 12 / 24 | 0 / 16 |
| Valle, normal contra normal (semilla 5) | nadie | 45,0 | 18 / 18 | 13 / 15 | 13 / 15 |
| Valle, normal contra normal (semilla 6) | nadie | 45,0 | 18 / 18 | 14 / 13 | 14 / 13 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 2 | 37,8 | 18 / 18 | 11 / 24 | 0 / 16 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 2 | 27,8 | 17 / 18 | 12 / 24 | 0 / 16 |
| Aleatorio 96 (semilla 3), normal contra normal | nadie | 45,0 | 18 / 18 | 13 / 12 | 13 / 14 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 1 | 29,6 | 18 / 18 | 21 / 10 | 15 / 0 |
| Aleatorio 96 (semilla 5), normal contra normal | nadie | 45,0 | 18 / 18 | 12 / 14 | 13 / 15 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 1 | 32,5 | 18 / 18 | 24 / 11 | 16 / 0 |
| Valle, dificil contra normal (semilla 1) | nadie | 45,0 | 21 / 18 | 18 / 24 | 2 / 14 |
| Valle, normal contra dificil (semilla 2) | jugador 2 | 28,0 | 17 / 21 | 11 / 22 | 0 / 20 |
| Valle, dificil contra normal (semilla 3) | nadie | 45,0 | 26 / 18 | 29 / 13 | 21 / 6 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 32,3 | 18 / 24 | 13 / 26 | 0 / 20 |
| Valle, dificil contra normal (semilla 5) | jugador 1 | 39,3 | 26 / 18 | 40 / 14 | 22 / 0 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 24,5 | 18 / 18 | 11 / 31 | 0 / 18 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 35,8 | 18 / 10 | 24 / 10 | 16 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 29,6 | 10 / 18 | 10 / 23 | 0 / 15 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 27,6 | 18 / 10 | 23 / 10 | 15 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 28,8 | 10 / 18 | 10 / 23 | 0 / 15 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 28,8 | 18 / 10 | 24 / 10 | 16 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 27,2 | 10 / 18 | 10 / 24 | 0 / 15 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 23,8 | 18 / 10 | 27 / 10 | 18 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 25,8 | 10 / 18 | 10 / 26 | 0 / 19 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 21,0 | 17 / 10 | 40 / 10 | 11 / 0 |
