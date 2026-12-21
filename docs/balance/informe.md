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
| Razas en Valle (normal contra normal) | 144 | 83 | 58 | 3 | 44,2 |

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
| Lohloboh | Querberos | 24 | 12 | 12 |
| Lohloboh | Sergones | 24 | 13 | 10 |
| Lohloboh | Sevix | 24 | 11 | 13 |
| Querberos | Lohloboh | 24 | 12 | 12 |
| Querberos | Sergones | 24 | 12 | 12 |
| Querberos | Sevix | 24 | 14 | 9 |
| Sergones | Lohloboh | 24 | 10 | 13 |
| Sergones | Querberos | 24 | 12 | 12 |
| Sergones | Sevix | 24 | 13 | 10 |
| Sevix | Lohloboh | 24 | 13 | 11 |
| Sevix | Querberos | 24 | 9 | 14 |
| Sevix | Sergones | 24 | 10 | 13 |

## Cada raza

Lo que hace cada raza en las partidas entre razas distintas, de media por partida. Sirve para buscar por qué una gana o pierde.

| Raza | Partidas | Victorias | Nueva Era (min) | Etapa Serrana (min) | Tecnologías | Aldeanos máx. | Militares máx. | Oro sin gastar | Madera sin gastar | Comida sin gastar |
|---|---|---|---|---|---|---|---|---|---|---|
| Lohloboh | 72 | 36 | 6,9 (72) | 16,2 (72) | 18,2 | 26,0 | 19,9 | 168,0 | 164,5 | 180,1 |
| Querberos | 72 | 38 | 6,9 (72) | 16,2 (72) | 16,3 | 25,6 | 19,6 | 220,2 | 146,5 | 172,1 |
| Sergones | 72 | 35 | 6,8 (72) | 15,9 (72) | 19,3 | 26,0 | 20,8 | 177,1 | 151,8 | 156,3 |
| Sevix | 72 | 32 | 6,9 (72) | 16,2 (72) | 18,3 | 26,0 | 20,8 | 179,6 | 202,4 | 229,0 |

Bajas: lo que pierde cada raza y lo que le hace perder al rival (incluidas las tropas del principio).

| Raza | Militares perdidos | Militares que mata | Mata por cada uno perdido | Aldeanos perdidos | Aldeanos que mata | Edificios perdidos | Edificios que derriba |
|---|---|---|---|---|---|---|---|
| Lohloboh | 38,1 | 34,0 | 0,9 | 32,3 | 36,7 | 20,0 | 20,2 |
| Querberos | 33,3 | 40,9 | 1,2 | 36,0 | 34,8 | 19,0 | 22,3 |
| Sergones | 40,8 | 40,3 | 1,0 | 43,9 | 36,5 | 22,2 | 22,1 |
| Sevix | 44,0 | 41,0 | 0,9 | 38,2 | 42,4 | 23,5 | 20,2 |

Unidades de cada raza: entrenadas y perdidas por partida.

