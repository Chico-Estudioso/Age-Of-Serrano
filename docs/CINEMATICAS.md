# Cómo hacer una cinemática

Una **cinemática** es una escena con la partida parada. La cámara se mueve sola, los personajes andan y se animan, alguien habla (con subtítulo y, si la hay, su voz) y hay fundidos, sonidos y música. En la partida sale con franjas negras arriba y abajo, sin la interfaz. Para que un toque sin querer no se la salte entera, **el primer toque solo enseña la leyenda** ("Toca para pasar el texto · Mantén pulsado para saltar la cinemática"); con ella a la vista, **cada toque pasa el texto** (acaba la línea que se lee o, si no hay ninguna, va a la siguiente) y **mantener pulsado un segundo la salta entera** (arriba se llena una barra). En el ordenador, Espacio, Intro y Esc hacen lo mismo que el toque.

Cuántas poner en cada misión y cuándo: [`docs/GUIA_CAMPANA.md`](GUIA_CAMPANA.md), "Las cinemáticas". Se hacen en el **editor de niveles** (en el ordenador), dentro del mapa de la misión. Esta guía va paso a paso con un ejemplo. La referencia corta de cada botón está en [`docs/EDITOR.md`](EDITOR.md#cinemáticas) y el formato del archivo, en [`docs/MAP_FORMAT.md`](MAP_FORMAT.md#cinemáticas).

## Antes de empezar: el guion

Escribe primero, en un papel, lo que pasa y cuánto dura. Por ejemplo, la presentación de una misión:

> Desde negro, se ve el bosque. Un aldeano sale andando hacia el claro y la cámara le sigue. El narrador dice: "Tras días de camino, los serranos llegan al valle". El aldeano se para, trabaja un momento y dice: "Aquí levantaremos nuestro pueblo". Fundido a negro y empieza la partida.

Necesitas:

- **El mapa de la misión** abierto en el editor, con el bosque y el claro ya pintados.
- **Quién habla.** El **Narrador** viene con el juego. Para los demás, en **"Jugadores y misión" → Personajes**, escribe el nombre y pulsa **"Añadir personaje"** (por ejemplo, "Aldeano jefe"). Elige su retrato. Ver [Personajes y diálogos](EDITOR.md#personajes-y-diálogos).

## Paso 1: crear la cinemática

1. Pulsa **"Jugadores y misión"** (arriba) y abre el apartado **Cinemáticas**.
2. Pulsa **"Añadir cinemática"**. Se crea "Cinemática 1" y se abre su **línea de tiempo** abajo. Ya trae tres cosas:
   - un fundido a negro en el segundo 0;
   - otro que aclara la pantalla en 1 segundo;
   - la cámara en el centro del mapa.
3. Cámbiale el **nombre** (por ejemplo, "Llegada") para reconocerla en los triggers.

### Atajo: con lo que se ve (las tropas del mapa)

Para una escena con las tropas que ya has puesto en el mapa (la base del jugador, el ejército enemigo…):

1. Mueve la cámara del editor hasta que se vean (con las flechas, el ratón en el borde o la rueda para el zoom).
2. Pulsa **"🎬 Con lo que se ve"** en el apartado Cinemáticas o, en el [editor de campaña](EDITOR.md#editor-de-campaña), **"🎬 Cinemática con lo que se ve"** en la barra de arriba.

Se crea una cinemática con la cámara donde estaba y su zoom, y de **actores las tropas de los jugadores que se veían** (hasta 20, las del centro primero; los animales salvajes no), cada una con su tipo, su color y en su sitio, y a la vista desde el principio. Es como "pausar" el mapa: a partir de ahí se les añaden movimientos, líneas y cámara en la línea de tiempo. Si no se veía ninguna tropa, lo dice abajo y la cinemática sale sin actores.

## Paso 2: los actores

Los **actores** son los que salen en la escena. Son solo dibujos: no pelean, no se pueden elegir y desaparecen al acabar. No son las unidades de la partida.

1. En la cinemática, escribe el nombre del actor (por ejemplo, `jefe`) y pulsa **"Añadir actor"**.
2. Elige su **sprite** (el dibujo de un tipo de unidad: aldeano, soldado, un héroe…) y su **color** de equipo.
3. Pulsa **📍 En el mapa** y toca dónde empieza (en el ejemplo, en el bosque). Con Esc no se elige.

Los actores **empiezan escondidos**: para que se vean hace falta el evento "Enseñar un actor" (paso 3). Caben hasta 20 por cinemática.

**"Hace de la tropa del mapa"** (una casilla en cada actor): el actor es una de las unidades del mapa. Mientras dura la cinemática, la unidad de ese tipo que hay donde empieza el actor (a una casilla o menos) se esconde, para que no se vea dos veces, y el actor hace lo que diga la línea de tiempo. Al acabar, la unidad vuelve a verse donde estaba: la cinemática no mueve la partida. Si para entonces se ha ido de allí o ha muerto, el actor sale igual. Los actores de "Con lo que se ve" ya la traen marcada; sin marcar, el actor es un personaje solo de la cinemática.

## Paso 3: la línea de tiempo

La línea de tiempo tiene una **pista** por clase de evento:

| Pista | Eventos |
|---|---|
| **Cámara** | Mover la cámara |
| **Personajes** | Enseñar un actor, Esconder un actor, Llevar andando, Animar |
| **Ilustraciones** | Ilustración |
| **Diálogo** | Línea de diálogo |
| **Pantalla** | Fundido, Explosión |
| **Sonido** | Sonido |
| **Música** | Pista de música, Volumen de la música, Música de la misión |

Cómo se usa:

- **Toca la regla** (los segundos de arriba) **o una pista vacía**: ahí se pone el **cursor**, la raya roja.
- En la lista **"+"** de una pista, elige el evento: se añade donde está el cursor.
- **Toca un bloque** para elegirlo. Sus datos salen a la derecha: **Segundo** (cuándo empieza), **Dura (s)** (lo que dura) y lo propio de cada evento.
- **Arrastra un bloque** para moverlo en el tiempo (de décima en décima).
- **Quitar evento** lo borra. Todo se deshace con Ctrl+Z.

Lo que pide cada evento:

| Evento | Datos | Para qué |
|---|---|---|
| **Mover la cámara** | punto (**📍 Elegir en el mapa**), **Zoom** (x0,5 lejos … x4 muy cerca) y **Dura** | Con Dura 0 salta allí de golpe; con más, viaja suave hasta allí en ese tiempo |
| **Enseñar un actor** / **Esconder un actor** | **Actor** | Que aparezca o se vaya |
| **Llevar andando** | **Actor**, punto de llegada y **Dura** | Anda (con su animación) hasta el punto; Dura es lo que tarda |
| **Animar** | **Actor**, **Animación** (`andar`, `trabajar`, `atacar`, `hablar`) y **Dura** | Hace esa animación sin moverse. Para que gesticule al decir su línea no hace falta: lo hace solo |
| **Ilustración** | **Imagen** (su nombre), **Efecto**, **Fundido (s)**, **Dura** y **Subir imagen** | Una imagen pintada **a pantalla completa**, encima del mapa y debajo de los subtítulos. Entra con su fundido y se mueve despacio mientras dura: **Quieta**, **Se acerca**, **Se aleja**, **Hacia la izquierda** o **Hacia la derecha**. Si la sigue otra antes de acabar (o justo al acabar), se funden una en otra; si no, se va con su fundido y vuelve a verse el mapa |
| **Línea de diálogo** | **Quién**, **Texto**, **Voz** y **Dura** | El subtítulo abajo, con el retrato y el nombre, mientras dura; si tiene voz, suena. Si quien habla está en escena (un actor que se llama como el personaje o que es de la unidad de su retrato), **gesticula mientras habla** y mira a con quien habla (de lado, si lo tiene detrás: nunca da la espalda a la cámara), y los que están a 8 casillas o menos se vuelven hacia él. Quien anda o tiene un bloque de **Animar** sigue con lo suyo |
| **Fundido** | **A** ("Negro" o "Se ve todo") y **Dura** | Oscurecer o aclarar la pantalla poco a poco |
| **Explosión** | punto (**📍 Elegir en el mapa**) y **Tamaño** (1, la de un barco; hasta 3) | Un fogonazo, una bola de fuego, chispas, escombros y humo en ese punto, con su estruendo. Lo de la partida no cambia: si algo tiene que desaparecer, se esconde su actor (o se quita con un trigger) en ese mismo segundo |
| **Sonido** | **Sonido** (uno de los del juego) | Un efecto: `espada`, `golpe`, `talar`, `edificio-listo`, `alarma`, `victoria`… |
| **Pista de música** | **Pista** (o "Ninguna"), **Fundido (s)**, **Volumen (%)**, **Con las voces (%)**, **▶** y **Subir música…** | La cinemática pone su propia música, en bucle, entrando en los segundos del fundido. Mientras suena, la de la misión calla, y al acabar la cinemática vuelve donde iba. Otra pista más adelante pasa de una a otra; la misma con otro volumen solo cambia el volumen; "Ninguna" la calla. **Con las voces** la baja a esa parte mientras alguien habla (un poco antes de cada línea y un poco después; 100 %, no baja). Aparte, mientras suena una voz grabada, toda la música baja sola al 15 %: **Con las voces** solo hace falta para bajarla también en las líneas sin voz |
| **Volumen de la música** | **Volumen (%)** y **Dura** | Un **tramo**: lleva el volumen de la música de la cinemática al que digas en ese tiempo (por ejemplo, baja al 30 % en 2 segundos para un momento triste, y sube después con otro tramo) |
| **Música de la misión** | "Calla" o "Vuelve" | Callar la música de la partida para la escena, o que vuelva antes de acabar (al acabar vuelve sola). Con una pista de música propia no hace falta: la calla sola |

Una cinemática dura como mucho 300 segundos (5 minutos), con hasta 200 eventos; cada evento, hasta 60 segundos.

La música también se ajusta a ojo: debajo de sus bloques está su **curva de volumen**, con un punto por cada pista y cada tramo que se arrastra (de lado, lo que tarda; de arriba abajo, el volumen), y con doble clic se pone uno nuevo. Lo verde de debajo es lo que suena de verdad, con lo que baja con las voces. Las líneas con voz enseñan su **forma de onda** y se marcan en rojo si la voz es más larga que la línea: en la partida no se corta, porque la cinemática va más despacio en esa línea hasta que la voz acaba (todo a la vez: la cámara, los actores y la música). Para que se vea a su ritmo, **Que dure lo que la voz**. Detalles en [EDITOR.md](EDITOR.md#línea-de-tiempo).

## Ejemplo completo: "Llegada" (unos 14 segundos)

Con el actor `jefe` (aldeano, azul) en el bosque y el personaje "Aldeano jefe":

| Segundo | Pista | Evento | Datos |
|---|---|---|---|
| 0 | Pantalla | Fundido | A Negro, Dura 0 (ya viene) |
| 0 | Pantalla | Fundido | A Se ve todo, Dura 1 (ya viene) |
| 0 | Cámara | Mover la cámara | El bosque, Zoom x1, Dura 0 (cambia la que ya viene) |
| 0 | Música | Pista de música | `llegada` (subida en el panel), Fundido 2, Volumen 80 %, Con las voces 100 % (con voz grabada, baja sola) |
| 0,5 | Personajes | Enseñar un actor | jefe |
| 0,5 | Personajes | Llevar andando | jefe al claro, Dura 6 |
| 1 | Diálogo | Línea de diálogo | Narrador: "Tras días de camino, los serranos llegan al valle.", Dura 4 |
| 1 | Cámara | Mover la cámara | El claro, Zoom x2, Dura 6 (sigue al jefe) |
| 7 | Personajes | Animar | jefe, trabajar, Dura 2 |
| 7,5 | Diálogo | Línea de diálogo | Aldeano jefe: "Aquí levantaremos nuestro pueblo.", Dura 3 |
| 9 | Sonido | Sonido | `talar` (el jefe trabaja) |
| 11 | Música | Volumen de la música | 20 %, Dura 2,5 (se va apagando con el fundido) |
| 12 | Pantalla | Fundido | A Negro, Dura 1,5 |

Al acabar el último evento, la partida sigue: vuelven la interfaz, la cámara de quien juega y la música.

Trucos:

- **Que la cámara y el personaje vayan a la vez:** el mismo segundo de inicio y la misma Dura en "Llevar andando" y en "Mover la cámara".
- **Tiempo para leer:** como mínimo 1 segundo por cada 3 o 4 palabras en cada línea de diálogo.
- **Terminar en negro** (un fundido a Negro al final) hace la vuelta a la partida más suave.
- **Las unidades del mapa se ven, pero quietas** (la partida está parada). Lo que tenga que andar, animarse o aparecer en la escena tiene que ser un actor.

## Como un libro: ilustraciones con narrador

Para contar algo que no pasa en el mapa (lo que ocurrió años atrás, un viaje largo, un final), la cinemática puede ser **solo ilustraciones**, con el narrador y la música:

1. Un **Fundido** a Negro de Dura 0 al principio (ya viene) y, al final, otro a Negro: así no se ve el mapa ni al empezar ni al acabar.
2. En la fila **Ilustraciones**, una **Ilustración** por página, una detrás de otra (cada una en el segundo en que acaba la anterior). **Subir imagen** en cada una: PNG, JPEG o WebP, mejor apaisada (16:9). Se guarda en el navegador en JPEG de hasta 1920 × 1080 con el nombre de la ilustración (`ilustraciones/<nombre>.jpg`; el que sugiere el editor ya vale).
3. Debajo, en **Diálogo**, las líneas del **Narrador** con su voz, y en **Música**, su pista (mientras suena la voz del narrador, la música baja sola).
4. Un efecto distinto en cada página (**Se acerca** en una, **Hacia la derecha** en la siguiente) da sensación de movimiento; con **Fundido** de 1 a 2 segundos, las páginas se funden despacio.

Las ilustraciones van en el **paquete** de la misión y de la campaña y en la copia de seguridad, como las voces. Al meter la campaña en el juego van a `public/ilustraciones/`. Una ilustración que no sea tuya tiene que ir apuntada en `CREDITS.md` con su autor y su licencia.

En la campaña, una cinemática así va **entre dos misiones** con una **escena** (abajo, [Entre misiones](#entre-misiones-escenas)).

## Paso 4: oírla y verla

- **♪ Reproducir** (en la línea de tiempo) la hace sonar desde el cursor, sin salir del editor: voces, efectos y música, con el subtítulo arriba. Es lo más rápido para cuadrar la música con las voces.
- Pulsa **▶ Ver** (en el apartado Cinemáticas) o **▶ Ver en la partida** (en la línea de tiempo). Empieza una partida en el mapa con esa cinemática al principio, sin poner ningún trigger.
- Para volver, pulsa **Menú → "Volver al editor"**. El mapa sigue como estaba, también lo que no estaba guardado.
- Ajusta segundos y duraciones, y vuelve a verla. Guarda con **Ctrl+S**.

## Paso 5: que salga en la misión (triggers)

Una cinemática sale en la partida cuando la lanza un **trigger**. Cada cinemática dice qué trigger la lanza ("La lanza: …") o "Aún no la lanza ningún trigger".

- **Lo más corriente, de un clic:** **"Lanzarla al empezar"** (en la cinemática) añade el trigger "Al empezar: <nombre>" que la pone al empezar la misión.

Para lo demás, en **"Jugadores y misión" → Triggers**, pulsa **"Añadir trigger"**:

- **Presentación** (al empezar la misión): en **Cuando**, "Al empezar"; en **Haz**, **"Añadir acción"** → "Cinemática" → "Llegada".
- **En mitad de la misión** (un hito): en Cuando, por ejemplo "Al entrar en una región" (alguien llega al vado), "Al morir una unidad" (cae el jefe enemigo) o "Al acabar un edificio"; en Haz, "Cinemática".
- **Final** (al ganar o al perder): en Cuando, "Al acabar la partida" (Victoria o Derrota); en Haz, "Cinemática". La pantalla del final espera a que termine.

Deja marcado **"Solo una vez"** para que no se repita. Pruébalo todo con **"▶ Probar"**: los triggers saltan igual que en la misión de verdad.

## En una campaña

Cada misión lleva sus cinemáticas en su propio mapa: la de presentación, con "Al empezar", y la del final, con "Al acabar la partida" → Victoria. Al ganar, "Siguiente misión" pasa a la próxima, que empieza con la suya. Ver [Campañas](EDITOR.md#campañas).

### Entre misiones: escenas

Lo que no es de ninguna misión (un prólogo, "pasaron diez años", un viaje, el final de la campaña) va en una **escena**: un paso de la campaña que **no se juega**, solo se ve.

1. En **Archivo → Campañas…**, **+ Escena nueva** (o marca **Escena** en un mapa que ya esté en la lista). Se abre su mapa.
2. En **Jugadores y misión → Cinemáticas**, **Añadir cinemática** y hazla: **como un libro** (ilustraciones con el narrador y la música, [arriba](#como-un-libro-ilustraciones-con-narrador)) o **con el motor del juego**, en el mapa decorado para la ocasión (actores, cámara, diálogos). La escena enseña la **primera** cinemática del mapa; no hace falta ningún trigger (los del mapa no cuentan en una escena).
3. Ponla en su sitio con ↑ y ↓ y pruébala con **▶ Desde aquí**.

En el juego, la portada dice **"Toca para ver la escena"**; se ve la cinemática (con negro antes y después, sin la partida detrás) y, al acabar o al saltarla, pasa sola al paso siguiente. En el menú de campaña sale como **"Escena por ver"** y luego **"✓ Vista"**, y se puede **ver otra vez**. Las escenas no cuentan en "Misión 2 de 3".

## Las voces

La **Voz** de una línea es el nombre de su archivo de audio (por ejemplo, `llegada-01`). Vacía, la línea sale solo con el subtítulo: se puede hacer toda la cinemática y poner las voces al final.

El archivo tiene que estar en uno de estos dos sitios:

- **En el juego:** `public/voces/<nombre>.m4a`. Se graba y se comprime como se explica en [Grabar las voces](EDITOR.md#grabar-las-voces).
- **En el navegador:** en la línea elegida de la línea de tiempo, **● Grabar** la graba con el micrófono (**■ Parar** termina), **Subir** sube una en cualquier formato de audio y **▶** la escucha, como en los diálogos. Se guarda en este navegador y vale para la partida y el paquete. Si la línea no tenía voz, se queda con el nombre sugerido (en gris), `<mapa>-<cinemática>-<número>`.

**"Poner nombres de voz"** (en Diálogos) pone también el nombre sugerido a las líneas de las cinemáticas sin voz, y el **"Guion para grabar"** las trae al final, cada cinemática con sus líneas en el orden en que suenan.

Las voces de las cinemáticas van en el [paquete de misión](EDITOR.md#paquete-de-misión) y en el de la campaña, como las de los diálogos.
