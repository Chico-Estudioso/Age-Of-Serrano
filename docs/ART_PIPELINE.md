# Pipeline de arte

1. Modelos 3D low-poly propios en Blockbench (`.bbmodel` y su `.gltf`), o con licencia permitida (CC0: Kenney, Quaternius, etc.) pasados a Blockbench. Héroes y villanos: modelos propios a partir de los de las tropas. Blender solo convierte los modelos en dibujos (punto 3); no se modela en él.
2. Animaciones: del propio pack o de Mixamo (humanoides). Los originales de Mixamo no se redistribuyen: van a `art-source/` (ignorado por git).
3. Render con Blender headless: cámara ortográfica isométrica fija, 8 direcciones (5 y espejo), por animación y fotograma.
4. Acabado y postproceso: al dibujar el modelo se redondea y se le pone textura (`tools/art/finish.py`); después, baja resolución, los 96 colores que mejor lo pintan, contorno de 1 px, máscara de color de equipo, atlas + JSON para PixiJS.
5. Terreno, árboles, props e interfaz: paquetes 2D con licencia clara, recoloreados a la paleta.
6. Retratos: pixel art a partir de fotos o dibujos del autor mediante script; IA generativa solo para iconos o fondos, revisados a mano.
7. Todo asset externo se registra en CREDITS.md.

## Cómo se ejecuta

Hay dos pasos, y el segundo no necesita Python:

1. **Render** (solo cuando cambia un modelo): de `art/<id>/` a las hojas de sprites `art/<id>/render/<animación>-<dirección>.png`. Necesita Python 3.13 y los paquetes de `tools/art/requirements.txt` (`bpy` es Blender como módulo de Python; no hace falta instalar Blender aparte). También funciona en las sesiones de Claude en la nube: se instala con `pip` (unos 400 MB) y da los mismos dibujos (comprobado con la cabra: ni un píxel distinto).
2. **Empaquetado** (automático): de las hojas a los atlas del juego `public/art/<id>.png` + `.json`. Lo hace `npm run art` (`tools/art/pack.ts`, en Node) y se ejecuta solo antes de `npm run dev` y de `npm run build`, también al publicar. Los atlas no se guardan en git. De paso hace los retratos de las razas para los menús (`public/art/razas/<raza>.png`): el primer fotograma de reposo mirando al sur de la unidad que dice `portrait` en `src/data/races.json`, recortado y con el color del equipo en oro.

```bash
python -m venv .venv-art
.venv-art/bin/pip install -r tools/art/requirements.txt     # Windows: .venv-art\Scripts\pip
.venv-art/bin/python tools/art/build.py                      # render + posprocesado -> art/<id>/render/ (--only aldeano: solo uno)
npm run art                                                  # hojas -> public/art/ (también lo hace npm run dev)
```

Por partes:

- Cada asset tiene su carpeta `art/<id>/` con su ficha `asset.json` (ver `art/README.md`); `tools/art/config.json` solo guarda lo común (tamaño de casilla, direcciones, supermuestreo).
- Modelos glTF (`"source": { "kind": "gltf" }`), por ejemplo exportados de Blockbench (`tools/art/gltf.py`):
  - la textura se ve nítida (pixel art) y lo pintado en magenta pasa a gris para el color, con su máscara de equipo;
  - cada animación del glTF se reproduce por su nombre, el mismo que en `asset.json` o el que diga `source.animations`;
  - lo que no se mueve en una animación vuelve a su pose de reposo, la del propio glTF (un gancho del importador de Blender la guarda antes de que cree las animaciones, que dejan los objetos en la pose de una de ellas);
  - `scale` ajusta el tamaño (Blockbench exporta 16 píxeles por unidad: los de cajas usan 16 píxeles por casilla, `1`; los low poly, 64, `0.25`) y `rotation` gira el modelo si no mira hacia el frente (los de Blockbench miran al norte: 180);
  - los materiales salen siempre mates (Blockbench los exporta a medio metal);
  - se renderizan solo con luz directa, para que las caras grandes de una textura plana no salgan moteadas.
