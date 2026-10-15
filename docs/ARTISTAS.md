# Guía para artistas

Esta guía es para quien quiera dibujar para Age of Serrano sin saber programar. Si alguna vez has pintado una skin de Minecraft, ya sabes lo más difícil.

Hay tres caminos, de más fácil a más completo:

1. **Pintar la skin de algo del juego** (como en Minecraft): personajes, animales, árboles, minas y edificios. Sin instalar nada raro.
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

## Camino 1: pintar una skin

Casi todo lo que se ve en el juego es un muñeco de cajas con su **skin**, igual que en Minecraft. Cada caja se despliega en una cruz: arriba y abajo en la fila de encima; delante, los lados y detrás, debajo.

El aldeano tiene una skin de **64 x 64 con la misma distribución que las de Minecraft** (cabeza, cuerpo, brazos y piernas en el mismo sitio). Puedes partir de una skin tuya de Minecraft: solo la capa de abajo, sin la capa del sombrero ni transparencias.

![Dónde va cada parte en la skin del aldeano](artistas/skin-plantilla.png)

Cada plantilla tiene, en su carpeta `modelo/`, la skin (`skin.png`) y una **guía** (`guia.png`): la skin en grande con el nombre de cada caja y de cada cara. En los edificios, árboles, minas y arbustos, lo que sale oscurecido en la guía no se ve nunca en el juego: no hace falta pintarlo.

| Plantilla | Skin | Guía |
|---|---|---|
| Aldeano | 64 x 64 | [`art/aldeano/modelo/guia.png`](../art/aldeano/modelo/guia.png) |
| Ciervo | 64 x 64 | [`art/ciervo/modelo/guia.png`](../art/ciervo/modelo/guia.png) |
| Cabra | 64 x 32 | [`art/cabra/modelo/guia.png`](../art/cabra/modelo/guia.png) |
| Árbol | 64 x 64 | [`art/arbol/modelo/guia.png`](../art/arbol/modelo/guia.png) |
| Arbusto de bayas | 64 x 32 | [`art/arbusto-bayas/modelo/guia.png`](../art/arbusto-bayas/modelo/guia.png) |
| Carne (de un animal cazado) | 64 x 32 | [`art/carne/modelo/guia.png`](../art/carne/modelo/guia.png) |
| Mina de oro | 128 x 64 | [`art/mina-oro/modelo/guia.png`](../art/mina-oro/modelo/guia.png) |
| Centro urbano | 256 x 128 | [`art/centro-urbano/modelo/guia.png`](../art/centro-urbano/modelo/guia.png) |
| Casa | 128 x 128 | [`art/casa/modelo/guia.png`](../art/casa/modelo/guia.png) |
| Almacén | 128 x 128 | [`art/almacen/modelo/guia.png`](../art/almacen/modelo/guia.png) |
| Granero | 128 x 128 | [`art/granero/modelo/guia.png`](../art/granero/modelo/guia.png) |
| Granja | 128 x 128 | [`art/granja/modelo/guia.png`](../art/granja/modelo/guia.png) |

Por ejemplo, la guía del ciervo:

![Guía de la skin del ciervo](../art/ciervo/modelo/guia.png)

1. Abre la skin (por ejemplo `art/ciervo/modelo/skin.png`) en Piskel ("Import" → la imagen) o en tu editor, con la guía al lado.
2. Píntala con la paleta. Lo que quieras que lleve el color del jugador (banderas, túnicas…), en magenta.
3. Guárdala con el mismo nombre, en PNG y al mismo tamaño (100 %).
4. Quien tenga Python instalado convierte el modelo en sprites:
   ```bash
   python tools/art/build.py --only ciervo
   ```
5. `npm run dev`: el juego se abre en el navegador con tu skin.

También puedes abrir el `.bbmodel` de la carpeta `modelo/` en Blockbench y pintar directamente sobre el modelo en 3D.

## Camino 2: retocar una hoja de sprites

Una **hoja** es una tira de dibujos (fotogramas) de izquierda a derecha: los pasos de una animación vistos desde una dirección. Se llama `<animación>-<dirección>.png`, por ejemplo `andar-S.png` (andando, mirando al sur, hacia abajo de la pantalla).

1. Copia la hoja que quieras de `render/` a `sprites/` (crea la carpeta si no existe), con el mismo nombre.
2. Ábrela en Piskel, LibreSprite o Aseprite y retócala.
3. Guárdala a tamaño real (100 %) y con el mismo nombre.
4. `npm run dev` (o `npm run art`): el juego usa tu hoja en lugar de la del render. Para volver atrás, borra tu hoja de `sprites/`.

Reglas de las hojas:

- Cada fotograma mide lo que dice `cell` en `asset.json` (el soldado y el aldeano, 72 x 72). La hoja mide eso multiplicado por el número de fotogramas de la animación (`frames`): `andar` del soldado tiene 8, así que 576 x 72.
- Todos los fotogramas en **una sola fila**.
- Cada píxel, o se ve entero o es transparente: nada de semitransparencias ni bordes suavizados.
- Deja al menos un píxel libre alrededor del dibujo y pon los pies en el punto de apoyo (`anchor`):

  ![Celda de 72 x 72 con el punto de apoyo](artistas/celda-72.png)

- Las direcciones SE, E y NE no hace falta dibujarlas: el juego refleja SO, O y NO. Pero si dibujas por ejemplo `andar-E.png`, se usa la tuya.

## Camino 2b: los iconos de los recursos

Los iconos de la barra de recursos y de los costes de los botones son PNG sueltos en `art/iconos/`: `oro.png`, `madera.png`, `comida.png` y `poblacion.png`.

1. Abre el icono en Piskel, LibreSprite o Aseprite y retócalo, o dibuja uno nuevo.
2. Tiene que medir **24 x 24** píxeles, con la paleta (`art/paleta.gpl`) y sin semitransparencias. Deja un píxel libre alrededor para el contorno negro.
3. Guárdalo con el mismo nombre y `npm run dev`: el juego lo usa.

Si hay un recurso nuevo, su icono se llama como el id del recurso (`src/data/resources.json`). Un test avisa si falta alguno.

## Camino 3: un modelo nuevo en Blockbench

1. Abre Blockbench y carga como punto de partida la plantilla más parecida (`art/<plantilla>/modelo/<plantilla>.bbmodel`): el aldeano para personajes, el ciervo para animales, la casa para edificios. También puedes empezar con "Archivo → Nuevo → Modelo genérico (Generic Model)" con UV de caja (Box UV).
2. Construye con cajas. Medidas de referencia:
   - el aldeano mide 32 píxeles de alto;
   - 16 píxeles de Blockbench son 1 casilla del juego (antes de la escala de `asset.json`): una casa de 2 x 2 casillas mide 32 x 32 píxeles de base;
   - que mire al **norte**, como en Minecraft. En los edificios, la puerta delante (al norte): en el juego se ven delante, su lado izquierdo y el tejado.
3. Pinta la textura en Blockbench o en tu editor (skin.png). El color de equipo, en magenta.
4. Animaciones: crea una llamada `andar` y otra `reposo`, en bucle (Loop).
5. Exporta: "Archivo → Exportar → Exportar modelo glTF". Guárdalo en la carpeta del asset, por ejemplo `art/arquero/modelo/arquero.gltf`.
6. Copia el `asset.json` de la plantilla de la que partiste a la carpeta nueva y cambia `id` (igual que el nombre de la carpeta), `name` y `file`.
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
