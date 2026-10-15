# Formato de mapa (versión 1)

Los mapas son archivos JSON legibles. El editor (Fase 5) los creará por ti, pero también se pueden editar a mano. Ejemplo completo: `src/data/maps/prueba.json`.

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
  "units": [{ "owner": 1, "kind": "soldado", "x": 3.5, "y": 5.5 }]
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
| `units` | Unidades iniciales: dueño, tipo (`src/data/units.json`) y posición en casillas (pueden ser decimales; 3.5 es el centro de la casilla 3). |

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

## Coordenadas

La casilla `(i, j)` es el carácter `i` de la fila `j` de `terrain`. En pantalla, al aumentar `i` se baja hacia la derecha y al aumentar `j` se baja hacia la izquierda.
