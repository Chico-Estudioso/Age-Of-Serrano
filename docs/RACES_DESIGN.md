# Razas, héroes y tropas: diseño

**Estado:** aprobado por el autor el 2026-10-26, con sus respuestas a la propuesta. Lo que sigue marcado **[Propuesta]** es una interpretación mía o un detalle que faltaba; se programa así salvo que el autor diga otra cosa.

Ordena lo que el autor ha puesto en `docs/FAMILY_EASTER_EGGS.md` (héroes, tropas, personajes del respeto, mascotas y decoraciones) y lo que hace falta para programarlo.

## 1. Lo común a las cuatro razas

- La economía es igual en todas: aldeanos, recursos (oro, madera, comida), casas, almacén, granero, granja, muelle y las cuatro edades.
- Cada raza tiene su **característica especial** (apartado 2), sus **tropas** (apartado 3), sus **4 héroes** (apartado 4) y su aspecto.
- Al principio, edificios y aldeano eran los mismos para todas, con su color de jugador, para poder jugar con las cuatro antes de tener todos los modelos. Desde el 2026-12-25 cada raza tiene sus 17 edificios (el aldeano sigue siendo el mismo):
  - **Sergones:** los de siempre, de piedra, madera y teja roja.
  - **Lohloboh:** un campamento de cazadores en el bosque: troncos, pieles, tejados de hojas, colmillos y calaveras de lobo.
  - **Querberos:** una catedral del infierno: basalto, tejados en aguja, ventanas encendidas, cuernos, velas y lava.
  - **Sevix:** naves y cúpulas: metal oscuro, morado, cristales y anillos de energía.
- Solo cambia el aspecto: cuestan, aguantan, ocupan y entrenan lo mismo que antes. Los especiales (el tótem, los teletransportadores, el observatorio, las puertas malditas y el gran lanzallamas) son uno solo para todas.
- Un edificio es siempre del estilo de quien lo levantó, aunque cambie de dueño: las casas de Gonzard siguen siendo de Gonzard con los Sevix dentro.
- En la escaramuza se elige la raza de cada jugador. En las misiones, la decide el mapa: el editor tiene "Raza" en cada jugador.

## 2. Características especiales

**Decidido:** cada raza tiene una característica desde el principio. Todas van por datos y se pueden equilibrar.

| Raza | Característica |
|---|---|
| **Sergones** (humanos) | **Oficio:** sus tecnologías cuestan un 20 % menos y se investigan un 20 % más rápido |
| **Lohloboh** (hombres lobo) | **Manada:** cada unidad pega un 5 % más por cada otra unidad suya a 3 casillas o menos (hasta +25 %) |
| **Querberos** (cultistas del infierno) | **Cosecha de almas:** cada unidad enemiga que muere cerca de una suya les da 5 de oro |
| **Sevix** (extraterrestres) | **Escudos:** una cuarta parte de su vida es un escudo de energía que se recarga solo si no reciben golpes en 5 s |

**Una segunda característica más adelante en la partida** (el autor lo pide). **[Propuesta]** Llega al alcanzar la tercera edad, la Etapa Serrana, y es la "otra opción" de la propuesta:

| Raza | Segunda característica (desde la Etapa Serrana) |
|---|---|
| Sergones | **Constructores:** sus edificios tienen un 25 % más de vida y las murallas cuestan la mitad |
| Lohloboh | **Regeneración:** sus unidades recuperan vida poco a poco cuando no pelean |
| Querberos | **Sacrificio:** un aldeano se puede sacrificar en su templo para curar a las unidades cercanas |
| Sevix | **Teletransporte:** sus edificios se construyen solos, sin aldeanos, aunque más despacio |

Una tercera, con la cuarta edad, queda abierta.

**Hecho** (`src/data/races.json`, `traits`): las ocho. Los números de las tablas se cambiaron con las simulaciones IA contra IA (`docs/BALANCE.md`, "Las cuatro razas"); estos son los de ahora:

