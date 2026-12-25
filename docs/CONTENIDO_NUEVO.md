# Contenido nuevo y misiones más largas (Fase 13)

Pedido del autor el 2026-12-17: «antes de acabar y rematar, más profundidad de contenido (unidades, edificios etc etc), las misiones que llevamos necesitamos que sean más largas, según su importancia, las más normales no hace falta alargarlas pero las demás estaría bien que fueran de entre 15-60 min dependiendo de su importancia, si para ello también hay que aumentar la dificultad adelante».

Antes había 4 tropas por raza (más su especial de la aldea), 9 edificios que se construyen y 8 tecnologías. Este documento dice qué se añade. Los números son el punto de partida: se ajustan con las simulaciones IA contra IA, como en la Fase 12.

## 1. Edificios nuevos

Para todas las razas, cada uno con su modelo low poly y la bandera del equipo.

| Edificio | Edad | Tamaño | Qué hace |
|---|---|---|---|
| **Establo** | Nueva Era | 3 x 3 | Entrena la caballería (el jinete de cada raza). El cuartel se queda con la infantería. |
| **Campo de tiro** | Nueva Era | 3 x 3 | Entrena la tropa a distancia de cada raza. |
| **Herrería** | Nueva Era | 3 x 3 | Investiga las mejoras de ataque y armadura (apartado 3). |
| **Torre de vigilancia** | Nueva Era | 2 x 2 | Dispara a los enemigos cercanos y ve lejos. Se mejora con tecnologías. |
| **Mercado** | Nueva Era | 3 x 3 | Compra y vende comida, madera y oro. Cada compra sube el precio y cada venta lo baja. |
| **Taller de asedio** | Etapa Serrana | 3 x 3 | Entrena el ariete y la catapulta. |
| **Templo** | Nueva Era | 3 x 3 | Entrena el sanador y la criatura de cada raza (apartado 2). Sale en la Nueva Era, como el sanador; la criatura pide la Etapa Serrana. |
| **Fortaleza** | Futuro Arcano | 4 x 4 | Dispara varias flechas, tiene mucha vida y entrena la tropa de élite de cada raza. |

En las misiones de la campaña con la base ya hecha se añaden el establo o el campo de tiro donde haga falta, para que se pueda entrenar lo mismo que antes.

## 2. Tropas nuevas

**Asedio** (todas las razas, en el taller de asedio):
- **Ariete:** lento, aguanta mucho las flechas y solo ataca edificios, con mucho daño.
- **Catapulta:** dispara lejos y en área, con mucho daño contra edificios. No puede disparar a lo que tiene muy cerca.

**De cada raza** (12 en total). Los nombres y el aspecto los decide el autor (lista del apartado 6).
- **Sanador** (templo, Nueva Era): cura solo a los suyos heridos que tiene cerca. No ataca. Hecho: los cuatro iguales (35 de vida, 40 de comida y 60 de oro), curan 3 de vida cada segundo y medio al más herido de los suyos o de sus aliados a 3 casillas, también mientras andan; ni a sí mismos, ni al asedio, ni a los barcos, ni a los edificios. Parados, van solos al herido más cercano que ven.
- **Criatura** (templo, Etapa Serrana): una tropa grande y fuerte, cara, con algo propio de su raza. Hecho: 150 de comida y 150 de oro, 3 de población, clase propia («Criatura», sin bonus en contra) y no mejoran con la herrería. El **Quejo** (340 de vida, lento) aturde 1 s cada tres golpes, que pegan un 50 % más; el **Cerberin** (280, rápido) muerde en área (la mitad a 1,2 casillas); el **Sevillista** (300) se cura la mitad del daño que hace; y el **Antropomorfo** (260) dispara rayos a 4 casillas.
- **Tropa de élite** (fortaleza, Futuro Arcano): la mejor tropa de la raza. Hecho: 2 de población, 120 de comida y 100 de oro (el Phosmiko, 80 de madera y 120 de oro), con el papel y la clase de su tropa (siguen la tabla de quién gana a quién) y sin mejoras de la herrería ni de élite. El **Buen Bull** (caballería, 240 de vida, algo más lento que el jinete) pega un 50 % más y empuja 1,5 casillas cada tres golpes; el **Carcelero de Bestias** (infantería, 210) aturde 1,5 s cada cuatro golpes; el **Poseido** (infantería, 170, rápido) se cura el 30 % del daño que hace; y el **Phosmiko** (a distancia, 110, a 6 casillas) hace un 40 % del daño a 1 casilla de su objetivo.
- **Tropas por era** (dos por raza: una en el cuartel desde la Etapa Serrana y otra en la fortaleza desde el Futuro Arcano). Hecho: ver `docs/TROPAS_POR_ERA.md`.

## 3. Tecnologías

De 8 a unas 38.

- **Herrería:**
  - Cuerpo a cuerpo, ataque y armadura: el equipo de bronce, plata y oro de ahora, que pasa del cuartel a la herrería.
  - A distancia, ataque: tres niveles, uno por edad.
  - A distancia, armadura: tres niveles.
  - Caballería, armadura: dos niveles.
- **Economía:**
  - Madera y oro: un tercer nivel de cada (y un segundo del oro).
  - Granjas: dos niveles más.
  - Caza y bayas: uno.
  - Aldeanos, carga: un segundo nivel de la carretilla.
- **Edificios:** mampostería (más vida en todos los edificios), torres reforzadas (las torres pegan más y aguantan más) y murallas de piedra.
- **Élite:** una por papel (infantería, lanceros, a distancia y caballería). Más ataque y armadura para esas tropas de todas las razas.
- **De cada raza:** dos cada una, sobre su característica. Por ejemplo, escudos más grandes para los Sevix, o más oro por alma para los Querberos.

