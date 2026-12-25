# Informe de equilibrio (IA contra IA)

Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.

## Resumen

| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |
|---|---|---|---|---|---|
| Espejo normal en Valle | 6 | 0 | 5 | 1 | 48,5 |
| Espejo normal en mapas aleatorios | 6 | 2 | 4 | 0 | 45,3 |
| Difícil contra normal | 6 | 2 | 3 | 1 | 43,5 |
| Normal contra fácil | 6 | 3 | 3 | 0 | 38,2 |
| Difícil contra fácil | 3 | 2 | 1 | 0 | 38,6 |
| Razas en Valle (normal contra normal) | 144 | 73 | 69 | 2 | 44,4 |

## Por dificultad

Victorias de cada dificultad contra cada otra (las partidas sin ganador no cuentan).

| Dificultad | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| difícil | fácil | 3 | 3 | 0 |
| difícil | normal | 6 | 5 | 0 |
| fácil | difícil | 3 | 0 | 3 |
| fácil | normal | 6 | 0 | 6 |
| normal | difícil | 6 | 0 | 5 |
| normal | fácil | 6 | 6 | 0 |

## Por raza

Victorias de cada raza contra cada otra, en las partidas entre razas distintas (las partidas sin ganador no cuentan).

| Raza | Contra | Partidas | Victorias | Derrotas |
|---|---|---|---|---|
| Lohloboh | Querberos | 24 | 13 | 11 |
| Lohloboh | Sergones | 24 | 12 | 10 |
| Lohloboh | Sevix | 24 | 11 | 13 |
| Querberos | Lohloboh | 24 | 11 | 13 |
| Querberos | Sergones | 24 | 10 | 14 |
| Querberos | Sevix | 24 | 14 | 10 |
| Sergones | Lohloboh | 24 | 10 | 12 |
| Sergones | Querberos | 24 | 14 | 10 |
| Sergones | Sevix | 24 | 10 | 14 |
| Sevix | Lohloboh | 24 | 13 | 11 |
| Sevix | Querberos | 24 | 10 | 14 |
| Sevix | Sergones | 24 | 14 | 10 |

## Cada raza

Lo que hace cada raza en las partidas entre razas distintas, de media por partida. Sirve para buscar por qué una gana o pierde.

| Raza | Partidas | Victorias | Nueva Era (min) | Etapa Serrana (min) | Tecnologías | Aldeanos máx. | Militares máx. | Oro sin gastar | Madera sin gastar | Comida sin gastar |
|---|---|---|---|---|---|---|---|---|---|---|
| Lohloboh | 72 | 36 | 6,9 (72) | 16,6 (72) | 17,8 | 26,0 | 19,9 | 174,7 | 158,9 | 168,8 |
| Querberos | 72 | 35 | 6,9 (72) | 16,6 (72) | 17,0 | 25,9 | 19,2 | 224,7 | 146,2 | 168,1 |
| Sergones | 72 | 34 | 6,8 (72) | 16,0 (72) | 18,7 | 26,0 | 19,8 | 198,3 | 149,2 | 155,1 |
| Sevix | 72 | 37 | 6,9 (72) | 16,6 (72) | 17,9 | 25,9 | 20,3 | 181,5 | 222,5 | 250,3 |

Bajas: lo que pierde cada raza y lo que le hace perder al rival (incluidas las tropas del principio).

| Raza | Militares perdidos | Militares que mata | Mata por cada uno perdido | Aldeanos perdidos | Aldeanos que mata | Edificios perdidos | Edificios que derriba |
|---|---|---|---|---|---|---|---|
| Lohloboh | 38,0 | 33,4 | 0,9 | 35,3 | 38,8 | 20,3 | 21,5 |
| Querberos | 37,5 | 39,0 | 1,0 | 38,7 | 38,1 | 21,9 | 20,4 |
| Sergones | 35,7 | 35,0 | 1,0 | 45,0 | 33,6 | 22,8 | 20,7 |
| Sevix | 35,1 | 38,8 | 1,1 | 36,1 | 44,7 | 20,1 | 22,5 |

Unidades de cada raza: entrenadas y perdidas por partida.

