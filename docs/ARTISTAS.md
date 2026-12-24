# Guía para artistas

Esta guía es para quien quiera dibujar o modelar para Age of Serrano sin saber programar. Si es la primera vez, lee [Antes de empezar](#antes-de-empezar) y luego el camino que necesites. Lo que falta por hacer está en [Lo que falta por dibujar](#lo-que-falta-por-dibujar).

## Con qué se trabaja (decidido)

| Para | Con |
|---|---|
| Modelar y animar: personajes, animales, edificios, decoraciones | **Blockbench**. Todo el arte del juego sale de un `.bbmodel` y su `.gltf` |
| Retocar un dibujo tal como sale en el juego, pintar skins e iconos | Un editor de píxeles: Piskel, LibreSprite o Aseprite |
| Convertir los modelos en los dibujos del juego | **Blender, pero sin abrirlo**: lo hace un script (`tools/art/build.py`) con Blender como módulo de Python. Lo ejecuta Mauro o Claude en sus sesiones en la nube, donde se instala solo con `pip` |

No hace falta saber Blender ni tenerlo instalado para hacer arte. Tampoco se modela en Blender: así todo está en el mismo formato y cualquiera lo puede abrir en Blockbench, también en el navegador o en una tablet.

## Los dos estilos

- **Low poly**, como en Age of Mythology: personajes, animales, recursos (árboles, minas, bayas) y **todos los edificios nuevos**. Son figuras de pocas caras planas, cada una de un color. Se editan en **Blockbench**: las piezas, los colores y las animaciones.
- **Cajas con skin**, como en Minecraft: los cinco edificios que ya estaban hechos (centro urbano, casa, almacén, granero y granja). Se repintan como una skin de Minecraft.

## Qué quieres hacer

| Quiero… | Camino |
|---|---|
| Cambiar los colores, las formas o las animaciones de un personaje, un animal o un recurso | [1. Retocar un modelo low poly](#camino-1-retocar-un-modelo-low-poly) |
| Hacer algo nuevo en low poly: un edificio, una unidad… | [2. Un modelo low poly nuevo](#camino-2-un-modelo-low-poly-nuevo) |
| Repintar uno de los cinco edificios de cajas | [3. Pintar la skin de un edificio de cajas](#camino-3-pintar-la-skin-de-un-edificio-de-cajas) |
| Retocar a mano un dibujo tal como sale en el juego | [4. Retocar una hoja de sprites](#camino-4-retocar-una-hoja-de-sprites) |
| Cambiar los iconos de los recursos o de los botones | [5. Los iconos](#camino-5-los-iconos) |

## Lo que necesitas

| Para | Programa (gratis) |
|---|---|
| Modelos low poly y edificios de cajas | [Blockbench](https://web.blockbench.net): funciona en el navegador, también en tablet. Si lo prefieres instalado, se descarga de [blockbench.net](https://www.blockbench.net) |
| Pintar skins y retocar sprites | [Piskel](https://www.piskelapp.com) (en el navegador), LibreSprite o Aseprite |
| Ver el juego con tus cambios | El proyecto en el ordenador de Mauro (o en el tuyo, con Node instalado): `npm run dev` |
| Convertir un modelo en los dibujos del juego | Lo hace un script con Blender como módulo de Python (`docs/ART_PIPELINE.md`), sin abrir Blender. Si no lo tienes, pásale tus archivos a Mauro |

## Antes de empezar

**Blockbench en español.** La primera vez que lo abras, en "Armado rápido" elige *Lenguaje: Español*. Esta guía usa los nombres de los menús en español.

![Primera pantalla de Blockbench: el idioma y el botón Abrir Modelo](artistas/blockbench-inicio.png)

**La paleta.** El juego usa 32 colores fijos, que están en `art/paleta.gpl`. Úsalos siempre:

- en Blockbench: en el modo Pintar, pestaña *Paleta* (al lado de *Color*) → *Importar Paleta*, el primer botón de su barra → `art/paleta.gpl`;
- en Piskel: en la paleta, "Import" y elige el archivo;
- en Aseprite o LibreSprite: menú de la paleta → "Load palette".

**El color de equipo es magenta** (rosa fuerte: mucho rojo y mucho azul, nada de verde). Lo que esté en magenta el juego lo pinta del color de cada jugador: azul, rojo, verde… En los modelos low poly es la textura magenta (`tunica_equipo.png` en el aldeano, `equipo.png` en la plantilla). En las skins y los sprites, usa los 4 magentas de la paleta, del oscuro al claro, para las sombras y las luces.

**El metal es gris.** Las armas, los escudos y los cascos de los soldados van con la textura `metal` (el gris `#a3a9b8` de la paleta). Cuando el jugador mejora el equipo, el juego pinta ese metal de bronce, plata, oro o diamante. Por eso, en las tropas con `"metal"` en su `asset.json`, esa textura es solo para el metal: si otra pieza (una capa, un caballo) la lleva, también cambiará de color.

**Cómo está organizado.** Cada cosa del juego tiene su carpeta en `art/`:

```
art/
  aldeano/
    asset.json      la ficha: nombre, tamaño de cada dibujo, animaciones
    modelo/
      aldeano.bbmodel   el proyecto de Blockbench: el que abres y guardas
      aldeano.gltf      lo que se exporta de Blockbench: el que usa el juego
    render/         los dibujos que salen del modelo (no los toques)
    sprites/        tus retoques a mano (mandan sobre los de render/)
```

## Camino 1: retocar un modelo low poly

Estos son los modelos low poly. Cada uno está en `art/<carpeta>/modelo/`:

| Modelo | Carpeta | Huesos y animaciones |
|---|---|---|
| Aldeano | `aldeano` | andar, reposo y trabajar (con su azada) |
| Soldado | `soldado` | andar, reposo y atacar (con la espada) |
| Lancero | `lancero` | andar, reposo y atacar (la lanza al frente) |
| Arquero | `arquero` | andar, reposo y atacar (dispara con el arco) |
| Jinete | `jinete` | andar, reposo y atacar (tajo desde el caballo) |
| Galera | `galera` | andar (con los remos) y reposo |
| Cuartel | `cuartel` | quieto (un edificio low poly) |
| Ciervo | `ciervo` | andar y reposo |
| Cabra | `cabra` | andar y reposo |
| Barco pesquero | `barco-pesquero` | andar, reposo y trabajar (la pértiga con la red) |
| Muelle | `muelle` | quieto (un edificio low poly) |
| Puertas malditas | `puertas-malditas` | quieto (un edificio low poly) |
| Gran lanzallamas | `gran-lanzallamas` | quieto (un edificio low poly) |
| Tótem del culto | `totem-del-culto` | quieto (un edificio low poly) |
| Teletransportador | `teletransportador` | quieto (un edificio low poly) |
| Observatorio | `observatorio` | quieto (un edificio low poly) |
| Torre de vigilancia | `torre` | quieto (un edificio low poly) |
| Campo de tiro | `campo-de-tiro` | quieto (un edificio low poly) |
| Establo | `establo` | quieto (un edificio low poly) |
| Herrería | `herreria` | quieto (un edificio low poly) |
| Mercado | `mercado` | quieto (un edificio low poly) |
| Taller de asedio | `taller-de-asedio` | quieto (un edificio low poly) |
| Fortaleza | `fortaleza` | quieto (un edificio low poly de 4 x 4) |
| Templo | `templo` | quieto (un edificio low poly de 3 x 3) |
| Sanitas | `sanitas` | andar, reposo y atacar (curar: levanta las manos y se enciende la luz verde) |
| Üngüentista | `unguentista` | andar, reposo y atacar (curar: el vaho verde del tarro) |
| Matasanos | `matasanos` | andar, reposo y atacar (curar: el humo rojo del incensario) |
| Nebuloso | `nebuloso` | andar, reposo y atacar (curar: el orbe crece entre las manos) |
| Quejo | `quejo` | andar, reposo y atacar (sube el martillo y lo baja de golpe) |
| Cerberin | `cerberin` | andar, reposo y atacar (muerden las tres cabezas, una tras otra) |
| Sevillista | `sevillista` | andar, reposo y atacar (zarpazo; se enciende el brillo de sangre) |
| Antropomorfo | `antropomorfo` | andar, reposo y atacar (apunta con la mano y sale el rayo) |
| Buen Bull | `buen-bull` | andar (galopa el toro), reposo y atacar (embiste con la lanza) |
| Carcelero de Bestias | `carcelero-de-bestias` | andar, reposo y atacar (golpe del mayal) |
| Poseido | `poseido` | andar (encorvado), reposo y atacar (zarpazo; brilla el aura) |
| Phosmiko | `phosmiko` | andar, reposo y atacar (apunta y sale la bola de fósforo) |
| Ariete | `ariete` | andar (giran las ruedas), reposo y atacar (el tronco va atrás y golpea) |
| Catapulta | `catapulta` | andar (giran las ruedas), reposo y atacar (el brazo se carga y lanza) |
| Carro del tótem | `carro-del-totem` | andar (giran las ruedas) y reposo |
| Banco de peces | `pez` | quieto |
| Árbol | `arbol` | quieto (sin huesos) |
| Árbol seco | `arbol-seco` | quieto (sin huesos) |
| Cristales del Yacimiento | `cristales` | quieto (sin huesos) |
| Mina de oro | `mina-oro` | quieto |
| Arbusto de bayas | `arbusto-bayas` | quieto |
| Carne (de un animal cazado) | `carne` | quieto |

Los que hablan en las cinemáticas (los héroes, el aldeano, el soldado, el lancero, el pistolero y varias tropas de las otras razas) tienen una más, `hablar`: gesticulan con la mano libre.

### Paso 1: abrir el modelo

En Blockbench, *Abrir Modelo* (o *Archivo → Abrir Modelo*) y elige el `.bbmodel`, por ejemplo `art/aldeano/modelo/aldeano.bbmodel`.

![El aldeano abierto en Blockbench](artistas/blockbench-editar.png)

- **Esquema** (a la derecha): las piezas del modelo. Las **carpetas son huesos**: lo que está dentro de una carpeta se mueve con ella. Por ejemplo, `brazo_der` lleva la manga, la mano y la azada.
- **Texturas** (a la izquierda): **cada textura es un color**. Todas las piezas que llevan `piel.png` son del color de la piel.
- Arriba a la derecha están los tres modos: **Editar** (formas), **Pintar** (colores) y **Animar**.
- Si te equivocas, *Ctrl + Z* deshace.

### Paso 2: cambiar un color

1. Pasa al modo **Pintar**.
2. En *Texturas*, elige el color que quieres cambiar, por ejemplo `calzas_aldeano.png`.
3. Elige el **Cubo de Pintura** (arriba) y el color nuevo en el panel *Color* (puedes escribir su código, como `#5c3a22`) o en la pestaña *Paleta*.
4. Haz clic sobre la textura, en el cuadro grande de la izquierda. Cambian de color todas las piezas que la llevan.

![Modo Pintar con el Cubo de Pintura](artistas/blockbench-pintar.png)

- **Para que una sola pieza sea de otro color**, arrastra otra textura desde la lista hasta esa pieza, en el muñeco: sin pulsar nada cambia solo esa cara; con *Mayús* pulsada cambia la pieza entera. Si necesitas un color nuevo, crea una textura (botón *Crear Textura* del panel, de 16 x 16) y píntala entera con el cubo.
- **No cambies el color de la textura magenta**: es el color del jugador. Si otra pieza tiene que llevar el color del jugador, arrástrale esa misma textura.

### Paso 3: cambiar una forma

1. Pasa al modo **Editar** y selecciona una pieza (en el muñeco o en el *Esquema*).
2. Con *Mover*, *Rotar* y *Re-escalar* (barra de arriba) cambias la pieza entera.
3. Para mover sus puntos, elige el modo de selección **Vértice** (el punto ● de la barra de arriba, que sale al seleccionar una pieza) y arrastra las flechas. También hay *Cara* y *Eje* para mover caras o aristas enteras.

![Una pieza en modo Vértice](artistas/blockbench-vertices.png)

4. **Piezas nuevas**: *Añadir Malla* (el + del *Esquema*) y elige la forma: cubo, cilindro, esfera… Luego, en el *Esquema*, arrástrala dentro de la carpeta con la que se tiene que mover (un sombrero, dentro de `cabeza`) y dale color arrastrándole una textura.

Medidas: **1 casilla del juego = 64 píxeles de Blockbench** (4 cuadros de su cuadrícula). El aldeano mide unos 54 de alto. Los pies (o la base) van en el suelo y en el centro.

### Paso 4: cambiar una animación

1. Pasa al modo **Animar**. A la izquierda están las animaciones: `andar`, `reposo`, `trabajar`…
2. Elige una y, en el *Esquema*, un hueso (por ejemplo `brazo_der`). Abajo, en la *Línea de Tiempo*, salen sus **rombos (fotogramas clave)**: uno por cada fotograma del juego.
3. Haz clic en un rombo y gira (*Rotar*) o mueve el hueso: el cambio se guarda en ese rombo. Si pones la línea azul entre dos rombos y lo giras, se crea uno nuevo.
4. Con ▶ lo ves en movimiento.

![Modo Animar: la animación andar y los rombos del brazo](artistas/blockbench-animar.png)

Reglas de las animaciones:

- Los nombres tienen que ser **exactamente** los de `asset.json` (`andar`, `reposo`, `trabajar`). Si uno no está, el juego avisa.
- Son bucles: **el último rombo tiene que ser igual que el primero**.
- El juego saca tantos fotogramas como dice `asset.json`, repartidos a lo largo de la animación. Por ejemplo, `andar` tiene 8 en 0,8 segundos.
- Se animan los **huesos** (carpetas), no las piezas sueltas.
- Para **esconder algo** en una animación (como la azada, que solo sale al trabajar), mételo en su propia carpeta y pon la escala de esa carpeta a 0 en esa animación.

### Paso 5: guardar y exportar (siempre las dos cosas)

1. *Archivo → Guardar Proyecto*: es el `.bbmodel`, el que vuelves a abrir para seguir editando. En el navegador se descarga; ponlo en su carpeta (`art/aldeano/modelo/`) en lugar del que había.
2. *Archivo → Exportar → Exportar como glTF*. **Deja las opciones como vienen** (ASCII, escala 16, incrustar texturas, *sin* armadura y con animaciones), *Aceptar*, y guárdalo con el mismo nombre en la misma carpeta (`aldeano.gltf`), en lugar del anterior.

![Opciones de exportación a glTF](artistas/blockbench-exportar.png)

El juego usa el `.gltf`. Si guardas uno y te olvidas del otro, al empaquetar sale un aviso: "no coincide con aldeano.bbmodel".

### Paso 6: verlo en el juego

- Si tienes Python con Blender (`docs/ART_PIPELINE.md`): `python tools/art/build.py --only aldeano` y después `npm run dev`.
- Si no, pásale a Mauro los dos archivos (`.bbmodel` y `.gltf`).

## Camino 2: un modelo low poly nuevo

Por ejemplo, un pozo de 2 x 2 casillas.

1. Crea su carpeta con el nombre en minúsculas y sin espacios (`art/pozo/`) y, dentro, `modelo/`.
2. Copia la plantilla `docs/artistas/plantilla-low-poly.bbmodel` a esa carpeta con el nombre `pozo.bbmodel` y ábrela en Blockbench. Trae:
   - los 32 colores de la paleta como texturas (cada una se llama como su código de color) y `equipo.png`, el magenta del jugador. Cámbiales el nombre si quieres (por ejemplo `piedra.png`) y borra las que no uses;
   - una base gris de 2 x 2 casillas (128 x 128 píxeles), en el suelo y en el centro: úsala de cimiento o bórrala.
3. Construye con *Añadir Malla* y da color arrastrando texturas. Reglas:
   - 1 casilla = 64 píxeles; la base en el suelo y centrada;
   - el frente (la puerta) mirando al **norte** de Blockbench: hacia la Z negativa, al contrario que la flecha azul (como la cara del aldeano). En el juego se ven el frente, el lado izquierdo y el tejado;
   - lo que lleve el color del jugador (banderas), con `equipo.png`.
4. Guarda (`art/pozo/modelo/pozo.bbmodel`) y exporta el glTF (`art/pozo/modelo/pozo.gltf`), como en el [paso 5](#paso-5-guardar-y-exportar-siempre-las-dos-cosas).
5. Crea `art/pozo/asset.json`. Para un edificio de 2 x 2:

   ```json
   {
     "id": "pozo",
     "name": "Pozo",
     "type": "building",
     "source": { "kind": "gltf", "file": "modelo/pozo.gltf", "scale": 0.25, "rotation": 180 },
     "cell": [192, 192],
     "anchor": [0.5, 0.75],
     "directions": ["S"],
     "fixedFacing": 0,
     "animations": { "quieto": { "frames": 1, "fps": 1 } }
   }
   ```

   - `id` igual que el nombre de la carpeta; `name`, el nombre que se ve.
   - `cell` es el tamaño del dibujo en píxeles (ancho, alto). Un edificio de 3 x 3 necesita unos 288 de ancho, como el centro urbano. Si sale cortado por arriba, sube el alto.
   - `anchor` es el punto de apoyo en el suelo. Si cambias el alto de `cell`, el apoyo tiene que quedar a la misma distancia del borde de abajo: en uno de 2 x 2, 48 píxeles. Por ejemplo, con un alto de 240, `(240 - 48) / 240 = 0.8`.
6. Para que se pueda construir en el juego hay que darlo de alta en los datos (`src/data/buildings.json`): eso lo hace Mauro.

Una unidad o un animal nuevos: parte del modelo más parecido (por ejemplo, `soldado.bbmodel`) y conserva sus huesos y los nombres de sus animaciones. Su `asset.json`, copiado del de ese modelo, cambiando `id`, `name` y `file`, y quitando `model`.

### Una muralla o una puerta

La muralla y su puerta ocupan **una casilla** (64 x 64 píxeles de Blockbench) y van una al lado de otra, en fila: el tramo tiene que llegar a los bordes de la casilla para que la fila se vea seguida. La puerta tiene que verse **abierta**, con un hueco por el que pasar, porque por ella pasan las tropas de su dueño. Las dos llevan algo con el color del jugador (`equipo.png`). Su `asset.json`, en lugar del que hay ahora (cambia `muralla` por `puerta` en la otra):

```json
{
  "id": "muralla",
  "name": "Muralla",
  "type": "building",
  "source": { "kind": "gltf", "file": "modelo/muralla.gltf", "scale": 0.25, "rotation": 180 },
  "cell": [104, 112],
  "anchor": [0.5, 0.75],
  "directions": ["S"],
  "fixedFacing": 0,
  "animations": { "quieto": { "frames": 1, "fps": 1 } }
}
```

Ya tienen modelo (`art/muralla/modelo/` y `art/puerta/modelo/`), hecho así: se puede retocar en Blockbench o cambiar por uno nuevo con la misma ficha. Si pones hojas a mano en una carpeta `sprites/`, mandan sobre el render del modelo.

## Camino 3: pintar la skin de un edificio de cajas

Los cinco edificios de cajas son muñecos de cajas con su **skin**, igual que en Minecraft. Cada caja se despliega en una cruz: arriba y abajo en la fila de encima; delante, los lados y detrás, debajo.

Cada uno tiene, en su carpeta `modelo/`, la skin (`skin.png`) y una **guía** (`guia.png`): la skin en grande con el nombre de cada caja y de cada cara. Lo que sale oscurecido en la guía no se ve nunca en el juego: no hace falta pintarlo.

| Edificio | Skin | Guía |
|---|---|---|
| Centro urbano | 256 x 128 | [`art/centro-urbano/modelo/guia.png`](../art/centro-urbano/modelo/guia.png) |
| Casa | 128 x 128 | [`art/casa/modelo/guia.png`](../art/casa/modelo/guia.png) |
| Almacén | 128 x 128 | [`art/almacen/modelo/guia.png`](../art/almacen/modelo/guia.png) |
| Granero | 128 x 128 | [`art/granero/modelo/guia.png`](../art/granero/modelo/guia.png) |
| Granja | 128 x 128 | [`art/granja/modelo/guia.png`](../art/granja/modelo/guia.png) |

Por ejemplo, la guía de la casa:

![Guía de la skin de la casa](../art/casa/modelo/guia.png)

1. Abre la skin (por ejemplo `art/casa/modelo/skin.png`) en Piskel ("Import" → la imagen) o en tu editor, con la guía al lado.
2. Píntala con la paleta. Lo que quieras que lleve el color del jugador (banderas, toldos…), en magenta.
3. Guárdala con el mismo nombre, en PNG y al mismo tamaño (100 %).
4. Quien tenga Python convierte el modelo en dibujos: `python tools/art/build.py --only casa`.
5. `npm run dev`: el juego se abre en el navegador con tu skin.

También puedes abrir el `.bbmodel` de la carpeta `modelo/` en Blockbench y pintar directamente sobre el modelo en 3D. En ese caso, exporta después el glTF como en el [paso 5](#paso-5-guardar-y-exportar-siempre-las-dos-cosas). Los edificios nuevos ya no se hacen de cajas: se hacen en low poly ([camino 2](#camino-2-un-modelo-low-poly-nuevo)).

## Camino 4: retocar una hoja de sprites

Una **hoja** es una tira de dibujos (fotogramas) de izquierda a derecha: los pasos de una animación vistos desde una dirección. Se llama `<animación>-<dirección>.png`, por ejemplo `andar-S.png` (andando, mirando al sur, hacia abajo de la pantalla). Sirve para todo: low poly y cajas.

1. Copia la hoja que quieras de `render/` a `sprites/` (crea la carpeta si no existe), con el mismo nombre.
2. Ábrela en Piskel, LibreSprite o Aseprite y retócala.
3. Guárdala a tamaño real (100 %) y con el mismo nombre.
4. `npm run dev` (o `npm run art`): el juego usa tu hoja en lugar de la del render. Para volver atrás, borra tu hoja de `sprites/`.

Ojo: si después alguien cambia el modelo y lo vuelve a convertir, tu hoja retocada sigue mandando sobre la nueva. Para cambios grandes es mejor el modelo (caminos 1 y 2).

Reglas de las hojas:

- Cada fotograma mide lo que dice `cell` en `asset.json` (el soldado, 72 x 72; el aldeano, 72 x 84). La hoja mide eso multiplicado por el número de fotogramas de la animación (`frames`): `andar` del soldado tiene 8, así que 576 x 72.
- Todos los fotogramas en **una sola fila**.
- Cada píxel, o se ve entero o es transparente: nada de semitransparencias ni bordes suavizados.
- Deja al menos un píxel libre alrededor del dibujo y pon los pies en el punto de apoyo (`anchor`):

  ![Celda de 72 x 72 con el punto de apoyo](artistas/celda-72.png)

- Las direcciones SE, E y NE no hace falta dibujarlas: el juego refleja SO, O y NO. Pero si dibujas por ejemplo `andar-E.png`, se usa la tuya.

## Camino 5: los iconos

Son PNG sueltos en `art/iconos/`:

- Los de la barra de recursos y los costes, de **24 x 24** píxeles: `oro.png`, `madera.png`, `comida.png` y `poblacion.png`.
- Los de los botones y los datos del panel, de **40 x 40**: uno por orden, tecnología, edad, habilidad y dato, con el mismo nombre que su id (`parar.png`, `carretilla.png`, `nueva-era.png`, `pizza.png`, `vida.png`…). Entrenar y construir no llevan icono: usan el dibujo de la unidad o del edificio.

1. Abre el icono en Piskel, LibreSprite o Aseprite y retócalo, o dibuja uno nuevo.
2. Tiene que seguir midiendo lo mismo, con la paleta (`art/paleta.gpl`) y sin semitransparencias. Deja un píxel libre alrededor para el contorno.
3. Guárdalo con el mismo nombre y `npm run dev`: el juego lo usa.

Si hay un recurso, una tecnología o una habilidad nueva, su icono se llama como su id. Un test avisa si falta alguno.

## Lo que falta por dibujar

**Ya hechos** (modelos por código, editables en Blockbench como los demás): las tropas de los Lohloboh, los Querberos y los Sevix, el Pistolero, los 16 héroes, Milo, las otras cinco mascotas, la muralla y la puerta, cada uno en `art/<id>/modelo/`. Se pueden retocar igual que cualquier otro modelo low poly. Los héroes están hechos a su tamaño (un 25 % más grandes que una tropa; Trofollo y el Yeti, un 45 %).

Todo esto ya funciona en el juego, pero con el dibujo de otra cosa. Los nombres, lo que hace cada uno y su aspecto están en [`docs/RACES_DESIGN.md`](RACES_DESIGN.md).

| Qué | Cuántos | Ahora se ve con | Cómo hacerlo |
|---|---|---|---|
| Personajes del respeto: Polifemo, Cerbero, AceiteQuePalma y MiloBético | 4 | Polifemo, el soldado en grande; Cerbero, Milo pequeño; AceiteQuePalma, el Sangriento en grande; MiloBético, Milo en grande | Modelo low poly animado como una tropa (`docs/RACES_DESIGN.md`, apartado 3, dice cómo es cada uno) |
| Decoraciones (apartado 7) | Muchas, pequeñas | Aún no están en el juego | Modelos sin animación (`quieto`), de una casilla o menos casi todas |

- La carpeta de cada uno se llama como su id en el juego (`src/data/units.json`): `can`, `colmillo-alto`, `durotan`, `milo`…
- Las armas, escudos y cascos con la textura `metal`, para que se vean las mejoras de equipo.
- Cuando esté su modelo, Mauro (o Claude) cambia en los datos qué dibujo usa (`sprite`) y lo convierte.

## Si algo no sale bien

| Pasa esto | Arréglalo así |
|---|---|
| Sale de espaldas | En `asset.json`, `"rotation": 180` (o 0 si ya lo tenía) |
| Sale muy grande o muy pequeño | En low poly, 1 casilla = 64 píxeles y `"scale": 0.25`; en los de cajas, 16 píxeles y `"scale": 1` |
| Sale cortado por arriba | Sube el alto de `cell` (y ajusta `anchor`, ver el [camino 2](#camino-2-un-modelo-low-poly-nuevo)) |
| El color de equipo no cambia | Tiene que ser magenta: mucho rojo y mucho azul, nada de verde |
| Con una mejora de equipo, cambia de color algo que no es metal | Esa pieza lleva el gris del metal (`#a3a9b8`) o sus sombras: dale otro gris de la paleta |
| Con una mejora de equipo, el metal nuevo no cambia | Tiene que llevar la textura `metal` (`#a3a9b8`) y estar en un asset con `"metal"` en su `asset.json` |
| Aviso: "no tiene la animación «andar»" | En el modo Animar, ponle a la animación ese nombre exacto y vuelve a exportar |
| Aviso: "no coincide con … .bbmodel" | Has guardado en Blockbench pero no has vuelto a exportar el glTF (o al revés) |
| Una pieza no se mueve con su brazo, pierna… | En el *Esquema*, arrástrala dentro de la carpeta (hueso) que la mueve |
| Sale una pieza que tendría que estar escondida | Ponle escala 0 a su carpeta en esa animación |
| Sale en una pose rara | Exporta *sin* marcar "Exportar los grupos como armadura" |
| Se ve borroso | Exporta a tamaño real (100 %) y sin suavizado |

## Errores y avisos

Cada vez que se empaquetan los sprites (`npm run dev`, `npm run build` o `npm run art`) se comprueba todo. El mensaje dice qué archivo, qué pasa y cómo arreglarlo.

| Tipo | Ejemplos | Qué pasa |
|---|---|---|
| Error | Falta una hoja, mide mal, tiene más o menos fotogramas que `asset.json`, está exportada al 200 % | No se publica hasta arreglarlo |
| Aviso | Colores fuera de la paleta, píxeles semitransparentes, fotogramas vacíos, dibujo que toca el borde, al glTF le falta una animación o no coincide con su `.bbmodel` | Se publica igual, pero conviene arreglarlo |

## Enviar tu trabajo

Pásale a Mauro la carpeta del asset (o solo los archivos que has cambiado) y él lo sube. Si usas GitHub Desktop, haz una rama nueva y una Pull Request.

Todo lo que no hayas hecho tú (modelos o texturas de internet) tiene que tener una licencia que permita usarlo, y se apunta en `CREDITS.md`.