## 4. La IA

Aprende a construir los edificios nuevos, a entrenar las tropas nuevas (también asedio contra las bases) y a investigar las tecnologías. Decisión del autor (2026-12-18): **usa todo en cualquier dificultad**, en escaramuzas y en misiones; la dificultad solo cambia cuánto y cuándo (aldeanos, tamaño del ejército, cuándo ataca y hasta qué edad llega). Es una sola IA que lo saca todo de los datos: no hay que apuntar nada por misión, y un test (`tests/ai.test.ts`, «usa todo lo que hay») avisa si un edificio, una tropa o una tecnología nuevos se le quedan fuera.

## 5. Misiones más largas

Tiempos para una persona que juega la misión por primera vez, en normal. Las normales se quedan como están: la granja, la aldea tomada, la mina aislada, la guarida de Elma, el río de Ledal, el festín, la tierra extraña y los teletransportadores.

| Misión | Ahora | Objetivo |
|---|---|---|
| M03 El Puente del Cachorrillo | 10–12 min | 15–20 min (hecho: unos 16–17) |
| M06 El gran lanzallamas | 15–20 | 20–30 (hecho: unos 25) |
| M07 Los miradores del volcán | 12–18 | 20–30 (hecho: unos 20–25) |
| M09 Las minas de Surtur (final del acto 1) | 25–35 | 45–60 (hecho: unos 45–55) |
| M10 Emboscada en el Yacimiento | 16–17 | 20–25 (hecho: unos 21) |
| M11 La linde del Khan | 20–30 | 30–40 (hecho: unos 30–35) |
| M12 Los tótems de RolCa | 18–28 | 30–40 (hecho: unos 32–40) |
| M13 Los claros de la manada | 12–18 | 20–30 (hecho: unos 20–30) |
| M16 Las Fauces del Lobo (la gran batalla) | 35–50 | 50–60 (hecho: unos 50–60; con el bot, de 29 a 64) |
| M17 Los escudos | 15–20 | 20–30 (hecho: unos 21–25) |
| M19 La colonia | 25–40 | 40–60 (hecho: unos 40–60; con el bot, de 29 a 66) |
| M20 El observatorio (final del acto 2) | 10–15 | 20–30 (hecho: unos 24–30; con el bot, de 14 a 15 y medio) |

Se alargan con:
- mapas más grandes;
- enemigos que construyen y reconstruyen, y varias bases;
- objetivos en cadena;
- el contenido nuevo (torres, asedio, fortalezas);
- más dificultad donde haga falta.

Con el bot, el tiempo objetivo de una persona es más o menos el doble del que tarda él. El juego entero pasaría de unas 5–8 horas a unas 8–11, sin contar el acto 3.

## 6. Lista para el autor: las tropas de cada raza

Para cada una hace falta el **nombre** y **cómo es** (para el modelo). Si se quiere, también **algo especial** que haga. Si no, se propone algo con la característica de la raza.

| Raza | Sanador | Criatura del templo | Tropa de élite |
|---|---|---|---|
| Sergones (humanos) | Sanitas | Quejo | Buen Bull |
| Lohloboh (hombres lobo) | Üngüentista | Cerberin | Carcelero de Bestias |
| Querberos (cultistas del infierno) | Matasanos | Sevillista | Poseido |
| Sevix (los del Yacimiento) | Nebuloso | Antropomorfo | Phosmiko |

Mientras no estén, se hace todo lo demás. La fortaleza sale antes (dispara y tiene sus tecnologías) y su tropa de élite llega después. Ya están todas: el templo con los cuatro sanadores y las cuatro criaturas, y la fortaleza con las cuatro tropas de élite.

Cómo son los sanadores (modelos en `tools/art/temple_models.py`): el **Sanitas**, un sanitario con túnica de lino, banda del equipo, bolsa de vendas y bastón; el **Üngüentista**, un hombre lobo con mandil y un tarro de ungüento verde; el **Matasanos**, un cultista con máscara de pico y un incensario de humo rojo; y el **Nebuloso**, un extraterrestre con un orbe de nebulosa entre las manos. Al curar levantan las manos y se enciende su brillo.

Cómo son las criaturas (modelos en `tools/art/creature_models.py`; el autor no dio su aspecto, así que es una propuesta): el **Quejo**, un gigante con armadura de placas, sobreveste del equipo y un martillo de guerra; el **Cerberin**, un lobo enorme de tres cabezas con collares de pinchos y la manta del equipo al lomo; el **Sevillista**, un demonio rojo con la camiseta blanca de franjas rojas, alas del color del equipo, cuernos y cola; y el **Antropomorfo**, un ser de cristal azul con forma de persona, esquirlas en los hombros y un ojo encendido, que dispara rayos con la mano.

Cómo son las tropas de élite (modelos en `tools/art/elite_models.py`; el autor tampoco dio su aspecto, así que es una propuesta): el **Buen Bull**, un jinete con armadura dorada, capa y penacho del equipo y una lanza, sobre un toro negro con gualdrapa del equipo y argolla en el morro; el **Carcelero de Bestias**, un hombre lobo con peto de cuero tachonado, cadenas cruzadas, un manojo de llaves, un grillete y un mayal de bola con pinchos; el **Poseido**, un cultista encorvado con harapos del equipo, cuernos grandes, garras, grietas que brillan y un aura morada; y el **Phosmiko**, un extraterrestre con túnica del equipo y manchas de fósforo, que lleva un bastón con una seta que brilla y dispara bolas de fósforo.
