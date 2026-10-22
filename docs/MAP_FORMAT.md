# Formato de mapa y misión (versión 4)

Los mapas son archivos JSON legibles. El editor (Fase 5) los creará por ti, pero también se pueden editar a mano. Ejemplo completo: `src/data/maps/prueba.json`.

Una **misión** es un mapa con objetivos (sección [Misiones](#misiones)): mismo archivo, mismo formato. Un mapa sin objetivos es un mapa libre, para escaramuzas, y se gana conquistando. Los mapas pueden llevar además **triggers** (sección [Triggers](#triggers)) y **diálogos** (sección [Personajes y diálogos](#personajes-y-diálogos)). Los mapas de versiones anteriores se convierten solos a la 4 al cargarlos.

Mapas del juego (`src/data/maps/index.ts`), elegidos con `?mapa=` en la dirección:

- `valle` (por defecto): 96 x 96 casillas, para dos jugadores. Lo hace `tools/maps/generate.ts` y es simétrico respecto al centro: colinas, dos lagos con orilla, un camino entre las bases, bosques, minas de oro, arbustos de bayas, ciervos y cabras. Para rehacerlo o sacar otro: `node tools/maps/generate.ts --size 96 --seed 2026 --name Valle --out src/data/maps/valle.json` y después `npx prettier --write` sobre el archivo. Un test comprueba que el archivo es lo que sale del generador.
- `prueba` (`?mapa=prueba`): 32 x 32, hecho a mano. Lo usan los tests e2e porque sus posiciones no cambian.
- `mision-ejemplo` (`?mapa=mision-ejemplo`): la misión de ejemplo, sobre el mapa de prueba. Hay que construir un cuartel, reunir 300 de oro y destruir el centro urbano del rival (la IA en fácil), con un objetivo secundario (subir un soldado a la colina del sur). Se pierde si cae el centro urbano propio o en el minuto 40. Tiene tres triggers de ejemplo: un aviso y un diálogo del narrador al empezar, un aviso al acabar el primer cuartel y un diálogo con un vigía al subir un soldado a la colina.
- `aleatorio` (`?mapa=aleatorio&tamano=96&semilla=1`): uno nuevo del mismo generador que Valle (`src/data/map-generator.ts`), de 64, 96 o 128 casillas de lado. Es lo que da "Aleatorio" en el menú de escaramuza.

```json
{
  "format": "age-of-serrano/mapa",
  "version": 4,
  "name": "Prueba",
  "description": "Texto libre",
  "width": 32,
  "height": 32,
  "terrain": ["hhhh…", "…"],
  "heights": ["1111…", "…"],
  "fog": true,
  "players": [{ "id": 1, "name": "Jugador", "team": "azul" }],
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
| `players` | Hasta 8 jugadores: `id` (1-8), nombre y color de equipo (`src/data/teams.json`). Opcional: `resources`, los recursos con los que empieza (por ejemplo `{ "oro": 500 }`); si no se dan, los de `src/data/economy.json`. En una misión, `ai` dice quién lleva la IA y con qué dificultad (`"facil"`, `"normal"` o `"dificil"`; `null` o sin poner, nadie). El primer jugador es siempre quien juega. |
| `units` | Unidades iniciales: dueño, tipo (`src/data/units.json`) y posición en casillas (pueden ser decimales; 3.5 es el centro de la casilla 3). No pueden empezar encima de un edificio o un recurso. Los animales (`ciervo`, `cabra`) pueden tener dueño `0`: la naturaleza. |
| `buildings` | Edificios iniciales (opcional): dueño, tipo (`src/data/buildings.json`) y la casilla de su esquina de arriba (`x`, `y` enteros; el centro urbano ocupa de ahí 3 x 3 casillas). Tienen que caber en el mapa, en terreno donde se pueda construir y sin pisar otra cosa. El muelle va en el agua (somera o profunda) pegado a la orilla. |
| `nodes` | Recursos (opcional): árboles, minas de oro y arbustos de bayas (`src/data/nodes.json`), con la casilla de su esquina de arriba y, si se quiere, `amount` (lo que tienen, si no es lo normal del tipo). Van en tierra (también en agua somera) y sin pisar otra cosa; los bancos de peces, en el agua. |

| `regions` | Zonas con nombre (opcional): `id` (minúsculas, números y guiones), `name`, y el rectángulo de casillas `x`, `y`, `width`, `height`. Las usan los objetivos de llegar y los triggers. |
| `objectives` | Objetivos de la misión (opcional; sin ninguno, es un mapa libre). Ver [Misiones](#misiones). |
| `defeat` | Cuándo se pierde la misión, además de quedarse sin nada (opcional). Ver [Misiones](#misiones). |
| `variables` | Variables numéricas de los triggers con su valor al empezar (opcional), por ejemplo `{ "oleadas": 0 }`. Ver [Triggers](#triggers). |
| `triggers` | Eventos, condiciones y acciones (opcional). Ver [Triggers](#triggers). |
| `characters`, `dialogs` | Personajes propios del mapa y diálogos que lanzan los triggers (opcional). Ver [Personajes y diálogos](#personajes-y-diálogos). |

## Misiones

Los objetivos los cumple el primer jugador (el que juega). Cada uno lleva `id`, `text` (lo que lee el jugador) y, si es secundario, `"optional": true`: los secundarios no hacen falta para ganar. Con `"hidden": true` está escondido hasta que un trigger lo enseña (acción `showObjective`): mientras, ni se ve ni cuenta. Se gana al cumplir todos los demás. Un objetivo cumplido queda cumplido aunque luego se deshaga (por ejemplo, gastar el oro reunido).

| `type` | Qué hay que hacer | Campos |
|---|---|---|
| `conquer` | Derrotar a un jugador: que no le queden edificios ni unidades | `player` |
| `destroy` | Que a un jugador no le quede nada de un tipo (edificio o unidad). Tiene que empezar con alguno | `player`, `kind` |
| `build` | Tener edificios acabados de un tipo | `kind`, `count` (1 si no se pone) |
| `gather` | Tener guardado al menos tanto de un recurso | `resource`, `amount` |
| `reach` | Llevar una unidad a una región (de un tipo, o cualquiera si no se pone `kind`) | `region`, `kind` |
| `survive` | Aguantar hasta un minuto de juego | `minutes` |

Además de quedarse sin edificios ni unidades, se pierde con estas condiciones de `defeat`:

| `type` | Cuándo | Campos |
|---|---|---|
| `timeLimit` | Se acaba el tiempo sin haber cumplido los objetivos | `minutes` |
| `lose` | Se pierde todo lo de un tipo (el centro urbano, más adelante un héroe). Quien juega tiene que empezar con alguno | `kind` |

```json
"players": [
  { "id": 1, "name": "Jugador", "team": "azul" },
  { "id": 2, "name": "Rival", "team": "rojo", "ai": "facil" }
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

## Paquete de misión

Para llevar una misión con sus voces y retratos, el editor la exporta en un **paquete**: un `.zip` (sin comprimir: las voces y los PNG ya lo están) con

```
mapa.json                  el mapa, en este formato
voces/<audio>.m4a          la voz de cada línea que la tenga
retratos/<image>.png       los retratos dibujados de quien habla
```

Al importarlo, el editor guarda las voces y los retratos en el navegador (IndexedDB, `age-of-serrano-archivos`) con esas mismas rutas, y la partida los busca ahí antes que en `public/`. Se leen también los `.zip` comprimidos (deflate), como los que hacen las herramientas del sistema, y los que llevan todo dentro de una carpeta. Solo se toman voces `.m4a` (AAC) y retratos `.png` con nombre estable y contenido de verdad; lo demás se deja fuera.

## Terrenos

| Letra | Terreno | Tierra | Barcos | Se puede construir |
|---|---|---|---|---|
| `h` | Hierba | sí | no | sí |
| `t` | Tierra | sí | no | sí |
| `a` | Arena | sí | no | sí |
| `r` | Roca | no | no | no |
| `s` | Agua somera | sí | sí | no |
| `p` | Agua profunda | no | sí | no |

Los terrenos se definen en `src/data/terrains.json`: para añadir uno basta con una entrada nueva con su letra.

## Edificios y recursos

| Tipo | Qué es | Casillas | Lo que da |
|---|---|---|---|
| `centro-urbano` | Centro urbano | 3 x 3 | +15 de población; se deja todo |
| `casa` | Casa | 2 x 2 | +10 de población |
| `almacen` | Almacén | 2 x 2 | se deja madera y oro |
| `granero` | Granero | 2 x 2 | se deja comida |
| `granja` | Granja | 2 x 2 | comida sin fin para un aldeano; se pisa |
| `muelle` | Muelle (en el agua, junto a la orilla) | 2 x 2 | entrena barcos pesqueros; solo los barcos dejan comida en él |
| `arbol` | Árbol | 1 x 1 | 100 de madera |
| `mina-oro` | Mina de oro | 2 x 2 | 1500 de oro |
| `arbusto-bayas` | Arbusto de bayas | 1 x 1 | 200 de comida |
| `carne` | Carne de un animal cazado (se puede pisar; no suele ponerse en el mapa) | 1 x 1 | la comida del animal |
| `pez` | Banco de peces (en el agua: lo pescan los barcos) | 1 x 1 | 250 de comida |

Animales (en `units`, normalmente con dueño `0`):

| Tipo | Qué es | Comida al cazarlo |
|---|---|---|
| `ciervo` | Caza: da vueltas por su zona | 100 |
| `cabra` | Ganado: es del jugador que se le acerque y engorda 10 por minuto | de 50 a 150 |

Los valores son provisionales hasta el equilibrado (final de la Fase 4).

## Coordenadas

La casilla `(i, j)` es el carácter `i` de la fila `j` de `terrain`. En pantalla, al aumentar `i` se baja hacia la derecha y al aumentar `j` se baja hacia la izquierda.
