# Formato de mapa (versión 1)

Los mapas son archivos JSON legibles. El editor (Fase 5) los creará por ti, pero también se pueden editar a mano. Ejemplo completo: `src/data/maps/prueba.json`.

Mapas del juego (`src/data/maps/index.ts`), elegidos con `?mapa=` en la dirección:

- `valle` (por defecto): 96 x 96 casillas, para dos jugadores. Lo hace `tools/maps/generate.ts` y es simétrico respecto al centro: colinas, dos lagos con orilla, un camino entre las bases, bosques, minas de oro, arbustos de bayas, ciervos y cabras. Para rehacerlo o sacar otro: `node tools/maps/generate.ts --size 96 --seed 2026 --name Valle --out src/data/maps/valle.json` y después `npx prettier --write` sobre el archivo. Un test comprueba que el archivo es lo que sale del generador.
- `prueba` (`?mapa=prueba`): 32 x 32, hecho a mano. Lo usan los tests e2e porque sus posiciones no cambian.
- `aleatorio` (`?mapa=aleatorio&tamano=96&semilla=1`): uno nuevo del mismo generador que Valle (`src/data/map-generator.ts`), de 64, 96 o 128 casillas de lado. Es lo que da "Aleatorio" en el menú de escaramuza.

```json
{
  "format": "age-of-serrano/mapa",
  "version": 1,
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
| `players` | Hasta 8 jugadores: `id` (1-8), nombre y color de equipo (`src/data/teams.json`). Opcional: `resources`, los recursos con los que empieza (por ejemplo `{ "oro": 500 }`); si no se dan, los de `src/data/economy.json`. |
| `units` | Unidades iniciales: dueño, tipo (`src/data/units.json`) y posición en casillas (pueden ser decimales; 3.5 es el centro de la casilla 3). No pueden empezar encima de un edificio o un recurso. Los animales (`ciervo`, `cabra`) pueden tener dueño `0`: la naturaleza. |
| `buildings` | Edificios iniciales (opcional): dueño, tipo (`src/data/buildings.json`) y la casilla de su esquina de arriba (`x`, `y` enteros; el centro urbano ocupa de ahí 3 x 3 casillas). Tienen que caber en el mapa, en terreno donde se pueda construir y sin pisar otra cosa. El muelle va en el agua (somera o profunda) pegado a la orilla. |
| `nodes` | Recursos (opcional): árboles, minas de oro y arbustos de bayas (`src/data/nodes.json`), con la casilla de su esquina de arriba y, si se quiere, `amount` (lo que tienen, si no es lo normal del tipo). Van en tierra (también en agua somera) y sin pisar otra cosa; los bancos de peces, en el agua. |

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
