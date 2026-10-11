# Pipeline de arte

1. Modelos 3D low-poly con licencia permitida (CC0: Kenney, Quaternius, etc.) o propios en Blender. Héroes y villanos: modelos propios a partir de un kit modular.
2. Animaciones: del propio pack o de Mixamo (humanoides). Los originales de Mixamo no se redistribuyen: van a `art-source/` (ignorado por git).
3. Render con Blender headless: cámara ortográfica isométrica fija, 8 direcciones (5 y espejo), por animación y fotograma.
4. Postproceso: baja resolución, paleta fija (`tools/art/palette.json`), contorno de 1 px, máscara de color de equipo, atlas + JSON para PixiJS.
5. Terreno, árboles, props e interfaz: paquetes 2D con licencia clara, recoloreados a la paleta.
6. Retratos: pixel art a partir de fotos o dibujos del autor mediante script; IA generativa solo para iconos o fondos, revisados a mano.
7. Todo asset externo se registra en CREDITS.md.

## Cómo se ejecuta

Requisitos: Python 3.13 y los paquetes de `tools/art/requirements.txt` (`bpy` es Blender como módulo de Python; no hace falta instalar Blender aparte).

```bash
python -m venv .venv-art
.venv-art/bin/pip install -r tools/art/requirements.txt     # Windows: .venv-art\Scripts\pip
.venv-art/bin/python tools/art/build.py                      # render + posprocesado -> public/art/
```

Por partes:

- Cada asset tiene su carpeta `art/<id>/` con su ficha `asset.json` (ver `art/README.md`); `tools/art/config.json` solo guarda lo común (tamaño de casilla, direcciones, supermuestreo).
- `tools/art/render.py`: renderiza con Cycles en CPU (EEVEE y Workbench necesitan GPU) cada asset de `art/`, por animación, dirección y fotograma, a 4 veces la resolución final. Para cada fotograma saca el color y una máscara del equipo. Salida en `art-source/renders/` (ignorado por git). También funciona dentro de Blender: `blender -b -P tools/art/render.py -- --only soldado`.
- `tools/art/postprocess.py`: reduce la resolución con media por bloques, cuantiza a la paleta en OKLab, separa la capa de equipo (rampa de 4 grises que el juego tiñe) y añade el contorno de 1 px. Empaqueta en `public/art/<asset>.png` + `.json` (spritesheet de PixiJS con ancla por fotograma y animaciones).
- `tools/art/preview.py`: compone una escena de muestra con un atlas, para comparar estilos sin abrir el juego.
- Opciones de estilo: `--scale` (tamaño de celda: 1 = casilla de 64 px) y `--outline negro|sombra|ninguno`.

## Convenciones

- Escala: 1 casilla = 1 unidad de Blender = 64 px de ancho en pantalla. Cámara inclinada 60° y girada 45° (isométrica 2:1 exacta).
- Los modelos miran hacia -Y. Los edificios no giran (`fixedFacing: 0`) y se alinean con la rejilla.
- Direcciones guardadas: S, SO, O, NO y N. SE, E y NE se dibujan reflejando SO, O y NO en el juego (`meta.mirrored` del atlas).
- Color de equipo: las piezas con material de equipo se renderizan en gris neutro. El juego dibuja la capa `…/equipo` encima de la base y la tiñe con el color del jugador (`src/data/teams.json`).
- Luz: sol principal desde arriba a la izquierda, con sombras, y relleno frontal sin sombras ni luz ambiente. Así cada cara queda de un tono plano y la paleta no produce bandas.
- Nombres de fotograma: `<asset>/<animación>/<dirección>/<n>` y `<asset>/<animación>/<dirección>/<n>/equipo`.

## Modelos de la prueba de concepto

El soldado y la casa son modelos propios construidos por código (`tools/art/models.py`): no tienen licencias de terceros. Desde las sesiones en la nube no se puede descargar de Kenney ni de Quaternius; los modelos externos se añadirán desde el PC del autor. El siguiente paso del pipeline es importar glTF con animaciones.
