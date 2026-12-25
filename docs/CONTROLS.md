# Controles

Plataformas: iPad (táctil) y ordenador (ratón y teclado). Los móviles no se soportan por ahora: la pantalla es demasiado pequeña para un RTS.

Ratón y dedo pasan por la misma capa de entrada (`src/input`) y producen las mismas acciones: seleccionar, añadir a la selección, ordenar, mover la cámara y hacer zoom.

## Táctil (iPad)

| Gesto | Acción |
|---|---|
| Tocar una unidad o edificio propio | Seleccionarlo (sustituye la selección) |
| Tocar el suelo, un recurso o un enemigo con unidades seleccionadas | Orden inteligente: mover, recolectar o atacar según lo que haya debajo (un enemigo que se ve o un edificio enemigo descubierto: atacarlo) |
| Tocar un enemigo sin nada elegido | Elegirlo para ver su vida y lo que es (no se le puede mandar nada) |
| Tocar un recurso sin unidades seleccionadas | Seleccionarlo para ver lo que le queda |
| Tocar un ciervo o una cabra con aldeanos seleccionados | Cazarlo: se convierte en carne y la recogen |
| Doble toque en una unidad | Seleccionar todas las de ese tipo que se ven en pantalla |
| Mantener pulsada una unidad | Añadirla a la selección o quitarla |
| **Arrastrar con un dedo por el suelo** | **Caja de selección** (el ganado propio solo entra si no hay más unidades dentro) |
| Arrastrar con dos dedos | Mover la cámara |
| Pellizcar | Zoom |
| Tocar el minimapa | Llevar la cámara a ese punto |
| Mantener pulsado el minimapa con algo seleccionado | Ordenar ir a ese punto |
| Tocar unos cimientos propios con aldeanos seleccionados | Ayudar a construirlos |
| Tocar una granja propia con aldeanos seleccionados | Cultivarla (uno por granja) |
| Con un edificio que entrena elegido, botón "Reunión" (V) y tocar el mapa | Punto de reunión: las unidades nuevas van allí (sobre un recurso, se ponen a recogerlo) |
| Mantener pulsado un botón de la botonera, un recurso de la barra de arriba o algo del panel de selección | Ver su tarjeta (cómo se llama, lo que cuesta, lo que hace o por qué no se puede todavía) encima del panel; al soltar no se pulsa |

Construir con el dedo: con aldeanos elegidos, tocar un edificio de la botonera (casa, almacén, granero, granja, muelle, mercado, centro urbano; el cuartel, el campo de tiro, el establo, la herrería, la torre de vigilancia, el taller de asedio, la fortaleza, la muralla, la puerta y el templo, en la página **Militares**). El muelle va en el agua pegado a la orilla y entrena barcos pesqueros y galeras. Sale un fantasma del edificio en el centro de la pantalla, verde si se puede construir ahí y rojo si no (arriba se dice por qué). Tocar el suelo o arrastrar lleva el fantasma a ese punto; tocarlo otra vez pone los cimientos y los aldeanos van a construirlos. También sirven los botones "Construir aquí" (Q) y "Cancelar" (V).

Murallas con el dedo: la muralla y la puerta se ponen en fila, tramo a tramo. Se lleva el fantasma a donde empieza y se toca encima ("Empezar aquí"); luego se lleva a donde acaba y se toca encima otra vez. Se ponen todos los tramos que caben entre los dos puntos, en recto o en diagonal (hasta 30), y los aldeanos los hacen uno detrás de otro. La puerta deja pasar a las tropas de su dueño y a las demás no.

El navegador no se mete por medio: pellizcar no amplía la página (solo el mapa), mantener pulsado no saca el menú del sistema ni selecciona texto y el doble toque no hace zoom.

Botones grandes (al menos 44 puntos) siempre a mano:

- Grupos 1 a 4: mantener pulsado guarda la selección en el grupo, tocar lo selecciona y un doble toque centra la cámara en él.
- El casco con espadas (Ejército): todas las unidades militares (sin los aldeanos).
- El sombrero con zetas: el siguiente aldeano sin trabajo, con la cámara en él; el número dice cuántos hay. Atacar y mover y Parar están en la botonera: para atacar y mover, tocar el botón (A) y después el destino; las unidades van atacando a los enemigos que encuentran por el camino y siguen hasta allí.
- Las bases, con dos centros urbanos o más: un botón por base, encima de los grupos. Tocarlo lleva allí la cámara sin soltar lo elegido, y se pone en rojo mientras la atacan.
- Héroes: con el centro urbano elegido, el botón **Héroes** abre su página, con los cuatro de tu raza (Q, W, E, R); **Volver** (V) vuelve a la botonera de siempre. Solo se puede tener uno de cada a la vez.
- Habilidades (los héroes): en la fila de arriba de la botonera (Q, W, E, R); el Sacrificio de los aldeanos Querberos, en la C. Las de alrededor o sobre sí mismo se usan al tocar el botón; las que piden un aliado, un enemigo o un sitio esperan al siguiente toque. Mientras se recargan, el botón sale desactivado y dice cuánto falta.
- Los grupos y el ejército van en una fila de botones encima del minimapa.
- Panel de órdenes de la selección (construir, entrenar, habilidades…).

