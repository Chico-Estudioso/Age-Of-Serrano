# Arte del juego

Una carpeta por asset (unidad, edificio u objeto). El nombre de la carpeta es el id del asset.

```
art/
  soldado/
    asset.json      ficha: nombre, tipo, tamaño de celda, punto de apoyo, animaciones
    modelo/         (pronto) modelo de Blockbench (.bbmodel) y su exportación glTF con la skin
    sprites/        (pronto) hojas de sprites retocadas a mano: tienen prioridad sobre el render
    render/         hojas que genera el render a partir del modelo: no se tocan a mano
```

- Cada hoja es una tira con los fotogramas de izquierda a derecha, una por animación y dirección: `andar-S.png`, `andar-SO.png`… El color de equipo se pinta en magenta.
- Los atlas del juego (`public/art/`) se generan solos con `npm run art`, que también se ejecuta antes de `npm run dev` y `npm run build`: no hace falta Python para eso.
- `asset.json` se comprueba en los tests (`tools/art/asset.ts`); si algo está mal, el error dice qué campo y en qué carpeta.
- Los modelos de la prueba de concepto (soldado y casa) están hechos por código: `"source": { "kind": "procedural" }`.
- Cómo se renderiza y se empaqueta: `docs/ART_PIPELINE.md`. Guía paso a paso para artistas: llegará en `docs/ARTISTAS.md`.
