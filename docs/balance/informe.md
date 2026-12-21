# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 2 | 4 | 0 | 42,9 |
| Espejo normal en mapas aleatorios | 6 | 3 | 2 | 1 | 42,8 |
| Difícil contra normal | 6 | 2 | 1 | 3 | 48,8 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 40,4 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 38,3 |
| Razas en Valle (normal contra normal) | 144 | 92 | 48 | 4 | 43,9 |

## Por dificultad

Victorias de cada dificultad contra cada otra (las partidas sin ganador no cuentan).

| Dificultad | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| difícil | fácil | 3 | 3 | 0 |
| difícil | normal | 6 | 3 | 0 |
| fácil | difícil | 3 | 0 | 3 |
| fácil | normal | 6 | 0 | 6 |
| normal | difícil | 6 | 0 | 3 |
| normal | fácil | 6 | 6 | 0 |

## Por raza

Victorias de cada raza contra cada otra, en las partidas entre razas distintas (las partidas sin ganador no cuentan).

| Raza | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| Lohloboh | Querberos | 24 | 16 | 7 |
| Lohloboh | Sergones | 24 | 13 | 10 |
| Lohloboh | Sevix | 24 | 11 | 13 |
| Querberos | Lohloboh | 24 | 7 | 16 |
| Querberos | Sergones | 24 | 8 | 15 |
| Querberos | Sevix | 24 | 10 | 14 |
| Sergones | Lohloboh | 24 | 10 | 13 |
| Sergones | Querberos | 24 | 15 | 8 |
| Sergones | Sevix | 24 | 13 | 10 |
| Sevix | Lohloboh | 24 | 13 | 11 |
| Sevix | Querberos | 24 | 14 | 10 |
| Sevix | Sergones | 24 | 10 | 13 |

## Cada raza

Lo que hace cada raza en las partidas entre razas distintas, de media por partida. Sirve para buscar por qué una gana o pierde.

| Raza | Partidas | Victorias | Nueva Era (min) | Etapa Serrana (min) | Tecnologías | Aldeanos máx. | Militares máx. | Oro sin gastar | Madera sin gastar | Comida sin gastar |
|---|---|---|---|---|---|---|---|---|---|---|
| Lohloboh | 72 | 40 | 6,9 (72) | 16,2 (72) | 18,1 | 26,0 | 20,5 | 165,7 | 167,2 | 184,1 |
| Querberos | 72 | 25 | 6,9 (72) | 16,2 (72) | 14,0 | 25,1 | 16,9 | 217,8 | 128,9 | 142,4 |
| Sergones | 72 | 38 | 6,8 (72) | 15,9 (72) | 19,3 | 26,0 | 20,8 | 178,1 | 162,3 | 169,2 |
| Sevix | 72 | 37 | 6,9 (72) | 16,2 (72) | 18,4 | 26,0 | 21,3 | 180,3 | 209,4 | 237,1 |

Bajas: lo que pierde cada raza y lo que le hace perder al rival (incluidas las tropas del principio).

| Raza | Militares perdidos | Militares que mata | Mata por cada uno perdido | Aldeanos perdidos | Aldeanos que mata | Edificios perdidos | Edificios que derriba |
|---|---|---|---|---|---|---|---|
| Lohloboh | 38,1 | 35,4 | 0,9 | 31,2 | 39,5 | 18,7 | 22,2 |
| Querberos | 33,5 | 36,8 | 1,1 | 41,3 | 29,1 | 24,4 | 16,4 |
| Sergones | 37,6 | 38,2 | 1,0 | 41,4 | 37,3 | 19,7 | 23,3 |
| Sevix | 43,1 | 41,9 | 1,0 | 36,2 | 44,2 | 21,5 | 22,4 |

Unidades de cada raza: entrenadas y perdidas por partida.

