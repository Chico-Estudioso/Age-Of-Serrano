# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 3 | 3 | 0 | 47,7 |
| Espejo normal en mapas aleatorios | 6 | 2 | 4 | 0 | 42,3 |
| Difícil contra normal | 6 | 3 | 3 | 0 | 36,9 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 39,8 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 40,9 |
| Razas en Valle (normal contra normal) | 144 | 70 | 72 | 2 | 44,2 |

## Por dificultad

Victorias de cada dificultad contra cada otra (las partidas sin ganador no cuentan).

| Dificultad | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| difícil | fácil | 3 | 3 | 0 |
| difícil | normal | 6 | 6 | 0 |
| fácil | difícil | 3 | 0 | 3 |
| fácil | normal | 6 | 0 | 6 |
| normal | difícil | 6 | 0 | 6 |
| normal | fácil | 6 | 6 | 0 |

## Por raza

Victorias de cada raza contra cada otra, en las partidas entre razas distintas (las partidas sin ganador no cuentan).

| Raza | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| Lohloboh | Querberos | 24 | 11 | 12 |
| Lohloboh | Sergones | 24 | 8 | 16 |
| Lohloboh | Sevix | 24 | 12 | 12 |
| Querberos | Lohloboh | 24 | 12 | 11 |
| Querberos | Sergones | 24 | 9 | 15 |
| Querberos | Sevix | 24 | 15 | 8 |
| Sergones | Lohloboh | 24 | 16 | 8 |
| Sergones | Querberos | 24 | 15 | 9 |
| Sergones | Sevix | 24 | 18 | 6 |
| Sevix | Lohloboh | 24 | 12 | 12 |
| Sevix | Querberos | 24 | 8 | 15 |
| Sevix | Sergones | 24 | 6 | 18 |

## Cada raza

Lo que hace cada raza en las partidas entre razas distintas, de media por partida. Sirve para buscar por qué una gana o pierde.

| Raza | Partidas | Victorias | Nueva Era (min) | Etapa Serrana (min) | Tecnologías | Aldeanos máx. | Militares máx. | Oro sin gastar | Madera sin gastar | Comida sin gastar |
|---|---|---|---|---|---|---|---|---|---|---|
| Lohloboh | 72 | 31 | 6,9 (72) | 16,6 (72) | 17,5 | 26,0 | 18,9 | 176,3 | 159,8 | 179,6 |
| Querberos | 72 | 36 | 6,9 (72) | 16,6 (72) | 17,0 | 25,9 | 19,7 | 225,3 | 152,4 | 176,5 |
| Sergones | 72 | 49 | 6,7 (72) | 15,6 (72) | 19,0 | 26,0 | 20,8 | 187,5 | 171,9 | 181,5 |
| Sevix | 72 | 26 | 6,9 (72) | 16,6 (72) | 17,6 | 26,0 | 19,7 | 183,0 | 173,5 | 188,9 |

Bajas: lo que pierde cada raza y lo que le hace perder al rival (incluidas las tropas del principio).

| Raza | Militares perdidos | Militares que mata | Mata por cada uno perdido | Aldeanos perdidos | Aldeanos que mata | Edificios perdidos | Edificios que derriba |
|---|---|---|---|---|---|---|---|
| Lohloboh | 40,8 | 37,2 | 0,9 | 38,4 | 36,5 | 22,9 | 19,1 |
| Querberos | 36,8 | 44,2 | 1,2 | 38,1 | 40,7 | 21,0 | 22,4 |
| Sergones | 38,3 | 36,8 | 1,0 | 33,2 | 38,2 | 14,8 | 26,8 |
| Sevix | 40,5 | 38,2 | 0,9 | 41,6 | 35,9 | 25,5 | 15,9 |

Unidades de cada raza: entrenadas y perdidas por partida.