- **Oficio:** las tecnologías y los avances de edad, un 7 % más baratos y rápidos (a mitad de precio y de tiempo hasta diciembre de 2026, cuando había 8 tecnologías y no 40; luego un 25 %, hasta que llegaron el templo y las criaturas, y un 10 %, hasta que se quitó la ventaja de un lado en Valle).
- **Constructores:** los edificios, un 25 % más de vida (un 50 % hasta el reajuste del templo y las criaturas), y las murallas y sus puertas a mitad de precio.
- **Manada:** un 6 % más por cada otra unidad suya a 3 casillas o menos, hasta un 30 %.
- **Regeneración:** 1 de vida por segundo, tras 5 s sin golpes.
- **Cosecha de almas:** 6 de oro (antes 4) por cada enemigo que muere a 7 casillas o menos de una suya, y 8 de vida (antes 10) para cada una de las suyas que estén a esa distancia (13, y a 10 casillas y media, con Hambre de almas).
- **Sacrificio:** aún no hay templo, así que el aldeano se sacrifica donde esté (botón en la Q): cura 60 de vida a los suyos a 4 casillas o menos.
- **Escudos:** un escudo del 20 % de la vida (antes 15 %), además de ella, que se lleva el daño primero; tras 10 s sin golpes se recarga entero en 8 s. Se ve en el panel ("Escudo") y en una franja azul bajo la barra de vida.
- **Teletransporte:** los cimientos avanzan solos como con medio aldeano; si además hay aldeanos, se suma.

## 3. Tropas de cada raza

**Decidido:** las cuatro razas tienen los mismos cinco papeles. Así sigue valiendo el triángulo de Age of Empires: el lancero gana al jinete, el jinete al de a distancia y el de a distancia a la infantería.

| Papel | Sergones | Lohloboh | Querberos | Sevix |
|---|---|---|---|---|
| Contra caballería | lancero | **Colmillo Alto** | **Sangriento** | **Punta Asteroidal** |
| Infantería | soldado | **Can** | **Acólito Despertado** | **SixSeven** |
| **A distancia** | **Pistolero** | **Colmillar** | **BlodPum** | **Orbital** |
| Caballería | jinete | **Jinete de Caos** | **PortaPlagas** | **OCNO** |
| Barco de guerra | galera | **Barco Lohloboh** | **Barco Querberos** | **Barco Sevix** |

- **A distancia.** La tropa a distancia de cada raza es una **mejora del arquero de ahora**: algo mejor que él, con el arte y el nombre de su raza. Está en el cuartel en todas las partidas, desde la Nueva Era, como el arquero. No hace falta respeto. En los Sergones, el Pistolero ocupa el sitio del arquero. Sus números se equilibran con las simulaciones IA contra IA.
- **Barcos:** "Barco" más el nombre de la raza. Los Sergones conservan la galera.

**Personajes del respeto.** **Decidido:** a quién sustituye cada uno y su aspecto, como en la propuesta. Sustituyen a esa tropa al entrenarla (`docs/VILLAGE_DESIGN.md`, apartado 6).

| Raza | Personaje | Qué hace | Sustituye a | Aspecto |
|---|---|---|---|---|
| Sergones | **Polifemo** | Tanque: algo más de vida y de daño, pero más lento | soldado | Un soldado enorme con un solo ojo, maza y armadura gruesa |
| Lohloboh | **Cerbero** | Menos vida, pero salen 3 por cada uno que entrenas | Can | Tres lobos pequeños y rápidos, con collar de pinchos |
| Querberos | **AceiteQuePalma** | Demonio con una habilidad que rocía aceite en un área delante y ralentiza | Acólito Despertado | Demonio grande con un bidón a la espalda y una manguera |
| Sevix | **MiloBético** | Perro grande verde y blanco con un ladrido que aturde | OCNO | Perro alienígena enorme a rayas verdes y blancas |

## 4. Héroes

