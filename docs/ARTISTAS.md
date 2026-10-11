# Guía para artistas

Esta guía es para quien quiera dibujar para Age of Serrano sin saber programar. Si alguna vez has pintado una skin de Minecraft, ya sabes lo más difícil.

Hay tres caminos, de más fácil a más completo:

1. **Pintar la skin de un personaje** (como en Minecraft). Sin instalar nada raro.
2. **Retocar a mano una hoja de sprites** (los dibujos pequeños que se ven en el juego). Sin instalar Python.
3. **Hacer un modelo nuevo en Blockbench** (cajas, como en Minecraft) con sus animaciones.

## Lo que necesitas

| Para | Programa (gratis) |
|---|---|
| Pintar skins y retocar sprites | [Piskel](https://www.piskelapp.com) (en el navegador, sin instalar), LibreSprite o Aseprite |
| Modelos de cajas y animaciones | [Blockbench](https://www.blockbench.net) (en el navegador o instalado) |
| Ver el juego con tus cambios | El proyecto en el ordenador de Mauro (o en el tuyo con Node instalado): `npm run dev` |
| Convertir un modelo en sprites | Python con Blender (`docs/ART_PIPELINE.md`). Si no lo tienes, pásale el modelo a Mauro |

**La paleta.** El juego usa 32 colores fijos. Importa `art/paleta.gpl` en tu editor de píxeles y pinta solo con esos colores:

- en Piskel: en la paleta, "Import" y elige el archivo;
- en Aseprite o LibreSprite: menú de la paleta → "Load palette".

Los 4 magentas del final son el **color de equipo**.

## Cómo está organizado

Cada cosa del juego (un soldado, una casa…) tiene su carpeta en `art/`:

```
art/
  aldeano/
    asset.json      la ficha: nombre, tamaño de cada dibujo, animaciones
    modelo/         el modelo de Blockbench y su skin (skin.png)
    render/         los sprites que se sacan del modelo (no los toques)
    sprites/        tus retoques a mano (mandan sobre los de render/)
```

### El color de equipo: magenta

Lo que pintes en **magenta** (rosa fuerte: mucho rojo y mucho azul, nada de verde) el juego lo pinta del color de cada jugador: azul, rojo, verde… Usa los 4 tonos de magenta de la paleta, del oscuro al claro, para las sombras y las luces de esas partes (túnica, banderas, escudos…).

## Camino 1: pintar la skin de un personaje

El aldeano es un muñeco de cajas con una skin de **64 x 64, igual que las de Minecraft**: misma posición de la cabeza, el cuerpo, los brazos y las piernas. Puedes partir de una skin tuya de Minecraft (solo la capa de abajo, sin la capa del sombrero ni transparencias).

![Dónde va cada parte en la skin](artistas/skin-plantilla.png)

1. Abre `art/aldeano/modelo/skin.png` en Piskel ("Import" → la imagen) o en tu editor.
2. Píntala con la paleta. Lo que quieras que lleve el color del jugador, en magenta.
3. Guárdala con el mismo nombre, en PNG y a tamaño real (100 %, 64 x 64 píxeles).
4. Quien tenga Python instalado convierte el modelo en sprites:
   ```bash
   python tools/art/build.py --only aldeano
   ```
5. `npm run dev`: el juego se abre en el navegador con el aldeano nuevo.

## Camino 2: retocar una hoja de sprites

Una **hoja** es una tira de dibujos (fotogramas) de izquierda a derecha: los pasos de una animación vistos desde una dirección. Se llama `<animación>-<dirección>.png`, por ejemplo `andar-S.png` (andando, mirando al sur, hacia abajo de la pantalla).

1. Copia la hoja que quieras de `render/` a `sprites/` (crea la carpeta si no existe), con el mismo nombre.
2. Ábrela en Piskel, LibreSprite o Aseprite y retócala.
3. Guárdala a tamaño real (100 %) y con el mismo nombre.
4. `npm run dev` (o `npm run art`): el juego usa tu hoja en lugar de la del render. Para volver atrás, borra tu hoja de `sprites/`.

Reglas de las hojas:

- Cada fotograma mide lo que dice `cell` en `asset.json` (el soldado y el aldeano, 48 x 48). La hoja mide eso multiplicado por el número de fotogramas de la animación (`frames`): `andar` del soldado tiene 8, así que 384 x 48.
- Todos los fotogramas en **una sola fila**.
- Cada píxel, o se ve entero o es transparente: nada de semitransparencias ni bordes suavizados.
- Deja al menos un píxel libre alrededor del dibujo y pon los pies en el punto de apoyo (`anchor`):

  ![Celda de 48 x 48 con el punto de apoyo](artistas/celda-48.png)

- Las direcciones SE, E y NE no hace falta dibujarlas: el juego refleja SO, O y NO. Pero si dibujas por ejemplo `andar-E.png`, se usa la tuya.

## Camino 3: un modelo nuevo en Blockbench

1. Abre Blockbench y carga `art/aldeano/modelo/aldeano.bbmodel` como punto de partida. También puedes empezar con "Archivo → Nuevo → Modelo genérico (Generic Model)" con UV de caja (Box UV).
2. Construye con cajas. Medidas de referencia:
   - el aldeano mide 32 píxeles de alto;
   - 16 píxeles de Blockbench son 1 casilla del juego (antes de la escala de `asset.json`);
   - que el personaje mire al **norte**, como en Minecraft.
3. Pinta la textura en Blockbench o en tu editor (skin.png). El color de equipo, en magenta.
4. Animaciones: crea una llamada `andar` y otra `reposo`, en bucle (Loop).
5. Exporta: "Archivo → Exportar → Exportar modelo glTF". Guárdalo en la carpeta del asset, por ejemplo `art/arquero/modelo/arquero.gltf`.
6. Copia `art/aldeano/asset.json` a la carpeta nueva y cambia `id` (igual que el nombre de la carpeta), `name` y `file`.
7. Convierte el modelo en sprites (`python tools/art/build.py --only arquero`) y mira el juego con `npm run dev`.

Si algo no sale bien:

| Pasa esto | Arréglalo así |
|---|---|
| Sale de espaldas | En `asset.json`, `"rotation": 180` (o 0 si ya lo tenía) |
| Sale muy grande o muy pequeño, o cortado arriba | Ajusta `"scale"` en `asset.json` (el aldeano usa 0,42) |
| "El glTF no tiene la animación «andar»" | Ponle ese nombre en Blockbench o indícalo en `asset.json`: `"animations": { "andar": "caminar" }` |
| El color de equipo no cambia | Tiene que ser magenta: mucho rojo y mucho azul, nada de verde |
| Se ve borroso | Exporta a tamaño real (100 %) y sin suavizado |

## Errores y avisos

Cada vez que se empaquetan los sprites (`npm run dev`, `npm run build` o `npm run art`) se comprueba todo. El mensaje dice qué hoja, qué pasa y cómo arreglarlo.

| Tipo | Ejemplos | Qué pasa |
|---|---|---|
| Error | Falta una hoja, mide mal, tiene más o menos fotogramas que `asset.json`, está exportada al 200 % | No se publica hasta arreglarlo |
| Aviso | Colores fuera de la paleta, píxeles semitransparentes, fotogramas vacíos, dibujo que toca el borde | Se publica igual, pero conviene arreglarlo |

## Enviar tu trabajo

Pásale a Mauro la carpeta del asset (o solo los archivos que has cambiado) y él lo sube. Si usas GitHub Desktop, haz una rama nueva y una Pull Request.

Todo lo que no hayas hecho tú (modelos o texturas de internet) tiene que tener una licencia que permita usarlo, y se apunta en `CREDITS.md`.