| Raza | Unidad | Entrenadas | Perdidas |
|---|---|---|---|
| Lohloboh | Aldeano | 42,4 | 31,2 |
| Lohloboh | Colmillo Alto | 18,4 | 13,0 |
| Lohloboh | Colmillar | 11,3 | 7,9 |
| Lohloboh | Can | 6,2 | 5,1 |
| Lohloboh | Jinete de Caos | 4,2 | 3,0 |
| Lohloboh | Titoh | 3,4 | 2,9 |
| Lohloboh | Üngüentista | 2,2 | 1,3 |
| Lohloboh | Cerberin | 1,6 | 1,0 |
| Lohloboh | Ariete | 0,7 | 0,3 |
| Lohloboh | RolCa | 0,1 | 0,0 |
| Lohloboh | Catapulta | 0,1 | 0,0 |
| Lohloboh | Elma | 0,0 | 0,0 |
| Lohloboh | Ledal | 0,0 | 0,0 |
| Lohloboh | Soldado | 0,0 | 4,8 |
| Querberos | Aldeano | 47,7 | 41,3 |
| Querberos | BlodPum | 14,4 | 10,9 |
| Querberos | Sangriento | 8,7 | 6,8 |
| Querberos | Acólito Despertado | 5,6 | 4,5 |
| Querberos | PortaPlagas | 3,2 | 2,5 |
| Querberos | VINAGRE | 2,9 | 2,6 |
| Querberos | Matasanos | 2,0 | 1,3 |
| Querberos | Sevillista | 1,3 | 0,7 |
| Querberos | Ariete | 0,7 | 0,3 |
| Querberos | LaYahYah | 0,2 | 0,1 |
| Querberos | Catapulta | 0,1 | 0,0 |
| Querberos | Optimus Teeth | 0,1 | 0,0 |
| Querberos | Silvidos del Campanario | 0,0 | 0,0 |
| Querberos | Soldado | 0,0 | 5,0 |
| Sergones | Aldeano | 52,6 | 41,4 |
| Sergones | Lancero | 17,8 | 12,5 |
| Sergones | Pistolero | 10,2 | 7,4 |
| Sergones | Soldado | 5,8 | 9,7 |
| Sergones | Jinete | 4,8 | 3,7 |
| Sergones | Durotan | 3,1 | 2,6 |
| Sergones | Milo | 3,1 | 0,0 |
| Sergones | Sanitas | 2,4 | 1,4 |
| Sergones | Quejo | 1,9 | 1,2 |
| Sergones | Ariete | 1,0 | 0,5 |
| Sergones | Catapulta | 0,3 | 0,1 |
| Sergones | Carterista | 0,1 | 0,1 |
| Sergones | Gominolo | 0,0 | 0,0 |
| Sevix | Aldeano | 45,9 | 36,2 |
| Sevix | Punta Asteroidal | 19,6 | 14,7 |
| Sevix | Orbital | 12,8 | 9,8 |
| Sevix | SixSeven | 6,4 | 5,4 |
| Sevix | OCNO | 4,9 | 3,7 |
| Sevix | Yeti | 3,4 | 2,9 |
| Sevix | Nebuloso | 2,5 | 1,5 |
| Sevix | Antropomorfo | 1,8 | 1,1 |
| Sevix | Ariete | 0,9 | 0,4 |
| Sevix | Perla | 0,3 | 0,0 |
| Sevix | Catapulta | 0,2 | 0,0 |
| Sevix | TheHitano | 0,1 | 0,0 |
| Sevix | Habitación | 0,0 | 0,0 |
| Sevix | Soldado | 0,0 | 5,0 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 16045 | 12727 | 0,8 |
| Lancero | 2604 | 1887 | 0,7 |
| Punta Asteroidal | 1413 | 1056 | 0,7 |
| Pistolero | 1384 | 1007 | 0,7 |
| Colmillo Alto | 1325 | 939 | 0,7 |
| BlodPum | 1037 | 784 | 0,8 |
| Orbital | 918 | 709 | 0,8 |
| Soldado | 903 | 2451 | 2,7 |
| Colmillar | 817 | 572 | 0,7 |
| Sangriento | 623 | 491 | 0,8 |
| Jinete | 549 | 422 | 0,8 |
| SixSeven | 460 | 392 | 0,9 |
| Can | 446 | 364 | 0,8 |
| Acólito Despertado | 401 | 327 | 0,8 |
| Durotan | 364 | 304 | 0,8 |
| Milo | 364 | 0 | 0,0 |
| OCNO | 355 | 264 | 0,7 |
| Jinete de Caos | 299 | 217 | 0,7 |
| Ariete | 282 | 132 | 0,5 |
| Sanitas | 266 | 162 | 0,6 |
| Titoh | 245 | 209 | 0,9 |
| Yeti | 242 | 207 | 0,9 |
| PortaPlagas | 227 | 178 | 0,8 |
| Quejo | 221 | 129 | 0,6 |
| VINAGRE | 212 | 187 | 0,9 |
| Nebuloso | 180 | 106 | 0,6 |
| Üngüentista | 158 | 91 | 0,6 |
| Matasanos | 146 | 94 | 0,6 |
| Antropomorfo | 127 | 82 | 0,6 |
| Cerberin | 118 | 72 | 0,6 |
| Sevillista | 97 | 52 | 0,5 |
| Catapulta | 68 | 10 | 0,1 |
| Carterista | 36 | 22 | 0,6 |
| Perla | 18 | 3 | 0,2 |
| LaYahYah | 11 | 6 | 0,5 |
| Gominolo | 9 | 5 | 0,6 |
| RolCa | 9 | 2 | 0,2 |
| Optimus Teeth | 4 | 0 | 0,0 |
| TheHitano | 4 | 1 | 0,3 |
| Elma | 2 | 0 | 0,0 |
| Silvidos del Campanario | 2 | 0 | 0,0 |
| Trofollo | 1 | 0 | 0,0 |
| Ledal | 1 | 0 | 0,0 |
| Habitación | 1 | 0 | 0,0 |

