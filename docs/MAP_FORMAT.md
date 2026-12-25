# Formato de mapa y misión (versión 8)

Los mapas son archivos JSON legibles. El editor (Fase 5) los creará por ti, pero también se pueden editar a mano. Ejemplo completo: `src/data/maps/prueba.json`.

Una **misión** es un mapa con objetivos (sección [Misiones](#misiones)): mismo archivo, mismo formato. Un mapa sin objetivos es un mapa libre, para escaramuzas, y se gana conquistando. Los mapas pueden llevar además **triggers** (sección [Triggers](#triggers)), **diálogos** (sección [Personajes y diálogos](#personajes-y-diálogos)) y **cinemáticas** (sección [Cinemáticas](#cinemáticas)). Los mapas de versiones anteriores se convierten solos a la 8 al cargarlos (los jugadores de los mapas de antes de la 6 juegan con los Sergones, en los de antes de la 7 cada jugador va en su propio bando, y en los de antes de la 8 los actores de las cinemáticas son solo de la cinemática).

Mapas del juego (`src/data/maps/index.ts`), elegidos con `?mapa=` en la dirección:

- `valle` (por defecto): 96 x 96 casillas, para dos jugadores. Lo hace `tools/maps/generate.ts` y es simétrico respecto al centro: colinas, dos lagos con orilla, un camino entre las bases, bosques, minas de oro, arbustos de bayas, ciervos y cabras. Para rehacerlo o sacar otro: `node tools/maps/generate.ts --size 96 --seed 2026 --name Valle --out src/data/maps/valle.json` y después `npx prettier --write` sobre el archivo. Un test comprueba que el archivo es lo que sale del generador.
- `prueba` (`?mapa=prueba`): 32 x 32, hecho a mano. Lo usan los tests e2e porque sus posiciones no cambian.
- `mision-ejemplo` (`?mapa=mision-ejemplo`): la misión de ejemplo, sobre el mapa de prueba. Hay que construir un cuartel, reunir 300 de oro y destruir el centro urbano del rival (la IA en fácil), con un objetivo secundario (subir un soldado a la colina del sur). Se pierde si cae el centro urbano propio o en el minuto 40. Tiene cuatro triggers de ejemplo: un aviso y un diálogo del narrador al empezar, un aviso al acabar el primer cuartel, una cinemática con un vigía al subir un soldado a la colina (la cámara va hasta el campamento rival) y otra al ganar.
- `aleatorio` (`?mapa=aleatorio&tamano=96&semilla=1`): uno nuevo del mismo generador que Valle (`src/data/map-generator.ts`), de 64, 96, 128 o 192 casillas de lado (pequeño, mediano, grande o enorme). Es lo que da "Aleatorio" en el menú de escaramuza.

```json
{
  "format": "age-of-serrano/mapa",
  "version": 8,
  "name": "Prueba",
  "description": "Texto libre",
  "width": 32,
  "height": 32,
  "terrain": ["hhhh…", "…"],
  "heights": ["1111…", "…"],
  "fog": true,
  "players": [{ "id": 1, "name": "Jugador", "team": "azul", "race": "sergones", "side": 1 }],
  "units": [{ "owner": 1, "kind": "soldado", "x": 3.5, "y": 5.5 }],
  "buildings": [{ "owner": 1, "kind": "centro-urbano", "x": 3, "y": 8 }],
  "nodes": [{ "kind": "arbol", "x": 12, "y": 0 }, { "kind": "mina-oro", "x": 10, "y": 4, "amount": 800 }]
}
```

## Campos

| Campo | Qué es |
|---|---|
| `format`, `version` | Identifican el archivo. Los mapas de versiones antiguas se convierten solos al cargarlos. |
| `width`, `height` | Tamaño en casillas (de 8 a 256). |
| `terrain` | `height` filas de `width` caracteres, una letra por casilla (tabla de abajo). La primera fila es la de arriba del todo del rombo. |
| `heights` | `height + 1` filas de `width + 1` dígitos (0-9): la altura de cada esquina de casilla. Así una casilla puede estar inclinada. |
| `fog` | Niebla de guerra activada (`true`) o no. |
| `author` | Quién lo ha hecho (opcional). |
| `players` | Hasta 8 jugadores: `id` (1-8), nombre, color de equipo (`src/data/teams.json`) `race`, su raza (`src/data/races.json`: `sergones`, `lohloboh`, `querberos` o `sevix`), que dice qué tropas entrena, y `side`, su **bando** (1 a 8): los jugadores del mismo bando son aliados (no se atacan, ven lo mismo, pasan por sus puertas y ganan juntos al acabar con todos los de los otros bandos). Opcional: `resources`, los recursos con los que empieza (por ejemplo `{ "oro": 500 }`); si no se dan, los de `src/data/economy.json`. En una misión, `ai` dice quién lleva la IA y con qué dificultad (`"facil"`, `"normal"` o `"dificil"`; `null` o sin poner, nadie). A un jugador sin IA, `casts: true` le hace usar solo las habilidades de sus unidades cuando les sirven (lo demás lo mandan los triggers): para que un héroe enemigo pelee como tal. `bans` (solo en el JSON) es una lista de tropas y héroes que ese jugador no puede entrenar en el mapa, por ejemplo `["carterista"]`: para quien en la historia ya no está. `age` es la edad en la que empieza (`src/data/ages.json`, por ejemplo `"etapa-serrana"`), con las de antes ya pasadas: entrena y construye lo de esa edad desde el principio; `null` (lo de los mapas de antes de la versión 9), la primera. El primer jugador es siempre quien juega. |
| `units` | Unidades iniciales: dueño, tipo (`src/data/units.json`) y posición en casillas (pueden ser decimales; 3.5 es el centro de la casilla 3). No pueden empezar encima de un edificio o un recurso. Los animales (`ciervo`, `cabra`) y las mascotas que pasean (`karuna`, `nero`, `gansito`, `tritonman`, `chicopercebe`) pueden tener dueño `0`: la naturaleza. Las mascotas de la naturaleza dan vueltas por los alrededores; no se cazan, no se pueden atacar y no cuentan para la partida. |
| `buildings` | Edificios iniciales (opcional): dueño, tipo (`src/data/buildings.json`) y la casilla de su esquina de arriba (`x`, `y` enteros; el centro urbano ocupa de ahí 3 x 3 casillas). Tienen que caber en el mapa, en terreno donde se pueda construir y sin pisar otra cosa. El muelle va en el agua (somera o profunda) pegado a la orilla. `race` (opcional, solo en el JSON) es la raza de la que entrena, si no es la de su dueño: así una misión da a quien juega una aldea de otra raza (`"race": "lohloboh"`). `look` (opcional, solo en el JSON) es la raza de quien lo levantó, si no es la de su dueño: solo cambia el dibujo, para lo que ha tomado otro (`"look": "sergones"` en una casa de Gonzard ocupada por los Sevix). Si un trigger lo cambia de bando, se queda con el estilo que tenía. |
| `nodes` | Recursos (opcional): árboles, minas de oro y arbustos de bayas (`src/data/nodes.json`), con la casilla de su esquina de arriba y, si se quiere, `amount` (lo que tienen, si no es lo normal del tipo). Van en tierra (también en agua somera) y sin pisar otra cosa; los bancos de peces, en el agua. |

| `regions` | Zonas con nombre (opcional): `id` (minúsculas, números y guiones), `name`, y el rectángulo de casillas `x`, `y`, `width`, `height`. Las usan los objetivos de llegar y los triggers. |
| `objectives` | Objetivos de la misión (opcional; sin ninguno, es un mapa libre). Ver [Misiones](#misiones). |
| `defeat` | Cuándo se pierde la misión, además de quedarse sin nada (opcional). Ver [Misiones](#misiones). |
| `variables` | Variables numéricas de los triggers con su valor al empezar (opcional), por ejemplo `{ "oleadas": 0 }`. Ver [Triggers](#triggers). |
| `triggers` | Eventos, condiciones y acciones (opcional). Ver [Triggers](#triggers). |
| `characters`, `dialogs` | Personajes propios del mapa y diálogos que lanzan los triggers (opcional). Ver [Personajes y diálogos](#personajes-y-diálogos). |
| `cinematics` | Cinemáticas que lanzan los triggers (opcional). Ver [Cinemáticas](#cinemáticas). |
| `music` | La música que suena al empezar (opcional): `{ "kind": "synth" }`, la del juego (sintetizada, lo de siempre y lo que se pone si no se dice); `{ "kind": "silence" }`, ninguna; o `{ "kind": "track", "track": "<nombre>", "volume": 0.8 }`, una pista en bucle con su volumen de 0 a 1 (multiplica al de la música del menú; `0.8` si no se pone). La pista se busca en el navegador (subida en el panel de administrador) y si no, en `public/musica/<nombre>.m4a`. Los triggers la cambian con la acción `music`. |

## Misiones

Los objetivos los cumple el primer jugador (el que juega). Cada uno lleva `id`, `text` (lo que lee el jugador) y, si es secundario, `"optional": true`: los secundarios no hacen falta para ganar. Con `"hidden": true` está escondido hasta que un trigger lo enseña (acción `showObjective`): mientras, ni se ve ni cuenta. Se gana al cumplir todos los demás. Un objetivo cumplido queda cumplido aunque luego se deshaga (por ejemplo, gastar el oro reunido).

| `type` | Qué hay que hacer | Campos |
|---|---|---|
| `conquer` | Derrotar a un jugador: que no le queden edificios ni unidades | `player` |
| `destroy` | Que a un jugador no le quede nada de un tipo (edificio o unidad). Tiene que empezar con alguno | `player`, `kind` |
| `build` | Tener edificios acabados de un tipo | `kind`, `count` (1 si no se pone) |
| `units` | Tener tantas unidades de un tipo (contando las que se tienen en ese momento) | `kind`, `count` (1 si no se pone) |
| `gather` | Tener guardado al menos tanto de un recurso | `resource`, `amount` |
| `reach` | Llevar una unidad a una región (de un tipo, o cualquiera si no se pone `kind`) | `region`, `kind` |
| `survive` | Aguantar hasta un minuto de juego | `minutes` |
| `variable` | Que una variable de los triggers llegue a un valor (un reloj, un contador). Tiene que estar en `variables`; si no se toca, vale lo de su principio | `name`, `op` (`<`, `<=`, `=`, `>=`, `>`), `value` |

Además de quedarse sin edificios ni unidades, se pierde con estas condiciones de `defeat`:

| `type` | Cuándo | Campos |
|---|---|---|
| `timeLimit` | Se acaba el tiempo sin haber cumplido los objetivos | `minutes` |
| `lose` | Se pierde todo lo de un tipo (el centro urbano, más adelante un héroe). Quien juega tiene que empezar con alguno | `kind` |

```json
"players": [
  { "id": 1, "name": "Jugador", "team": "azul", "race": "sergones", "side": 1 },
  { "id": 2, "name": "Rival", "team": "rojo", "ai": "facil", "race": "lohloboh", "side": 2 }
],
"regions": [{ "id": "colina", "name": "La colina del sur", "x": 6, "y": 21, "width": 4, "height": 4 }],
"objectives": [
  { "id": "cuartel", "text": "Construye un cuartel", "type": "build", "kind": "cuartel" },
  { "id": "centro-rival", "text": "Destruye el centro urbano del rival", "type": "destroy", "player": 2, "kind": "centro-urbano" },
  { "id": "colina", "text": "Sube un soldado a la colina del sur", "type": "reach", "region": "colina", "kind": "soldado", "optional": true }
],
"defeat": [{ "type": "lose", "kind": "centro-urbano" }, { "type": "timeLimit", "minutes": 40 }]
```

Al cargar una misión se comprueba todo lo que nombra (jugadores, regiones, tipos, recursos) y los errores salen en español. En la partida, la misión se cuenta al empezar (nombre, autor, descripción, objetivos y cuándo se pierde), los objetivos con su estado están en el menú de la partida, se avisa al cumplir uno y la pantalla del final dice por qué se ha ganado o perdido. Todo esto lo edita el panel "Jugadores y misión" del editor. Los diálogos y las cinemáticas llegan más adelante en la Fase 6.

## Triggers

Al estilo de los de Warcraft III: **cuando** pasa algo (el evento), **si** se cumplen sus condiciones, **hace** sus acciones, en orden. Se miran en cada tick de la simulación, en el orden del archivo, y son deterministas: la misma partida da siempre lo mismo, también al guardar y cargar.

```json
"variables": { "oleadas": 0 },
"triggers": [
  {
    "id": "emboscada",
    "name": "Emboscada en la colina",
    "event": { "type": "enterRegion", "region": "colina", "player": 1, "kind": "soldado" },
    "conditions": [{ "type": "variable", "name": "oleadas", "op": "=", "value": 0 }],
    "actions": [
      { "type": "spawn", "player": 2, "kind": "soldado", "count": 3, "region": "bosque" },
      { "type": "order", "player": 2, "from": "bosque", "to": "colina", "attack": true },
      { "type": "setVariable", "name": "oleadas", "op": "add", "value": 1 },
      { "type": "message", "text": "¡Una emboscada!" }
    ]
  }
]
```

Cada trigger lleva `id` (minúsculas, números y guiones), `name` (opcional), `event`, `conditions` (opcional) y `actions`. Además, `enabled` (activo al empezar; `true` si no se pone) y `once` (se desactiva al saltar; `true` si no se pone: con `false` salta cada vez).

En los eventos y las acciones, `player` es el id de un jugador o `0`, la naturaleza (los animales). `kind` es un tipo de unidad (o de edificio donde se dice); si no se pone o es `null`, vale cualquiera.

**Eventos** (`event`):

| `type` | Salta | Campos |
|---|---|---|
| `start` | Al empezar la partida | — |
| `time` | Al llegar a ese segundo; con `repeat`, cada tantos segundos | `seconds`, `repeat` (`false` si no se pone) |
| `enterRegion` | Al entrar en la región una unidad del jugador cuando no había ninguna (las que ya están al empezar no cuentan) | `region`, `player`, `kind` |
| `unitDies` | Al morir una unidad del jugador (también un animal cazado, con `player` 0) | `player`, `kind` |
| `buildingBuilt` | Al acabar el jugador un edificio (de un tipo, o cualquiera) | `player`, `kind` |
| `resource` | Al llegar el jugador a tener tanto de un recurso | `player`, `resource`, `amount` |
| `variable` | Al pasar a cumplirse una comparación de una variable | `name`, `op`, `value` |
| `missionEnd` | Al acabar la partida para quien juega, con victoria o con derrota. Se mira después de los demás triggers del tick, así que ve también el final que decidan ellos; sirve para la cinemática del final | `result` (`victoria` o `derrota`) |

Los que saltan "al pasar a cumplirse algo" (`enterRegion`, `resource`, `variable`) saltan otra vez si deja de cumplirse y vuelve a cumplirse (con `once: false`).

**Condiciones** (`conditions`, todas tienen que cumplirse). `op` es `<`, `<=`, `=`, `>=` o `>`:

| `type` | Qué compara | Campos |
|---|---|---|
| `variable` | El valor de una variable | `name`, `op`, `value` |
| `count` | Cuántas unidades tiene el jugador (o, con `kind`, unidades y edificios de ese tipo), en una región o en todo el mapa | `player`, `kind`, `region` (todo el mapa si no se pone), `op`, `value` |
| `resource` | Cuánto tiene de un recurso | `player`, `resource`, `op`, `value` |

**Acciones** (`actions`, en orden):

| `type` | Qué hace | Campos |
|---|---|---|
| `spawn` | Crea unidades del jugador en la región (hasta 50), una por casilla, del centro hacia fuera | `player`, `kind`, `count`, `region` |
| `order` | Manda sus unidades (de un tipo y de una región, o todas) al centro de otra región, atacando por el camino o no. La orden se da en el tick siguiente, como las del jugador | `player`, `kind`, `from` (opcional), `to`, `attack` (`false` si no se pone) |
| `showObjective` | Enseña un objetivo escondido; desde entonces cuenta | `objective` |
| `message` | Un aviso en pantalla (los diálogos con retrato y voz llegan después) | `text` |
| `setVariable` | Da un valor a una variable (`set`) o le suma (`add`) | `name`, `op` (`set` si no se pone), `value` |
| `enableTrigger` | Activa o desactiva un trigger | `trigger`, `enabled` (`true` si no se pone) |
| `victory`, `defeat` | Acaba la partida: gana o pierde quien juega | — |
| `dialog` | Lanza un diálogo del mapa (sale en pantalla sin parar la partida) | `dialog` |
| `cinematic` | Pone una cinemática del mapa (la partida se para mientras dura) | `cinematic` |
| `music` | Cambia la música (la del juego, ninguna o una pista con su volumen, como el campo `music` del mapa) pasando de una a otra en `fade` segundos. Se guarda en la partida: al cargar, suena la que sonaba | `music`, `fade` (de 0 a 30; `2` si no se pone) |
| `changeOwner` | Cambia de bando: las unidades del jugador (de un tipo y de una región, o todas) pasan a otro, con las mascotas de los héroes que se pasan; dejan lo que hacían. Con `buildings`, también sus edificios, que devuelven a su dueño de antes lo que tenían en la cola. No se puede pasar a la naturaleza (0), pero sí pasar sus animales a un jugador | `player`, `kind` (opcional), `region` (opcional), `to`, `buildings` (`false` si no se pone) |
| `transform` | Transforma las unidades de un tipo del jugador (de una región, o todas) en otro tipo: siguen siendo las mismas y en su sitio, pero enteras de vida, paradas y sin estados ni esperas. Las dos tienen que ir por el mismo sitio (tierra o agua) | `player`, `kind`, `region` (opcional), `to` (el tipo nuevo) |
| `terrain` | Cambia el terreno de la región: sus casillas de `from` (o todas, si no se pone) pasan a ser de `terrain` (la letra del terreno). Quien se queda sin suelo cae y muere (las unidades de tierra en agua profunda, lava o roca; los barcos en tierra), y cuenta para "al morir una unidad" en el tick siguiente. Para que caiga un puente: `from` `b`, `terrain` `p` | `region`, `terrain`, `from` (opcional) |
| `building` | Pone un edificio acabado del jugador en la región, lo más cerca de su centro que quepa sin pisar a nadie (si no cabe, nada). Para lo que aparece a mitad de partida: las puertas malditas, una torre enemiga… | `player`, `kind`, `region` |
| `burn` | Quema el bosque de la región: los árboles (lo que da madera) cuyo centro cae dentro desaparecen y por ahí ya se pasa. Lo demás (minas, bayas, edificios, unidades) se queda. En la partida, cada árbol quemado que se ve arde unos segundos. Para que quede ceniza, otra acción `terrain` en la misma región | `region` |
| `resources` | Da recursos a un jugador o, con `amount` negativo, se los quita (sin bajar de 0). Para un premio o para pagar algo de la historia (el gran lanzallamas del M06) | `player`, `resource`, `amount` (de −100 000 a 100 000, sin 0) |

Al cargar el mapa se comprueba lo que nombran los triggers (regiones, jugadores, tipos, recursos, variables declaradas, objetivos y otros triggers) y que todo objetivo escondido lo enseñe algún trigger.

## Personajes y diálogos

Los diálogos los lanzan los triggers (acción `dialog`). Salen arriba a la izquierda con el retrato, el nombre y el texto de quien habla, sin parar la partida. Cada línea dura lo que su audio o, si no tiene (o no se encuentra el archivo), lo que se tarda en leerla; un toque pasa a la siguiente.

```json
"characters": [
  { "id": "vigia", "name": "Vigía", "portrait": { "unit": "soldado", "team": "azul" } }
],
"dialogs": [
  {
    "id": "colina",
    "name": "Desde la colina",
    "lines": [
      { "character": "vigia", "text": "¡Desde aquí arriba se ve su campamento!", "audio": "mision-ejemplo-colina-01" },
      { "character": "narrador", "text": "Ya sabes dónde está el centro urbano rival." }
    ]
  }
]
```

- **Personajes** (`characters`): `id`, `name` y `portrait`. El retrato puede ser el de un tipo de unidad con un color de equipo (`{ "unit": "soldado", "team": "azul" }`; azul si no se pone el color), una imagen de pixel art de `public/retratos/<image>.png` (`{ "image": "abuela" }`) o ninguno (`null`). Además de los del mapa están los del juego, en `src/data/characters.json` (por ahora, el `narrador`); un personaje del mapa no puede tener el id de uno del juego. Ahí irán los de la familia (`docs/FAMILY_EASTER_EGGS.md`) cuando se sepan.
- **Diálogos** (`dialogs`): `id`, `name` (opcional) y sus `lines`. Cada línea lleva `character` (un personaje del mapa o del juego), `text` y, si está grabada, `audio`.
- **Voces:** `audio` es un nombre estable (minúsculas, números y guiones) del archivo `public/voces/<audio>.m4a`, en AAC (comprimido y lo reproduce cualquier navegador, también el del iPad). Para que no se pisen entre misiones, mejor `<mapa>-<diálogo>-<número>`, por ejemplo `mision-ejemplo-colina-01`. Si el archivo no está, la línea sale solo con el subtítulo: se puede escribir todo y grabar después.

Al cargar el mapa se comprueba que quien habla existe, que los retratos de unidad nombran una unidad y un color que existen y que los triggers lanzan diálogos que existen.

## Cinemáticas

Escenas con la partida parada: franjas negras arriba y abajo, la cámara que se mueve sola, personajes que andan, subtítulos con voz, fundidos, sonidos y música. Las lanzan los triggers (acción `cinematic`): al empezar (evento `start`), al cumplir un hito (cualquier otro evento) o al acabar (evento `missionEnd`; la pantalla del final sale cuando termina). Un toque (o Esc, Espacio o Intro) la salta. Mientras dura se ve todo el mapa, sin niebla; al acabar, la cámara vuelve a donde estaba.

```json
"cinematics": [
  {
    "id": "colina",
    "name": "Desde la colina",
    "actors": [
      { "id": "vigia", "kind": "soldado", "team": "azul", "x": 7.5, "y": 22.5 },
      { "id": "guardia", "kind": "soldado", "team": "azul", "x": 9.5, "y": 21.5, "fromMap": true }
    ],
    "events": [
      { "type": "fade", "at": 0, "duration": 1, "to": 0 },
      { "type": "camera", "at": 0, "x": 8, "y": 23 },
      { "type": "show", "at": 0, "actor": "vigia" },
      { "type": "move", "at": 0.5, "duration": 1.5, "actor": "vigia", "x": 9.5, "y": 23.5 },
      { "type": "line", "at": 1, "duration": 3, "character": "vigia", "text": "¡Se ve su campamento!" },
      { "type": "camera", "at": 3.5, "duration": 3, "x": 26, "y": 24 },
      { "type": "sound", "at": 6.5, "sound": "alarma" }
    ]
  }
]
```

- **Actores** (`actors`, hasta 20): personajes solo de la cinemática, con el sprite de un tipo de unidad (`kind`), un color (`team`, azul si no se pone) y dónde están al empezar (`x`, `y`, coordenadas de mapa). Empiezan escondidos. No son unidades: no cambian la partida.
  - Con `fromMap: true` (`false` si no se pone), el actor **hace de una tropa del mapa**: al empezar la cinemática, la unidad de su tipo más cerca de donde empieza el actor (a una casilla o menos) no se dibuja mientras dura, para que no se vea dos veces; cada unidad, para un solo actor. Al acabar, la unidad sigue donde estaba (la cinemática no mueve la partida). Si para entonces no hay ninguna (se ha ido o ha muerto), el actor sale igual. Es lo que pone el editor con **"🎬 Con lo que se ve"**.
- **Eventos** (`events`, hasta 200): cada uno pasa en su segundo (`at`, desde que empieza); los que tienen `duration` duran eso. Dura hasta que acaba su último evento (como mucho 300 s).

| `type` | Qué hace | Campos |
|---|---|---|
| `camera` | Lleva la cámara a un punto del mapa, despacio al empezar y al acabar (la primera vez, de golpe) | `x`, `y`, `duration` (0 si no se pone), `zoom` (0,5, 1, 2, 3 o 4; 1 si no se pone) |
| `show`, `hide` | Enseña o esconde un actor | `actor` |
| `move` | Lleva a un actor andando hasta un punto, en línea recta | `actor`, `x`, `y`, `duration` |
| `animate` | Una animación del actor durante un rato: `andar`, `trabajar`, `atacar` o `hablar` (si su sprite no la tiene, se queda quieto) | `actor`, `anim`, `duration` |
| `line` | Una línea de diálogo como subtítulo, con su voz si la tiene (como en los diálogos) | `character`, `text`, `audio` (opcional), `duration` |
| `fade` | Fundido a negro (`to` 1) o desde negro (`to` 0) | `to`, `duration` |
| `sound` | Un efecto de sonido del juego (`src/data/sounds.json`) | `sound` |
| `explosion` | Una explosión en un punto del mapa: fogonazo, bola de fuego, chispas, escombros y humo, con el sonido `explosion` | `x`, `y`, `size` (0,5 a 3; `1`) |
| `music` | Para la música de la misión o la vuelve a poner | `play` |
| `track` | Pone la música propia de la cinemática: esa pista en bucle (`null`, ninguna) con su volumen, entrando en `fade` s (y la de antes saliendo). Mientras suena, la de la misión calla, y al acabar la cinemática vuelve donde iba. La misma pista con otro volumen solo cambia el volumen (en `fade` s). Con `duck` por debajo de 1, mientras hay una línea de diálogo (desde 0,4 s antes hasta 0,8 s después) baja a esa parte | `track`, `volume` (0 a 1; `0.8`), `fade` (0 a 30; `1`), `duck` (0 a 1; `1`, no baja) |
| `musicVolume` | Un tramo de volumen: lleva el de la música propia de la cinemática a `to` en `duration` s | `to` (0 a 1), `duration` |
| `image` | Una ilustración a pantalla completa (`ilustraciones/<image>.jpg`, del navegador o de `public/`), encima del mapa y debajo de los subtítulos, con un movimiento lento mientras dura (`effect`: `quieta`, `acercar`, `alejar`, `izquierda` o `derecha`). Entra en `fade` s; si otra empieza antes de que acabe (o justo al acabar), se queda entera debajo hasta que la otra ha entrado; si no, se va en `fade` s (como mucho, la mitad de lo que dura) | `image` (minúsculas, números y guiones; hasta 60), `duration`, `effect` (`quieta`), `fade` (0 a 5; `1`) |

Lo que se ve en cada instante sale solo del tiempo (`src/game/cinematic.ts`): la misma cinemática en el mismo segundo da siempre lo mismo. La simulación solo apunta que se ha lanzado (y se guarda con la partida); como no avanza mientras dura, no cambia lo que pasa en ella.

Al cargar el mapa se comprueba que los actores son de tipos y colores que existen, que los eventos nombran actores de la cinemática, que los puntos están dentro del mapa, que quien habla existe, que los sonidos son del juego y que los triggers ponen cinemáticas que existen.

## Paquete de misión

Para llevar una misión con sus voces y retratos, el editor la exporta en un **paquete**: un `.zip` (sin comprimir: las voces y los PNG ya lo están) con

```
mapa.json                  el mapa, en este formato
voces/<audio>.m4a          la voz de cada línea que la tenga
retratos/<image>.png       los retratos dibujados de quien habla
musica/<pista>.m4a         la música del mapa y la de sus triggers (.mp3 o .wav si es así)
ilustraciones/<image>.jpg  las ilustraciones de sus cinemáticas
```

Al importarlo, el editor guarda las voces y los retratos en el navegador (IndexedDB, `age-of-serrano-archivos`) con esas mismas rutas, y la partida los busca ahí antes que en `public/`. Se leen también los `.zip` comprimidos (deflate), como los que hacen las herramientas del sistema, y los que llevan todo dentro de una carpeta. Solo se toman voces `.m4a` (AAC), retratos `.png`, música e ilustraciones `.jpg` con nombre estable y contenido de verdad; lo demás se deja fuera.

## Campañas

Una campaña es una lista de misiones en orden: cada una se abre al ganar la anterior. Su guion va en un JSON aparte (`campana.json`) que nombra sus mapas por id; los mapas son mapas normales (de este formato) y solo se juegan dentro de su campaña, no en la escaramuza. Las del juego están en `src/data/campaigns/<id>/`, una carpeta por campaña con su `campana.json` y un `<id del mapa>.json` por misión: el juego toma todas las carpetas que haya (en orden de nombre). Una exportada del editor se mete con `node tools/campaigns/install.ts` (`docs/EDITOR.md`, "Meter una campaña en el juego").

Campañas del juego: `durotan` (la de la historia, que se va llenando misión a misión; el estado de cada mapa, en `docs/MAPAS.md`) y `ejemplo` (tres misiones cortas que usan los tests). Los mapas de Durotan los sacan scripts de `tools/campaign-maps/` (uno por mapa, sobre el kit de `sketch.ts`): `node tools/campaign-maps/<mapa>.ts` vuelve a escribir su JSON, con el nombre de voz fijo de cada línea (`<mapa>-<diálogo>-<número>`, el que sugiere el editor) para que lo grabado en el panel siga enganchado aunque el mapa cambie.

```json
{
  "format": "age-of-serrano/campana",
  "version": 1,
  "id": "ejemplo",
  "name": "Campaña de ejemplo",
  "description": "Tres misiones cortas…",
  "author": "Age of Serrano",
  "nodes": [
    { "type": "mision", "map": "la-llegada" },
    { "type": "mision", "map": "el-cuartel" },
    { "type": "mision", "map": "el-asalto" }
  ]
}
```

| Campo | Qué es |
|---|---|
| `id` | Minúsculas, números y guiones. Va en la dirección (`?campana=ejemplo&mision=2`) y en el progreso guardado |
| `name`, `description`, `author` | Lo que enseña el menú de campaña (descripción y autor, opcionales) |
| `nodes` | Los pasos en orden (de 1 a 40), cada uno con el id de su mapa (`map`; cada mapa, una vez): `mision` (se juega; con `aldea: true`, al ganarla se pasa por la aldea) o `escena` (no se juega: se ve la **primera cinemática** de su mapa y sigue la campaña; el mapa tiene que tener alguna) |

- Las cinemáticas de antes y después de cada misión van en su propio mapa: un trigger "al empezar" y otro "al acabar la partida" (victoria) con la acción de cinemática.
- Las de **entre misiones** (un salto de años, un viaje, un final) van en una `escena`: su mapa se carga sin sus triggers, con negro hasta que empieza la cinemática y al acabar, y cuando acaba (o se salta) queda **vista** como una misión ganada y se pasa al paso siguiente (si era el último, a la portada). Puede ser una cinemática de ilustraciones con el narrador (eventos `image`) o una con el motor del juego en un mapa decorado. Las escenas no cuentan en "Misión 2 de 3".
- Al ganar una misión se apunta en el navegador (`age-of-serrano/campanas`: los ids de mapa ganados de cada campaña) y la pantalla del final ofrece **"Siguiente misión"**; al perder, **"Reintentar"**. Las ganadas se pueden repetir desde el menú.
- Una partida guardada en una misión de campaña recuerda cuál era: al ganarla después de cargarla, la campaña sigue igual.
- `version` sube con cada cambio del formato, con su migración, como el de los mapas.

## Terrenos

| Letra | Terreno | Tierra | Barcos | Se puede construir | Detalles |
|---|---|---|---|---|---|
| `h` | Hierba | sí | no | sí | matas y alguna flor |
| `t` | Tierra | sí | no | sí | piedrecitas |
| `a` | Arena | sí | no | sí | piedrecitas |
| `r` | Roca | no | no | no | grietas |
| `s` | Agua somera | sí | sí | no | ondas |
| `p` | Agua profunda | no | sí | no | ondas |
| `c` | Ceniza | sí | no | sí | escoria y alguna brasa |
| `l` | Lava | no | no | no | costra; brilla y late |
| `v` | Agua hirviendo | no | no | no | burbujas; ondula como el agua |
| `b` | Puente | sí | no | no | tablas atravesadas y, en los lados sin puente, barandilla |

Los terrenos se definen en `src/data/terrains.json`: para añadir uno basta con una entrada nueva con su letra. `detail` (opcional: `matas`, `piedras`, `grietas`, `olas`, `brasas`, `costra`, `burbujas` o `tablas`) son los detalles que se dibujan en algunas de sus casillas; solo se ven, no cambian nada de la partida. `scatter` (opcional) reparte por sus casillas dibujos de la hoja `art/detalles-suelo` (matas, flores, matorrales, piedras…), como mucho uno en cada una: `sprite` es la animación de la hoja, `chance` en qué parte de las casillas sale (de 0 a 1) y `patchy` si sale a rodales; tampoco cambian nada. `liquid` (opcional: `hirviendo` o `lava`) lo dibuja como un líquido aunque no se navegue: el agua hirviendo, como el agua (con espuma en la orilla, sin peces); la lava, brillando y latiendo, sin espuma. La ceniza, la lava y el agua hirviendo son los terrenos de Surtur: el agua hirviendo no se navega, porque deshace los barcos. El **puente** es un tablero plano a la altura del agua (sus esquinas, como las del agua, a la altura 0): se cruza a pie, no se construye encima y los barcos no pasan por debajo. Las tablas van atravesadas al puente, que va hacia donde hay más casillas de puente seguidas. Para que caiga, la acción `terrain` lo cambia por agua profunda.

## Edificios y recursos

| Tipo | Qué es | Casillas | Lo que da |
|---|---|---|---|
| `centro-urbano` | Centro urbano | 3 x 3 | +15 de población; se deja todo |
| `casa` | Casa | 2 x 2 | +10 de población |
| `almacen` | Almacén | 2 x 2 | se deja madera y oro |
| `granero` | Granero | 2 x 2 | se deja comida |
| `granja` | Granja | 2 x 2 | comida sin fin para un aldeano; se pisa |
| `muelle` | Muelle (en el agua, junto a la orilla) | 2 x 2 | entrena barcos pesqueros; solo los barcos dejan comida en él |
| `mercado` | Mercado | 3 x 3 | compra y vende comida y madera por oro (los precios, en `src/data/economy.json`) |
| `cuartel` | Cuartel | 3 x 3 | entrena la infantería |
| `campo-de-tiro` | Campo de tiro | 3 x 3 | entrena la tropa a distancia (Pistolero, Colmillar, BlodPum, Orbital) |
| `establo` | Establo | 3 x 3 | entrena la caballería (Jinete, Jinete de Caos, PortaPlagas, OCNO) |
| `herreria` | Herrería | 3 x 3 | investiga el equipo, la munición, el peto y la barda |
| `taller-de-asedio` | Taller de asedio | 3 x 3 | entrena el ariete y la catapulta (desde la Etapa Serrana) |
| `fortaleza` | Fortaleza: acabada, tira 4 flechas por andanada (9 de perforación cada 2 s) a 7 casillas de su borde; 4000 de vida | 4 x 4 | investiga Saeteras y Muros de sillería |
| `torre` | Torre de vigilancia: acabada, dispara a las tropas enemigas a 6 casillas de su borde (8 de perforación cada 2 s); 750 de vida, las flechas casi no le hacen nada | 2 x 2 | nada |
| `puertas-malditas` | Puertas malditas de los Querberos: no se construyen ni se pueden atacar; se ponen en el mapa o con la acción `building` | 3 x 3 | nada |
| `gran-lanzallamas` | Gran lanzallamas de Gonzard (un carro con un depósito de cobre y una boca de dragón): como las puertas malditas, no se construye ni se puede atacar; aparece con la acción `building` | 3 x 3 | nada |
| `totem-del-culto` | Tótem del culto querbero (un poste con una calavera de lobo de ojos rojos): tiene vida (700) y se rompe, pero no se construye; las flechas casi no le hacen nada | 2 x 2 | nada |
| `teletransportador` | Teletransportador sevix (un anillo de pie con un portal de energía, sobre una plataforma de seis lados): tiene vida (1500) y se rompe, pero no se construye; las flechas casi no le hacen nada | 3 x 3 | nada |
| `observatorio` | Observatorio viejo (una torre redonda de piedra con cúpula de cobre, telescopio y la bandera del equipo en un mástil): no se construye ni se puede atacar; ve 9 casillas | 3 x 3 | nada |
| `arbol` | Árbol | 1 x 1 | 100 de madera |
| `arbol-seco` | Árbol seco (el de Surtur) | 1 x 1 | 100 de madera |
| `mina-oro` | Mina de oro | 2 x 2 | 1500 de oro |
| `arbusto-bayas` | Arbusto de bayas | 1 x 1 | 200 de comida |
| `carne` | Carne de un animal cazado (se puede pisar; no suele ponerse en el mapa) | 1 x 1 | la comida del animal |
| `pez` | Banco de peces (en el agua: lo pescan los barcos) | 1 x 1 | 250 de comida |
| `cristales` | Cristales del Yacimiento: un adorno que no se recoge y no deja pasar | 1 x 1 | nada |

Animales (en `units`, normalmente con dueño `0`):

| Tipo | Qué es | Comida al cazarlo |
|---|---|---|
| `ciervo` | Caza: da vueltas por su zona | 100 |
| `cabra` | Ganado: es del jugador que se le acerque y engorda 10 por minuto | de 50 a 150 |

Los valores son provisionales hasta el equilibrado (final de la Fase 4).

## Coordenadas

La casilla `(i, j)` es el carácter `i` de la fila `j` de `terrain`. En pantalla, al aumentar `i` se baja hacia la derecha y al aumentar `j` se baja hacia la izquierda.