Esquema alternativo, en el menú de la partida (apartado **Controles**): **"Un dedo mueve la cámara"**. Con él, arrastrar con un dedo mueve la cámara y la caja de selección se dibuja manteniendo pulsado medio segundo y arrastrando después. Tocar, el doble toque, los dos dedos y el pellizco siguen igual. Se recuerda en ese navegador, como los volúmenes.

## Ratón y teclado (ordenador)

La cámara se mueve con el ratón y las letras del teclado son atajos.

| Ratón | Acción |
|---|---|
| Clic izquierdo | Seleccionar |
| Arrastrar con el botón izquierdo | Caja de selección |
| Mayúsculas + clic o caja | Añadir a la selección o quitar |
| Doble clic | Todas las del mismo tipo en pantalla |
| Clic derecho | Orden inteligente (mover, recolectar, atacar a un enemigo) |
| Clic en un enemigo | Elegirlo para verlo |
| Llevar el ratón al borde de la pantalla (también encima de la interfaz) | Mover la cámara |
| Pasar el ratón por un icono del panel | Ver su tarjeta: cómo se llama, su tecla, lo que cuesta, lo que hace y por qué no se puede todavía |
| Arrastrar con el botón central (rueda pulsada) | Mover la cámara |
| Rueda | Zoom |
| Clic o arrastrar en el minimapa | Llevar la cámara a ese punto |
| Clic derecho en el minimapa | Ordenar ir a ese punto |
| Clic derecho en unos cimientos propios con aldeanos seleccionados | Ayudar a construirlos |
| Clic derecho en una granja propia con aldeanos seleccionados | Cultivarla (uno por granja) |
| Clic derecho con un edificio que entrena elegido (sin unidades) | Punto de reunión (sobre un recurso, las unidades nuevas lo recogen) |

Se juega mejor a pantalla completa (F11, o ⌃⌘F en un Mac; la portada y el menú de pausa traen un botón): así el ratón no se sale de la pantalla y el borde mueve siempre la cámara.

Construir con el ratón: con aldeanos elegidos, pulsar un edificio de la botonera (o su tecla, que es siempre la misma: `Q` casa, `W` almacén, `E` granero, `R` granja, `D` muelle, `Z` mercado, `V` centro urbano; `F` abre la página **Militares**, con `Q` cuartel, `W` campo de tiro, `E` establo, `R` herrería, `A` torre de vigilancia, `S` taller de asedio, `D` fortaleza, `Z` muralla, `X` puerta, `C` templo y `V` para volver). El fantasma del edificio sigue al ratón, verde si se puede construir ahí y rojo si no. Clic para poner los cimientos (con mayúsculas se siguen poniendo más); clic derecho o Esc para dejarlo. La muralla y la puerta van en fila: un clic donde empieza y otro donde acaba (con mayúsculas, se sigue con otra fila); en medio se ven las casillas de cada tramo.

Atajos de teclado:

- El panel de órdenes es una cuadrícula de 4 x 3 botones y cada botón responde a la tecla de su posición: `Q W E R` / `A S D F` / `Z X C V`. Cada botón muestra su letra. Para cualquier unidad militar, `A` es atacar-mover (después, clic en el destino) y `S` parar; las habilidades de los héroes van en `Q W E R` (las que piden objetivo, después clic en él); los aldeanos y los edificios usan la misma cuadrícula para construir y entrenar.

| Tecla | Acción |
|---|---|
| Ctrl + 1…9 / 1…9 | Guardar grupo / seleccionar grupo (doble pulsación: centrar cámara) |
| Espacio | Centrar la cámara en la selección |
| `.` | Siguiente aldeano ocioso |
| `,` | Todo el ejército (sin los aldeanos) |
| `-` | Ir a la base que estén atacando o, si no hay ninguna, a la siguiente (con dos centros urbanos o más) |
| Esc | Dejar de colocar un edificio o de elegir el punto de reunión, el destino de atacar y mover o el objetivo de una habilidad; si no, deseleccionar. Con el menú abierto, cerrarlo |
| F10 | Abrir o cerrar el menú de la partida (pausa, guardar y cargar) |
| Flechas | Mover la cámara (alternativa al ratón) |

