# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 2 | 4 | 0 | 46,3 |
| Espejo normal en mapas aleatorios | 6 | 3 | 3 | 0 | 45,4 |
| Difícil contra normal | 6 | 3 | 3 | 0 | 38,5 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 37,6 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 39,0 |
| Razas en Valle (normal contra normal) | 144 | 76 | 62 | 6 | 45,3 |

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
| Lohloboh | Querberos | 24 | 16 | 7 |
| Lohloboh | Sergones | 24 | 10 | 14 |
| Lohloboh | Sevix | 24 | 9 | 13 |
| Querberos | Lohloboh | 24 | 7 | 16 |
| Querberos | Sergones | 24 | 11 | 12 |
| Querberos | Sevix | 24 | 14 | 10 |
| Sergones | Lohloboh | 24 | 14 | 10 |
| Sergones | Querberos | 24 | 12 | 11 |
| Sergones | Sevix | 24 | 11 | 11 |
| Sevix | Lohloboh | 24 | 13 | 9 |
| Sevix | Querberos | 24 | 10 | 14 |
| Sevix | Sergones | 24 | 11 | 11 |

## Cada raza

Lo que hace cada raza en las partidas entre razas distintas, de media por partida. Sirve para buscar por qué una gana o pierde.

| Raza | Partidas | Victorias | Nueva Era (min) | Etapa Serrana (min) | Tecnologías | Aldeanos máx. | Militares máx. | Oro sin gastar | Madera sin gastar | Comida sin gastar |
|---|---|---|---|---|---|---|---|---|---|---|
| Lohloboh | 72 | 35 | 6,9 (72) | 16,6 (72) | 17,6 | 25,9 | 20,2 | 174,4 | 151,9 | 173,2 |
| Querberos | 72 | 32 | 6,9 (72) | 16,6 (72) | 17,3 | 25,9 | 19,2 | 225,1 | 145,2 | 177,3 |
| Sergones | 72 | 37 | 6,8 (72) | 16,0 (72) | 18,9 | 26,0 | 20,3 | 191,4 | 156,3 | 168,5 |
| Sevix | 72 | 34 | 6,9 (72) | 16,6 (72) | 18,3 | 26,0 | 20,8 | 177,7 | 194,5 | 208,2 |

Bajas: lo que pierde cada raza y lo que le hace perder al rival (incluidas las tropas del principio).

| Raza | Militares perdidos | Militares que mata | Mata por cada uno perdido | Aldeanos perdidos | Aldeanos que mata | Edificios perdidos | Edificios que derriba |
|---|---|---|---|---|---|---|---|
| Lohloboh | 43,5 | 39,0 | 0,9 | 37,6 | 44,2 | 20,8 | 22,2 |
| Querberos | 38,3 | 44,2 | 1,2 | 41,0 | 37,6 | 23,1 | 20,1 |
| Sergones | 42,1 | 42,3 | 1,0 | 44,1 | 36,4 | 20,9 | 23,1 |
| Sevix | 42,3 | 40,7 | 1,0 | 40,6 | 45,2 | 22,5 | 22,0 |

Unidades de cada raza: entrenadas y perdidas por partida.

