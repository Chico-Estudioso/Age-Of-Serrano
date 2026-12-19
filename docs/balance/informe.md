# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 2 | 4 | 0 | 45,0 |
| Espejo normal en mapas aleatorios | 6 | 3 | 2 | 1 | 49,3 |
| Difícil contra normal | 6 | 4 | 2 | 0 | 43,9 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 38,4 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 33,7 |
| Razas en Valle (normal contra normal) | 144 | 64 | 58 | 22 | 48,0 |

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
| Lohloboh | Querberos | 24 | 14 | 4 |
| Lohloboh | Sergones | 24 | 10 | 10 |
| Lohloboh | Sevix | 24 | 15 | 7 |
| Querberos | Lohloboh | 24 | 4 | 14 |
| Querberos | Sergones | 24 | 6 | 14 |
| Querberos | Sevix | 24 | 6 | 14 |
| Sergones | Lohloboh | 24 | 10 | 10 |
| Sergones | Querberos | 24 | 14 | 6 |
| Sergones | Sevix | 24 | 12 | 10 |
| Sevix | Lohloboh | 24 | 7 | 15 |
| Sevix | Querberos | 24 | 14 | 6 |
| Sevix | Sergones | 24 | 10 | 12 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 16909 | 13252 | 0,8 |
| Lancero | 4132 | 3449 | 0,8 |
| Pistolero | 2810 | 2251 | 0,8 |
| Colmillo Alto | 2633 | 2242 | 0,9 |
| Punta Asteroidal | 2152 | 1862 | 0,9 |
| BlodPum | 2019 | 1824 | 0,9 |
| Soldado | 1841 | 3299 | 1,8 |
| Sangriento | 1827 | 1715 | 0,9 |
| Colmillar | 1812 | 1516 | 0,8 |
| Orbital | 1762 | 1484 | 0,8 |
| Can | 1067 | 908 | 0,9 |
| SixSeven | 1047 | 923 | 0,9 |
| Acólito Despertado | 1044 | 924 | 0,9 |
| Durotan | 518 | 453 | 0,9 |
| Milo | 518 | 0 | 0,0 |
| Jinete | 467 | 325 | 0,7 |
| Titoh | 347 | 302 | 0,9 |
| Jinete de Caos | 309 | 210 | 0,7 |
| VINAGRE | 306 | 282 | 0,9 |
| Yeti | 302 | 267 | 0,9 |
| Ariete | 279 | 133 | 0,5 |
| OCNO | 259 | 182 | 0,7 |
| PortaPlagas | 242 | 184 | 0,8 |
| Carterista | 35 | 14 | 0,4 |
| Catapulta | 32 | 8 | 0,3 |
| Gominolo | 14 | 1 | 0,1 |
| Trofollo | 6 | 0 | 0,0 |
| LaYahYah | 6 | 1 | 0,2 |
| Optimus Teeth | 5 | 1 | 0,2 |
| Perla | 4 | 0 | 0,0 |
| RolCa | 2 | 0 | 0,0 |
| Silvidos del Campanario | 2 | 0 | 0,0 |
| TheHitano | 2 | 0 | 0,0 |
| Habitación | 2 | 0 | 0,0 |
| Elma | 1 | 0 | 0,0 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 5,0 (9) | – |
| normal | 6,7 (324) | 15,6 (324) |
| difícil | 7,3 (9) | 15,3 (9) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 83,3 | 74,8 | 66,2 |
| normal | 141,1 | 200,4 | 153,6 |
| difícil | 166,4 | 143,1 | 88,9 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | jugador 1 | 34,2 | 26 / 26 | 24 / 14 | 33 / 0 |
| Valle, normal contra normal (semilla 2) | jugador 1 | 35,7 | 26 / 26 | 24 / 23 | 27 / 0 |
| Valle, normal contra normal (semilla 3) | jugador 2 | 45,9 | 26 / 26 | 24 / 24 | 0 / 33 |
| Valle, normal contra normal (semilla 4) | jugador 2 | 46,9 | 26 / 26 | 24 / 24 | 0 / 33 |
| Valle, normal contra normal (semilla 5) | jugador 2 | 59,1 | 26 / 26 | 24 / 24 | 0 / 32 |
| Valle, normal contra normal (semilla 6) | jugador 2 | 48,2 | 26 / 26 | 24 / 24 | 0 / 33 |
| Aleatorio 96 (semilla 1), normal contra normal | nadie | 60,0 | 26 / 26 | 25 / 24 | 24 / 32 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 1 | 40,1 | 26 / 26 | 24 / 24 | 32 / 0 |
| Aleatorio 96 (semilla 3), normal contra normal | jugador 2 | 47,5 | 26 / 26 | 24 / 24 | 0 / 35 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 1 | 49,8 | 26 / 26 | 24 / 24 | 34 / 0 |
| Aleatorio 96 (semilla 5), normal contra normal | jugador 2 | 51,7 | 26 / 26 | 19 / 24 | 0 / 33 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 1 | 46,5 | 26 / 26 | 24 / 24 | 32 / 0 |
| Valle, dificil contra normal (semilla 1) | jugador 1 | 39,6 | 36 / 26 | 60 / 24 | 46 / 0 |
| Valle, normal contra dificil (semilla 2) | jugador 1 | 51,1 | 26 / 36 | 24 / 40 | 32 / 0 |
| Valle, dificil contra normal (semilla 3) | jugador 1 | 49,1 | 36 / 26 | 60 / 24 | 46 / 0 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 49,2 | 26 / 36 | 24 / 60 | 0 / 43 |
| Valle, dificil contra normal (semilla 5) | jugador 1 | 35,1 | 36 / 26 | 60 / 20 | 45 / 0 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 39,6 | 26 / 36 | 24 / 60 | 0 / 39 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 20,2 | 21 / 10 | 16 / 10 | 25 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 39,3 | 10 / 26 | 10 / 24 | 0 / 34 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 51,2 | 26 / 10 | 24 / 10 | 34 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 42,7 | 10 / 26 | 10 / 24 | 0 / 34 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 34,9 | 26 / 10 | 24 / 10 | 32 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 42,3 | 10 / 26 | 10 / 24 | 0 / 34 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 34,5 | 36 / 10 | 60 / 10 | 44 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 37,1 | 10 / 36 | 10 / 44 | 0 / 42 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 29,4 | 36 / 10 | 60 / 10 | 34 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 2 | 56,8 | 26 / 26 | 16 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sergones (semilla 2) | nadie | 60,0 | 26 / 26 | 24 / 24 | 20 / 31 |
| Valle, Sergones contra Lohloboh (semilla 3) | jugador 2 | 50,3 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Lohloboh contra Sergones (semilla 4) | jugador 2 | 45,8 | 26 / 26 | 23 / 24 | 0 / 33 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 1 | 43,7 | 26 / 26 | 24 / 21 | 33 / 0 |
| Valle, Lohloboh contra Sergones (semilla 6) | jugador 2 | 58,0 | 26 / 26 | 20 / 24 | 0 / 33 |
| Valle, Sergones contra Lohloboh (semilla 7) | jugador 1 | 59,9 | 26 / 26 | 24 / 22 | 33 / 0 |
| Valle, Lohloboh contra Sergones (semilla 8) | nadie | 60,0 | 26 / 26 | 24 / 20 | 33 / 9 |
| Valle, Sergones contra Lohloboh (semilla 9) | jugador 2 | 45,3 | 24 / 26 | 9 / 24 | 0 / 34 |
| Valle, Lohloboh contra Sergones (semilla 10) | jugador 2 | 45,5 | 26 / 26 | 19 / 24 | 0 / 33 |
| Valle, Sergones contra Lohloboh (semilla 11) | jugador 2 | 42,8 | 25 / 26 | 9 / 25 | 0 / 32 |
| Valle, Lohloboh contra Sergones (semilla 12) | jugador 2 | 37,0 | 26 / 26 | 14 / 24 | 0 / 32 |
| Valle, Sergones contra Lohloboh (semilla 13) | jugador 2 | 44,2 | 23 / 26 | 10 / 24 | 0 / 34 |
| Valle, Lohloboh contra Sergones (semilla 14) | nadie | 60,0 | 26 / 26 | 24 / 24 | 24 / 28 |
| Valle, Sergones contra Lohloboh (semilla 15) | jugador 2 | 51,1 | 26 / 26 | 24 / 25 | 0 / 33 |
| Valle, Lohloboh contra Sergones (semilla 16) | nadie | 60,0 | 26 / 26 | 24 / 24 | 31 / 28 |
| Valle, Sergones contra Lohloboh (semilla 17) | jugador 2 | 37,1 | 26 / 26 | 16 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sergones (semilla 18) | jugador 1 | 56,6 | 26 / 26 | 24 / 21 | 32 / 0 |
| Valle, Sergones contra Lohloboh (semilla 19) | jugador 1 | 40,8 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, Lohloboh contra Sergones (semilla 20) | jugador 1 | 47,5 | 26 / 26 | 24 / 16 | 32 / 0 |
| Valle, Sergones contra Lohloboh (semilla 21) | jugador 2 | 46,2 | 24 / 26 | 10 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sergones (semilla 22) | jugador 2 | 43,2 | 26 / 26 | 24 / 24 | 0 / 32 |
| Valle, Sergones contra Lohloboh (semilla 23) | jugador 1 | 53,4 | 26 / 26 | 24 / 18 | 34 / 0 |
| Valle, Lohloboh contra Sergones (semilla 24) | jugador 2 | 48,1 | 26 / 26 | 18 / 24 | 0 / 33 |
| Valle, Sergones contra Querberos (semilla 1) | jugador 2 | 40,3 | 26 / 26 | 20 / 24 | 0 / 34 |
| Valle, Querberos contra Sergones (semilla 2) | jugador 2 | 41,5 | 26 / 26 | 18 / 24 | 0 / 33 |
| Valle, Sergones contra Querberos (semilla 3) | jugador 2 | 37,8 | 26 / 26 | 21 / 24 | 0 / 33 |
| Valle, Querberos contra Sergones (semilla 4) | jugador 1 | 55,4 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, Sergones contra Querberos (semilla 5) | nadie | 60,0 | 26 / 26 | 24 / 24 | 5 / 34 |
| Valle, Querberos contra Sergones (semilla 6) | nadie | 60,0 | 26 / 26 | 24 / 24 | 24 / 28 |
| Valle, Sergones contra Querberos (semilla 7) | jugador 1 | 48,9 | 26 / 26 | 24 / 22 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 8) | jugador 2 | 39,1 | 24 / 26 | 16 / 24 | 0 / 33 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 1 | 44,4 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle, Querberos contra Sergones (semilla 10) | jugador 1 | 45,6 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, Sergones contra Querberos (semilla 11) | jugador 1 | 53,6 | 26 / 26 | 24 / 19 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 12) | nadie | 60,0 | 26 / 26 | 24 / 24 | 25 / 32 |
| Valle, Sergones contra Querberos (semilla 13) | jugador 2 | 39,2 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Querberos contra Sergones (semilla 14) | jugador 2 | 49,3 | 26 / 26 | 24 / 24 | 0 / 33 |
| Valle, Sergones contra Querberos (semilla 15) | jugador 1 | 25,7 | 26 / 17 | 24 / 8 | 31 / 0 |
| Valle, Querberos contra Sergones (semilla 16) | jugador 2 | 50,7 | 26 / 26 | 22 / 25 | 0 / 33 |
| Valle, Sergones contra Querberos (semilla 17) | jugador 1 | 57,9 | 26 / 26 | 24 / 24 | 28 / 0 |
| Valle, Querberos contra Sergones (semilla 18) | jugador 2 | 42,2 | 26 / 26 | 16 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 19) | jugador 1 | 51,4 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 20) | jugador 2 | 47,7 | 26 / 26 | 23 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 21) | jugador 1 | 50,5 | 26 / 26 | 25 / 24 | 32 / 0 |
| Valle, Querberos contra Sergones (semilla 22) | jugador 1 | 48,1 | 26 / 26 | 24 / 20 | 30 / 0 |
| Valle, Sergones contra Querberos (semilla 23) | jugador 1 | 48,6 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 24) | nadie | 60,0 | 26 / 26 | 24 / 24 | 17 / 33 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 43,4 | 26 / 26 | 24 / 21 | 33 / 0 |
| Valle, Sevix contra Sergones (semilla 2) | nadie | 60,0 | 26 / 26 | 24 / 24 | 23 / 23 |
| Valle, Sergones contra Sevix (semilla 3) | jugador 1 | 46,0 | 26 / 26 | 24 / 24 | 32 / 0 |
| Valle, Sevix contra Sergones (semilla 4) | jugador 1 | 56,4 | 26 / 26 | 24 / 21 | 34 / 0 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 2 | 40,0 | 26 / 26 | 24 / 24 | 0 / 33 |
| Valle, Sevix contra Sergones (semilla 6) | jugador 1 | 46,6 | 26 / 26 | 24 / 21 | 33 / 0 |
| Valle, Sergones contra Sevix (semilla 7) | jugador 1 | 58,4 | 26 / 26 | 24 / 24 | 30 / 0 |
| Valle, Sevix contra Sergones (semilla 8) | jugador 1 | 47,4 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Sergones contra Sevix (semilla 9) | jugador 2 | 44,9 | 26 / 26 | 12 / 24 | 0 / 33 |
| Valle, Sevix contra Sergones (semilla 10) | jugador 1 | 49,9 | 26 / 26 | 24 / 23 | 33 / 0 |
| Valle, Sergones contra Sevix (semilla 11) | jugador 1 | 37,0 | 26 / 26 | 24 / 24 | 31 / 0 |
| Valle, Sevix contra Sergones (semilla 12) | jugador 2 | 50,1 | 26 / 26 | 17 / 24 | 0 / 33 |
| Valle, Sergones contra Sevix (semilla 13) | jugador 2 | 56,2 | 26 / 26 | 16 / 24 | 0 / 33 |
| Valle, Sevix contra Sergones (semilla 14) | jugador 2 | 40,8 | 26 / 26 | 16 / 24 | 0 / 33 |
| Valle, Sergones contra Sevix (semilla 15) | jugador 1 | 41,8 | 26 / 22 | 24 / 12 | 34 / 0 |
| Valle, Sevix contra Sergones (semilla 16) | jugador 2 | 41,4 | 26 / 26 | 21 / 24 | 0 / 33 |
| Valle, Sergones contra Sevix (semilla 17) | jugador 1 | 43,2 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, Sevix contra Sergones (semilla 18) | jugador 2 | 34,7 | 26 / 26 | 20 / 24 | 0 / 32 |
| Valle, Sergones contra Sevix (semilla 19) | nadie | 60,0 | 26 / 26 | 24 / 24 | 24 / 13 |
| Valle, Sevix contra Sergones (semilla 20) | jugador 1 | 57,5 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Sergones contra Sevix (semilla 21) | jugador 2 | 39,9 | 26 / 26 | 11 / 24 | 0 / 34 |
| Valle, Sevix contra Sergones (semilla 22) | jugador 1 | 49,9 | 26 / 26 | 24 / 19 | 32 / 0 |
| Valle, Sergones contra Sevix (semilla 23) | jugador 1 | 52,2 | 26 / 26 | 24 / 20 | 33 / 0 |
| Valle, Sevix contra Sergones (semilla 24) | jugador 2 | 36,7 | 26 / 26 | 15 / 24 | 0 / 32 |
| Valle, Lohloboh contra Querberos (semilla 1) | nadie | 60,0 | 26 / 26 | 24 / 24 | 27 / 30 |
| Valle, Querberos contra Lohloboh (semilla 2) | jugador 2 | 42,2 | 26 / 26 | 17 / 24 | 0 / 33 |
| Valle, Lohloboh contra Querberos (semilla 3) | jugador 1 | 41,6 | 26 / 26 | 24 / 10 | 32 / 0 |
| Valle, Querberos contra Lohloboh (semilla 4) | jugador 2 | 43,2 | 26 / 26 | 16 / 25 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 5) | jugador 1 | 34,6 | 26 / 21 | 24 / 11 | 32 / 0 |
| Valle, Querberos contra Lohloboh (semilla 6) | jugador 2 | 50,4 | 26 / 26 | 24 / 24 | 0 / 32 |
| Valle, Lohloboh contra Querberos (semilla 7) | jugador 1 | 25,2 | 26 / 19 | 24 / 9 | 31 / 0 |
| Valle, Querberos contra Lohloboh (semilla 8) | nadie | 60,0 | 26 / 26 | 24 / 17 | 32 / 5 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 2 | 35,8 | 26 / 26 | 17 / 24 | 0 / 33 |
| Valle, Querberos contra Lohloboh (semilla 10) | jugador 2 | 37,4 | 26 / 26 | 15 / 24 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 11) | nadie | 60,0 | 26 / 26 | 24 / 23 | 31 / 32 |
| Valle, Querberos contra Lohloboh (semilla 12) | jugador 2 | 51,5 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 13) | nadie | 60,0 | 26 / 26 | 24 / 16 | 35 / 0 |
| Valle, Querberos contra Lohloboh (semilla 14) | jugador 2 | 40,4 | 26 / 26 | 18 / 24 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 15) | jugador 1 | 32,0 | 26 / 19 | 24 / 10 | 32 / 0 |
| Valle, Querberos contra Lohloboh (semilla 16) | jugador 1 | 52,8 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle, Lohloboh contra Querberos (semilla 17) | jugador 1 | 24,7 | 26 / 19 | 24 / 9 | 31 / 0 |
| Valle, Querberos contra Lohloboh (semilla 18) | jugador 2 | 40,9 | 26 / 26 | 17 / 24 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 19) | jugador 2 | 53,5 | 26 / 26 | 22 / 24 | 0 / 32 |
| Valle, Querberos contra Lohloboh (semilla 20) | nadie | 60,0 | 26 / 26 | 24 / 24 | 24 / 10 |
| Valle, Lohloboh contra Querberos (semilla 21) | jugador 2 | 36,1 | 26 / 26 | 20 / 24 | 0 / 33 |
| Valle, Querberos contra Lohloboh (semilla 22) | nadie | 60,0 | 26 / 26 | 24 / 24 | 28 / 26 |
| Valle, Lohloboh contra Querberos (semilla 23) | jugador 1 | 35,5 | 26 / 19 | 24 / 10 | 32 / 0 |
| Valle, Querberos contra Lohloboh (semilla 24) | jugador 2 | 53,6 | 26 / 26 | 16 / 24 | 0 / 32 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 1 | 48,5 | 26 / 23 | 24 / 9 | 34 / 0 |
| Valle, Sevix contra Lohloboh (semilla 2) | nadie | 60,0 | 26 / 26 | 24 / 24 | 32 / 1 |
| Valle, Lohloboh contra Sevix (semilla 3) | jugador 1 | 50,5 | 26 / 26 | 24 / 22 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 4) | jugador 1 | 56,9 | 26 / 26 | 25 / 24 | 33 / 0 |
| Valle, Lohloboh contra Sevix (semilla 5) | jugador 1 | 46,6 | 26 / 23 | 24 / 9 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 6) | jugador 2 | 53,5 | 26 / 26 | 17 / 25 | 0 / 35 |
| Valle, Lohloboh contra Sevix (semilla 7) | jugador 1 | 37,1 | 26 / 19 | 24 / 9 | 32 / 0 |
| Valle, Sevix contra Lohloboh (semilla 8) | nadie | 60,0 | 26 / 26 | 24 / 24 | 28 / 26 |
| Valle, Lohloboh contra Sevix (semilla 9) | jugador 2 | 40,3 | 26 / 26 | 19 / 24 | 0 / 33 |
| Valle, Sevix contra Lohloboh (semilla 10) | jugador 2 | 43,6 | 26 / 26 | 21 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sevix (semilla 11) | jugador 1 | 49,2 | 26 / 26 | 24 / 20 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 12) | jugador 2 | 42,2 | 26 / 26 | 16 / 24 | 0 / 32 |
| Valle, Lohloboh contra Sevix (semilla 13) | jugador 1 | 43,8 | 26 / 26 | 24 / 23 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 14) | jugador 2 | 45,8 | 26 / 26 | 20 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sevix (semilla 15) | jugador 1 | 38,3 | 26 / 23 | 24 / 10 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 16) | jugador 1 | 41,5 | 26 / 22 | 24 / 10 | 34 / 0 |
| Valle, Lohloboh contra Sevix (semilla 17) | jugador 1 | 54,6 | 26 / 24 | 24 / 9 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 18) | jugador 1 | 41,3 | 26 / 26 | 24 / 12 | 33 / 0 |
| Valle, Lohloboh contra Sevix (semilla 19) | jugador 2 | 48,9 | 26 / 26 | 20 / 24 | 0 / 33 |
| Valle, Sevix contra Lohloboh (semilla 20) | jugador 2 | 39,9 | 26 / 26 | 20 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sevix (semilla 21) | jugador 2 | 54,1 | 26 / 26 | 22 / 24 | 0 / 33 |
| Valle, Sevix contra Lohloboh (semilla 22) | jugador 2 | 46,2 | 26 / 26 | 19 / 25 | 0 / 32 |
| Valle, Lohloboh contra Sevix (semilla 23) | jugador 1 | 47,7 | 26 / 26 | 24 / 17 | 34 / 0 |
| Valle, Sevix contra Lohloboh (semilla 24) | jugador 1 | 36,2 | 26 / 24 | 24 / 11 | 32 / 0 |
| Valle, Querberos contra Sevix (semilla 1) | jugador 1 | 46,2 | 26 / 26 | 24 / 14 | 34 / 0 |
| Valle, Sevix contra Querberos (semilla 2) | jugador 1 | 58,8 | 26 / 26 | 24 / 15 | 33 / 0 |
| Valle, Querberos contra Sevix (semilla 3) | jugador 2 | 47,9 | 26 / 26 | 23 / 24 | 0 / 32 |
| Valle, Sevix contra Querberos (semilla 4) | jugador 1 | 46,5 | 26 / 26 | 24 / 19 | 33 / 0 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 2 | 43,6 | 26 / 26 | 19 / 25 | 0 / 34 |
| Valle, Sevix contra Querberos (semilla 6) | nadie | 60,0 | 26 / 26 | 23 / 24 | 23 / 32 |
| Valle, Querberos contra Sevix (semilla 7) | jugador 1 | 46,2 | 26 / 26 | 24 / 17 | 33 / 0 |
| Valle, Sevix contra Querberos (semilla 8) | jugador 1 | 57,7 | 26 / 26 | 24 / 23 | 30 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 55,8 | 26 / 26 | 24 / 18 | 33 / 0 |
| Valle, Sevix contra Querberos (semilla 10) | jugador 1 | 40,9 | 26 / 20 | 25 / 9 | 33 / 0 |
| Valle, Querberos contra Sevix (semilla 11) | jugador 2 | 52,8 | 26 / 26 | 24 / 25 | 0 / 32 |
| Valle, Sevix contra Querberos (semilla 12) | jugador 2 | 56,5 | 26 / 26 | 22 / 24 | 0 / 34 |
| Valle, Querberos contra Sevix (semilla 13) | jugador 1 | 42,6 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, Sevix contra Querberos (semilla 14) | jugador 1 | 39,3 | 26 / 26 | 24 / 12 | 32 / 0 |
| Valle, Querberos contra Sevix (semilla 15) | nadie | 60,0 | 26 / 26 | 25 / 21 | 33 / 11 |
| Valle, Sevix contra Querberos (semilla 16) | jugador 1 | 44,4 | 26 / 20 | 24 / 9 | 33 / 0 |
| Valle, Querberos contra Sevix (semilla 17) | jugador 2 | 46,4 | 26 / 26 | 23 / 24 | 0 / 31 |
| Valle, Sevix contra Querberos (semilla 18) | nadie | 60,0 | 26 / 26 | 24 / 24 | 33 / 19 |
| Valle, Querberos contra Sevix (semilla 19) | jugador 1 | 47,1 | 26 / 26 | 24 / 22 | 33 / 0 |
| Valle, Sevix contra Querberos (semilla 20) | jugador 1 | 42,0 | 26 / 26 | 24 / 13 | 31 / 0 |
| Valle, Querberos contra Sevix (semilla 21) | nadie | 60,0 | 26 / 26 | 24 / 24 | 27 / 29 |
| Valle, Sevix contra Querberos (semilla 22) | jugador 1 | 44,2 | 26 / 21 | 25 / 10 | 33 / 0 |
| Valle, Querberos contra Sevix (semilla 23) | jugador 2 | 45,6 | 26 / 26 | 21 / 24 | 0 / 32 |
| Valle, Sevix contra Querberos (semilla 24) | jugador 1 | 59,4 | 26 / 26 | 25 / 14 | 33 / 0 |