## Interfaz (HUD)

- Arriba a la izquierda, la barra de recursos: oro, madera, comida y población, cada uno con su icono (`art/iconos/`), y al final la edad en la que está el jugador. Los botones que cuestan algo lo muestran con los mismos iconos. Los recursos están definidos en `src/data/resources.json`; las cantidades llegan con la economía (Fase 3).
- Abajo en el centro, el panel de selección:
  - con una unidad, su retrato, su nombre y sus características: vida, ataque (daño y tipo, alcance si dispara, y bonus contra otras clases), armadura (lo que para de cada tipo de daño), velocidad y visión; un aldeano dice además qué recoge y cuánto lleva, y quien ataca, a quién;
  - con un edificio, su vida, la población que da y los recursos que se dejan en él; con unos cimientos, el porcentaje construido; con un recurso (árbol, mina, arbusto), lo que le queda;
  - con un edificio que entrena o investiga (el centro urbano, el almacén, el granero), su cola: lo primero con su barra (en rojo si a una unidad le falta población) y lo que espera. Las tecnologías llevan el icono de lo que mejoran. Tocar algo lo quita de la cola y devuelve lo que costó;
  - con varias, un botón por tipo con su número. Tocarlo deja solo ese tipo; mayúsculas + clic lo quita.
- Abajo a la izquierda, el minimapa: el mapa entero en pequeño con la niebla, los recursos (bosques, oro y bayas con su color), los edificios (cuadrados más grandes), las unidades (lo seleccionado en blanco) y el rectángulo de lo que ve la cámara. Con el dedo, tocar lleva la cámara al soltar, arrastrar la va moviendo y mantener pulsado manda la selección sin mover la cámara.
- Abajo a la derecha, la botonera de 4 x 3: cada botón lleva un dibujo (el de la unidad o el edificio que sale, o el icono de la orden, la tecnología o la habilidad), su tecla y lo que cuesta, en rojo lo que no se tiene. Cada orden de `src/data/commands.json` ocupa la tecla que indica y cada unidad lista las suyas en `src/data/units.json`. Las que aún no funcionan salen desactivadas. Con un edificio elegido, la botonera entrena e investiga: arriba, un botón por unidad (en el orden de `trains` de `src/data/buildings.json`, desde la Q) con lo que cuesta; abajo, desde la A, un botón por línea de tecnologías de ese edificio (en el orden de `src/data/technologies.json`, siempre en el mismo hueco), con lo que cuesta y, en su ayuda, lo que hace. Una línea es una tecnología y las que la piden después (el equipo de bronce, de plata y de oro): al acabar una sale la siguiente en el mismo botón, y al acabarlas todas el hueco queda vacío. La que necesita otra de otro edificio sale desactivada y su ayuda dice cuál. En el mercado, la fila de arriba compra (Q comida, W madera) y vende (E comida, R madera) 100 de cada vez por oro; cada botón dice lo que cuesta o lo que da ahora. En el centro urbano, la R abre la pantalla de la siguiente edad: los edificios, las tropas y las mejoras que llegan con ella para tu raza, cada uno con su dibujo y para qué sirve, lo que cuesta y lo que tarda. **Avanzar** la investiga; **Volver** (o Esc) la cierra sin gastar nada. La partida espera mientras está abierta. Se abre también cuando aún no se puede pagar (el botón sale apagado y la pantalla dice qué falta); lo que aún no se puede por la edad sale desactivado y su ayuda dice desde qué edad. Un botón se desactiva si faltan recursos, si la cola está llena o si eso ya está en la cola; en la V, "Reunión" elige el punto de reunión, que se ve como una bandera del color del jugador mientras el edificio está elegido. Con aldeanos elegidos, además de sus órdenes sale un botón por edificio que saben construir, con lo que cuesta, **siempre en la misma tecla** (`key` en `src/data/buildings.json`), aunque se elijan a la vez tropas con otras órdenes:

| | Q | W | E | R |
|---|---|---|---|---|
| Arriba | Casa | Almacén | Granero | Granja |
| | **A** Atacar y mover | **S** Parar | **D** Muelle | **F** Militares |
| Abajo | **Z** Mercado | **X** — | **C** Sacrificio (Querberos) | **V** Centro urbano |

**F**, «Militares», abre la página de los edificios militares (`"military": true` en `src/data/buildings.json`); se cierra con «Volver» o al elegir otra cosa:

| | Q | W | E | R |
|---|---|---|---|---|
| Arriba | Cuartel | Campo de tiro | Establo | Herrería |
| | **A** Torre de vigilancia | **S** Taller de asedio | **D** Fortaleza | **F** — |
| Abajo | **Z** Muralla | **X** Puerta | **C** Templo | **V** Volver |