| Raza | Unidad | Entrenadas | Perdidas |
|---|---|---|---|
| Lohloboh | Aldeano | 46,6 | 38,4 |
| Lohloboh | Colmillo Alto | 18,7 | 13,5 |
| Lohloboh | Colmillar | 12,6 | 10,2 |
| Lohloboh | Can | 4,9 | 4,2 |
| Lohloboh | Jinete de Caos | 3,7 | 3,0 |
| Lohloboh | Titoh | 3,7 | 3,3 |
| Lohloboh | Üngüentista | 2,4 | 1,7 |
| Lohloboh | Cerberin | 1,5 | 1,0 |
| Lohloboh | Ariete | 0,7 | 0,4 |
| Lohloboh | Catapulta | 0,2 | 0,0 |
| Lohloboh | RolCa | 0,1 | 0,0 |
| Lohloboh | Elma | 0,0 | 0,0 |
| Lohloboh | Ledal | 0,0 | 0,0 |
| Lohloboh | Soldado | 0,0 | 5,0 |
| Querberos | Aldeano | 48,6 | 38,1 |
| Querberos | BlodPum | 16,9 | 11,9 |
| Querberos | Sangriento | 10,0 | 7,8 |
| Querberos | Acólito Despertado | 6,9 | 5,1 |
| Querberos | PortaPlagas | 4,6 | 3,2 |
| Querberos | Matasanos | 3,1 | 2,0 |
| Querberos | VINAGRE | 3,0 | 2,5 |
| Querberos | Sevillista | 1,7 | 0,8 |
| Querberos | Ariete | 0,8 | 0,4 |
| Querberos | Catapulta | 0,3 | 0,1 |
| Querberos | LaYahYah | 0,2 | 0,0 |
| Querberos | Optimus Teeth | 0,1 | 0,0 |
| Querberos | Silvidos del Campanario | 0,0 | 0,0 |
| Querberos | Soldado | 0,0 | 4,9 |
| Sergones | Aldeano | 46,2 | 33,2 |
| Sergones | Lancero | 20,1 | 13,2 |
| Sergones | Pistolero | 10,3 | 7,1 |
| Sergones | Soldado | 5,9 | 9,7 |
| Sergones | Jinete | 5,2 | 3,8 |
| Sergones | Durotan | 3,2 | 2,6 |
| Sergones | Milo | 3,2 | 0,0 |
| Sergones | Sanitas | 2,5 | 1,3 |
| Sergones | Quejo | 1,8 | 1,0 |
| Sergones | Ariete | 1,3 | 0,6 |
| Sergones | Catapulta | 0,4 | 0,1 |
| Sergones | Carterista | 0,2 | 0,1 |
| Sergones | Gominolo | 0,2 | 0,1 |
| Sergones | Trofollo | 0,0 | 0,0 |
| Sevix | Aldeano | 47,6 | 41,6 |
| Sevix | Punta Asteroidal | 16,0 | 12,3 |
| Sevix | Orbital | 12,5 | 10,8 |
| Sevix | SixSeven | 5,6 | 4,9 |
| Sevix | OCNO | 3,9 | 3,2 |
| Sevix | Yeti | 3,1 | 2,8 |
| Sevix | Nebuloso | 2,4 | 1,7 |
| Sevix | Antropomorfo | 1,5 | 1,1 |
| Sevix | Ariete | 0,8 | 0,4 |
| Sevix | Catapulta | 0,2 | 0,0 |
| Sevix | Perla | 0,2 | 0,1 |
| Sevix | TheHitano | 0,1 | 0,0 |
| Sevix | Habitación | 0,0 | 0,0 |
| Sevix | Soldado | 0,0 | 5,0 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 15807 | 12538 | 0,8 |
| Lancero | 2688 | 1760 | 0,7 |
| Pistolero | 1397 | 1001 | 0,7 |
| Colmillo Alto | 1345 | 975 | 0,7 |
| BlodPum | 1217 | 860 | 0,7 |
| Punta Asteroidal | 1153 | 887 | 0,8 |
| Colmillar | 906 | 736 | 0,8 |
| Orbital | 902 | 776 | 0,9 |
| Soldado | 880 | 2422 | 2,8 |
| Sangriento | 722 | 563 | 0,8 |
| Jinete | 594 | 440 | 0,7 |
| Acólito Despertado | 494 | 368 | 0,7 |
| SixSeven | 400 | 350 | 0,9 |
| Durotan | 363 | 298 | 0,8 |
| Milo | 363 | 0 | 0,0 |
| Can | 355 | 305 | 0,9 |
| PortaPlagas | 329 | 231 | 0,7 |
| Ariete | 303 | 155 | 0,5 |
| Sanitas | 290 | 159 | 0,5 |
| OCNO | 279 | 230 | 0,8 |
| Jinete de Caos | 269 | 216 | 0,8 |
| Titoh | 266 | 235 | 0,9 |
| Yeti | 223 | 200 | 0,9 |
| Matasanos | 221 | 145 | 0,7 |
| Quejo | 219 | 115 | 0,5 |
| VINAGRE | 215 | 178 | 0,8 |
| Üngüentista | 176 | 120 | 0,7 |
| Nebuloso | 173 | 121 | 0,7 |
| Sevillista | 123 | 54 | 0,4 |
| Antropomorfo | 110 | 78 | 0,7 |
| Cerberin | 106 | 75 | 0,7 |
| Catapulta | 86 | 21 | 0,2 |
| Carterista | 37 | 22 | 0,6 |
| Gominolo | 20 | 7 | 0,3 |
| Perla | 15 | 4 | 0,3 |
| LaYahYah | 11 | 2 | 0,2 |
| RolCa | 10 | 3 | 0,3 |
| Optimus Teeth | 5 | 0 | 0,0 |
| TheHitano | 4 | 0 | 0,0 |
| Silvidos del Campanario | 3 | 0 | 0,0 |
| Trofollo | 2 | 0 | 0,0 |
| Habitación | 2 | 0 | 0,0 |
| Elma | 1 | 0 | 0,0 |
| Ledal | 1 | 1 | 1,0 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 5,6 (9) | – |
| normal | 6,8 (324) | 16,3 (324) |
| difícil | 7,6 (9) | 15,9 (9) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 105,2 | 138,6 | 108,6 |
| normal | 192,5 | 163,3 | 179,6 |
| difícil | 197,9 | 149,1 | 138,8 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | jugador 1 | 56,6 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle, normal contra normal (semilla 2) | jugador 2 | 37,9 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, normal contra normal (semilla 3) | jugador 1 | 46,6 | 26 / 26 | 23 / 24 | 2 / 0 |
| Valle, normal contra normal (semilla 4) | jugador 1 | 39,9 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, normal contra normal (semilla 5) | jugador 2 | 53,7 | 26 / 26 | 24 / 24 | 0 / 35 |
| Valle, normal contra normal (semilla 6) | jugador 2 | 51,5 | 26 / 26 | 24 / 24 | 0 / 34 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 1 | 44,0 | 26 / 26 | 24 / 16 | 22 / 0 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 2 | 43,8 | 26 / 26 | 20 / 24 | 0 / 34 |
| Aleatorio 96 (semilla 3), normal contra normal | jugador 1 | 48,5 | 26 / 26 | 24 / 24 | 32 / 0 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 2 | 35,2 | 26 / 26 | 9 / 24 | 0 / 35 |
| Aleatorio 96 (semilla 5), normal contra normal | jugador 2 | 45,0 | 26 / 26 | 24 / 24 | 0 / 31 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 2 | 37,4 | 26 / 26 | 15 / 24 | 0 / 33 |
| Valle, dificil contra normal (semilla 1) | jugador 1 | 39,5 | 36 / 26 | 60 / 17 | 46 / 0 |
| Valle, normal contra dificil (semilla 2) | jugador 2 | 36,4 | 26 / 36 | 14 / 40 | 0 / 36 |
| Valle, dificil contra normal (semilla 3) | jugador 1 | 36,2 | 36 / 26 | 61 / 14 | 47 / 0 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 35,2 | 26 / 36 | 12 / 60 | 0 / 47 |
| Valle, dificil contra normal (semilla 5) | jugador 1 | 38,4 | 36 / 26 | 60 / 19 | 48 / 0 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 35,6 | 26 / 36 | 13 / 61 | 0 / 47 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 40,5 | 26 / 10 | 24 / 10 | 36 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 38,4 | 10 / 26 | 10 / 24 | 0 / 35 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 42,2 | 26 / 10 | 24 / 10 | 34 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 37,6 | 10 / 26 | 10 / 24 | 0 / 33 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 43,0 | 26 / 10 | 24 / 10 | 35 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 37,2 | 10 / 26 | 10 / 24 | 0 / 34 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 48,3 | 36 / 10 | 49 / 10 | 44 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 35,2 | 10 / 36 | 10 / 47 | 0 / 44 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 39,2 | 36 / 10 | 21 / 10 | 41 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 2 | 41,0 | 26 / 26 | 10 / 25 | 0 / 34 |
| Valle, Lohloboh contra Sergones (semilla 1) | jugador 1 | 42,3 | 26 / 26 | 24 / 11 | 35 / 0 |
| Valle girado (1), Sergones contra Lohloboh (semilla 2) | jugador 2 | 38,3 | 26 / 26 | 11 / 24 | 0 / 34 |
| Valle girado (1), Lohloboh contra Sergones (semilla 2) | jugador 2 | 53,9 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle girado (2), Sergones contra Lohloboh (semilla 3) | jugador 1 | 37,3 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle girado (2), Lohloboh contra Sergones (semilla 3) | jugador 2 | 47,8 | 26 / 26 | 16 / 24 | 0 / 34 |
| Valle girado (3), Sergones contra Lohloboh (semilla 4) | jugador 1 | 39,7 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle girado (3), Lohloboh contra Sergones (semilla 4) | jugador 2 | 47,7 | 26 / 26 | 24 / 24 | 0 / 33 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 1 | 36,7 | 26 / 26 | 23 / 20 | 22 / 0 |
| Valle, Lohloboh contra Sergones (semilla 5) | jugador 2 | 36,6 | 26 / 26 | 13 / 25 | 0 / 35 |
| Valle girado (1), Sergones contra Lohloboh (semilla 6) | jugador 2 | 38,4 | 26 / 26 | 10 / 24 | 0 / 34 |
| Valle girado (1), Lohloboh contra Sergones (semilla 6) | jugador 2 | 39,4 | 26 / 26 | 13 / 24 | 0 / 34 |
| Valle girado (2), Sergones contra Lohloboh (semilla 7) | jugador 1 | 40,3 | 26 / 26 | 24 / 20 | 27 / 0 |
| Valle girado (2), Lohloboh contra Sergones (semilla 7) | jugador 2 | 54,6 | 26 / 26 | 11 / 24 | 0 / 33 |
| Valle girado (3), Sergones contra Lohloboh (semilla 8) | jugador 1 | 38,7 | 26 / 26 | 24 / 15 | 34 / 0 |
| Valle girado (3), Lohloboh contra Sergones (semilla 8) | jugador 2 | 38,2 | 26 / 26 | 13 / 24 | 0 / 34 |
| Valle, Sergones contra Lohloboh (semilla 9) | jugador 1 | 37,3 | 26 / 26 | 24 / 17 | 34 / 0 |
| Valle, Lohloboh contra Sergones (semilla 9) | jugador 1 | 55,4 | 26 / 26 | 24 / 16 | 33 / 0 |
| Valle girado (1), Sergones contra Lohloboh (semilla 10) | jugador 1 | 46,8 | 26 / 26 | 24 / 18 | 33 / 0 |
| Valle girado (1), Lohloboh contra Sergones (semilla 10) | jugador 2 | 37,0 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle girado (2), Sergones contra Lohloboh (semilla 11) | jugador 2 | 46,2 | 26 / 26 | 16 / 24 | 0 / 35 |
| Valle girado (2), Lohloboh contra Sergones (semilla 11) | jugador 1 | 44,5 | 26 / 26 | 24 / 10 | 32 / 0 |
| Valle girado (3), Sergones contra Lohloboh (semilla 12) | jugador 2 | 43,1 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle girado (3), Lohloboh contra Sergones (semilla 12) | jugador 2 | 50,7 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 45,8 | 26 / 26 | 24 / 24 | 8 / 0 |
| Valle, Querberos contra Sergones (semilla 1) | jugador 2 | 39,4 | 26 / 26 | 24 / 24 | 0 / 14 |
| Valle girado (1), Sergones contra Querberos (semilla 2) | jugador 2 | 41,1 | 26 / 26 | 22 / 24 | 0 / 34 |
| Valle girado (1), Querberos contra Sergones (semilla 2) | jugador 2 | 48,0 | 26 / 26 | 16 / 24 | 0 / 30 |
| Valle girado (2), Sergones contra Querberos (semilla 3) | jugador 1 | 37,4 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle girado (2), Querberos contra Sergones (semilla 3) | jugador 2 | 40,5 | 26 / 26 | 24 / 24 | 0 / 35 |
| Valle girado (3), Sergones contra Querberos (semilla 4) | jugador 2 | 47,0 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle girado (3), Querberos contra Sergones (semilla 4) | jugador 2 | 37,2 | 26 / 26 | 9 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 5) | jugador 1 | 47,0 | 26 / 26 | 24 / 18 | 34 / 0 |
| Valle, Querberos contra Sergones (semilla 5) | jugador 2 | 37,5 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle girado (1), Sergones contra Querberos (semilla 6) | jugador 2 | 49,4 | 26 / 26 | 24 / 24 | 0 / 31 |
| Valle girado (1), Querberos contra Sergones (semilla 6) | jugador 1 | 50,1 | 26 / 26 | 24 / 19 | 35 / 0 |
| Valle girado (2), Sergones contra Querberos (semilla 7) | jugador 1 | 36,8 | 26 / 26 | 24 / 11 | 35 / 0 |
| Valle girado (2), Querberos contra Sergones (semilla 7) | jugador 1 | 38,9 | 26 / 26 | 24 / 15 | 37 / 0 |
| Valle girado (3), Sergones contra Querberos (semilla 8) | jugador 1 | 36,6 | 26 / 26 | 24 / 9 | 33 / 0 |
| Valle girado (3), Querberos contra Sergones (semilla 8) | jugador 2 | 38,1 | 26 / 26 | 10 / 24 | 0 / 33 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 2 | 46,2 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Querberos contra Sergones (semilla 9) | jugador 2 | 49,1 | 26 / 26 | 19 / 24 | 0 / 34 |
| Valle girado (1), Sergones contra Querberos (semilla 10) | jugador 1 | 43,3 | 26 / 26 | 24 / 21 | 33 / 0 |
| Valle girado (1), Querberos contra Sergones (semilla 10) | jugador 2 | 39,8 | 26 / 26 | 11 / 24 | 0 / 30 |
| Valle girado (2), Sergones contra Querberos (semilla 11) | jugador 2 | 48,7 | 26 / 26 | 18 / 24 | 0 / 35 |
| Valle girado (2), Querberos contra Sergones (semilla 11) | jugador 2 | 50,7 | 26 / 26 | 24 / 24 | 0 / 32 |
| Valle girado (3), Sergones contra Querberos (semilla 12) | jugador 2 | 38,8 | 26 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (3), Querberos contra Sergones (semilla 12) | jugador 1 | 45,1 | 26 / 26 | 24 / 10 | 34 / 0 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 43,6 | 26 / 26 | 24 / 13 | 33 / 0 |
| Valle, Sevix contra Sergones (semilla 1) | jugador 1 | 47,3 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle girado (1), Sergones contra Sevix (semilla 2) | jugador 2 | 45,7 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle girado (1), Sevix contra Sergones (semilla 2) | jugador 2 | 41,6 | 26 / 26 | 18 / 21 | 0 / 23 |
| Valle girado (2), Sergones contra Sevix (semilla 3) | jugador 1 | 42,5 | 26 / 26 | 24 / 16 | 33 / 0 |
| Valle girado (2), Sevix contra Sergones (semilla 3) | jugador 2 | 47,6 | 26 / 26 | 22 / 24 | 0 / 34 |
| Valle girado (3), Sergones contra Sevix (semilla 4) | jugador 1 | 41,0 | 26 / 26 | 24 / 19 | 32 / 0 |
| Valle girado (3), Sevix contra Sergones (semilla 4) | jugador 2 | 42,3 | 26 / 26 | 24 / 25 | 0 / 33 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 1 | 46,2 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Sevix contra Sergones (semilla 5) | jugador 2 | 49,1 | 26 / 26 | 23 / 24 | 0 / 34 |
| Valle girado (1), Sergones contra Sevix (semilla 6) | jugador 2 | 43,2 | 26 / 26 | 10 / 24 | 0 / 34 |
| Valle girado (1), Sevix contra Sergones (semilla 6) | jugador 2 | 36,8 | 26 / 26 | 10 / 24 | 0 / 34 |
| Valle girado (2), Sergones contra Sevix (semilla 7) | jugador 1 | 56,5 | 26 / 26 | 24 / 17 | 35 / 0 |
| Valle girado (2), Sevix contra Sergones (semilla 7) | jugador 1 | 42,0 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle girado (3), Sergones contra Sevix (semilla 8) | jugador 1 | 38,5 | 26 / 26 | 24 / 9 | 33 / 0 |
| Valle girado (3), Sevix contra Sergones (semilla 8) | jugador 2 | 36,2 | 26 / 26 | 19 / 21 | 0 / 30 |
| Valle, Sergones contra Sevix (semilla 9) | jugador 2 | 46,1 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle, Sevix contra Sergones (semilla 9) | jugador 2 | 45,7 | 26 / 26 | 22 / 24 | 0 / 33 |
| Valle girado (1), Sergones contra Sevix (semilla 10) | jugador 1 | 44,1 | 26 / 26 | 24 / 22 | 33 / 0 |
| Valle girado (1), Sevix contra Sergones (semilla 10) | jugador 2 | 36,7 | 26 / 26 | 16 / 24 | 0 / 32 |
| Valle girado (2), Sergones contra Sevix (semilla 11) | jugador 1 | 38,9 | 26 / 26 | 24 / 16 | 35 / 0 |
| Valle girado (2), Sevix contra Sergones (semilla 11) | jugador 2 | 37,8 | 26 / 26 | 16 / 24 | 0 / 33 |
| Valle girado (3), Sergones contra Sevix (semilla 12) | jugador 2 | 43,3 | 26 / 26 | 9 / 24 | 0 / 32 |
| Valle girado (3), Sevix contra Sergones (semilla 12) | jugador 2 | 39,2 | 26 / 26 | 15 / 24 | 0 / 35 |
| Valle, Lohloboh contra Querberos (semilla 1) | jugador 2 | 39,5 | 26 / 26 | 12 / 24 | 0 / 36 |
| Valle, Querberos contra Lohloboh (semilla 1) | jugador 1 | 40,6 | 26 / 26 | 24 / 15 | 34 / 0 |
| Valle girado (1), Lohloboh contra Querberos (semilla 2) | jugador 1 | 53,0 | 26 / 26 | 24 / 21 | 32 / 0 |
| Valle girado (1), Querberos contra Lohloboh (semilla 2) | jugador 2 | 40,7 | 26 / 26 | 17 / 24 | 0 / 34 |
| Valle girado (2), Lohloboh contra Querberos (semilla 3) | jugador 1 | 49,7 | 26 / 26 | 24 / 17 | 34 / 0 |
| Valle girado (2), Querberos contra Lohloboh (semilla 3) | jugador 2 | 41,6 | 26 / 26 | 9 / 24 | 0 / 33 |
| Valle girado (3), Lohloboh contra Querberos (semilla 4) | jugador 2 | 46,5 | 26 / 26 | 19 / 24 | 0 / 34 |
| Valle girado (3), Querberos contra Lohloboh (semilla 4) | jugador 2 | 54,7 | 26 / 26 | 20 / 24 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 5) | nadie | 60,0 | 26 / 26 | 24 / 24 | 16 / 34 |
| Valle, Querberos contra Lohloboh (semilla 5) | jugador 1 | 40,6 | 26 / 26 | 24 / 13 | 34 / 0 |
| Valle girado (1), Lohloboh contra Querberos (semilla 6) | jugador 2 | 38,3 | 26 / 26 | 13 / 24 | 0 / 36 |
| Valle girado (1), Querberos contra Lohloboh (semilla 6) | jugador 1 | 45,6 | 26 / 26 | 25 / 16 | 34 / 0 |
| Valle girado (2), Lohloboh contra Querberos (semilla 7) | jugador 1 | 35,5 | 26 / 21 | 24 / 9 | 33 / 0 |
| Valle girado (2), Querberos contra Lohloboh (semilla 7) | jugador 2 | 41,0 | 26 / 26 | 14 / 24 | 0 / 33 |
| Valle girado (3), Lohloboh contra Querberos (semilla 8) | jugador 1 | 40,8 | 26 / 26 | 24 / 9 | 33 / 0 |
| Valle girado (3), Querberos contra Lohloboh (semilla 8) | jugador 1 | 48,6 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 2 | 45,3 | 26 / 26 | 21 / 24 | 0 / 35 |
| Valle, Querberos contra Lohloboh (semilla 9) | jugador 2 | 38,2 | 26 / 26 | 13 / 25 | 0 / 34 |
| Valle girado (1), Lohloboh contra Querberos (semilla 10) | jugador 2 | 39,7 | 26 / 26 | 9 / 24 | 0 / 35 |
| Valle girado (1), Querberos contra Lohloboh (semilla 10) | jugador 2 | 46,4 | 26 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (2), Lohloboh contra Querberos (semilla 11) | jugador 1 | 55,6 | 26 / 26 | 24 / 9 | 31 / 0 |
| Valle girado (2), Querberos contra Lohloboh (semilla 11) | jugador 1 | 47,0 | 26 / 26 | 24 / 13 | 34 / 0 |
| Valle girado (3), Lohloboh contra Querberos (semilla 12) | jugador 2 | 36,9 | 26 / 26 | 12 / 24 | 0 / 33 |
| Valle girado (3), Querberos contra Lohloboh (semilla 12) | jugador 1 | 56,3 | 26 / 26 | 24 / 19 | 32 / 0 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 1 | 38,1 | 26 / 26 | 25 / 11 | 34 / 0 |
| Valle, Sevix contra Lohloboh (semilla 1) | jugador 1 | 44,2 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle girado (1), Lohloboh contra Sevix (semilla 2) | jugador 1 | 50,4 | 26 / 26 | 24 / 19 | 33 / 0 |
| Valle girado (1), Sevix contra Lohloboh (semilla 2) | jugador 1 | 46,8 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle girado (2), Lohloboh contra Sevix (semilla 3) | jugador 2 | 46,3 | 26 / 26 | 11 / 24 | 0 / 34 |
| Valle girado (2), Sevix contra Lohloboh (semilla 3) | jugador 1 | 46,3 | 26 / 26 | 24 / 16 | 35 / 0 |
| Valle girado (3), Lohloboh contra Sevix (semilla 4) | jugador 1 | 51,5 | 26 / 26 | 24 / 20 | 33 / 0 |
| Valle girado (3), Sevix contra Lohloboh (semilla 4) | jugador 1 | 50,5 | 26 / 26 | 24 / 15 | 34 / 0 |
| Valle, Lohloboh contra Sevix (semilla 5) | jugador 1 | 40,9 | 26 / 26 | 24 / 15 | 34 / 0 |
| Valle, Sevix contra Lohloboh (semilla 5) | jugador 1 | 44,2 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle girado (1), Lohloboh contra Sevix (semilla 6) | jugador 2 | 45,7 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle girado (1), Sevix contra Lohloboh (semilla 6) | jugador 2 | 50,3 | 26 / 26 | 11 / 24 | 0 / 36 |
| Valle girado (2), Lohloboh contra Sevix (semilla 7) | jugador 1 | 49,8 | 26 / 26 | 24 / 12 | 35 / 0 |
| Valle girado (2), Sevix contra Lohloboh (semilla 7) | jugador 1 | 40,8 | 26 / 26 | 24 / 9 | 35 / 0 |
| Valle girado (3), Lohloboh contra Sevix (semilla 8) | jugador 1 | 51,4 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle girado (3), Sevix contra Lohloboh (semilla 8) | jugador 1 | 46,8 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Lohloboh contra Sevix (semilla 9) | jugador 1 | 53,6 | 26 / 26 | 24 / 20 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 9) | jugador 2 | 44,6 | 26 / 26 | 18 / 24 | 0 / 34 |
| Valle girado (1), Lohloboh contra Sevix (semilla 10) | jugador 2 | 45,0 | 26 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (1), Sevix contra Lohloboh (semilla 10) | jugador 2 | 37,4 | 23 / 26 | 9 / 24 | 0 / 35 |
| Valle girado (2), Lohloboh contra Sevix (semilla 11) | jugador 1 | 43,5 | 26 / 26 | 24 / 7 | 34 / 0 |
| Valle girado (2), Sevix contra Lohloboh (semilla 11) | jugador 1 | 38,5 | 26 / 26 | 24 / 7 | 32 / 0 |
| Valle girado (3), Lohloboh contra Sevix (semilla 12) | jugador 2 | 37,2 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle girado (3), Sevix contra Lohloboh (semilla 12) | jugador 2 | 46,6 | 26 / 26 | 15 / 24 | 0 / 33 |
| Valle, Querberos contra Sevix (semilla 1) | jugador 1 | 39,4 | 26 / 26 | 24 / 19 | 35 / 0 |
| Valle, Sevix contra Querberos (semilla 1) | jugador 2 | 39,6 | 26 / 26 | 19 / 24 | 0 / 35 |
| Valle girado (1), Querberos contra Sevix (semilla 2) | jugador 1 | 39,5 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle girado (1), Sevix contra Querberos (semilla 2) | jugador 2 | 51,5 | 26 / 26 | 22 / 24 | 0 / 34 |
| Valle girado (2), Querberos contra Sevix (semilla 3) | jugador 1 | 41,0 | 26 / 26 | 24 / 21 | 35 / 0 |
| Valle girado (2), Sevix contra Querberos (semilla 3) | jugador 1 | 46,3 | 26 / 26 | 24 / 19 | 35 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 4) | jugador 1 | 56,8 | 26 / 26 | 24 / 24 | 30 / 0 |
| Valle girado (3), Sevix contra Querberos (semilla 4) | jugador 2 | 51,0 | 26 / 26 | 21 / 24 | 0 / 34 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 1 | 50,4 | 26 / 26 | 24 / 20 | 23 / 0 |
| Valle, Sevix contra Querberos (semilla 5) | jugador 2 | 42,2 | 26 / 26 | 17 / 24 | 0 / 35 |
| Valle girado (1), Querberos contra Sevix (semilla 6) | jugador 2 | 42,0 | 26 / 26 | 10 / 24 | 0 / 34 |
| Valle girado (1), Sevix contra Querberos (semilla 6) | jugador 1 | 50,8 | 26 / 26 | 24 / 23 | 6 / 0 |
| Valle girado (2), Querberos contra Sevix (semilla 7) | jugador 1 | 50,4 | 26 / 26 | 24 / 18 | 35 / 0 |
| Valle girado (2), Sevix contra Querberos (semilla 7) | jugador 1 | 44,5 | 26 / 23 | 24 / 10 | 34 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 8) | jugador 1 | 39,2 | 26 / 26 | 24 / 16 | 36 / 0 |
| Valle girado (3), Sevix contra Querberos (semilla 8) | jugador 1 | 45,8 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 45,8 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle, Sevix contra Querberos (semilla 9) | jugador 2 | 51,6 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle girado (1), Querberos contra Sevix (semilla 10) | jugador 2 | 42,4 | 26 / 26 | 9 / 25 | 0 / 34 |
| Valle girado (1), Sevix contra Querberos (semilla 10) | jugador 2 | 40,2 | 26 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (2), Querberos contra Sevix (semilla 11) | jugador 1 | 39,6 | 26 / 26 | 24 / 16 | 35 / 0 |
| Valle girado (2), Sevix contra Querberos (semilla 11) | jugador 1 | 41,6 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 12) | jugador 2 | 45,4 | 26 / 26 | 13 / 24 | 0 / 34 |
| Valle girado (3), Sevix contra Querberos (semilla 12) | nadie | 60,0 | 26 / 26 | 23 / 24 | 16 / 35 |