| Raza | Unidad | Entrenadas | Perdidas |
|---|---|---|---|
| Lohloboh | Aldeano | 47,3 | 37,6 |
| Lohloboh | Colmillo Alto | 20,0 | 14,5 |
| Lohloboh | Colmillar | 13,5 | 10,9 |
| Lohloboh | Can | 5,7 | 4,8 |
| Lohloboh | Jinete de Caos | 4,3 | 3,3 |
| Lohloboh | Titoh | 3,7 | 3,3 |
| Lohloboh | Üngüentista | 2,8 | 1,9 |
| Lohloboh | Cerberin | 1,8 | 1,1 |
| Lohloboh | Ariete | 0,9 | 0,5 |
| Lohloboh | Catapulta | 0,3 | 0,0 |
| Lohloboh | RolCa | 0,2 | 0,0 |
| Lohloboh | Elma | 0,0 | 0,0 |
| Lohloboh | Ledal | 0,0 | 0,0 |
| Lohloboh | Soldado | 0,0 | 5,0 |
| Querberos | Aldeano | 49,4 | 41,0 |
| Querberos | BlodPum | 17,4 | 12,7 |
| Querberos | Sangriento | 9,7 | 8,0 |
| Querberos | Acólito Despertado | 7,1 | 5,8 |
| Querberos | PortaPlagas | 4,5 | 3,3 |
| Querberos | VINAGRE | 2,9 | 2,4 |
| Querberos | Matasanos | 2,7 | 1,8 |
| Querberos | Sevillista | 1,7 | 0,8 |
| Querberos | Ariete | 0,6 | 0,3 |
| Querberos | Catapulta | 0,2 | 0,0 |
| Querberos | LaYahYah | 0,1 | 0,0 |
| Querberos | Optimus Teeth | 0,0 | 0,0 |
| Querberos | Silvidos del Campanario | 0,0 | 0,0 |
| Querberos | Soldado | 0,0 | 5,0 |
| Sergones | Aldeano | 54,7 | 44,1 |
| Sergones | Lancero | 20,1 | 14,6 |
| Sergones | Pistolero | 10,7 | 8,1 |
| Sergones | Soldado | 6,2 | 10,2 |
| Sergones | Jinete | 5,0 | 4,0 |
| Sergones | Durotan | 3,5 | 3,0 |
| Sergones | Milo | 3,5 | 0,0 |
| Sergones | Sanitas | 2,5 | 1,5 |
| Sergones | Quejo | 1,9 | 1,3 |
| Sergones | Ariete | 1,2 | 0,7 |
| Sergones | Catapulta | 0,3 | 0,1 |
| Sergones | Carterista | 0,1 | 0,0 |
| Sergones | Gominolo | 0,1 | 0,1 |
| Sergones | Trofollo | 0,0 | 0,0 |
| Sevix | Aldeano | 50,5 | 40,6 |
| Sevix | Punta Asteroidal | 18,5 | 14,2 |
| Sevix | Orbital | 13,8 | 10,4 |
| Sevix | SixSeven | 6,2 | 5,1 |
| Sevix | OCNO | 4,3 | 3,4 |
| Sevix | Yeti | 3,2 | 2,8 |
| Sevix | Nebuloso | 2,9 | 1,9 |
| Sevix | Antropomorfo | 1,7 | 1,0 |
| Sevix | Ariete | 0,8 | 0,4 |
| Sevix | Catapulta | 0,2 | 0,0 |
| Sevix | Perla | 0,2 | 0,1 |
| Sevix | Habitación | 0,0 | 0,0 |
| Sevix | TheHitano | 0,0 | 0,0 |
| Sevix | Soldado | 0,0 | 5,0 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 16720 | 13421 | 0,8 |
| Lancero | 2491 | 1674 | 0,7 |
| Colmillo Alto | 1441 | 1044 | 0,7 |
| Pistolero | 1365 | 1034 | 0,8 |
| Punta Asteroidal | 1334 | 1019 | 0,8 |
| BlodPum | 1253 | 916 | 0,7 |
| Orbital | 995 | 747 | 0,8 |
| Colmillar | 970 | 783 | 0,8 |
| Soldado | 853 | 2422 | 2,8 |
| Sangriento | 701 | 576 | 0,8 |
| Jinete | 572 | 440 | 0,8 |
| Acólito Despertado | 510 | 414 | 0,8 |
| SixSeven | 446 | 368 | 0,8 |
| Can | 413 | 344 | 0,8 |
| Durotan | 375 | 315 | 0,8 |
| Milo | 375 | 0 | 0,0 |
| PortaPlagas | 323 | 235 | 0,7 |
| OCNO | 311 | 242 | 0,8 |
| Jinete de Caos | 310 | 241 | 0,8 |
| Ariete | 304 | 158 | 0,5 |
| Sanitas | 269 | 165 | 0,6 |
| Titoh | 268 | 236 | 0,9 |
| Yeti | 233 | 198 | 0,8 |
| Quejo | 219 | 142 | 0,6 |
| Nebuloso | 207 | 136 | 0,7 |
| VINAGRE | 206 | 175 | 0,8 |
| Üngüentista | 198 | 136 | 0,7 |
| Matasanos | 196 | 130 | 0,7 |
| Cerberin | 126 | 81 | 0,6 |
| Antropomorfo | 122 | 75 | 0,6 |
| Sevillista | 119 | 60 | 0,5 |
| Catapulta | 81 | 15 | 0,2 |
| Carterista | 33 | 18 | 0,5 |
| Gominolo | 13 | 9 | 0,7 |
| Perla | 12 | 4 | 0,3 |
| RolCa | 11 | 3 | 0,3 |
| LaYahYah | 9 | 2 | 0,2 |
| Trofollo | 4 | 0 | 0,0 |
| Elma | 2 | 0 | 0,0 |
| Optimus Teeth | 2 | 0 | 0,0 |
| Silvidos del Campanario | 1 | 0 | 0,0 |
| TheHitano | 1 | 0 | 0,0 |
| Habitación | 1 | 0 | 0,0 |
| Ledal | 1 | 0 | 0,0 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 5,8 (9) | – |
| normal | 6,9 (324) | 16,4 (324) |
| difícil | 7,7 (9) | 16,3 (9) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 110,7 | 151,4 | 79,7 |
| normal | 192,8 | 163,5 | 182,3 |
| difícil | 187,3 | 144,7 | 139,9 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | jugador 2 | 40,8 | 26 / 26 | 16 / 24 | 0 / 34 |
| Valle, normal contra normal (semilla 2) | jugador 2 | 47,2 | 26 / 26 | 24 / 24 | 0 / 0 |
| Valle, normal contra normal (semilla 3) | jugador 1 | 45,0 | 26 / 26 | 20 / 22 | 3 / 0 |
| Valle, normal contra normal (semilla 4) | jugador 2 | 50,9 | 26 / 26 | 24 / 24 | 0 / 32 |
| Valle, normal contra normal (semilla 5) | jugador 1 | 47,4 | 26 / 26 | 24 / 15 | 5 / 0 |
| Valle, normal contra normal (semilla 6) | jugador 2 | 46,6 | 26 / 26 | 24 / 24 | 0 / 31 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 1 | 49,0 | 26 / 26 | 24 / 21 | 34 / 0 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 2 | 50,9 | 26 / 26 | 22 / 25 | 0 / 33 |
| Aleatorio 96 (semilla 3), normal contra normal | jugador 2 | 56,1 | 26 / 26 | 24 / 24 | 0 / 31 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 2 | 38,5 | 26 / 26 | 14 / 24 | 0 / 32 |
| Aleatorio 96 (semilla 5), normal contra normal | jugador 1 | 37,8 | 26 / 26 | 24 / 9 | 34 / 0 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 1 | 40,2 | 26 / 26 | 24 / 15 | 35 / 0 |
| Valle, dificil contra normal (semilla 1) | jugador 1 | 38,0 | 36 / 26 | 42 / 23 | 35 / 0 |
| Valle, normal contra dificil (semilla 2) | jugador 2 | 36,7 | 26 / 36 | 13 / 60 | 0 / 46 |
| Valle, dificil contra normal (semilla 3) | jugador 1 | 38,5 | 36 / 26 | 61 / 18 | 45 / 0 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 38,8 | 26 / 36 | 20 / 41 | 0 / 39 |
| Valle, dificil contra normal (semilla 5) | jugador 1 | 43,7 | 36 / 26 | 61 / 20 | 47 / 0 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 35,6 | 26 / 36 | 14 / 38 | 0 / 39 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 36,8 | 26 / 10 | 12 / 10 | 30 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 38,7 | 10 / 26 | 10 / 24 | 0 / 34 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 44,8 | 26 / 10 | 24 / 10 | 35 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 28,2 | 10 / 26 | 10 / 24 | 0 / 31 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 36,7 | 26 / 10 | 23 / 10 | 34 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 40,5 | 10 / 26 | 10 / 24 | 0 / 32 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 36,5 | 36 / 10 | 35 / 10 | 40 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 35,7 | 10 / 36 | 10 / 57 | 0 / 44 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 44,9 | 36 / 10 | 60 / 10 | 44 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 1 | 41,1 | 26 / 26 | 24 / 17 | 33 / 0 |
| Valle, Lohloboh contra Sergones (semilla 1) | jugador 2 | 49,6 | 26 / 26 | 18 / 21 | 0 / 32 |
| Valle girado (1), Sergones contra Lohloboh (semilla 2) | jugador 2 | 53,1 | 26 / 26 | 14 / 24 | 0 / 34 |
| Valle girado (1), Lohloboh contra Sergones (semilla 2) | jugador 1 | 48,5 | 26 / 26 | 24 / 22 | 33 / 0 |
| Valle girado (2), Sergones contra Lohloboh (semilla 3) | jugador 1 | 40,7 | 26 / 26 | 24 / 17 | 34 / 0 |
| Valle girado (2), Lohloboh contra Sergones (semilla 3) | jugador 1 | 48,2 | 26 / 26 | 24 / 16 | 35 / 0 |
| Valle girado (3), Sergones contra Lohloboh (semilla 4) | jugador 1 | 38,6 | 26 / 26 | 22 / 24 | 25 / 0 |
| Valle girado (3), Lohloboh contra Sergones (semilla 4) | jugador 2 | 42,1 | 26 / 26 | 21 / 24 | 0 / 34 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 1 | 40,1 | 26 / 26 | 24 / 19 | 34 / 0 |
| Valle, Lohloboh contra Sergones (semilla 5) | jugador 1 | 52,0 | 26 / 26 | 24 / 22 | 25 / 0 |
| Valle girado (1), Sergones contra Lohloboh (semilla 6) | jugador 1 | 40,5 | 26 / 26 | 24 / 21 | 33 / 0 |
| Valle girado (1), Lohloboh contra Sergones (semilla 6) | jugador 1 | 45,8 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle girado (2), Sergones contra Lohloboh (semilla 7) | jugador 1 | 48,8 | 26 / 26 | 25 / 16 | 36 / 0 |
| Valle girado (2), Lohloboh contra Sergones (semilla 7) | jugador 2 | 49,1 | 26 / 26 | 19 / 24 | 0 / 33 |
| Valle girado (3), Sergones contra Lohloboh (semilla 8) | jugador 1 | 43,0 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle girado (3), Lohloboh contra Sergones (semilla 8) | jugador 2 | 37,0 | 26 / 26 | 13 / 24 | 0 / 28 |
| Valle, Sergones contra Lohloboh (semilla 9) | jugador 1 | 39,7 | 26 / 26 | 24 / 20 | 35 / 0 |
| Valle, Lohloboh contra Sergones (semilla 9) | jugador 1 | 36,0 | 26 / 26 | 24 / 10 | 34 / 0 |
| Valle girado (1), Sergones contra Lohloboh (semilla 10) | jugador 2 | 40,8 | 26 / 26 | 16 / 24 | 0 / 35 |
| Valle girado (1), Lohloboh contra Sergones (semilla 10) | jugador 1 | 55,1 | 26 / 26 | 24 / 19 | 34 / 0 |
| Valle girado (2), Sergones contra Lohloboh (semilla 11) | jugador 1 | 36,5 | 26 / 26 | 24 / 16 | 34 / 0 |
| Valle girado (2), Lohloboh contra Sergones (semilla 11) | jugador 1 | 37,9 | 26 / 26 | 24 / 10 | 33 / 0 |
| Valle girado (3), Sergones contra Lohloboh (semilla 12) | jugador 1 | 58,1 | 26 / 26 | 24 / 23 | 33 / 0 |
| Valle girado (3), Lohloboh contra Sergones (semilla 12) | jugador 1 | 56,7 | 26 / 26 | 24 / 24 | 29 / 0 |
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 47,3 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Querberos contra Sergones (semilla 1) | jugador 1 | 41,8 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle girado (1), Sergones contra Querberos (semilla 2) | jugador 2 | 44,7 | 26 / 26 | 21 / 24 | 0 / 34 |
| Valle girado (1), Querberos contra Sergones (semilla 2) | jugador 2 | 40,4 | 26 / 26 | 17 / 25 | 0 / 34 |
| Valle girado (2), Sergones contra Querberos (semilla 3) | jugador 1 | 37,3 | 26 / 26 | 24 / 20 | 35 / 0 |
| Valle girado (2), Querberos contra Sergones (semilla 3) | jugador 1 | 37,8 | 26 / 26 | 24 / 24 | 36 / 0 |
| Valle girado (3), Sergones contra Querberos (semilla 4) | nadie | 60,0 | 26 / 26 | 24 / 24 | 12 / 28 |
| Valle girado (3), Querberos contra Sergones (semilla 4) | jugador 2 | 41,9 | 26 / 26 | 22 / 24 | 0 / 31 |
| Valle, Sergones contra Querberos (semilla 5) | jugador 2 | 41,7 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle, Querberos contra Sergones (semilla 5) | jugador 2 | 43,7 | 26 / 26 | 24 / 24 | 0 / 6 |
| Valle girado (1), Sergones contra Querberos (semilla 6) | jugador 2 | 40,3 | 26 / 26 | 17 / 24 | 0 / 33 |
| Valle girado (1), Querberos contra Sergones (semilla 6) | jugador 2 | 36,1 | 26 / 26 | 12 / 24 | 0 / 35 |
| Valle girado (2), Sergones contra Querberos (semilla 7) | jugador 1 | 36,0 | 26 / 26 | 24 / 14 | 32 / 0 |
| Valle girado (2), Querberos contra Sergones (semilla 7) | jugador 2 | 50,2 | 26 / 26 | 20 / 24 | 0 / 34 |
| Valle girado (3), Sergones contra Querberos (semilla 8) | jugador 2 | 57,4 | 26 / 26 | 22 / 24 | 0 / 34 |
| Valle girado (3), Querberos contra Sergones (semilla 8) | jugador 2 | 38,7 | 26 / 26 | 23 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 2 | 45,9 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Querberos contra Sergones (semilla 9) | jugador 1 | 42,9 | 26 / 26 | 24 / 20 | 19 / 0 |
| Valle girado (1), Sergones contra Querberos (semilla 10) | jugador 2 | 38,9 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle girado (1), Querberos contra Sergones (semilla 10) | jugador 2 | 40,3 | 26 / 26 | 14 / 24 | 0 / 31 |
| Valle girado (2), Sergones contra Querberos (semilla 11) | jugador 2 | 45,4 | 26 / 26 | 21 / 24 | 0 / 36 |
| Valle girado (2), Querberos contra Sergones (semilla 11) | jugador 1 | 40,9 | 26 / 26 | 24 / 15 | 36 / 0 |
| Valle girado (3), Sergones contra Querberos (semilla 12) | jugador 1 | 50,6 | 26 / 26 | 24 / 23 | 33 / 0 |
| Valle girado (3), Querberos contra Sergones (semilla 12) | jugador 2 | 37,7 | 26 / 26 | 18 / 24 | 0 / 35 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 52,1 | 26 / 26 | 24 / 24 | 32 / 0 |
| Valle, Sevix contra Sergones (semilla 1) | jugador 1 | 46,6 | 26 / 26 | 24 / 18 | 36 / 0 |
| Valle girado (1), Sergones contra Sevix (semilla 2) | jugador 1 | 50,9 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle girado (1), Sevix contra Sergones (semilla 2) | nadie | 60,0 | 26 / 26 | 20 / 23 | 0 / 20 |
| Valle girado (2), Sergones contra Sevix (semilla 3) | jugador 1 | 44,0 | 26 / 26 | 24 / 16 | 34 / 0 |
| Valle girado (2), Sevix contra Sergones (semilla 3) | jugador 1 | 41,2 | 26 / 26 | 24 / 10 | 35 / 0 |
| Valle girado (3), Sergones contra Sevix (semilla 4) | jugador 2 | 43,4 | 26 / 26 | 19 / 24 | 0 / 34 |
| Valle girado (3), Sevix contra Sergones (semilla 4) | jugador 1 | 45,2 | 26 / 26 | 24 / 10 | 32 / 0 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 1 | 41,5 | 26 / 26 | 25 / 17 | 35 / 0 |
| Valle, Sevix contra Sergones (semilla 5) | jugador 1 | 48,9 | 26 / 26 | 24 / 15 | 35 / 0 |
| Valle girado (1), Sergones contra Sevix (semilla 6) | jugador 1 | 51,9 | 26 / 26 | 24 / 24 | 35 / 0 |
| Valle girado (1), Sevix contra Sergones (semilla 6) | jugador 2 | 47,8 | 26 / 26 | 10 / 24 | 0 / 36 |
| Valle girado (2), Sergones contra Sevix (semilla 7) | jugador 1 | 43,4 | 26 / 26 | 22 / 19 | 33 / 0 |
| Valle girado (2), Sevix contra Sergones (semilla 7) | nadie | 60,0 | 26 / 26 | 24 / 24 | 34 / 29 |
| Valle girado (3), Sergones contra Sevix (semilla 8) | jugador 1 | 46,8 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle girado (3), Sevix contra Sergones (semilla 8) | jugador 2 | 41,4 | 26 / 26 | 16 / 24 | 0 / 33 |
| Valle, Sergones contra Sevix (semilla 9) | jugador 1 | 57,1 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle, Sevix contra Sergones (semilla 9) | jugador 1 | 44,8 | 26 / 26 | 24 / 10 | 34 / 0 |
| Valle girado (1), Sergones contra Sevix (semilla 10) | jugador 2 | 41,6 | 26 / 26 | 10 / 24 | 0 / 33 |
| Valle girado (1), Sevix contra Sergones (semilla 10) | jugador 1 | 40,9 | 26 / 26 | 24 / 10 | 34 / 0 |
| Valle girado (2), Sergones contra Sevix (semilla 11) | jugador 1 | 37,0 | 26 / 26 | 25 / 19 | 35 / 0 |
| Valle girado (2), Sevix contra Sergones (semilla 11) | jugador 1 | 44,4 | 26 / 26 | 24 / 10 | 34 / 0 |
| Valle girado (3), Sergones contra Sevix (semilla 12) | jugador 2 | 41,5 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle girado (3), Sevix contra Sergones (semilla 12) | jugador 1 | 46,0 | 26 / 26 | 25 / 10 | 33 / 0 |
| Valle, Lohloboh contra Querberos (semilla 1) | nadie | 60,0 | 26 / 26 | 24 / 23 | 33 / 18 |
| Valle, Querberos contra Lohloboh (semilla 1) | jugador 2 | 46,0 | 26 / 26 | 18 / 24 | 0 / 34 |
| Valle girado (1), Lohloboh contra Querberos (semilla 2) | jugador 1 | 46,2 | 26 / 26 | 24 / 12 | 35 / 0 |
| Valle girado (1), Querberos contra Lohloboh (semilla 2) | jugador 2 | 49,2 | 26 / 26 | 17 / 24 | 0 / 35 |
| Valle girado (2), Lohloboh contra Querberos (semilla 3) | jugador 2 | 48,3 | 26 / 26 | 20 / 24 | 0 / 36 |
| Valle girado (2), Querberos contra Lohloboh (semilla 3) | jugador 2 | 40,2 | 26 / 26 | 9 / 24 | 0 / 33 |
| Valle girado (3), Lohloboh contra Querberos (semilla 4) | jugador 1 | 47,5 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle girado (3), Querberos contra Lohloboh (semilla 4) | jugador 1 | 47,4 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Lohloboh contra Querberos (semilla 5) | jugador 1 | 54,6 | 26 / 26 | 24 / 18 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 5) | jugador 2 | 42,8 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle girado (1), Lohloboh contra Querberos (semilla 6) | jugador 2 | 39,3 | 26 / 26 | 16 / 24 | 0 / 35 |
| Valle girado (1), Querberos contra Lohloboh (semilla 6) | jugador 2 | 38,9 | 26 / 26 | 10 / 24 | 0 / 31 |
| Valle girado (2), Lohloboh contra Querberos (semilla 7) | jugador 1 | 36,6 | 26 / 21 | 24 / 9 | 32 / 0 |
| Valle girado (2), Querberos contra Lohloboh (semilla 7) | jugador 2 | 46,3 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle girado (3), Lohloboh contra Querberos (semilla 8) | jugador 1 | 40,6 | 26 / 26 | 24 / 9 | 33 / 0 |
| Valle girado (3), Querberos contra Lohloboh (semilla 8) | jugador 1 | 46,1 | 26 / 26 | 24 / 13 | 34 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 1 | 46,4 | 26 / 26 | 24 / 10 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 9) | jugador 2 | 49,3 | 26 / 26 | 16 / 24 | 0 / 34 |
| Valle girado (1), Lohloboh contra Querberos (semilla 10) | jugador 2 | 41,6 | 26 / 26 | 9 / 24 | 0 / 33 |
| Valle girado (1), Querberos contra Lohloboh (semilla 10) | jugador 2 | 43,4 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle girado (2), Lohloboh contra Querberos (semilla 11) | jugador 1 | 46,1 | 26 / 26 | 24 / 8 | 34 / 0 |
| Valle girado (2), Querberos contra Lohloboh (semilla 11) | jugador 1 | 38,4 | 26 / 26 | 24 / 18 | 35 / 0 |
| Valle girado (3), Lohloboh contra Querberos (semilla 12) | jugador 2 | 36,6 | 26 / 26 | 12 / 24 | 0 / 33 |
| Valle girado (3), Querberos contra Lohloboh (semilla 12) | jugador 2 | 40,0 | 26 / 26 | 12 / 24 | 0 / 36 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 2 | 50,9 | 26 / 26 | 15 / 24 | 0 / 23 |
| Valle, Sevix contra Lohloboh (semilla 1) | jugador 1 | 38,3 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle girado (1), Lohloboh contra Sevix (semilla 2) | nadie | 60,0 | 26 / 26 | 19 / 23 | 23 / 30 |
| Valle girado (1), Sevix contra Lohloboh (semilla 2) | jugador 1 | 58,9 | 26 / 26 | 24 / 12 | 33 / 0 |
| Valle girado (2), Lohloboh contra Sevix (semilla 3) | jugador 2 | 45,2 | 26 / 26 | 9 / 24 | 0 / 35 |
| Valle girado (2), Sevix contra Lohloboh (semilla 3) | jugador 1 | 55,4 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle girado (3), Lohloboh contra Sevix (semilla 4) | jugador 2 | 48,5 | 26 / 26 | 17 / 24 | 0 / 34 |
| Valle girado (3), Sevix contra Lohloboh (semilla 4) | jugador 2 | 44,8 | 26 / 26 | 13 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sevix (semilla 5) | jugador 2 | 44,9 | 26 / 26 | 17 / 25 | 0 / 34 |
| Valle, Sevix contra Lohloboh (semilla 5) | jugador 2 | 55,9 | 26 / 26 | 13 / 24 | 0 / 34 |
| Valle girado (1), Lohloboh contra Sevix (semilla 6) | jugador 2 | 41,9 | 26 / 26 | 10 / 24 | 0 / 34 |
| Valle girado (1), Sevix contra Lohloboh (semilla 6) | jugador 2 | 45,0 | 26 / 26 | 16 / 25 | 0 / 34 |
| Valle girado (2), Lohloboh contra Sevix (semilla 7) | jugador 1 | 44,1 | 26 / 26 | 25 / 12 | 37 / 0 |
| Valle girado (2), Sevix contra Lohloboh (semilla 7) | jugador 1 | 43,6 | 26 / 26 | 24 / 9 | 33 / 0 |
| Valle girado (3), Lohloboh contra Sevix (semilla 8) | jugador 1 | 47,1 | 26 / 26 | 24 / 9 | 36 / 0 |
| Valle girado (3), Sevix contra Lohloboh (semilla 8) | jugador 1 | 41,0 | 26 / 26 | 24 / 9 | 33 / 0 |
| Valle, Lohloboh contra Sevix (semilla 9) | nadie | 60,0 | 26 / 26 | 24 / 24 | 7 / 32 |
| Valle, Sevix contra Lohloboh (semilla 9) | jugador 2 | 44,2 | 26 / 26 | 16 / 23 | 0 / 33 |
| Valle girado (1), Lohloboh contra Sevix (semilla 10) | jugador 2 | 44,0 | 22 / 26 | 9 / 24 | 0 / 35 |
| Valle girado (1), Sevix contra Lohloboh (semilla 10) | jugador 2 | 36,4 | 23 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (2), Lohloboh contra Sevix (semilla 11) | jugador 1 | 41,4 | 26 / 26 | 24 / 8 | 33 / 0 |
| Valle girado (2), Sevix contra Lohloboh (semilla 11) | jugador 1 | 41,8 | 26 / 26 | 24 / 12 | 35 / 0 |
| Valle girado (3), Lohloboh contra Sevix (semilla 12) | jugador 2 | 37,1 | 26 / 26 | 12 / 24 | 0 / 35 |
| Valle girado (3), Sevix contra Lohloboh (semilla 12) | jugador 2 | 43,0 | 26 / 26 | 14 / 24 | 0 / 33 |
| Valle, Querberos contra Sevix (semilla 1) | jugador 1 | 46,0 | 26 / 26 | 24 / 23 | 34 / 0 |
| Valle, Sevix contra Querberos (semilla 1) | jugador 1 | 51,1 | 26 / 26 | 24 / 19 | 22 / 0 |
| Valle girado (1), Querberos contra Sevix (semilla 2) | jugador 1 | 42,9 | 26 / 26 | 20 / 23 | 23 / 0 |
| Valle girado (1), Sevix contra Querberos (semilla 2) | jugador 1 | 50,0 | 26 / 26 | 24 / 13 | 36 / 0 |
| Valle girado (2), Querberos contra Sevix (semilla 3) | jugador 1 | 42,8 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle girado (2), Sevix contra Querberos (semilla 3) | jugador 1 | 52,6 | 26 / 26 | 24 / 14 | 32 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 4) | jugador 2 | 51,9 | 26 / 26 | 23 / 24 | 0 / 32 |
| Valle girado (3), Sevix contra Querberos (semilla 4) | jugador 2 | 48,5 | 26 / 26 | 20 / 24 | 0 / 35 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 1 | 52,6 | 26 / 26 | 24 / 23 | 37 / 0 |
| Valle, Sevix contra Querberos (semilla 5) | jugador 2 | 42,6 | 26 / 26 | 20 / 24 | 0 / 35 |
| Valle girado (1), Querberos contra Sevix (semilla 6) | jugador 1 | 49,9 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle girado (1), Sevix contra Querberos (semilla 6) | jugador 2 | 39,9 | 26 / 26 | 15 / 24 | 0 / 31 |
| Valle girado (2), Querberos contra Sevix (semilla 7) | jugador 2 | 47,6 | 26 / 26 | 21 / 24 | 0 / 34 |
| Valle girado (2), Sevix contra Querberos (semilla 7) | jugador 1 | 33,5 | 26 / 21 | 24 / 9 | 33 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 8) | jugador 1 | 45,9 | 26 / 26 | 24 / 20 | 35 / 0 |
| Valle girado (3), Sevix contra Querberos (semilla 8) | jugador 1 | 41,9 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 41,7 | 26 / 26 | 24 / 21 | 36 / 0 |
| Valle, Sevix contra Querberos (semilla 9) | jugador 2 | 47,0 | 26 / 26 | 22 / 24 | 0 / 34 |
| Valle girado (1), Querberos contra Sevix (semilla 10) | jugador 2 | 42,7 | 26 / 26 | 9 / 24 | 0 / 33 |
| Valle girado (1), Sevix contra Querberos (semilla 10) | jugador 2 | 40,7 | 26 / 26 | 9 / 24 | 0 / 33 |
| Valle girado (2), Querberos contra Sevix (semilla 11) | jugador 1 | 51,6 | 26 / 26 | 24 / 14 | 33 / 0 |
| Valle girado (2), Sevix contra Querberos (semilla 11) | jugador 1 | 41,4 | 26 / 26 | 25 / 13 | 35 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 12) | jugador 2 | 58,9 | 26 / 26 | 17 / 24 | 0 / 24 |
| Valle girado (3), Sevix contra Querberos (semilla 12) | jugador 2 | 42,6 | 26 / 26 | 13 / 24 | 0 / 33 |
