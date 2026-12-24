# Arte del juego

Una carpeta por asset (unidad, edificio u objeto). El nombre de la carpeta es el id del asset.

```
art/
  soldado/
    asset.json      ficha: nombre, tipo, tamaño de celda, punto de apoyo, animaciones
    modelo/         proyecto de Blockbench (.bbmodel) y su exportación glTF, que es lo que se renderiza;
                    en los edificios de cajas, también la skin (skin.png) y su guía (guia.png)
    sprites/        hojas retocadas o dibujadas a mano: tienen prioridad sobre las del render
    render/         hojas que genera el render a partir del modelo: no se tocan a mano
```

- Cada hoja es una tira con los fotogramas de izquierda a derecha, una por animación y dirección: `andar-S.png`, `andar-SO.png`… El color de equipo se pinta en magenta.
- Para retocar una hoja: copia `render/andar-S.png` a `sprites/andar-S.png` y edítala con Piskel, LibreSprite o Aseprite. Se usa la de `sprites/` en lugar de la del render; para volver atrás, bórrala.
- Las direcciones SE, E y NE normalmente se dibujan reflejando SO, O y NO. Si dibujas `sprites/andar-E.png`, se usa tal cual y deja de reflejarse.
- Un asset sin modelo (`"source": { "kind": "sprites" }`) tiene todas sus hojas en `sprites/`.
- `"metal"` en `asset.json` (opcional): los colores del metal de las armas, escudos y cascos. Con él, el juego tiñe ese metal de bronce, plata, oro… cuando se investiga la mejora de equipo (`docs/ART_PIPELINE.md`, "Metal que mejora").
- Los atlas del juego (`public/art/`) se generan solos con `npm run art`, que también se ejecuta antes de `npm run dev` y `npm run build`: no hace falta Python para eso.
- Al empaquetar se comprueban las hojas: si algo está mal (tamaño, número de fotogramas, exportada al 200 %…) el mensaje dice qué hoja, qué pasa y cómo arreglarlo. Los colores fuera de la paleta y los píxeles semitransparentes dan un aviso. También los modelos de Blockbench: avisa si falta el glTF, si le falta una animación de `asset.json` o si no coincide con su `.bbmodel` (`tools/art/model.ts`).
- `asset.json` se comprueba en los tests (`tools/art/asset.ts`); si algo está mal, el error dice qué campo y en qué carpeta.
- Estilo: low poly, como en Age of Mythology (también los edificios nuevos), salvo los cinco edificios ya hechos, que son de cajas con skin.
- Low poly, en Blockbench (`modelo/<id>.bbmodel`: mallas, huesos, animaciones y una textura de un color por material; 1 casilla = 64 píxeles, `"scale": 0.25`). Salieron de los modelos hechos por código en `tools/art/models.py` (`source.model`) con `tools/art/export_lowpoly.py`:
  - `soldado/` (con "andar", "reposo" y "atacar", con la espada) y `aldeano/` (con "andar", "reposo" y "trabajar", con su azada; al atacar usa "trabajar");
  - `ciervo/` y `cabra/`, con "andar" y "reposo";
  - `arbol/`, `arbol-seco/` (el de Surtur), `cristales/` (el adorno del Yacimiento), `arbusto-bayas/`, `mina-oro/` y `carne/` (lo que queda de un animal cazado);
  - `galera/` (barco de guerra, con "andar", con los remos, y "reposo");
  - `lancero/`, `arquero/` y `jinete/`, con "andar", "reposo" y "atacar" (lanza al frente, disparo con el arco y tajo desde el caballo), y `cuartel/` (el segundo edificio low poly);
  - `barco-pesquero/` (con "andar", "reposo" y "trabajar", con su red), `muelle/` (el primer edificio low poly) y `pez/` (banco de peces).
  - las tropas de las otras razas (`tools/art/race_models.py`), con "andar", "reposo" y "atacar" (los barcos, "andar" y "reposo"):
    - Lohloboh, hombres lobo: `can/` (hacha), `colmillo-alto/` (lanza), `colmillar/` (arco de cuerno), `jinete-de-caos/` (a lomos de un lobo negro) y `barco-lohloboh/` (con mascarón de lobo);
    - Querberos, cultistas del infierno: `acolito-despertado/` (hoz y rodela), `sangriento/` (tridente), `blodpum/` (frascos de sangre), `portaplagas/` (incensario, en un caballo negro) y `barco-querberos/` (con calavera y cuernos);
    - Sevix, extraterrestres: `sixseven/` (espada de energía y escudo), `punta-asteroidal/` (lanza con un asteroide), `orbital/` (pistola de rayos y dos esferas que giran), `ocno/` (en un platillo) y `barco-sevix/` (con una aleta en lugar de vela);
    - y el `pistolero/` de los Sergones (sombrero y pistola, con fogonazo y humo al disparar).
  - los héroes (`tools/art/hero_models.py`), a su tamaño, con "andar", "reposo" y "atacar":
    - Sergones: `durotan/` (coraza, capa y espadón), `carterista/` (capucha, pañuelo y dos dagas), `carterista-transformado/` (el mismo, medio querbero y medio sevix: un cuerno y una antena; solo sale en la campaña), `gominolo/` (trabuco) y `trofollo/` (armadura gruesa, escudo de torre y maza);
    - Lohloboh: `titoh/` (pinturas de guerra y garras), `rolca/` (gorro de cocinero, pala de horno y pizza), `elma/` (pelo claro y bastón con gema) y `ledal/` (casco de cuernos y martillo);
    - Querberos: `vinagre/` (garrafa a la espalda; bebe y escupe), `layahyah/` (tocado de cuernos y cetro con campanas), `optimus-teeth/` (cabeza enorme llena de dientes; muerde) y `silvidos-del-campanario/` (jorobado con una campana a la espalda y un mazo);
    - Sevix: `yeti/` (pelo blanco y puños grandes), `perla/` (túnica y báculo con una perla), `thehitano/` (capa negra y dos dagas de energía) y `habitacion/` (casco de obra y martillo pilón);
  - `milo/`, el perro de Durotan: schnauzer sal y pimienta con collar del equipo ("andar" y "reposo").
  - las mascotas que pasean (`tools/art/pet_models.py`), con "andar" y "reposo": `karuna/` (pastor alemán), `nero/` (gato negro), `gansito/` (ganso blanco que se balancea), `tritonman/` (un tritón que va de pie y saluda) y `chicopercebe/` (un percebe que va dando saltos).