| Raza | Unidad | Entrenadas | Perdidas |
|---|---|---|---|
| Lohloboh | Aldeano | 42,4 | 32,3 |
| Lohloboh | Colmillo Alto | 18,0 | 12,7 |
| Lohloboh | Colmillar | 11,2 | 8,3 |
| Lohloboh | Can | 5,9 | 4,9 |
| Lohloboh | Jinete de Caos | 4,0 | 2,9 |
| Lohloboh | Titoh | 3,4 | 3,0 |
| Lohloboh | Üngüentista | 2,2 | 1,3 |
| Lohloboh | Cerberin | 1,6 | 1,0 |
| Lohloboh | Ariete | 0,7 | 0,3 |
| Lohloboh | RolCa | 0,1 | 0,0 |
| Lohloboh | Catapulta | 0,1 | 0,0 |
| Lohloboh | Elma | 0,0 | 0,0 |
| Lohloboh | Ledal | 0,0 | 0,0 |
| Lohloboh | Soldado | 0,0 | 4,9 |
| Querberos | Aldeano | 47,0 | 36,0 |
| Querberos | BlodPum | 14,2 | 9,4 |
| Querberos | Sangriento | 9,4 | 6,9 |
| Querberos | Acólito Despertado | 7,2 | 5,4 |
| Querberos | PortaPlagas | 4,3 | 3,1 |
| Querberos | VINAGRE | 2,9 | 2,4 |
| Querberos | Matasanos | 2,6 | 1,6 |
| Querberos | Sevillista | 1,8 | 0,9 |
| Querberos | Ariete | 0,8 | 0,3 |
| Querberos | Catapulta | 0,2 | 0,0 |
| Querberos | LaYahYah | 0,2 | 0,1 |
| Querberos | Optimus Teeth | 0,0 | 0,0 |
| Querberos | Soldado | 0,0 | 5,0 |
| Sergones | Aldeano | 53,3 | 43,9 |
| Sergones | Lancero | 18,8 | 13,8 |
| Sergones | Pistolero | 10,4 | 8,0 |
| Sergones | Soldado | 6,0 | 10,1 |
| Sergones | Jinete | 4,9 | 3,9 |
| Sergones | Durotan | 3,2 | 2,8 |
| Sergones | Milo | 3,2 | 0,0 |
| Sergones | Sanitas | 2,4 | 1,6 |
| Sergones | Quejo | 1,9 | 1,3 |
| Sergones | Ariete | 1,2 | 0,7 |
| Sergones | Catapulta | 0,3 | 0,1 |
| Sergones | Carterista | 0,2 | 0,1 |
| Sergones | Gominolo | 0,1 | 0,0 |
| Sevix | Aldeano | 46,5 | 38,2 |
| Sevix | Punta Asteroidal | 18,9 | 14,5 |
| Sevix | Orbital | 13,2 | 10,4 |
| Sevix | SixSeven | 6,6 | 5,8 |
| Sevix | OCNO | 4,7 | 3,7 |
| Sevix | Yeti | 3,5 | 3,0 |
| Sevix | Nebuloso | 2,5 | 1,6 |
| Sevix | Antropomorfo | 1,7 | 1,2 |
| Sevix | Ariete | 0,8 | 0,4 |
| Sevix | Catapulta | 0,2 | 0,0 |
| Sevix | Perla | 0,2 | 0,1 |
| Sevix | TheHitano | 0,1 | 0,0 |
| Sevix | Soldado | 0,0 | 5,0 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 16085 | 12751 | 0,8 |
| Lancero | 2674 | 1982 | 0,7 |
| Pistolero | 1398 | 1054 | 0,8 |
| Punta Asteroidal | 1360 | 1043 | 0,8 |
| Colmillo Alto | 1295 | 916 | 0,7 |
| BlodPum | 1025 | 675 | 0,7 |
| Orbital | 951 | 747 | 0,8 |
| Soldado | 919 | 2487 | 2,7 |
| Colmillar | 806 | 595 | 0,7 |
| Sangriento | 678 | 495 | 0,7 |
| Jinete | 551 | 441 | 0,8 |
| Acólito Despertado | 515 | 390 | 0,8 |
| SixSeven | 474 | 414 | 0,9 |
| Can | 422 | 354 | 0,8 |
| Durotan | 376 | 320 | 0,9 |
| Milo | 376 | 0 | 0,0 |
| OCNO | 336 | 264 | 0,8 |
| PortaPlagas | 313 | 223 | 0,7 |
| Ariete | 294 | 139 | 0,5 |
| Jinete de Caos | 289 | 211 | 0,7 |
| Sanitas | 266 | 172 | 0,6 |
| Yeti | 250 | 217 | 0,9 |
| Titoh | 247 | 214 | 0,9 |
| Quejo | 220 | 137 | 0,6 |
| VINAGRE | 208 | 170 | 0,8 |
| Matasanos | 189 | 113 | 0,6 |
| Nebuloso | 181 | 117 | 0,6 |
| Üngüentista | 156 | 94 | 0,6 |
| Sevillista | 126 | 62 | 0,5 |
| Antropomorfo | 122 | 84 | 0,7 |
| Cerberin | 113 | 74 | 0,7 |
| Catapulta | 71 | 14 | 0,2 |
| Carterista | 37 | 24 | 0,6 |
| LaYahYah | 16 | 4 | 0,3 |
| Perla | 16 | 8 | 0,5 |
| Gominolo | 11 | 6 | 0,5 |
| RolCa | 9 | 2 | 0,2 |
| TheHitano | 4 | 1 | 0,3 |
| Elma | 2 | 0 | 0,0 |
| Optimus Teeth | 2 | 0 | 0,0 |
| Trofollo | 1 | 0 | 0,0 |
| Ledal | 1 | 0 | 0,0 |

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
| normal | 187,5 | 166,2 | 181,4 |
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
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 43,5 | 26 / 26 | 24 / 19 | 13 / 0 |
| Valle, Querberos contra Sergones (semilla 2) | jugador 2 | 44,1 | 26 / 26 | 24 / 24 | 0 / 31 |
| Valle, Sergones contra Querberos (semilla 3) | jugador 2 | 41,8 | 26 / 26 | 22 / 24 | 0 / 35 |
| Valle, Querberos contra Sergones (semilla 4) | jugador 2 | 46,0 | 26 / 26 | 22 / 24 | 0 / 35 |
| Valle, Sergones contra Querberos (semilla 5) | jugador 2 | 41,0 | 26 / 26 | 19 / 24 | 0 / 35 |
| Valle, Querberos contra Sergones (semilla 6) | jugador 1 | 46,4 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle, Sergones contra Querberos (semilla 7) | jugador 1 | 43,0 | 26 / 26 | 24 / 18 | 4 / 0 |
| Valle, Querberos contra Sergones (semilla 8) | jugador 1 | 45,4 | 26 / 26 | 24 / 22 | 35 / 0 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 2 | 51,6 | 26 / 26 | 24 / 24 | 0 / 32 |
| Valle, Querberos contra Sergones (semilla 10) | jugador 2 | 53,7 | 26 / 26 | 24 / 24 | 0 / 33 |
| Valle, Sergones contra Querberos (semilla 11) | jugador 1 | 35,6 | 26 / 26 | 24 / 9 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 12) | jugador 2 | 41,6 | 26 / 26 | 22 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 13) | jugador 1 | 38,3 | 26 / 24 | 24 / 9 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 14) | jugador 1 | 44,2 | 26 / 26 | 24 / 24 | 33 / 0 |
| Valle, Sergones contra Querberos (semilla 15) | jugador 1 | 41,2 | 26 / 26 | 24 / 15 | 34 / 0 |
| Valle, Querberos contra Sergones (semilla 16) | jugador 1 | 49,2 | 26 / 26 | 24 / 23 | 35 / 0 |
| Valle, Sergones contra Querberos (semilla 17) | jugador 1 | 35,9 | 26 / 26 | 24 / 9 | 32 / 0 |
| Valle, Querberos contra Sergones (semilla 18) | jugador 1 | 45,0 | 26 / 26 | 24 / 20 | 31 / 0 |
| Valle, Sergones contra Querberos (semilla 19) | jugador 2 | 41,5 | 26 / 26 | 19 / 24 | 0 / 34 |
| Valle, Querberos contra Sergones (semilla 20) | jugador 2 | 39,1 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle, Sergones contra Querberos (semilla 21) | jugador 2 | 45,2 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Querberos contra Sergones (semilla 22) | jugador 1 | 47,2 | 26 / 26 | 24 / 23 | 33 / 0 |
| Valle, Sergones contra Querberos (semilla 23) | jugador 1 | 39,6 | 26 / 26 | 24 / 13 | 32 / 0 |
| Valle, Querberos contra Sergones (semilla 24) | jugador 1 | 47,7 | 26 / 26 | 24 / 23 | 35 / 0 |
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
| Valle, Lohloboh contra Querberos (semilla 1) | jugador 1 | 26,2 | 26 / 21 | 17 / 9 | 31 / 0 |
| Valle, Querberos contra Lohloboh (semilla 2) | jugador 1 | 37,3 | 26 / 26 | 24 / 12 | 36 / 0 |
| Valle, Lohloboh contra Querberos (semilla 3) | jugador 2 | 41,0 | 26 / 26 | 20 / 24 | 0 / 34 |
| Valle, Querberos contra Lohloboh (semilla 4) | jugador 2 | 49,5 | 26 / 26 | 15 / 24 | 0 / 36 |
| Valle, Lohloboh contra Querberos (semilla 5) | jugador 2 | 45,5 | 26 / 26 | 20 / 24 | 0 / 36 |
| Valle, Querberos contra Lohloboh (semilla 6) | jugador 2 | 43,8 | 26 / 26 | 21 / 25 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 7) | jugador 1 | 40,0 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 8) | jugador 1 | 39,6 | 26 / 26 | 24 / 11 | 35 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 2 | 43,6 | 26 / 26 | 23 / 24 | 0 / 35 |
| Valle, Querberos contra Lohloboh (semilla 10) | jugador 2 | 38,4 | 26 / 26 | 10 / 24 | 0 / 32 |
| Valle, Lohloboh contra Querberos (semilla 11) | jugador 1 | 30,0 | 26 / 20 | 24 / 9 | 33 / 0 |
| Valle, Querberos contra Lohloboh (semilla 12) | jugador 1 | 38,1 | 26 / 26 | 24 / 9 | 35 / 0 |
| Valle, Lohloboh contra Querberos (semilla 13) | jugador 1 | 43,9 | 26 / 26 | 24 / 19 | 35 / 0 |
| Valle, Querberos contra Lohloboh (semilla 14) | jugador 1 | 42,8 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Lohloboh contra Querberos (semilla 15) | jugador 1 | 30,3 | 26 / 20 | 24 / 9 | 31 / 0 |
| Valle, Querberos contra Lohloboh (semilla 16) | jugador 1 | 49,1 | 26 / 26 | 24 / 18 | 35 / 0 |
| Valle, Lohloboh contra Querberos (semilla 17) | jugador 1 | 38,5 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 18) | jugador 1 | 40,6 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle, Lohloboh contra Querberos (semilla 19) | jugador 1 | 29,8 | 26 / 20 | 24 / 9 | 32 / 0 |
| Valle, Querberos contra Lohloboh (semilla 20) | jugador 2 | 37,8 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle, Lohloboh contra Querberos (semilla 21) | jugador 1 | 32,9 | 26 / 20 | 24 / 9 | 33 / 0 |
| Valle, Querberos contra Lohloboh (semilla 22) | jugador 1 | 44,4 | 26 / 26 | 24 / 23 | 33 / 0 |
| Valle, Lohloboh contra Querberos (semilla 23) | jugador 2 | 39,4 | 26 / 26 | 10 / 24 | 0 / 36 |
| Valle, Querberos contra Lohloboh (semilla 24) | jugador 1 | 45,9 | 26 / 26 | 24 / 17 | 34 / 0 |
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
| Valle, Querberos contra Sevix (semilla 1) | jugador 2 | 49,5 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle, Sevix contra Querberos (semilla 2) | jugador 1 | 45,0 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Querberos contra Sevix (semilla 3) | jugador 1 | 43,7 | 26 / 26 | 24 / 17 | 36 / 0 |
| Valle, Sevix contra Querberos (semilla 4) | jugador 2 | 41,6 | 26 / 26 | 17 / 24 | 0 / 34 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 2 | 38,4 | 26 / 26 | 22 / 24 | 0 / 35 |
| Valle, Sevix contra Querberos (semilla 6) | jugador 1 | 52,3 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle, Querberos contra Sevix (semilla 7) | jugador 2 | 44,0 | 26 / 26 | 12 / 25 | 0 / 34 |
| Valle, Sevix contra Querberos (semilla 8) | jugador 2 | 43,1 | 26 / 26 | 22 / 24 | 0 / 36 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 37,8 | 26 / 26 | 24 / 11 | 36 / 0 |
| Valle, Sevix contra Querberos (semilla 10) | jugador 2 | 38,2 | 26 / 26 | 14 / 24 | 0 / 35 |
| Valle, Querberos contra Sevix (semilla 11) | jugador 1 | 48,7 | 26 / 26 | 24 / 21 | 34 / 0 |
| Valle, Sevix contra Querberos (semilla 12) | jugador 2 | 43,4 | 26 / 26 | 22 / 24 | 0 / 35 |
| Valle, Querberos contra Sevix (semilla 13) | jugador 1 | 39,1 | 26 / 26 | 24 / 15 | 35 / 0 |
| Valle, Sevix contra Querberos (semilla 14) | jugador 2 | 44,5 | 26 / 26 | 12 / 24 | 0 / 36 |
| Valle, Querberos contra Sevix (semilla 15) | jugador 2 | 43,4 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, Sevix contra Querberos (semilla 16) | nadie | 60,0 | 26 / 26 | 24 / 23 | 33 / 27 |
| Valle, Querberos contra Sevix (semilla 17) | jugador 1 | 51,6 | 26 / 26 | 24 / 24 | 35 / 0 |
| Valle, Sevix contra Querberos (semilla 18) | jugador 1 | 40,5 | 26 / 26 | 24 / 17 | 35 / 0 |
| Valle, Querberos contra Sevix (semilla 19) | jugador 1 | 47,6 | 26 / 26 | 24 / 18 | 33 / 0 |
| Valle, Sevix contra Querberos (semilla 20) | jugador 2 | 40,7 | 26 / 26 | 17 / 24 | 0 / 35 |
| Valle, Querberos contra Sevix (semilla 21) | jugador 1 | 47,4 | 26 / 26 | 24 / 11 | 36 / 0 |
| Valle, Sevix contra Querberos (semilla 22) | jugador 1 | 50,6 | 26 / 26 | 24 / 20 | 34 / 0 |
| Valle, Querberos contra Sevix (semilla 23) | jugador 2 | 50,1 | 26 / 26 | 13 / 24 | 0 / 36 |
| Valle, Sevix contra Querberos (semilla 24) | jugador 2 | 47,5 | 26 / 26 | 20 / 24 | 0 / 34 |