- Low poly: proyectos de Blockbench (modelo genérico con mallas) en `art/<id>/modelo/<id>.bbmodel` y su glTF, que es lo que se renderiza.
  - Los huesos son grupos (carpetas) y solo ellos se animan; cada color es una textura de 16 x 16 de un solo color (la magenta, el color de equipo); 1 casilla = 64 píxeles, mirando al norte.
  - `tools/art/export_lowpoly.py` (con bpy; `--id aldeano`, `--all` o `--plantilla`) pasa a Blockbench un modelo hecho por código en `tools/art/models.py`: muestrea cada fotograma de cada animación de `asset.json` y lo guarda como fotogramas clave (el último repite el primero), convierte cada material en su textura, escribe el `.bbmodel`, monta en Blender lo mismo que exportaría Blockbench y lo guarda como un `.gltf` con todo dentro (a 120 fotogramas por segundo, para que las claves a 4, 6, 8, 10 o 12 fps caigan justas), y apunta `asset.json` al glTF (`source.model` dice de qué modelo salió). No pisa un modelo que ya exista salvo con `--force`. Con `--plantilla` rehace `docs/artistas/plantilla-low-poly.bbmodel`, el punto de partida de los modelos nuevos.
  - Las caras de 4 vértices que no son planas se parten en triángulos al exportar: Blockbench y Blender las partirían por diagonales distintas.
  - Comprobado con Blockbench 5.2.2: abre los `.bbmodel` y lo que exporta se renderiza igual que el glTF del script (en el barco, que se balancea y sube a la vez, cambia de tono menos del 1 % de los píxeles de las hojas animadas).
- Edificios: plantillas de cajas con skin al estilo Minecraft (`tools/art/templates.py`): el centro urbano, la casa, el almacén, el granero y la granja.
  - Cada plantilla es una lista de cajas en píxeles de Blockbench, mirando al norte, con una skin de ejemplo. La UV de cada caja es la de Minecraft (una cruz) y se coloca sola en la skin.
  - 16 píxeles = 1 casilla (`"scale": 1`).
  - `tools/art/make_template.py` (con bpy; `--id casa` para una sola) escribe en `art/<id>/modelo/` el proyecto de Blockbench (`.bbmodel`), el glTF que lee el render, la skin de ejemplo (`skin.png`, solo si no existe: nunca pisa lo pintado) y `guia.png`, la skin en grande con el nombre de cada caja y cara. En lo que no gira, la guía oscurece las caras que nunca se ven.
  - Los `.gltf` no pasan por Prettier (`.prettierignore`): Blockbench los exporta en una sola línea.
- `tools/art/render.py`: renderiza con Cycles en CPU (EEVEE y Workbench necesitan GPU) cada asset de `art/`, por animación, dirección y fotograma, a 4 veces la resolución final (con 8 muestras y solo luz directa: unos 0,17 s por fotograma, medio minuto largo por unidad). Para cada fotograma saca el color y una máscara del equipo. Salida en `art-source/renders/` (ignorado por git). También funciona dentro de Blender: `blender -b -P tools/art/render.py -- --only soldado`.
- `tools/art/postprocess.py`: reduce la resolución con media por bloques, elige para cada asset los 96 colores que mejor lo pintan (`renderColors` en `palette.json`; se comparan en OKLab), pinta el color de equipo en magenta (los 9 tonos de `teamShades`) y añade el contorno de 1 px. Guarda una tira por animación y dirección, con los fotogramas de izquierda a derecha, en `art/<id>/render/`.
- Retoque a mano: una hoja en `art/<id>/sprites/` (mismo nombre que en `render/`) sustituye a la del render. Si alguien dibuja una dirección que normalmente se refleja (SE, E o NE), se guarda y deja de reflejarse. Los assets sin modelo (`"source": { "kind": "sprites" }`) solo usan `sprites/`.
- `tools/art/pack.ts`: separa el magenta en una capa gris que el juego tiñe y monta un atlas por asset (spritesheet de PixiJS con ancla por fotograma y animaciones), con cada fotograma recortado a lo que se ve y los iguales guardados una sola vez. Si falta una hoja o mide mal, dice cuál y cuánto debería medir.
- Comprobaciones (`tools/art/check.ts`), cada vez que se empaqueta:
  - errores, que impiden publicar: hoja que falta, exportada al 200 % o más, alto incorrecto, ancho que no es múltiplo de la celda o número de fotogramas distinto del de `asset.json`;
  - avisos, que solo se muestran: colores fuera de la paleta (con un ejemplo y su posición), píxeles semitransparentes, fotogramas vacíos y dibujos que tocan el borde de la celda;
  - avisos de los modelos glTF (`tools/art/model.ts`): falta el glTF o un archivo al que apunta, le falta una animación de `asset.json`, el `.bbmodel` tiene caras que Blockbench no admite, o el glTF no coincide con su `.bbmodel` (otro número de piezas u otras animaciones: guardado sin volver a exportar).
