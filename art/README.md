# Arte del juego

Una carpeta por asset (unidad, edificio u objeto). El nombre de la carpeta es el id del asset.

```
art/
  soldado/
    asset.json      ficha: nombre, tipo, tamaño de celda, punto de apoyo, animaciones
    modelo/         modelo de Blockbench (.bbmodel), su exportación glTF y la skin (skin.png)
    sprites/        hojas retocadas o dibujadas a mano: tienen prioridad sobre las del render
    render/         hojas que genera el render a partir del modelo: no se tocan a mano
```

- Cada hoja es una tira con los fotogramas de izquierda a derecha, una por animación y dirección: `andar-S.png`, `andar-SO.png`… El color de equipo se pinta en magenta.
- Para retocar una hoja: copia `render/andar-S.png` a `sprites/andar-S.png` y edítala con Piskel, LibreSprite o Aseprite. Se usa la de `sprites/` en lugar de la del render; para volver atrás, bórrala.
- Las direcciones SE, E y NE normalmente se dibujan reflejando SO, O y NO. Si dibujas `sprites/andar-E.png`, se usa tal cual y deja de reflejarse.
- Un asset sin modelo (`"source": { "kind": "sprites" }`) tiene todas sus hojas en `sprites/`.
- Los atlas del juego (`public/art/`) se generan solos con `npm run art`, que también se ejecuta antes de `npm run dev` y `npm run build`: no hace falta Python para eso.
- Al empaquetar se comprueban las hojas: si algo está mal (tamaño, número de fotogramas, exportada al 200 %…) el mensaje dice qué hoja, qué pasa y cómo arreglarlo. Los colores fuera de la paleta y los píxeles semitransparentes dan un aviso.
- `asset.json` se comprueba en los tests (`tools/art/asset.ts`); si algo está mal, el error dice qué campo y en qué carpeta.
- El soldado de la prueba de concepto está hecho por código: `"source": { "kind": "procedural" }`.
- Plantillas de cajas con skin al estilo Minecraft, en Blockbench (`<id>.bbmodel`) y en glTF, con su skin (`skin.png`) y la guía de dónde va cada parte (`guia.png`) en `modelo/`:
  - `aldeano/`: humano con skin de Minecraft (64 x 64) y las animaciones "andar", "reposo" y "trabajar" (recoger). Su ficha usa `"source": { "kind": "gltf", "file": "modelo/aldeano.gltf", "scale": 0.42, "rotation": 180 }`;
  - `ciervo/` y `cabra/`: animales con "andar" y "reposo", a la escala del aldeano;
  - `arbol/`, `arbusto-bayas/` y `mina-oro/`: recursos (16 píxeles = 1 casilla, `"scale": 1`); `carne/`: lo que queda de un animal cazado (`"scale": 0.6`);
  - `centro-urbano/`, `casa/`, `almacen/`, `granero/` y `granja/`: edificios (16 píxeles = 1 casilla; la bandera, en magenta; la granja no tiene).
- `iconos/`: los iconos de la barra de recursos y de los costes (`oro.png`, `madera.png`, `comida.png`, `poblacion.png`), PNG de 24 x 24 que se retocan directamente. No es un asset: no lleva `asset.json`.
- Cómo se renderiza y se empaqueta: `docs/ART_PIPELINE.md`. Guía paso a paso para artistas: `docs/ARTISTAS.md`. Paleta para los editores de píxeles: `art/paleta.gpl`.
