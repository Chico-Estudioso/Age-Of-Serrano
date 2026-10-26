# Razas, héroes y tropas: diseño

**Estado:** propuesta, a falta de que el autor la apruebe. No se programa nada hasta entonces.

Ordena lo que el autor ha puesto en `docs/FAMILY_EASTER_EGGS.md` (héroes, tropas a distancia, personajes del respeto, mascotas y decoraciones). Añade lo que falta para programarlo: una característica especial por raza, las tropas de cada raza y las mecánicas nuevas. Lo marcado **[Propuesta]** es mío y el autor lo puede cambiar; lo demás es suyo.

## 1. Lo común a las cuatro razas

- La economía es igual en todas: aldeanos, recursos (oro, madera, comida), casas, almacén, granero, granja, muelle y las cuatro edades.
- Cada raza tiene su **característica especial** (apartado 2), sus **tropas** (apartado 3), sus **4 héroes** (apartado 4) y su aspecto.
- **[Propuesta]** Al principio, edificios y aldeano son los mismos para todas, con su color de jugador. El arte propio de cada raza llega después: así se puede jugar con las cuatro antes de tener todos los modelos.
- **[Propuesta]** En la escaramuza se elige la raza de cada jugador. En las misiones, la decide el mapa (el editor tendrá "Raza" en cada jugador).

## 2. Característica especial de cada raza

**[Propuesta]** Una por raza, que se note en la partida y salga de su tema. Todas van por datos y se pueden equilibrar. Al lado, otra opción por si el autor prefiere esa.
Está bien, pero deberíamos de barajar el tema de una segunda habilidad cuando se llegue a la 3ra edad en el juego y demás si?
| Raza | Característica | Otra opción |
|---|---|---|
| **Sergones** (humanos) | **Oficio:** sus tecnologías cuestan un 20 % menos y se investigan un 20 % más rápido | **Constructores:** sus edificios tienen un 25 % más de vida y las murallas cuestan la mitad |
| **Lohloboh** (hombres lobo) | **Manada:** cada unidad pega un 5 % más por cada otra unidad suya a 3 casillas o menos (hasta +25 %) | **Regeneración:** sus unidades recuperan vida poco a poco cuando no pelean |
| **Querberos** (cultistas del infierno) | **Cosecha de almas:** cada unidad enemiga que muere cerca de una suya les da 5 de oro | **Sacrificio:** un aldeano se puede sacrificar en su templo para curar a las unidades cercanas |
| **Sevix** (extraterrestres) | **Escudos:** una cuarta parte de su vida es un escudo de energía que se recarga solo si no reciben golpes en 5 s | **Teletransporte:** sus edificios se construyen solos, sin aldeanos, aunque más despacio |

## 3. Tropas de cada raza

Hoy hay unas tropas humanas de prueba: soldado (infantería), lancero (contra caballería), arquero (a distancia), jinete (caballería) y galera (barco). Siguen el triángulo de Age of Empires: el lancero gana al jinete, el jinete al arquero y el arquero a la infantería.

**[Propuesta]** Cada raza tiene los mismos cinco papeles, con su nombre y su aspecto, para que el triángulo siga valiendo. Los nombres los pone el autor:

| Papel | Sergones | Lohloboh | Querberos | Sevix |
|---|---|---|---|---|
| Infantería | soldado | ¿? | ¿? | ¿? |
| Contra caballería | lancero | ¿? | ¿? | ¿? |
| **A distancia** (barata) | **Pistolero** | **Colmillar** | **BlodPum** | **Orbital** |
| Caballería o rápida | jinete | ¿? | ¿? | ¿? |
| Barco de guerra | galera | ¿? | ¿? | ¿? |

**Tropas a distancia (del autor).** Una por raza, extra y barata, sin sustituir a ninguna: Pistolero, Colmillar, BlodPum y Orbital.

- **[Propuesta]** Que estén en el cuartel desde el principio, en todas las partidas, desde la Nueva Era, como el arquero de ahora. Sin sesión iniciada no hay respeto, y en la escaramuza tampoco, así que si se desbloquean con él una raza se quedaría sin tropas a distancia. En los Sergones, el Pistolero ocuparía el sitio del arquero.
Propuesta aceptada, que estén desde el principio, balancealo
**Personajes del respeto (del autor).** Sustituyen a una tropa de su raza al entrenarla (`docs/VILLAGE_DESIGN.md`, apartado 6). **[Propuesta]** A cuál sustituye cada uno y cómo se ve:

| Raza | Personaje | Qué hace (del autor) | Sustituye a **[Propuesta]** | Aspecto **[Propuesta]** |
|---|---|---|---|---|
| Sergones | **Polifemo** | Tanque: algo más de vida y de daño, pero más lento | soldado | Un soldado enorme con un solo ojo, maza y armadura gruesa |
| Lohloboh | **Cerbero** | Menos vida, pero salen 3 por cada uno que entrenas | la infantería | Tres lobos pequeños y rápidos, con collar de pinchos |
| Querberos | **AceiteQuePalma** | Demonio con una habilidad que rocía aceite en un área delante y ralentiza | la infantería | Demonio grande con un bidón a la espalda y una manguera |
| Sevix | **MiloBético** | Perro grande verde y blanco con un ladrido que aturde | la caballería | Perro alienígena enorme a rayas verdes y blancas |
Propuesta Aceptada
## 4. Héroes

Cuatro por raza (del autor). Un héroe es único, más fuerte que una tropa normal y con habilidades.

**[Propuesta] Cómo funcionan:**

- Al empezar una escaramuza se elige un héroe de tu raza, y aparece junto al centro urbano. En las misiones, los pone el mapa.
- Si muere, se puede revivir en el centro urbano pagando y esperando, como en Age of Mythology y Warcraft III.
- Sin niveles ni experiencia: es más sencillo y cabe en una partida corta.
- Sus habilidades **pasivas** van solas. Las **activas** son un botón de su botonera con su tiempo de recarga, como las órdenes de ahora.

| Raza | Héroe | Qué hace (del autor) | Cómo se hace en el juego |
|---|---|---|---|
| Sergones | **Durotan** (protagonista) | Cada 3 golpes, una patada fuerte que empuja a las tropas. Le acompaña **Milo** | Pasiva: golpe especial cada 3, con empuje. Milo le sigue (apartado 6) |
| Sergones | **Carterista** | Un 10 % más rápido; roba vida al pegar | Pasivas: velocidad y robo de vida |
| Sergones | **Gominolo** | Dispara a distancia una bala que daña en área | Ataque a distancia con daño en área |
| Sergones | **Trofollo** | Tanque con mucha vida y lento; da vida a otros, que él recupera despacio | Activa: pasa vida a una unidad. Pasiva: se regenera |
| Lohloboh | **Titoh** | Se vuelve un hombre lobo rojo en vez de uno normal | Aspecto: lobo rojo. **¿Y su habilidad?** (apartado 9) |
| Lohloboh | **RolCa** | Da pizza a otros y los cura un poco | Activa: cura a una unidad (o a las de alrededor) |
| Lohloboh | **Elma** | Comparte parte de su vida para curar tropas; él la recupera más rápido | Activa: pasa vida a otras. Pasiva: se regenera rápido |
| Lohloboh | **Ledal** | Cada 4 golpes ataca a la cabeza y aturde | Pasiva: golpe especial cada 4, que aturde |
| Querberos | **VINAGRE** | Sin describir | **[Propuesta]** Escupe vinagre a distancia, que quita armadura un rato |
| Querberos | **LaYahYah** | Sin describir | **[Propuesta]** Un canto que da más ataque a las tropas cercanas un rato |
| Querberos | **Optimus Teeth** | Sin describir | **[Propuesta]** Un mordisco que roba mucha vida, con su recarga |
| Querberos | **Silvidos del Campanario** | Sin describir | **[Propuesta]** Un silbido que hace huir un momento a los enemigos de alrededor |
| Sevix | **Yeti** | Más vida y más daño, pero más lento | Solo números: no necesita nada nuevo |
| Sevix | **Perla** | Cura a las tropas cercanas en un área | Activa: cura en área |
| Sevix | **TheHitano** | Roba vida y puede esconderse unos segundos en edificios enemigos | Pasiva: robo de vida. Activa: se mete en un edificio enemigo cercano y no se le puede atacar durante unos segundos |
| Sevix | **Habitación** | Un 40 % más de daño a los edificios | Solo números: bonus contra la clase "edificio", que ya existe |

Adelante con esto.
### Villanos

Los villanos de la campaña son otros héroes que, en ciertos momentos, pueden cambiar de bando o pasar a ser jugables, como en Warcraft (del autor). Para eso, el editor tendrá una acción de trigger nueva, **"cambiar de bando"**: una unidad, o todas las de una región, pasan a otro jugador.

pero tiene que ser para el editor algo totalmente libre si?

## 5. Mecánicas nuevas

Lo que piden héroes y personajes. Todo va en la simulación (determinista, con tests) y por datos, para reutilizarlo en las cuatro razas:

- **Golpe especial cada N golpes**, con efecto: empujar (Durotan) o aturdir (Ledal).
- **Estados:** aturdido (no se mueve ni ataca) y ralentizado (aceite), con su duración.
- **Robo de vida:** cura un porcentaje del daño que hace (Carterista, TheHitano, Optimus Teeth).
- **Daño en área** alrededor del golpe (Gominolo).
- **Regeneración:** vida por segundo (Trofollo, Elma).
- **Habilidades activas** con botón, recarga y objetivo (una unidad, un área delante o alrededor): curar, pasar vida, rociar aceite, ladrar, esconderse.
- **Varias unidades por entrenamiento** (Cerbero, 3 por 1).
- **Héroes:** únicos, revivir en el centro urbano y elegirlos en la escaramuza.
- **Raza por jugador:** en el formato de mapa (versión nueva, con su migración), en la escaramuza y en el editor.
- **Características de raza** (apartado 2).
- **Trigger "cambiar de bando"** para los villanos.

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