Cuatro por raza (del autor). Un héroe es único, más fuerte que una tropa normal y con habilidades.

**Cómo funcionan (decidido):**

- **Se entrenan en el centro urbano**, como el aldeano. No se empieza con ninguno.
- **En la campaña**, cada misión decide con qué tropas se empieza, también si es con un héroe.
- **[Propuesta]** Cada héroe es único: un jugador tiene como mucho uno de cada a la vez. Si muere, se puede volver a entrenar.
- **[Propuesta]** Sin niveles ni experiencia: es más sencillo y cabe en una partida corta.
- Sus habilidades **pasivas** van solas. Las **activas** son un botón de su botonera con su tiempo de recarga, como las órdenes de ahora.

**Decidido:** las habilidades de la tabla, también las propuestas para los Querberos.

| Raza | Héroe | Qué hace | Cómo se hace en el juego |
|---|---|---|---|
| Sergones | **Durotan** (protagonista) | Cada 3 golpes, una patada fuerte que empuja a las tropas. Le acompaña **Milo** | Pasiva: golpe especial cada 3, con empuje. Milo le sigue (apartado 6) |
| Sergones | **Carterista** | Un 10 % más rápido; roba vida al pegar | Pasivas: velocidad y robo de vida |
| Sergones | **Gominolo** | Dispara a distancia una bala que daña en área | Ataque a distancia con daño en área |
| Sergones | **Trofollo** | Tanque con mucha vida y lento; da vida a otros, que él recupera despacio | Activa: pasa vida a una unidad. Pasiva: se regenera |
| Lohloboh | **Titoh** | Se vuelve un hombre lobo rojo en vez de uno normal | **[Propuesta]** Activa, **Furia roja**: durante unos segundos se vuelve un hombre lobo rojo enorme, con más ataque y velocidad. Se equilibra con las de los demás héroes |
| Lohloboh | **RolCa** | Da pizza a otros y los cura un poco | Activa: cura a una unidad (o a las de alrededor) |
| Lohloboh | **Elma** | Comparte parte de su vida para curar tropas; él la recupera más rápido | Activa: pasa vida a otras. Pasiva: se regenera rápido |
| Lohloboh | **Ledal** | Cada 4 golpes ataca a la cabeza y aturde | Pasiva: golpe especial cada 4, que aturde |
| Querberos | **VINAGRE** | Escupe vinagre a distancia, que quita armadura un rato | Activa: a distancia, baja la armadura del objetivo durante unos segundos |
| Querberos | **LaYahYah** | Un canto que da más ataque a las tropas cercanas un rato | Activa: más ataque en área durante unos segundos |
| Querberos | **Optimus Teeth** | Un mordisco que roba mucha vida, con su recarga | Activa: golpe fuerte con robo de vida |
| Querberos | **Silvidos del Campanario** | Un silbido que hace huir un momento a los enemigos de alrededor | Activa: los enemigos cercanos huyen unos segundos |
| Sevix | **Yeti** | Más vida y más daño, pero más lento | Solo números: no necesita nada nuevo |
| Sevix | **Perla** | Cura a las tropas cercanas en un área | Activa: cura en área |
| Sevix | **TheHitano** | Roba vida y puede esconderse unos segundos en edificios enemigos | Pasiva: robo de vida. Activa: se mete en un edificio enemigo cercano y no se le puede atacar durante unos segundos |
| Sevix | **Habitación** | Un 40 % más de daño a los edificios | Solo números: bonus contra la clase "edificio", que ya existe |

**[Propuesta]** Los hombres lobo normales son siempre lobos (no se transforman). Solo Titoh cambia de forma, con su habilidad.

### Villanos

Los villanos de la campaña son otros héroes que, en ciertos momentos, pueden cambiar de bando o pasar a ser jugables, como en Warcraft (del autor).

**Decidido:** en el editor, totalmente libre. La acción de trigger **"cambiar de bando"** pasa a cualquier jugador:

- una unidad concreta (un héroe, por ejemplo);
- todas las de un tipo;
- todas las de un jugador;
- todas las de una región;
- o una mezcla de lo anterior.

Se usa en cualquier trigger y en cualquier momento.

## 5. Mecánicas nuevas

Lo que piden héroes y personajes. Todo va en la simulación (determinista, con tests) y por datos, para reutilizarlo en las cuatro razas:

- **Golpe especial cada N golpes**, con efecto: empujar (Durotan) o aturdir (Ledal).
- **Estados:** aturdido (no se mueve ni ataca), ralentizado (aceite), sin armadura (vinagre), con más ataque (canto), huyendo (silbido) y escondido (TheHitano), con su duración.
- **Robo de vida:** cura un porcentaje del daño que hace (Carterista, TheHitano, Optimus Teeth).
- **Daño en área** alrededor del golpe (Gominolo).
- **Regeneración:** vida por segundo (Trofollo, Elma y la segunda característica de los Lohloboh).
- **Habilidades activas** con botón, recarga y objetivo (una unidad, un área delante o alrededor).
- **Varias unidades por entrenamiento** (Cerbero, 3 por 1).
- **Auras** (`aura`, las tropas por era): lo que una tropa les da a las de su bando que tiene cerca mientras pueda pelear: pegar más, ir más deprisa o recargar el escudo también en pleno combate. Las iguales no se suman.
- **Desesperación** (`desperation`): pega más cuanta menos vida le queda. **Último aliento** (`lastBreath`): al morir, cura a los suyos de alrededor.
- **Fuego en el suelo** (`fire`): arde unos segundos donde golpea y quema a los enemigos que se queden encima. No lo para la armadura y dos fuegos no se suman.
- **Disparo que atraviesa** (`pierce`): se lo llevan todos los enemigos que pille en línea recta.
- **Embestida:** el golpe especial de quien pega en área también empuja (o aturde) a los de alrededor.
- **Héroes:** únicos y entrenados en el centro urbano.
- **Raza por jugador:** en el formato de mapa (versión nueva, con su migración), en la escaramuza y en el editor.
- **Características de raza**, la segunda desde la Etapa Serrana.
- **Murallas**, de las dos formas (apartado 7).
- **Trigger "cambiar de bando"**.

## 6. Mascotas

Del autor. Todas salen en la aldea y en el editor, como animales que pasean. No se cazan, no se pueden atacar y no cuentan para la partida. Solo **Milo** acompaña a **Durotan**: le sigue a donde vaya y no pelea.

| Mascota | Qué es |
|---|---|
| **Milo** | Perro schnauzer sal y pimienta |
| **Karuna** | Pastor alemán |
| **Tritonman** | Un tritón que va de pie |
| **ChicoPercebe** | Un percebe que va dando saltos |
| **Nero** | Gato negro |
| **Gansito** | Ganso blanco que camina |

## 7. Decoraciones

Para la aldea y para el editor. **Decidido:** la lista entera. Solo adornan. Las grandes cierran el paso y las pequeñas (flores, setas) se pisan. Cada una es un modelo low poly pequeño, de los más baratos de hacer.

- **Defensas:** murallas (tramo y esquina), puerta de muralla, empalizada de madera, torre de vigía, almenas sueltas y foso con agua.
- **Pueblo:** pozo, fuente, banco, farola, carreta, barriles, cajas, sacos, montón de heno, leña apilada, yunque, tendedero, abrevadero, espantapájaros, valla de madera, puesto de mercado, tienda de campaña, hoguera y horno de pan.
- **Estatuas:** una de cada héroe (empezando por Durotan con Milo) y de cada mascota. Además, **de cosas cualquiera**, como pidió el autor. **[Propuesta]** Una gallina gigante, un pato de goma, una tostadora, un pie enorme, una seta gigante, un caracol, una pizza (por RolCa) y una cabeza de vaca.
- **Banderas y carteles:** bandera y estandarte de cada raza, poste indicador y **cartel con nombre**, con el texto que se escriba en el editor (para poner nombres de la familia).
- **Naturaleza:** flores, setas, rocas, tocón, tronco caído, arbustos, juncos, nenúfares y calabazas.
- **Ruinas:** columnas rotas, arco en ruinas, lápidas y huesos.
- **De cada raza:**
  - Sergones: armería y escudo de armas.
  - Lohloboh: tótem de lobo y huesos.
  - Querberos: altar, caldero y braseros.
  - Sevix: cristales, nave estrellada y antena.