Las habilidades van en la tecla que dice su `key` o, si no la dice, en la fila de arriba por orden (las de los héroes). El catálogo no deja que un edificio vaya en la tecla de una orden (salvo en la página Militares, donde no hay órdenes; allí, en la V no) ni que en una unidad choquen sus órdenes, sus habilidades, sus edificios y el botón Militares. Si se eligen a la vez un héroe y aldeanos, las habilidades del héroe ocupan la fila de arriba y los edificios de esas teclas no salen hasta elegir solo a los aldeanos.
- Mientras se coloca un edificio, arriba en el centro sale qué hacer y, si no se puede construir donde está el fantasma, por qué.
- Los arqueros y las torres disparan flechas que se ven volar hasta su objetivo (las de las torres salen de las almenas, y las de la fortaleza, varias a la vez desde sus torres), y las catapultas, piedras que suben más y van más despacio. Al elegir una torre, el panel dice cuánto daño hace, cada cuánto y hasta dónde llega.
- Sobre las unidades y los edificios heridos o elegidos sale su barra de vida (verde, amarilla por debajo de la mitad y roja al final). Lo que muere o se destruye se desvanece. Las órdenes de atacar se marcan en rojo en el suelo.
- Arriba a la derecha, el botón "Menú" (o F10): pone la partida en pausa y abre un diálogo para volver a la partida, guardarla y cargar o borrar las guardadas (borrar pide tocar dos veces), exportar una guardada a un archivo (en el iPad sale el menú de compartir: "Guardar en Archivos" o AirDrop) e importar una exportada ("Importar partida…"), con el volumen general, el de los efectos y el de la música (se recuerdan para la próxima vez). Debajo del botón va la versión del juego.
- En la portada, "Campaña" abre las campañas con sus misiones en orden: se juega la primera, o una cuya anterior esté ganada, y las ganadas se pueden repetir. En la pantalla del final de una misión de campaña, "Siguiente misión" (al ganar) o "Reintentar" (al perder) llevan a la portada con esa misión lista: "Toca para empezar la misión 2".
- En la portada, "Continuar partida" sigue la última partida guardada, "Importar partida…" guarda una exportada (y "Continuar partida" la sigue) y "Escaramuza" abre el menú para elegir el mapa (Valle, Prueba o aleatorio, con tamaño y semilla) y el rival (fácil, normal, difícil o nadie). Lo elegido queda en la dirección: "Toca para empezar" vuelve a jugar con eso hasta que se cierre la página (sin nada elegido, Valle contra la IA normal).
- En una misión, al empezar sale su pantalla (nombre, de qué va, objetivos y cuándo se pierde) con la partida en pausa: "Empezar" (o Esc) arranca. Los objetivos, con ✓ los cumplidos, están en el menú de la partida, y al cumplir uno sale un aviso arriba con un sonido.
- Al ganar o perder sale "¡Victoria!" o "Derrota" con la partida en pausa: "Seguir mirando" (o Esc) la deja seguir y "Volver al inicio" vuelve a la portada.
- En una cinemática, el primer toque solo enseña la leyenda; con ella a la vista, cada toque (o Espacio, Intro o Esc) pasa el texto, y mantener pulsado un segundo (el dedo, el ratón o esas teclas) la salta entera, con una barra que se llena arriba. Así un toque sin querer no se la salta. Lo que queda de ese toque (soltar el dedo, su clic) no llega a lo que sale después, como el "Siguiente misión" de la victoria.
- Todos los botones miden al menos 44 puntos y respetan las zonas seguras del iPad.
- Sin conexión: al abrir el juego la primera vez se queda guardado en el aparato. Cuando ya está, la portada dice "funciona sin conexión" junto a la versión, y desde entonces se juega igual sin internet (también el editor). Si se publica una versión nueva, sale el aviso "Hay una versión nueva" en la portada (en la partida no, para no cortarla); "Actualizar" la pone.

El editor de niveles es solo para ordenador (botón "Editor de niveles" de la portada, si hay ratón). Sus controles están en `docs/EDITOR.md`: clic izquierdo pinta, clic derecho o central y arrastrar (o las flechas) mueve la vista, la rueda hace zoom, del 1 al 6 se eligen los terrenos, S, B y A suben, bajan y allanan, [ y ] cambian el tamaño del pincel, P, M y X ponen, mueven y borran unidades, edificios y recursos (Escape suelta lo que se está moviendo sin moverlo), R dibuja regiones arrastrando, y Ctrl+Z, Ctrl+Y y Ctrl+S deshacen, rehacen y guardan.