| Raza | Unidad | Entrenadas | Perdidas |
|---|---|---|---|
| Lohloboh | Aldeano | 44,8 | 35,3 |
| Lohloboh | Colmillo Alto | 16,0 | 10,7 |
| Lohloboh | Colmillar | 11,0 | 8,6 |
| Lohloboh | Can | 4,7 | 4,0 |
| Lohloboh | Aullador | 3,8 | 2,8 |
| Lohloboh | Titoh | 3,7 | 3,2 |
| Lohloboh | Jinete de Caos | 3,5 | 2,7 |
| Lohloboh | Üngüentista | 2,2 | 1,3 |
| Lohloboh | Cerberin | 1,3 | 0,7 |
| Lohloboh | Ariete | 0,7 | 0,3 |
| Lohloboh | Catapulta | 0,2 | 0,0 |
| Lohloboh | RolCa | 0,2 | 0,1 |
| Lohloboh | Ledal | 0,0 | 0,0 |
| Lohloboh | Elma | 0,0 | 0,0 |
| Lohloboh | Soldado | 0,0 | 5,0 |
| Querberos | Aldeano | 48,0 | 38,7 |
| Querberos | BlodPum | 16,3 | 12,4 |
| Querberos | Sangriento | 6,0 | 4,4 |
| Querberos | Flagelante | 6,0 | 4,4 |
| Querberos | Acólito Despertado | 5,4 | 4,2 |
| Querberos | PortaPlagas | 4,3 | 3,0 |
| Querberos | VINAGRE | 3,2 | 2,7 |
| Querberos | Matasanos | 2,6 | 1,7 |
| Querberos | Sevillista | 1,5 | 0,7 |
| Querberos | Ariete | 1,0 | 0,5 |
| Querberos | Catapulta | 0,3 | 0,1 |
| Querberos | LaYahYah | 0,2 | 0,1 |
| Querberos | Optimus Teeth | 0,1 | 0,0 |
| Querberos | Silvidos del Campanario | 0,0 | 0,0 |
| Querberos | Soldado | 0,0 | 5,0 |
| Sergones | Aldeano | 53,1 | 45,0 |
| Sergones | Pistolero | 10,0 | 7,5 |
| Sergones | Lancero | 9,5 | 7,2 |
| Sergones | Escudero | 7,0 | 4,4 |
| Sergones | Jinete | 4,9 | 3,9 |
| Sergones | Soldado | 4,0 | 8,5 |
| Sergones | Durotan | 3,1 | 2,7 |
| Sergones | Milo | 3,1 | 0,0 |
| Sergones | Sanitas | 2,3 | 1,4 |
| Sergones | Quejo | 1,5 | 0,9 |
| Sergones | Ariete | 0,9 | 0,6 |
| Sergones | Catapulta | 0,2 | 0,1 |
| Sergones | Carterista | 0,1 | 0,0 |
| Sergones | Gominolo | 0,1 | 0,0 |
| Sergones | Trofollo | 0,0 | 0,0 |
| Sevix | Aldeano | 46,0 | 36,1 |
| Sevix | Punta Asteroidal | 16,5 | 11,5 |
| Sevix | Orbital | 11,6 | 8,0 |
| Sevix | SixSeven | 4,9 | 4,2 |
| Sevix | OCNO | 3,8 | 2,8 |
| Sevix | Dron de escudo | 3,8 | 2,8 |
| Sevix | Yeti | 2,9 | 2,4 |
| Sevix | Nebuloso | 2,5 | 1,5 |
| Sevix | Antropomorfo | 1,3 | 0,7 |
| Sevix | Ariete | 0,8 | 0,4 |
| Sevix | Catapulta | 0,2 | 0,0 |
| Sevix | Perla | 0,2 | 0,0 |
| Sevix | TheHitano | 0,1 | 0,0 |
| Sevix | Habitación | 0,0 | 0,0 |
| Sevix | Soldado | 0,0 | 5,0 |

## Unidades

Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.

| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |
|---|---|---|---|
| Aldeano | 16172 | 12930 | 0,8 |
| Lancero | 1450 | 1006 | 0,7 |
| Pistolero | 1359 | 1011 | 0,7 |
| Punta Asteroidal | 1186 | 825 | 0,7 |
| BlodPum | 1170 | 895 | 0,8 |
| Colmillo Alto | 1155 | 767 | 0,7 |
| Escudero | 917 | 515 | 0,6 |
| Orbital | 832 | 578 | 0,7 |
| Colmillar | 790 | 616 | 0,8 |
| Soldado | 641 | 2272 | 3,5 |
| Jinete | 566 | 434 | 0,8 |
| Sangriento | 433 | 318 | 0,7 |
| Flagelante | 429 | 320 | 0,7 |
| Acólito Despertado | 387 | 303 | 0,8 |
| SixSeven | 356 | 305 | 0,9 |
| Durotan | 354 | 297 | 0,8 |
| Milo | 354 | 0 | 0,0 |
| Can | 339 | 286 | 0,8 |
| PortaPlagas | 313 | 216 | 0,7 |
| Ariete | 277 | 150 | 0,5 |
| OCNO | 277 | 205 | 0,7 |
| Aullador | 276 | 202 | 0,7 |
| Dron de escudo | 275 | 201 | 0,7 |
| Titoh | 265 | 231 | 0,9 |
| Sanitas | 260 | 152 | 0,6 |
| Jinete de Caos | 255 | 192 | 0,8 |
| VINAGRE | 227 | 192 | 0,8 |
| Yeti | 207 | 172 | 0,8 |
| Matasanos | 189 | 120 | 0,6 |
| Quejo | 185 | 107 | 0,6 |
| Nebuloso | 180 | 107 | 0,6 |
| Üngüentista | 157 | 92 | 0,6 |
| Sevillista | 109 | 53 | 0,5 |
| Antropomorfo | 97 | 50 | 0,5 |
| Cerberin | 90 | 52 | 0,6 |
| Catapulta | 70 | 13 | 0,2 |
| Carterista | 34 | 22 | 0,6 |
| LaYahYah | 16 | 4 | 0,3 |
| Perla | 13 | 3 | 0,2 |
| RolCa | 11 | 4 | 0,4 |
| Gominolo | 7 | 3 | 0,4 |
| Optimus Teeth | 6 | 1 | 0,2 |
| TheHitano | 6 | 1 | 0,2 |
| Trofollo | 4 | 1 | 0,3 |
| Habitación | 3 | 0 | 0,0 |
| Ledal | 2 | 1 | 0,5 |
| Silvidos del Campanario | 2 | 0 | 0,0 |
| Elma | 1 | 0 | 0,0 |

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
| fácil | 118,7 | 152,6 | 74,8 |
| normal | 195,6 | 169,0 | 184,9 |
| difícil | 200,3 | 159,0 | 180,3 |

## Partidas

| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |
|---|---|---|---|---|---|
| Valle, normal contra normal (semilla 1) | jugador 2 | 38,8 | 26 / 26 | 14 / 24 | 0 / 35 |
| Valle, normal contra normal (semilla 2) | nadie | 60,0 | 26 / 26 | 24 / 23 | 0 / 1 |
| Valle, normal contra normal (semilla 3) | jugador 2 | 50,0 | 26 / 26 | 24 / 24 | 0 / 30 |
| Valle, normal contra normal (semilla 4) | jugador 2 | 43,8 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle, normal contra normal (semilla 5) | jugador 2 | 48,8 | 26 / 26 | 19 / 24 | 0 / 17 |
| Valle, normal contra normal (semilla 6) | jugador 2 | 49,6 | 26 / 26 | 22 / 24 | 0 / 34 |
| Aleatorio 96 (semilla 1), normal contra normal | jugador 1 | 52,3 | 26 / 26 | 24 / 23 | 34 / 0 |
| Aleatorio 64 (semilla 2), normal contra normal | jugador 2 | 48,6 | 26 / 26 | 21 / 24 | 0 / 34 |
| Aleatorio 96 (semilla 3), normal contra normal | jugador 2 | 52,7 | 26 / 26 | 24 / 24 | 0 / 32 |
| Aleatorio 64 (semilla 4), normal contra normal | jugador 2 | 40,5 | 26 / 26 | 14 / 24 | 0 / 33 |
| Aleatorio 96 (semilla 5), normal contra normal | jugador 1 | 37,6 | 26 / 26 | 24 / 9 | 34 / 0 |
| Aleatorio 64 (semilla 6), normal contra normal | jugador 2 | 39,8 | 26 / 26 | 16 / 25 | 0 / 34 |
| Valle, dificil contra normal (semilla 1) | jugador 1 | 47,6 | 36 / 26 | 60 / 24 | 46 / 0 |
| Valle, normal contra dificil (semilla 2) | jugador 2 | 37,5 | 26 / 36 | 14 / 60 | 0 / 47 |
| Valle, dificil contra normal (semilla 3) | jugador 1 | 39,7 | 36 / 26 | 45 / 15 | 42 / 0 |
| Valle, normal contra dificil (semilla 4) | jugador 2 | 38,9 | 26 / 36 | 20 / 60 | 0 / 45 |
| Valle, dificil contra normal (semilla 5) | nadie | 60,0 | 36 / 26 | 39 / 23 | 40 / 27 |
| Valle, normal contra dificil (semilla 6) | jugador 2 | 37,5 | 26 / 36 | 14 / 60 | 0 / 44 |
| Valle, normal contra facil (semilla 1) | jugador 1 | 39,8 | 26 / 10 | 24 / 10 | 33 / 0 |
| Valle, facil contra normal (semilla 2) | jugador 2 | 37,5 | 10 / 26 | 10 / 24 | 0 / 34 |
| Valle, normal contra facil (semilla 3) | jugador 1 | 44,9 | 26 / 10 | 24 / 10 | 35 / 0 |
| Valle, facil contra normal (semilla 4) | jugador 2 | 28,2 | 10 / 26 | 10 / 24 | 0 / 31 |
| Valle, normal contra facil (semilla 5) | jugador 1 | 37,5 | 26 / 10 | 23 / 10 | 32 / 0 |
| Valle, facil contra normal (semilla 6) | jugador 2 | 41,1 | 10 / 26 | 10 / 24 | 0 / 35 |
| Valle, dificil contra facil (semilla 1) | jugador 1 | 37,4 | 36 / 10 | 49 / 10 | 43 / 0 |
| Valle, facil contra dificil (semilla 2) | jugador 2 | 35,2 | 10 / 36 | 10 / 50 | 0 / 43 |
| Valle, dificil contra facil (semilla 3) | jugador 1 | 43,2 | 36 / 10 | 60 / 10 | 44 / 0 |
| Valle, Sergones contra Lohloboh (semilla 1) | jugador 2 | 41,1 | 26 / 26 | 12 / 24 | 0 / 36 |
| Valle, Lohloboh contra Sergones (semilla 1) | jugador 1 | 56,0 | 26 / 26 | 25 / 23 | 34 / 0 |
| Valle girado (1), Sergones contra Lohloboh (semilla 2) | jugador 2 | 39,5 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle girado (1), Lohloboh contra Sergones (semilla 2) | jugador 2 | 42,4 | 26 / 26 | 21 / 21 | 0 / 6 |
| Valle girado (2), Sergones contra Lohloboh (semilla 3) | jugador 1 | 43,4 | 26 / 26 | 24 / 17 | 34 / 0 |
| Valle girado (2), Lohloboh contra Sergones (semilla 3) | jugador 1 | 38,0 | 26 / 26 | 24 / 12 | 35 / 0 |
| Valle girado (3), Sergones contra Lohloboh (semilla 4) | jugador 2 | 39,0 | 26 / 26 | 13 / 24 | 0 / 25 |
| Valle girado (3), Lohloboh contra Sergones (semilla 4) | jugador 1 | 51,1 | 26 / 26 | 23 / 21 | 12 / 0 |
| Valle, Sergones contra Lohloboh (semilla 5) | jugador 2 | 39,3 | 26 / 26 | 14 / 24 | 0 / 36 |
| Valle, Lohloboh contra Sergones (semilla 5) | jugador 2 | 44,5 | 26 / 26 | 23 / 24 | 0 / 31 |
| Valle girado (1), Sergones contra Lohloboh (semilla 6) | nadie | 60,0 | 26 / 26 | 20 / 25 | 5 / 35 |
| Valle girado (1), Lohloboh contra Sergones (semilla 6) | jugador 1 | 41,4 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle girado (2), Sergones contra Lohloboh (semilla 7) | jugador 1 | 36,2 | 26 / 26 | 25 / 12 | 35 / 0 |
| Valle girado (2), Lohloboh contra Sergones (semilla 7) | jugador 2 | 43,4 | 26 / 26 | 21 / 24 | 0 / 34 |
| Valle girado (3), Sergones contra Lohloboh (semilla 8) | jugador 1 | 49,7 | 26 / 26 | 24 / 18 | 35 / 0 |
| Valle girado (3), Lohloboh contra Sergones (semilla 8) | jugador 2 | 38,8 | 26 / 26 | 16 / 24 | 0 / 33 |
| Valle, Sergones contra Lohloboh (semilla 9) | jugador 1 | 46,7 | 26 / 26 | 24 / 21 | 35 / 0 |
| Valle, Lohloboh contra Sergones (semilla 9) | jugador 1 | 37,5 | 26 / 26 | 24 / 10 | 33 / 0 |
| Valle girado (1), Sergones contra Lohloboh (semilla 10) | jugador 2 | 40,8 | 26 / 26 | 23 / 24 | 0 / 35 |
| Valle girado (1), Lohloboh contra Sergones (semilla 10) | nadie | 60,0 | 26 / 26 | 21 / 24 | 8 / 28 |
| Valle girado (2), Sergones contra Lohloboh (semilla 11) | jugador 1 | 40,3 | 26 / 26 | 24 / 18 | 34 / 0 |
| Valle girado (2), Lohloboh contra Sergones (semilla 11) | jugador 1 | 40,0 | 26 / 26 | 24 / 10 | 33 / 0 |
| Valle girado (3), Sergones contra Lohloboh (semilla 12) | jugador 2 | 37,0 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle girado (3), Lohloboh contra Sergones (semilla 12) | jugador 2 | 42,1 | 26 / 26 | 20 / 24 | 0 / 35 |
| Valle, Sergones contra Querberos (semilla 1) | jugador 1 | 38,5 | 26 / 26 | 24 / 19 | 32 / 0 |
| Valle, Querberos contra Sergones (semilla 1) | jugador 2 | 38,9 | 26 / 26 | 21 / 25 | 0 / 34 |
| Valle girado (1), Sergones contra Querberos (semilla 2) | jugador 2 | 52,7 | 26 / 26 | 23 / 24 | 0 / 35 |
| Valle girado (1), Querberos contra Sergones (semilla 2) | jugador 2 | 39,1 | 26 / 26 | 17 / 24 | 0 / 35 |
| Valle girado (2), Sergones contra Querberos (semilla 3) | jugador 1 | 40,8 | 26 / 26 | 24 / 21 | 35 / 0 |
| Valle girado (2), Querberos contra Sergones (semilla 3) | jugador 1 | 39,2 | 26 / 26 | 24 / 21 | 36 / 0 |
| Valle girado (3), Sergones contra Querberos (semilla 4) | jugador 2 | 47,8 | 26 / 26 | 24 / 24 | 0 / 18 |
| Valle girado (3), Querberos contra Sergones (semilla 4) | jugador 2 | 42,1 | 26 / 26 | 12 / 24 | 0 / 33 |
| Valle, Sergones contra Querberos (semilla 5) | jugador 2 | 39,3 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle, Querberos contra Sergones (semilla 5) | jugador 1 | 43,7 | 26 / 26 | 24 / 23 | 34 / 0 |
| Valle girado (1), Sergones contra Querberos (semilla 6) | jugador 2 | 39,1 | 26 / 26 | 17 / 24 | 0 / 36 |
| Valle girado (1), Querberos contra Sergones (semilla 6) | jugador 2 | 40,7 | 26 / 26 | 14 / 24 | 0 / 36 |
| Valle girado (2), Sergones contra Querberos (semilla 7) | jugador 1 | 36,3 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle girado (2), Querberos contra Sergones (semilla 7) | jugador 2 | 42,5 | 26 / 26 | 20 / 24 | 0 / 19 |
| Valle girado (3), Sergones contra Querberos (semilla 8) | jugador 1 | 52,6 | 26 / 26 | 24 / 23 | 34 / 0 |
| Valle girado (3), Querberos contra Sergones (semilla 8) | jugador 2 | 43,4 | 26 / 26 | 21 / 24 | 0 / 21 |
| Valle, Sergones contra Querberos (semilla 9) | jugador 1 | 52,1 | 26 / 26 | 24 / 20 | 33 / 0 |
| Valle, Querberos contra Sergones (semilla 9) | jugador 1 | 57,4 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle girado (1), Sergones contra Querberos (semilla 10) | jugador 2 | 43,0 | 26 / 26 | 19 / 24 | 0 / 35 |
| Valle girado (1), Querberos contra Sergones (semilla 10) | jugador 2 | 41,4 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle girado (2), Sergones contra Querberos (semilla 11) | jugador 1 | 42,6 | 26 / 26 | 24 / 24 | 34 / 0 |
| Valle girado (2), Querberos contra Sergones (semilla 11) | jugador 1 | 38,7 | 26 / 26 | 24 / 16 | 36 / 0 |
| Valle girado (3), Sergones contra Querberos (semilla 12) | jugador 2 | 41,2 | 26 / 26 | 10 / 24 | 0 / 33 |
| Valle girado (3), Querberos contra Sergones (semilla 12) | jugador 2 | 45,0 | 26 / 26 | 19 / 24 | 0 / 33 |
| Valle, Sergones contra Sevix (semilla 1) | jugador 1 | 40,0 | 26 / 26 | 24 / 18 | 33 / 0 |
| Valle, Sevix contra Sergones (semilla 1) | jugador 2 | 42,1 | 26 / 26 | 12 / 24 | 0 / 32 |
| Valle girado (1), Sergones contra Sevix (semilla 2) | jugador 1 | 53,1 | 26 / 26 | 20 / 18 | 24 / 0 |
| Valle girado (1), Sevix contra Sergones (semilla 2) | jugador 2 | 38,6 | 26 / 26 | 18 / 24 | 0 / 34 |
| Valle girado (2), Sergones contra Sevix (semilla 3) | jugador 2 | 46,3 | 26 / 26 | 23 / 24 | 0 / 34 |
| Valle girado (2), Sevix contra Sergones (semilla 3) | jugador 1 | 50,5 | 26 / 26 | 24 / 15 | 35 / 0 |
| Valle girado (3), Sergones contra Sevix (semilla 4) | jugador 1 | 43,2 | 26 / 26 | 24 / 23 | 32 / 0 |
| Valle girado (3), Sevix contra Sergones (semilla 4) | jugador 1 | 40,7 | 26 / 26 | 24 / 10 | 32 / 0 |
| Valle, Sergones contra Sevix (semilla 5) | jugador 2 | 49,0 | 26 / 26 | 18 / 24 | 0 / 25 |
| Valle, Sevix contra Sergones (semilla 5) | jugador 2 | 39,4 | 26 / 26 | 18 / 24 | 0 / 33 |
| Valle girado (1), Sergones contra Sevix (semilla 6) | jugador 2 | 43,4 | 26 / 26 | 10 / 24 | 0 / 33 |
| Valle girado (1), Sevix contra Sergones (semilla 6) | jugador 2 | 40,6 | 26 / 26 | 14 / 24 | 0 / 35 |
| Valle girado (2), Sergones contra Sevix (semilla 7) | jugador 1 | 38,1 | 26 / 26 | 24 / 16 | 34 / 0 |
| Valle girado (2), Sevix contra Sergones (semilla 7) | jugador 1 | 45,0 | 26 / 26 | 24 / 14 | 33 / 0 |
| Valle girado (3), Sergones contra Sevix (semilla 8) | jugador 2 | 51,7 | 26 / 26 | 24 / 24 | 0 / 34 |
| Valle girado (3), Sevix contra Sergones (semilla 8) | jugador 1 | 55,3 | 26 / 26 | 24 / 22 | 34 / 0 |
| Valle, Sergones contra Sevix (semilla 9) | jugador 1 | 40,4 | 26 / 26 | 24 / 18 | 29 / 0 |
| Valle, Sevix contra Sergones (semilla 9) | jugador 1 | 46,0 | 26 / 26 | 24 / 10 | 34 / 0 |
| Valle girado (1), Sergones contra Sevix (semilla 10) | jugador 2 | 42,1 | 26 / 26 | 13 / 24 | 0 / 23 |
| Valle girado (1), Sevix contra Sergones (semilla 10) | jugador 1 | 52,5 | 26 / 26 | 24 / 10 | 35 / 0 |
| Valle girado (2), Sergones contra Sevix (semilla 11) | jugador 1 | 37,9 | 26 / 26 | 24 / 16 | 34 / 0 |
| Valle girado (2), Sevix contra Sergones (semilla 11) | jugador 1 | 43,2 | 26 / 26 | 24 / 15 | 33 / 0 |
| Valle girado (3), Sergones contra Sevix (semilla 12) | jugador 2 | 44,6 | 26 / 26 | 10 / 24 | 0 / 34 |
| Valle girado (3), Sevix contra Sergones (semilla 12) | jugador 1 | 50,1 | 26 / 26 | 24 / 12 | 32 / 0 |
| Valle, Lohloboh contra Querberos (semilla 1) | jugador 2 | 50,1 | 26 / 26 | 23 / 24 | 0 / 36 |
| Valle, Querberos contra Lohloboh (semilla 1) | jugador 1 | 41,5 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle girado (1), Lohloboh contra Querberos (semilla 2) | jugador 1 | 41,8 | 26 / 26 | 24 / 12 | 35 / 0 |
| Valle girado (1), Querberos contra Lohloboh (semilla 2) | jugador 2 | 40,2 | 26 / 26 | 12 / 25 | 0 / 35 |
| Valle girado (2), Lohloboh contra Querberos (semilla 3) | jugador 2 | 55,1 | 26 / 26 | 23 / 24 | 0 / 33 |
| Valle girado (2), Querberos contra Lohloboh (semilla 3) | jugador 2 | 40,0 | 21 / 26 | 13 / 24 | 0 / 34 |
| Valle girado (3), Lohloboh contra Querberos (semilla 4) | jugador 1 | 43,0 | 26 / 26 | 24 / 13 | 33 / 0 |
| Valle girado (3), Querberos contra Lohloboh (semilla 4) | jugador 1 | 40,8 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle, Lohloboh contra Querberos (semilla 5) | jugador 1 | 43,6 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle, Querberos contra Lohloboh (semilla 5) | jugador 1 | 45,6 | 26 / 26 | 24 / 17 | 36 / 0 |
| Valle girado (1), Lohloboh contra Querberos (semilla 6) | jugador 2 | 40,8 | 26 / 26 | 17 / 24 | 0 / 34 |
| Valle girado (1), Querberos contra Lohloboh (semilla 6) | jugador 2 | 56,2 | 26 / 26 | 18 / 24 | 0 / 34 |
| Valle girado (2), Lohloboh contra Querberos (semilla 7) | jugador 1 | 40,3 | 26 / 25 | 24 / 9 | 34 / 0 |
| Valle girado (2), Querberos contra Lohloboh (semilla 7) | jugador 1 | 40,5 | 26 / 26 | 24 / 9 | 36 / 0 |
| Valle girado (3), Lohloboh contra Querberos (semilla 8) | jugador 1 | 39,6 | 26 / 26 | 24 / 10 | 33 / 0 |
| Valle girado (3), Querberos contra Lohloboh (semilla 8) | jugador 1 | 40,9 | 26 / 26 | 24 / 13 | 34 / 0 |
| Valle, Lohloboh contra Querberos (semilla 9) | jugador 1 | 37,2 | 26 / 26 | 26 / 12 | 33 / 0 |
| Valle, Querberos contra Lohloboh (semilla 9) | jugador 2 | 39,9 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle girado (1), Lohloboh contra Querberos (semilla 10) | jugador 2 | 41,5 | 26 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (1), Querberos contra Lohloboh (semilla 10) | jugador 2 | 41,5 | 26 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (2), Lohloboh contra Querberos (semilla 11) | jugador 1 | 45,1 | 26 / 26 | 24 / 8 | 37 / 0 |
| Valle girado (2), Querberos contra Lohloboh (semilla 11) | jugador 1 | 42,1 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle girado (3), Lohloboh contra Querberos (semilla 12) | jugador 2 | 43,9 | 26 / 26 | 12 / 24 | 0 / 35 |
| Valle girado (3), Querberos contra Lohloboh (semilla 12) | jugador 2 | 43,0 | 26 / 26 | 12 / 25 | 0 / 35 |
| Valle, Lohloboh contra Sevix (semilla 1) | jugador 2 | 48,4 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle, Sevix contra Lohloboh (semilla 1) | jugador 1 | 39,8 | 26 / 26 | 24 / 11 | 33 / 0 |
| Valle girado (1), Lohloboh contra Sevix (semilla 2) | jugador 2 | 45,8 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle girado (1), Sevix contra Lohloboh (semilla 2) | jugador 2 | 38,6 | 26 / 26 | 12 / 25 | 0 / 33 |
| Valle girado (2), Lohloboh contra Sevix (semilla 3) | jugador 2 | 52,3 | 26 / 26 | 15 / 24 | 0 / 35 |
| Valle girado (2), Sevix contra Lohloboh (semilla 3) | jugador 1 | 50,8 | 26 / 26 | 24 / 19 | 34 / 0 |
| Valle girado (3), Lohloboh contra Sevix (semilla 4) | jugador 1 | 48,3 | 26 / 26 | 24 / 14 | 35 / 0 |
| Valle girado (3), Sevix contra Lohloboh (semilla 4) | jugador 1 | 42,6 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle, Lohloboh contra Sevix (semilla 5) | jugador 2 | 44,2 | 26 / 26 | 12 / 24 | 0 / 34 |
| Valle, Sevix contra Lohloboh (semilla 5) | jugador 2 | 50,7 | 26 / 26 | 23 / 24 | 0 / 32 |
| Valle girado (1), Lohloboh contra Sevix (semilla 6) | jugador 2 | 47,5 | 26 / 26 | 14 / 24 | 0 / 34 |
| Valle girado (1), Sevix contra Lohloboh (semilla 6) | jugador 2 | 44,5 | 26 / 26 | 16 / 24 | 0 / 35 |
| Valle girado (2), Lohloboh contra Sevix (semilla 7) | jugador 1 | 34,8 | 26 / 22 | 24 / 9 | 33 / 0 |
| Valle girado (2), Sevix contra Lohloboh (semilla 7) | jugador 1 | 46,0 | 26 / 26 | 24 / 13 | 35 / 0 |
| Valle girado (3), Lohloboh contra Sevix (semilla 8) | jugador 1 | 55,2 | 26 / 26 | 25 / 16 | 36 / 0 |
| Valle girado (3), Sevix contra Lohloboh (semilla 8) | jugador 1 | 42,4 | 26 / 26 | 24 / 9 | 33 / 0 |
| Valle, Lohloboh contra Sevix (semilla 9) | jugador 1 | 40,3 | 26 / 26 | 24 / 15 | 33 / 0 |
| Valle, Sevix contra Lohloboh (semilla 9) | jugador 2 | 42,7 | 26 / 26 | 19 / 24 | 0 / 34 |
| Valle girado (1), Lohloboh contra Sevix (semilla 10) | jugador 2 | 42,1 | 26 / 26 | 9 / 24 | 0 / 35 |
| Valle girado (1), Sevix contra Lohloboh (semilla 10) | jugador 2 | 36,3 | 23 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (2), Lohloboh contra Sevix (semilla 11) | jugador 2 | 45,0 | 26 / 26 | 16 / 24 | 0 / 33 |
| Valle girado (2), Sevix contra Lohloboh (semilla 11) | jugador 2 | 55,9 | 26 / 26 | 20 / 24 | 0 / 18 |
| Valle girado (3), Lohloboh contra Sevix (semilla 12) | jugador 2 | 37,2 | 26 / 26 | 12 / 24 | 0 / 35 |
| Valle girado (3), Sevix contra Lohloboh (semilla 12) | jugador 2 | 38,4 | 26 / 26 | 13 / 24 | 0 / 35 |
| Valle, Querberos contra Sevix (semilla 1) | jugador 1 | 49,3 | 26 / 26 | 24 / 15 | 33 / 0 |
| Valle, Sevix contra Querberos (semilla 1) | jugador 2 | 40,2 | 26 / 26 | 15 / 24 | 0 / 29 |
| Valle girado (1), Querberos contra Sevix (semilla 2) | jugador 1 | 42,8 | 26 / 26 | 24 / 22 | 35 / 0 |
| Valle girado (1), Sevix contra Querberos (semilla 2) | jugador 1 | 48,5 | 26 / 26 | 24 / 16 | 32 / 0 |
| Valle girado (2), Querberos contra Sevix (semilla 3) | jugador 2 | 50,3 | 26 / 26 | 18 / 24 | 0 / 35 |
| Valle girado (2), Sevix contra Querberos (semilla 3) | jugador 1 | 51,1 | 26 / 26 | 24 / 12 | 34 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 4) | jugador 1 | 44,0 | 26 / 26 | 24 / 20 | 28 / 0 |
| Valle girado (3), Sevix contra Querberos (semilla 4) | jugador 2 | 45,2 | 26 / 26 | 17 / 24 | 0 / 36 |
| Valle, Querberos contra Sevix (semilla 5) | jugador 1 | 46,9 | 26 / 26 | 24 / 22 | 35 / 0 |
| Valle, Sevix contra Querberos (semilla 5) | jugador 2 | 48,1 | 26 / 26 | 16 / 25 | 0 / 35 |
| Valle girado (1), Querberos contra Sevix (semilla 6) | jugador 2 | 38,5 | 22 / 26 | 10 / 24 | 0 / 33 |
| Valle girado (1), Sevix contra Querberos (semilla 6) | jugador 1 | 53,7 | 26 / 26 | 24 / 19 | 33 / 0 |
| Valle girado (2), Querberos contra Sevix (semilla 7) | jugador 1 | 46,3 | 26 / 26 | 24 / 17 | 34 / 0 |
| Valle girado (2), Sevix contra Querberos (semilla 7) | jugador 1 | 50,1 | 26 / 26 | 24 / 9 | 34 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 8) | jugador 1 | 50,5 | 26 / 26 | 24 / 23 | 35 / 0 |
| Valle girado (3), Sevix contra Querberos (semilla 8) | jugador 1 | 38,8 | 26 / 26 | 24 / 14 | 32 / 0 |
| Valle, Querberos contra Sevix (semilla 9) | jugador 1 | 39,0 | 26 / 26 | 24 / 10 | 35 / 0 |
| Valle, Sevix contra Querberos (semilla 9) | jugador 2 | 48,5 | 26 / 26 | 15 / 24 | 0 / 33 |
| Valle girado (1), Querberos contra Sevix (semilla 10) | jugador 2 | 41,8 | 26 / 26 | 9 / 24 | 0 / 34 |
| Valle girado (1), Sevix contra Querberos (semilla 10) | jugador 2 | 46,2 | 26 / 26 | 10 / 24 | 0 / 35 |
| Valle girado (2), Querberos contra Sevix (semilla 11) | jugador 1 | 51,1 | 26 / 26 | 24 / 13 | 33 / 0 |
| Valle girado (2), Sevix contra Querberos (semilla 11) | jugador 1 | 45,2 | 26 / 26 | 24 / 11 | 34 / 0 |
| Valle girado (3), Querberos contra Sevix (semilla 12) | jugador 1 | 57,2 | 26 / 26 | 24 / 23 | 34 / 0 |
| Valle girado (3), Sevix contra Querberos (semilla 12) | jugador 1 | 51,6 | 26 / 26 | 24 / 18 | 34 / 0 |