- **Guiños:**
  - caseta de Milo;
  - rascador de Nero;
  - charca de Gansito;
  - roca de ChicoPercebe;
  - charca de Tritonman.
- **Agua:** barca amarrada, boya y embarcadero pequeño.

**Murallas, de las dos formas (decidido):**

- **Como decoración**, en el editor y en la aldea: cierran el paso y no se rompen.
- **Como edificio de verdad** en la partida, como en Age of Empires: lo construyen los aldeanos, tiene vida y se puede romper. Se pone arrastrando, tramo a tramo. La puerta deja pasar a las tropas de su dueño.

## 8. Voces

**Hecho:** en el editor, **Subir** acepta la voz **en cualquier formato** que lea el navegador (MP3, WAV, WebM de Chrome, OGG, M4A…), y **● Grabar** la guarda también en el navegador. El editor la convierte a WAV, que suena en todas partes, también en el iPad. Así se graba en el ordenador y se escucha en el iPad sin volver a subirla desde él (`docs/EDITOR.md`, "Grabar las voces"). Las del juego (`public/voces/`) van en AAC: `node tools/campaigns/install.ts` convierte las WAV al meter la campaña.

## Fuera de alcance

Niveles y experiencia de los héroes, objetos e inventario, más de cuatro héroes por raza y la transformación de los hombres lobo normales.

## Plan por PRs

1. **Voces en cualquier formato** en el editor, que suenen en el iPad. Hecho.
2. **Raza por jugador:** en el formato de mapa, la escaramuza y el editor. Las tropas de ahora pasan a ser de los Sergones, con el Pistolero en lugar del arquero. Hecho: las tropas de las otras tres razas ya están por datos, con los números de la tropa de los Sergones del mismo papel; desde noviembre de 2026, cada raza con su carácter en los números (`docs/BALANCE.md`, "Razas con números propios").
3. **Mecánicas pasivas:** golpe especial cada N golpes, empujar, aturdir, ralentizar, robo de vida, daño en área y regeneración. Hecho.
4. **Habilidades activas:** botón, recarga, objetivo y estados. Hecho.
5. **Héroes:** únicos, en el centro urbano. Los cuatro de los Sergones, con Milo siguiendo a Durotan. Hecho, con los 16 de las cuatro razas.
6. **Características de raza**, la segunda desde la Etapa Serrana. Hecho.
7. **Lohloboh:** tropas, héroes y Cerbero por datos, con su arte. La IA juega con cualquier raza. Hecho: la IA juega con cualquier raza, entrena sus héroes y usa las habilidades (también el Sacrificio). Falta el arte: los modelos, en Blockbench (`docs/ARTISTAS.md`, "Lo que falta por dibujar"); convertirlos en dibujos ya se puede hacer también en las sesiones en la nube.
8. **Murallas** (edificio y decoración), **mascotas y decoraciones** en el editor, y el trigger **"cambiar de bando"**. Hecho el trigger (`changeOwner`), totalmente libre en el editor, y las murallas como edificio de verdad (tramo a tramo, con puerta para las tropas de su dueño, y con dibujo provisional). Faltan las murallas como decoración, las mascotas y las decoraciones.
9. **Querberos y Sevix** (Fase 8), con su arte, y el equilibrio de las cuatro razas. Hecho el equilibrio de las características (y la IA investiga tecnologías); falta el arte.
10. **Personajes del respeto**, con la aldea (Fase 9).