- `tools/art/palette.ts`: genera `art/paleta.gpl` (los 32 colores para pintar a mano y 4 magentas de equipo) para Piskel, Aseprite y LibreSprite. Un test comprueba que está al día.
- Iconos del HUD (`art/iconos/<id>.png`): de 24 x 24, uno por recurso de `src/data/resources.json` y otro para la población (`poblacion`); de 40 x 40 (`tools/art/icon_models.py`), uno por orden, tecnología, edad, habilidad, compra o venta y dato del panel, con su id (`src/game/hud-icons.ts` dice cuál lleva cada cosa).
  - `tools/art/make_icons.py` (con bpy; `--only oro` para uno, `--force` para rehacerlos) renderiza un modelo pequeño por icono con la misma luz, paleta y contorno que los sprites (los de los botones, dibujados con piezas en un plano de cara a la cámara). Solo escribe los que faltan, para no pisar los retocados a mano.
  - `npm run art` los comprueba como una hoja de un fotograma (tamaño, paleta, semitransparencias) y los copia a `public/art/iconos/`. La carpeta `iconos` no lleva `asset.json`.
- `tools/art/preview.py`: compone una escena de muestra con un atlas (después de `npm run art`), para comparar estilos sin abrir el juego.
- Detalles del suelo (`art/detalles-suelo`, modelo en `tools/art/ground_models.py`): cada "animación" es una clase (hierba, flores, piedras…) y cada fotograma, una variante. `src/render/scatter.ts` los reparte según el `scatter` de cada terreno.
- Opciones de estilo: `--scale` (multiplica la resolución: 1 = casilla de 96 px) y `--outline negro|sombra|ninguno` (el del juego es `sombra`: el color de cada zona, muy oscurecido). Un asset puede llevar el suyo con `"outline"` en `asset.json`: los detalles del suelo van sin contorno para no competir con las unidades.

## Convenciones

- Escala: 1 casilla = 1 unidad de Blender = 96 px de ancho en el arte (`tileWidth` en `tools/art/config.json`). Cámara inclinada 60° y girada 45° (isométrica 2:1 exacta). En el juego, un píxel del arte es un píxel de mundo.
- Estilo elegido: la resolución de la propuesta B (casilla de 96 px). El contorno negro de la A se cambió por uno del color de cada zona al dar más detalle a los dibujos (fase 15). Las celdas de `asset.json` están ya en esos píxeles.
- Modelos: low poly, como en Age of Mythology, para unidades, animales, recursos y los edificios nuevos, en Blockbench; los cinco edificios ya hechos son de cajas con skin (`tools/art/templates.py`).
- Los modelos miran hacia -Y. Los edificios no giran (`fixedFacing: 0`) y se alinean con la rejilla.
- Direcciones guardadas: S, SO, O, NO y N. SE, E y NE se dibujan reflejando SO, O y NO en el juego (`meta.mirrored` del atlas).
- Color de equipo: en las hojas de sprites va en magenta (rojo y azul iguales, sin verde), en 4 tonos. El empaquetado lo pasa a una capa gris aparte (`…/equipo`) que el juego dibuja encima de la base y tiñe con el color del jugador (`src/data/teams.json`).
- Luz: sol principal desde arriba a la izquierda, con sombras, y, sin sombra, un relleno frontal, el azul del cielo y una luz de contra que separa la figura del suelo. Los rincones se oscurecen en el propio modelo (`bake_corners`), que es mucho más rápido que calcular la luz ambiente y no deja grano.
- Acabado (`tools/art/finish.py`): los modelos siguen siendo low poly y se editan igual en Blockbench; el detalle se lo pone el render, siempre igual, según cómo se llame cada cosa:
  - **La pieza** (`muslo`, `torso`, `manga`, `bota`, `capa`…, tabla `SHAPES`): una caja con ese nombre se vuelve la forma redondeada de esa parte. Las bolas y los cilindros de pocas caras se dibujan con muchas, las rocas se tallan y a las demás cajas se les matan los cantos. Las piezas llamadas `cara` llevan ojos, cejas, nariz y orejas.
  - **El material** (`madera`, `tejado`, `piedra`, `paja`, `hierro`, `piel`, `pelo`, `hoja`, `hueso`…, tabla `STUFF`): su nombre dice qué textura lleva (vetas, tejas, sillares, manojos, brillo). Si no dice nada, se decide por el color: gris, metal; lo demás, tela.
  - Un modelo nuevo no tiene que hacer nada más que poner esos nombres.