- Para un modelo low poly nuevo: `docs/artistas/plantilla-low-poly.bbmodel` (los colores de la paleta como texturas y una base de 2 x 2 casillas).
- Edificios de cajas con skin al estilo Minecraft, en Blockbench (`<id>.bbmodel`) y en glTF, con su skin (`skin.png`) y la guía de dónde va cada parte (`guia.png`) en `modelo/`: `centro-urbano/`, `casa/`, `almacen/`, `granero/` y `granja/` (16 píxeles = 1 casilla; la bandera, en magenta; la granja no tiene).
- `muralla/` y `puerta/` (`tools/art/wall_models.py`, sin animación, "quieto"): un bloque de piedra de una casilla, con hiladas, almenas en las esquinas y una franja del color del equipo, que llena la casilla para que la fila se vea seguida en recto y en diagonal; la puerta, con cuatro torrecillas con tejado del color del equipo y el paso abierto en los dos sentidos, enmarcado en madera.
- `iconos/`: los iconos de la barra de recursos y de los costes (`oro.png`, `madera.png`, `comida.png`, `poblacion.png`), PNG de 24 x 24, y los de los botones y los datos del panel, de 40 x 40, con el id de su orden, tecnología, edad o habilidad. Se retocan directamente. No es un asset: no lleva `asset.json`.
- Cómo se renderiza y se empaqueta: `docs/ART_PIPELINE.md`. Guía paso a paso para artistas: `docs/ARTISTAS.md`. Paleta para los editores de píxeles: `art/paleta.gpl`.