Para la aldea y para el editor (del autor: "cuantas más mejor"). **[Propuesta]** La lista, por grupos. Solo adornan. Las grandes cierran el paso y las pequeñas (flores, setas) se pisan. Cada una es un modelo low poly pequeño, de los más baratos de hacer.

- **Defensas:** murallas (tramo y esquina), puerta de muralla, empalizada de madera, torre de vigía, almenas sueltas y foso con agua.
- **Pueblo:** pozo, fuente, banco, farola, carreta, barriles, cajas, sacos, montón de heno, leña apilada, yunque, tendedero, abrevadero, espantapájaros, valla de madera, puesto de mercado, tienda de campaña, hoguera y horno de pan.
- **Estatuas:** una de cada héroe (empezando por Durotan con Milo) y de cada mascota. ¿De alguien más?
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

Lista aceptada
## 8. Voces

**Ya se puede** subir un archivo de voz en vez de grabarlo: en el editor, en cada línea de diálogo, el botón **Subir** guarda la voz (`.m4a`, el formato de las notas de voz del iPhone) en el navegador, y la partida la usa. Con un MP3, un WAV u otro formato, `node tools/voices/compress.ts` (necesita ffmpeg) lo deja en `.m4a` para el juego (`docs/EDITOR.md`, "Grabar las voces").

## 9. Preguntas para el autor

1. **Características de raza:** ¿la propuesta del apartado 2, la otra opción o una tuya? Respondida ahi
2. **Tropas a distancia:** ¿desde el principio en todas las partidas (propuesta), o solo desbloqueadas con respeto? En los Sergones, ¿el Pistolero sustituye al arquero de ahora? Respondida ahi
3. **Tropas de cada raza:** ¿te valen los cinco papeles del apartado 3? ¿Cómo se llaman las de Lohloboh, Querberos y Sevix? Si quieres, propongo nombres. Te las he puesto en el prompt de la sesión
4. **Personajes del respeto:** ¿a quién sustituye cada uno y cómo se ven (apartado 3)?
5. **Héroes:** ¿uno por jugador al empezar, elegido en la escaramuza, y que se reviva en el centro urbano?
6. **Titoh:** "se vuelve un hombre lobo rojo": ¿los Lohloboh se transforman (de humano a lobo al pelear) o son siempre lobos? Transformarse pide el doble de arte. ¿Titoh tiene además alguna habilidad?
7. **Querberos:** ¿qué hacen VINAGRE, LaYahYah, Optimus Teeth y Silvidos del Campanario? En el apartado 4 hay una propuesta para cada uno.
8. **Murallas:** ¿solo decoración (aldea y editor) o también un edificio de verdad en la partida, como en Age of Empires (lo construyen los aldeanos, tiene vida y se puede romper)?
9. **Estatuas:** ¿de quién, además de los héroes y las mascotas?
10. **Nombres que vienen de otros sitios:** el juego está en una dirección pública. "Durotan" es el nombre de un personaje de Warcraft y "Optimus Teeth" juega con Optimus Prime. Seguramente no pase nada, pero conviene que lo decidas tú. Y "TheHitano", con robar y esconderse, se puede leer como el estereotipo de "gitano = ladrón". Si es un mote de la familia, tú decides; si quieres, se le cambia el nombre o las habilidades.

## Fuera de alcance

Niveles y experiencia de los héroes, objetos e inventario, y más de cuatro héroes por raza.

## Plan por PRs (cuando esté aprobado)

1. **Raza por jugador:** en el formato de mapa, la escaramuza y el editor. Las tropas de ahora pasan a ser de los Sergones.
2. **Mecánicas pasivas:** golpe especial cada N golpes, empujar, aturdir, ralentizar, robo de vida, daño en área y regeneración.
3. **Habilidades activas:** botón, recarga y objetivo, con curar, pasar vida, aceite, ladrido y esconderse.
4. **Héroes:** únicos, revivir y elegirlos en la escaramuza. Los cuatro de los Sergones, con Milo siguiendo a Durotan.
5. **Características de raza.**
6. **Lohloboh:** tropas, héroes y Cerbero por datos, con su arte. La IA juega con cualquier raza.
7. **Tropas a distancia** de cada raza y personajes del respeto (estos, con la aldea).
8. **Mascotas y decoraciones** en el editor y en la aldea, y el trigger "cambiar de bando".
9. **Querberos y Sevix** (Fase 8), con su arte, y el equilibrio de las cuatro razas.