- Metal que mejora: si `asset.json` dice los colores del metal del equipo (`"metal"`, del más oscuro al más claro: nueve grises alrededor del material "metal" del modelo, `#a3a9b8`), el empaquetado saca esos píxeles en otra capa gris (`…/metal`), con su luz (el más claro, en blanco). La base no cambia. Cuando una tecnología de equipo (bronce, plata, oro…) vale para esa unidad, el juego dibuja la capa encima teñida con el color del material (`src/data/materials.json`). Al dibujar, el metal (lo dice la máscara, no el color) usa solo esos grises y ninguna otra pieza los usa. Hoy lo llevan las tropas a las que les valen las mejoras de equipo: soldado, lancero, jinete, can, colmillo alto, jinete de caos, ocno, acólito despertado, portaplagas, sangriento, punta asteroidal y sixseven.
- `asset.json`, en `animations`: `frames`, `fps` y, en la de golpear, `hit`: en qué parte de la animación (de 0 a 1) cae el golpe. El juego empieza el gesto a tiempo para que coincida con el daño, y si la recarga es más larga espera en el primer fotograma (la guardia).
- Nombres de fotograma: `<asset>/<animación>/<dirección>/<n>`, `<asset>/<animación>/<dirección>/<n>/equipo` y, con metal, `<asset>/<animación>/<dirección>/<n>/metal`.

## Modelos propios

Unidades, animales y recursos empezaron como modelos low poly construidos por código (`tools/art/models.py`): el soldado, el aldeano (con su azada para trabajar), el ciervo, la cabra, el árbol, la mina de oro, el arbusto de bayas y la carne. Cada uno es una función que crea las piezas con formas sencillas (cajas, conos, bolas facetadas) y devuelve cómo colocarlas en cada fotograma de cada animación; solo se animan los vacíos (huesos), y para esconder algo se pone su hueso a escala 0. Las figuras que andan se mueven con `tools/art/rig.py`: a partir de la cadera, las piernas y los brazos rectos del modelo parte las piezas por la rodilla y el codo, le pone un tronco que gira por la cintura y coloca manos y pies donde se le dice (cinemática inversa de dos huesos). Trae las poses de cada manera de pelear (`swing_pose`, `spear_pose`, `bow_pose`, `gun_pose`, `claws_pose`, `slam_pose`, `throw_pose`, `heal_pose`), los andares de los animales (`Beast`: paso, trote y galope) y los jinetes (`Rider`); un modelo nuevo solo elige la suya y añade lo propio. Ahora viven en Blockbench (`export_lowpoly.py`) y se editan ahí. Los edificios de cajas son plantillas propias (`tools/art/templates.py`). Nada de esto tiene licencias de terceros. Desde las sesiones en la nube no se puede descargar de Kenney ni de Quaternius; los modelos externos se añadirán desde el PC del autor.