## Edades

Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).

| Dificultad | Nueva Era | Etapa Serrana |
|---|---|---|
| fácil | 5,6 (9) | – |
| normal | 6,9 (324) | 16,1 (324) |
| difícil | 7,8 (9) | 16,5 (9) |

## Recursos sin gastar

Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.

| Dificultad | Oro | Madera | Comida |
|---|---|---|---|
| fácil | 90,9 | 97,8 | 67,3 |
| normal | 186,8 | 166,8 | 180,4 |
| difícil | 187,9 | 167,8 | 146,8 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | jugador 2 | 53,1 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, normal contra normal (semilla 2) | jugador 1 | 37,6 | 26 / 26 | 24 / 10 | 33 / 0 |
| Valle, normal contra normal (semilla 3) | jugador 2 | 39,6 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, normal contra normal (semilla 4) | jugador 2 | 42,1 | 26 / 26 | 23 / 24 | 0 / 34 |
| Valle, normal contra normal (semilla 5) | jugador 2 | 43,4 | 26 / 26 | 23 / 23 | 0 / 3 |
| Valle, normal contra normal (semilla 6) | jugador 1 | 41,4 | 26 / 26 | 24 / 21 | 32 / 0 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 1 | 43,0 | 26 / 26 | 24 / 24 | 12 / 0 |
| Aleatorio 64 (semilla 2), normal contra normal | nadie | 60,0 | 26 / 26 | 24 / 24 | 31 / 30 |
| Aleatorio 96 (semilla 3), normal contra normal | jugador 1 | 36,1 | 26 / 26 | 24 / 15 | 35 / 0 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 2 | 37,0 | 26 / 26 | 11 / 24 | 0 / 33 |
| Aleatorio 96 (semilla 5), normal contra normal | jugador 1 | 43,4 | 26 / 26 | 24 / 24 | 34 / 0 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 2 | 37,1 | 26 / 26 | 14 / 25 | 0 / 35 |
| Valle, dificil contra normal (semilla 1) | jugador 1 | 37,4 | 36 / 26 | 50 / 14 | 44 / 0 |
| Valle, normal contra dificil (semilla 2) | nadie | 60,0 | 26 / 36 | 21 / 40 | 3 / 3 |
| Valle, dificil contra normal (semilla 3) | nadie | 60,0 | 36 / 26 | 38 / 24 | 38 / 17 |
| Valle, normal contra dificil (semilla 4) | nadie | 60,0 | 26 / 36 | 24 / 57 | 14 / 42 |
| Valle, dificil contra normal (semilla 5) | jugador 1 | 36,5 | 36 / 26 | 60 / 24 | 44 / 0 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 38,8 | 26 / 36 | 10 / 60 | 0 / 46 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 33,5 | 26 / 10 | 20 / 10 | 35 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 39,9 | 10 / 26 | 10 / 24 | 0 / 34 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 42,6 | 26 / 10 | 24 / 10 | 33 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 47,1 | 10 / 26 | 10 / 24 | 0 / 32 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 41,4 | 26 / 10 | 24 / 10 | 32 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 37,8 | 10 / 26 | 10 / 24 | 0 / 33 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 35,2 | 36 / 10 | 41 / 10 | 35 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 39,5 | 10 / 36 | 10 / 46 | 0 / 43 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 40,1 | 36 / 10 | 53 / 10 | 43 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 1 | 38,6 | 26 / 26 | 24 / 16 | 35 / 0 |
| Valle, Lohloboh contra Sergones (semilla 2) | jugador 1 | 38,4 | 26 / 26 | 24 / 10 | 32 / 0 |
| Valle, Sergones contra Lohloboh (semilla 3) | jugador 2 | 41,2 | 26 / 26 | 10 / 24 | 0 / 34 |
| Valle, Lohloboh contra Sergones (semilla 4) | nadie | 60,0 | 26 / 26 | 24 / 24 | 25 / 28 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 1 | 43,6 | 26 / 26 | 22 / 24 | 32 / 0 |
| Valle, Lohloboh contra Sergones (semilla 6) | jugador 1 | 38,4 | 26 / 26 | 24 / 10 | 33 / 0 |
| Valle, Sergones contra Lohloboh (semilla 7) | jugador 1 | 39,8 | 26 / 26 | 24 / 13 | 34 / 0 |
| Valle, Lohloboh contra Sergones (semilla 8) | jugador 1 | 49,2 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Sergones contra Lohloboh (semilla 9) | jugador 2 | 41,0 | 26 / 26 | 11 / 24 | 0 / 35 |
| Valle, Lohloboh contra Sergones (semilla 10) | jugador 1 | 40,2 | 26 / 26 | 23 / 11 | 34 / 0 |
| Valle, Sergones contra Lohloboh (semilla 11) | jugador 1 | 39,4 | 26 / 26 | 24 / 18 | 29 / 0 |
| Valle, Lohloboh contra Sergones (semilla 12) | jugador 1 | 42,3 | 26 / 26 | 24 / 22 | 28 / 0 |
| Valle, Sergones contra Lohloboh (semilla 13) | jugador 1 | 36,4 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Lohloboh contra Sergones (semilla 14) | jugador 1 | 49,0 | 26 / 26 | 24 / 20 | 35 / 0 |
| Valle, Sergones contra Lohloboh (semilla 15) | jugador 1 | 43,7 | 26 / 26 | 25 / 16 | 35 / 0 |
| Valle, Lohloboh contra Sergones (semilla 16) | jugador 2 | 42,7 | 26 / 26 | 19 / 24 | 0 / 34 |
| Valle, Sergones contra Lohloboh (semilla 17) | jugador 1 | 43,6 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle, Lohloboh contra Sergones (semilla 18) | jugador 2 | 45,3 | 26 / 26 | 24 / 21 | 0 / 22 |
| Valle, Sergones contra Lohloboh (semilla 19) | jugador 2 | 43,9 | 26 / 26 | 18 / 24 | 0 / 34 |
| Valle, Lohloboh contra Sergones (semilla 20) | jugador 1 | 44,9 | 26 / 26 | 24 / 10 | 33 / 0 |
| Valle, Sergones contra Lohloboh (semilla 21) | jugador 2 | 56,2 | 26 / 26 | 15 / 24 | 0 / 34 |
| Valle, Lohloboh contra Sergones (semilla 22) | jugador 2 | 38,6 | 26 / 26 | 16 / 24 | 0 / 34 |
| Valle, Sergones contra Lohloboh (semilla 23) | jugador 2 | 44,5 | 26 / 26 | 19 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sergones (semilla 24) | jugador 1 | 42,0 | 26 / 26 | 24 / 15 | 34 / 0 |
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 41,4 | 26 / 24 | 24 / 9 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 2) | jugador 2 | 37,3 | 26 / 26 | 20 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 3) | jugador 1 | 36,9 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Querberos contra Sergones (semilla 4) | jugador 1 | 43,3 | 26 / 26 | 24 / 21 | 36 / 0 |
| Valle, Sergones contra Querberos (semilla 5) | jugador 1 | 36,9 | 26 / 26 | 24 / 8 | 35 / 0 |
| Valle, Querberos contra Sergones (semilla 6) | jugador 1 | 46,3 | 26 / 26 | 24 / 21 | 33 / 0 |
| Valle, Sergones contra Querberos (semilla 7) | jugador 1 | 48,0 | 26 / 26 | 24 / 22 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 8) | jugador 2 | 39,1 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 2 | 45,9 | 26 / 26 | 24 / 24 | 0 / 33 |
| Valle, Querberos contra Sergones (semilla 10) | jugador 1 | 45,9 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Sergones contra Querberos (semilla 11) | jugador 1 | 30,5 | 26 / 20 | 24 / 9 | 32 / 0 |
| Valle, Querberos contra Sergones (semilla 12) | jugador 1 | 40,9 | 26 / 26 | 24 / 24 | 32 / 0 |
| Valle, Sergones contra Querberos (semilla 13) | jugador 1 | 33,3 | 26 / 21 | 24 / 9 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 14) | jugador 1 | 47,4 | 26 / 26 | 24 / 24 | 36 / 0 |
| Valle, Sergones contra Querberos (semilla 15) | jugador 1 | 40,1 | 26 / 26 | 24 / 10 | 35 / 0 |
| Valle, Querberos contra Sergones (semilla 16) | jugador 2 | 39,6 | 26 / 26 | 19 / 24 | 0 / 25 |
| Valle, Sergones contra Querberos (semilla 17) | jugador 1 | 38,2 | 26 / 26 | 24 / 9 | 35 / 0 |
| Valle, Querberos contra Sergones (semilla 18) | jugador 1 | 45,8 | 26 / 26 | 24 / 23 | 34 / 0 |
| Valle, Sergones contra Querberos (semilla 19) | jugador 1 | 38,0 | 26 / 26 | 24 / 12 | 32 / 0 |
| Valle, Querberos contra Sergones (semilla 20) | jugador 2 | 41,0 | 26 / 26 | 19 / 24 | 0 / 32 |
| Valle, Sergones contra Querberos (semilla 21) | jugador 1 | 37,3 | 26 / 26 | 24 / 9 | 32 / 0 |
| Valle, Querberos contra Sergones (semilla 22) | nadie | 60,0 | 26 / 26 | 21 / 24 | 6 / 20 |
| Valle, Sergones contra Querberos (semilla 23) | jugador 1 | 40,3 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle, Querberos contra Sergones (semilla 24) | jugador 1 | 39,2 | 26 / 26 | 24 / 12 | 35 / 0 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 40,0 | 26 / 26 | 24 / 20 | 33 / 0 |
| Valle, Sevix contra Sergones (semilla 2) | jugador 2 | 45,2 | 26 / 26 | 24 / 24 | 0 / 33 |
| Valle, Sergones contra Sevix (semilla 3) | jugador 1 | 45,6 | 26 / 26 | 24 / 19 | 35 / 0 |
| Valle, Sevix contra Sergones (semilla 4) | jugador 1 | 51,0 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 1 | 40,8 | 26 / 26 | 24 / 23 | 31 / 0 |
| Valle, Sevix contra Sergones (semilla 6) | jugador 1 | 50,7 | 26 / 26 | 24 / 12 | 35 / 0 |
| Valle, Sergones contra Sevix (semilla 7) | jugador 2 | 51,9 | 26 / 26 | 15 / 24 | 0 / 34 |
| Valle, Sevix contra Sergones (semilla 8) | jugador 2 | 38,5 | 26 / 26 | 20 / 24 | 0 / 35 |
| Valle, Sergones contra Sevix (semilla 9) | jugador 1 | 42,9 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle, Sevix contra Sergones (semilla 10) | jugador 1 | 46,7 | 26 / 26 | 23 / 17 | 0 / 0 |
| Valle, Sergones contra Sevix (semilla 11) | jugador 2 | 54,6 | 26 / 26 | 23 / 24 | 0 / 34 |
| Valle, Sevix contra Sergones (semilla 12) | jugador 2 | 46,3 | 26 / 26 | 22 / 24 | 0 / 34 |
| Valle, Sergones contra Sevix (semilla 13) | jugador 1 | 38,6 | 26 / 26 | 24 / 17 | 35 / 0 |
| Valle, Sevix contra Sergones (semilla 14) | nadie | 60,0 | 26 / 26 | 24 / 24 | 22 / 34 |
| Valle, Sergones contra Sevix (semilla 15) | jugador 1 | 40,4 | 26 / 26 | 24 / 19 | 34 / 0 |
| Valle, Sevix contra Sergones (semilla 16) | jugador 2 | 42,6 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle, Sergones contra Sevix (semilla 17) | jugador 2 | 46,7 | 26 / 26 | 16 / 24 | 0 / 34 |
| Valle, Sevix contra Sergones (semilla 18) | jugador 1 | 47,6 | 26 / 26 | 24 / 16 | 35 / 0 |
| Valle, Sergones contra Sevix (semilla 19) | jugador 2 | 54,4 | 26 / 26 | 18 / 24 | 0 / 34 |
| Valle, Sevix contra Sergones (semilla 20) | jugador 1 | 46,5 | 26 / 26 | 24 / 21 | 0 / 0 |
| Valle, Sergones contra Sevix (semilla 21) | jugador 1 | 49,0 | 26 / 26 | 24 / 18 | 35 / 0 |
| Valle, Sevix contra Sergones (semilla 22) | jugador 1 | 54,9 | 26 / 26 | 24 / 19 | 34 / 0 |
| Valle, Sergones contra Sevix (semilla 23) | jugador 1 | 57,3 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle, Sevix contra Sergones (semilla 24) | jugador 2 | 45,2 | 26 / 26 | 24 / 24 | 0 / 35 |
| Valle, Lohloboh contra Querberos (semilla 1) | jugador 1 | 26,4 | 26 / 21 | 21 / 9 | 31 / 0 |
| Valle, Querberos contra Lohloboh (semilla 2) | jugador 2 | 41,6 | 26 / 26 | 23 / 22 | 0 / 12 |
| Valle, Lohloboh contra Querberos (semilla 3) | jugador 1 | 32,0 | 26 / 21 | 24 / 9 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 4) | jugador 2 | 39,2 | 26 / 26 | 14 / 24 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 5) | jugador 1 | 44,3 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 6) | jugador 1 | 45,7 | 26 / 26 | 24 / 20 | 37 / 0 |
| Valle, Lohloboh contra Querberos (semilla 7) | jugador 1 | 37,3 | 26 / 22 | 24 / 9 | 32 / 0 |
| Valle, Querberos contra Lohloboh (semilla 8) | jugador 1 | 40,2 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | nadie | 60,0 | 26 / 26 | 24 / 24 | 1 / 35 |
| Valle, Querberos contra Lohloboh (semilla 10) | jugador 2 | 38,4 | 26 / 26 | 10 / 24 | 0 / 32 |
| Valle, Lohloboh contra Querberos (semilla 11) | jugador 1 | 38,1 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 12) | jugador 1 | 46,6 | 26 / 26 | 24 / 15 | 34 / 0 |
| Valle, Lohloboh contra Querberos (semilla 13) | jugador 1 | 34,6 | 26 / 21 | 24 / 9 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 14) | jugador 1 | 45,4 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Lohloboh contra Querberos (semilla 15) | jugador 1 | 27,6 | 26 / 20 | 18 / 9 | 31 / 0 |
| Valle, Querberos contra Lohloboh (semilla 16) | jugador 2 | 38,3 | 26 / 26 | 11 / 24 | 0 / 35 |
| Valle, Lohloboh contra Querberos (semilla 17) | jugador 1 | 29,4 | 26 / 21 | 24 / 9 | 31 / 0 |
| Valle, Querberos contra Lohloboh (semilla 18) | jugador 1 | 55,0 | 26 / 26 | 24 / 22 | 31 / 0 |
| Valle, Lohloboh contra Querberos (semilla 19) | jugador 1 | 27,8 | 26 / 20 | 24 / 9 | 32 / 0 |
| Valle, Querberos contra Lohloboh (semilla 20) | jugador 2 | 36,7 | 26 / 26 | 12 / 24 | 0 / 33 |
| Valle, Lohloboh contra Querberos (semilla 21) | jugador 1 | 29,5 | 26 / 20 | 24 / 9 | 31 / 0 |
| Valle, Querberos contra Lohloboh (semilla 22) | jugador 1 | 55,7 | 26 / 26 | 24 / 16 | 34 / 0 |
| Valle, Lohloboh contra Querberos (semilla 23) | jugador 2 | 45,9 | 26 / 26 | 22 / 24 | 0 / 35 |
| Valle, Querberos contra Lohloboh (semilla 24) | jugador 2 | 47,7 | 26 / 26 | 17 / 24 | 0 / 35 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 2 | 44,0 | 26 / 26 | 19 / 24 | 0 / 36 |
| Valle, Sevix contra Lohloboh (semilla 2) | jugador 1 | 54,2 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle, Lohloboh contra Sevix (semilla 3) | jugador 2 | 50,0 | 26 / 26 | 15 / 24 | 0 / 34 |
| Valle, Sevix contra Lohloboh (semilla 4) | jugador 1 | 43,3 | 26 / 26 | 24 / 13 | 33 / 0 |
| Valle, Lohloboh contra Sevix (semilla 5) | jugador 2 | 55,1 | 26 / 26 | 12 / 24 | 0 / 35 |
| Valle, Sevix contra Lohloboh (semilla 6) | jugador 1 | 42,1 | 26 / 26 | 24 / 10 | 35 / 0 |
| Valle, Lohloboh contra Sevix (semilla 7) | jugador 1 | 38,5 | 26 / 26 | 24 / 11 | 35 / 0 |
| Valle, Sevix contra Lohloboh (semilla 8) | jugador 2 | 49,2 | 26 / 26 | 19 / 24 | 0 / 33 |
| Valle, Lohloboh contra Sevix (semilla 9) | jugador 1 | 36,6 | 26 / 26 | 24 / 20 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 10) | jugador 2 | 40,9 | 26 / 26 | 19 / 24 | 0 / 34 |
| Valle, Lohloboh contra Sevix (semilla 11) | jugador 2 | 48,2 | 26 / 26 | 19 / 25 | 0 / 35 |
| Valle, Sevix contra Lohloboh (semilla 12) | jugador 1 | 42,0 | 26 / 26 | 25 / 9 | 33 / 0 |
| Valle, Lohloboh contra Sevix (semilla 13) | jugador 1 | 50,8 | 26 / 26 | 24 / 24 | 35 / 0 |
| Valle, Sevix contra Lohloboh (semilla 14) | jugador 2 | 41,5 | 26 / 26 | 12 / 24 | 0 / 35 |
| Valle, Lohloboh contra Sevix (semilla 15) | jugador 1 | 37,8 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Sevix contra Lohloboh (semilla 16) | jugador 1 | 50,3 | 26 / 26 | 24 / 17 | 35 / 0 |
| Valle, Lohloboh contra Sevix (semilla 17) | jugador 2 | 44,8 | 26 / 26 | 14 / 24 | 0 / 33 |
| Valle, Sevix contra Lohloboh (semilla 18) | jugador 1 | 52,7 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Lohloboh contra Sevix (semilla 19) | jugador 1 | 39,0 | 26 / 26 | 24 / 11 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 20) | jugador 2 | 45,3 | 26 / 26 | 18 / 24 | 0 / 34 |
| Valle, Lohloboh contra Sevix (semilla 21) | jugador 1 | 50,1 | 26 / 26 | 24 / 11 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 22) | jugador 1 | 40,5 | 26 / 26 | 24 / 11 | 33 / 0 |
| Valle, Lohloboh contra Sevix (semilla 23) | jugador 2 | 48,6 | 26 / 26 | 15 / 24 | 0 / 35 |
| Valle, Sevix contra Lohloboh (semilla 24) | jugador 2 | 49,5 | 26 / 26 | 20 / 24 | 0 / 34 |
| Valle, Querberos contra Sevix (semilla 1) | jugador 1 | 43,4 | 26 / 26 | 24 / 24 | 35 / 0 |
| Valle, Sevix contra Querberos (semilla 2) | jugador 1 | 43,2 | 26 / 22 | 24 / 9 | 32 / 0 |
| Valle, Querberos contra Sevix (semilla 3) | jugador 1 | 47,9 | 26 / 26 | 24 / 15 | 36 / 0 |
| Valle, Sevix contra Querberos (semilla 4) | jugador 1 | 42,1 | 26 / 26 | 24 / 13 | 32 / 0 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 2 | 46,3 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle, Sevix contra Querberos (semilla 6) | jugador 1 | 38,2 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Querberos contra Sevix (semilla 7) | jugador 1 | 47,7 | 26 / 26 | 24 / 20 | 35 / 0 |
| Valle, Sevix contra Querberos (semilla 8) | jugador 1 | 43,8 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 37,2 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle, Sevix contra Querberos (semilla 10) | jugador 2 | 44,0 | 26 / 26 | 19 / 24 | 0 / 34 |
| Valle, Querberos contra Sevix (semilla 11) | jugador 2 | 48,8 | 26 / 26 | 23 / 24 | 0 / 35 |
| Valle, Sevix contra Querberos (semilla 12) | jugador 1 | 37,1 | 26 / 21 | 24 / 9 | 33 / 0 |
| Valle, Querberos contra Sevix (semilla 13) | jugador 2 | 45,3 | 26 / 26 | 17 / 24 | 0 / 36 |
| Valle, Sevix contra Querberos (semilla 14) | jugador 2 | 40,7 | 26 / 26 | 20 / 24 | 0 / 36 |
| Valle, Querberos contra Sevix (semilla 15) | jugador 1 | 57,3 | 26 / 26 | 24 / 21 | 34 / 0 |
| Valle, Sevix contra Querberos (semilla 16) | jugador 1 | 47,8 | 26 / 26 | 24 / 9 | 32 / 0 |
| Valle, Querberos contra Sevix (semilla 17) | jugador 1 | 41,8 | 26 / 26 | 23 / 20 | 32 / 0 |
| Valle, Sevix contra Querberos (semilla 18) | jugador 1 | 44,8 | 26 / 26 | 24 / 9 | 35 / 0 |
| Valle, Querberos contra Sevix (semilla 19) | jugador 2 | 47,6 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Sevix contra Querberos (semilla 20) | jugador 1 | 46,9 | 26 / 26 | 24 / 19 | 34 / 0 |
| Valle, Querberos contra Sevix (semilla 21) | jugador 1 | 42,1 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle, Sevix contra Querberos (semilla 22) | jugador 1 | 51,3 | 26 / 26 | 24 / 12 | 36 / 0 |
| Valle, Querberos contra Sevix (semilla 23) | jugador 2 | 48,2 | 26 / 26 | 15 / 24 | 0 / 35 |
| Valle, Sevix contra Querberos (semilla 24) | jugador 2 | 50,5 | 26 / 26 | 15 / 24 | 0 / 35 |
