# Lista de comprobación en iPad

Lo que no se puede probar sin un iPad de verdad: los e2e corren en WebKit con el perfil de iPad, pero no son Safari en un iPad. Hay que pasarla en un **iPad 10.ª generación** y repetirla antes de la versión 1.0.

Cómo apuntarlo:

- Marca cada casilla cuando salga como se espera.
- Si algo falla, escribe debajo qué pasó y en qué versión. La versión es la que sale abajo a la derecha en la portada (por ejemplo, `v0.1.0 · 1a2b3c4`).
- Al acabar, marca lo comprobado en ROADMAP.md, "Pendiente de validar en iPad real". Los fallos se arreglan con su PR.

Anota también:

- **iPad:**
- **iPadOS:**
- **Versión del juego:**
- **Fecha:**

## 0. Preparación

- [ ] Abrir https://age-of-serrano.web.app en Safari con conexión. Sale la portada con "Toca para empezar".
- [ ] Compartir → **Añadir a pantalla de inicio**. Sale el icono de Age of Serrano.
- [ ] Abrir el juego desde el icono: va a pantalla completa, sin barras de Safari.

Desde aquí, todo con el juego abierto desde el icono, salvo donde se diga.

## 1. Instalación y sin conexión

- [ ] La primera vez, con conexión: al rato, junto a la versión de la portada sale "funciona sin conexión".
- [ ] Cerrar el juego del todo (deslizar hacia arriba en el selector de apps), poner el **modo avión** y abrirlo otra vez desde el icono. Sale la portada.
- [ ] Sin conexión, empezar una partida: se ve el mapa con su arte y sus unidades, y suena.
- [ ] Sin conexión, abrir una escaramuza: Escaramuza → Valle contra la IA normal.
- [ ] Sin conexión, abrir la misión: Escaramuza → Misión de ejemplo. Salen su pantalla, sus diálogos y sus cinemáticas. Si ya hay voces grabadas, suenan.
- [ ] Quitar el modo avión.

## 2. Audio

- [ ] El primer toque ("Toca para empezar") desbloquea el sonido: al elegir una unidad suena.
- [ ] La música suena bajita y no tapa los efectos. Por defecto, general y efectos al 80 % y música al 60 %.
- [ ] En el menú de la partida, los tres deslizadores de volumen se mueven bien con el dedo. Al cerrar y abrir el juego siguen como se dejaron.
- [ ] Ir a otra app y volver (o recibir una llamada): el sonido sigue.
- [ ] Bajar el volumen del iPad a cero y volver a subirlo: el sonido vuelve sin chasquidos.

## 3. Gestos

Esquema normal (la casilla "Un dedo mueve la cámara" del menú, desmarcada):

- [ ] Tocar una unidad propia la elige. Tocar el suelo con unidades elegidas las manda allí.
- [ ] Arrastrar con un dedo por el suelo dibuja la caja de selección y elige lo que queda dentro.
- [ ] Arrastrar con dos dedos mueve la cámara, suave y sin saltos.
- [ ] Pellizcar acerca y aleja el mapa. **La página no se amplía:** la barra de recursos y los botones siguen del mismo tamaño.
- [ ] Doble toque en una unidad elige todas las de ese tipo que se ven.
- [ ] Mantener pulsada una unidad la añade a la selección o la quita.
- [ ] Mantener pulsado nunca saca el menú del sistema (copiar, compartir…) ni selecciona texto.
- [ ] Minimapa:
  - tocarlo lleva la cámara;
  - arrastrar la va moviendo;
  - mantenerlo pulsado con algo elegido lo manda allí.
- [ ] Construir con el dedo:
  - con aldeanos elegidos, tocar Casa;
  - el fantasma sale en el centro;
  - tocar el suelo lo mueve;
  - tocarlo otra vez pone los cimientos;
  - "Cancelar" (V) lo quita.

Esquema alternativo (marcar "Un dedo mueve la cámara" en Menú → Controles):

- [ ] Arrastrar con un dedo mueve la cámara y no elige nada.
- [ ] Mantener pulsado medio segundo y arrastrar después dibuja la caja de selección.
- [ ] Tocar, el doble toque, los dos dedos y el pellizco siguen igual.
- [ ] Al cerrar y abrir el juego, la casilla sigue marcada. Desmarcarla para seguir.

## 4. Botones, ayuda y pantalla

- [ ] Todos los botones se aciertan con el dedo a la primera, sin tocar el de al lado: botonera, botones rápidos, menú, cola del edificio y portada.
- [ ] Mantener pulsado un botón de la botonera (por ejemplo, Aldeano en el centro urbano):
  - sale encima un bocadillo con lo que cuesta y lo que hace;
  - al soltar **no** se entrena.
- [ ] Mantener pulsado un botón que aún no se puede usar (Nueva Era, al empezar): el bocadillo dice que todavía no está disponible.
- [ ] Mantener pulsado un recurso de la barra de arriba: dice cuál es.
- [ ] **Zonas seguras:** nada queda debajo de la barra de inicio de abajo ni pegado a los bordes redondeados (barra de recursos, botón Menú, minimapa, botonera, franjas de las cinemáticas).
- [ ] **Rotación:** girar el iPad a vertical en mitad de la partida.
  - El mapa se ajusta y los paneles no se tapan: el de selección sube encima de la botonera.
  - Al volver a horizontal, todo vuelve a su sitio sin perder la partida.
- [ ] Zoom inicial (0,5, un píxel del arte por píxel de la pantalla): las unidades y los edificios se distinguen bien sin acercar.
- [ ] **Interfaz medieval**, también sin conexión:
  - la portada tiene su paisaje (sierra al atardecer y castillo) y el título en letras doradas con su filete;
  - los paneles, el menú y los diálogos tienen el marco de oro con una gema roja en cada esquina y la textura de madera;
  - los títulos y los botones grandes salen con la letra Cinzel (mayúsculas con remates), no con la serif de siempre;
  - "Toca para empezar" brilla despacio, sin tirones.
- [ ] **Menús**, en horizontal y en vertical:
  - Escaramuza: en horizontal, dos columnas (mapa y rival a la izquierda, razas a la derecha) que caben sin desplazar; en vertical, una columna que se desplaza con el dedo;
  - cada raza tiene su retrato en oro; tocar en cualquier parte de su tarjeta (también sobre el retrato) la elige;
  - "Empezar" y "Cancelar" siempre a la vista abajo;
  - el menú de la partida (Menú) sale en dos columnas en horizontal;
  - ningún diálogo deja ver la portada o la partida a través.
- [ ] **Botonera sin nada elegido:** al empezar una partida, en lugar de huecos vacíos sale un escudo con "Elige una unidad o un edificio para darle órdenes". Al tocar una unidad o un edificio salen sus botones; al elegir un enemigo o un animal, los huecos de siempre.
- [ ] **Terreno:** en Valle, el camino de tierra se funde con la hierba (no es una escalera de rombos) y en la hierba hay matas y alguna flor; en la orilla de un lago, la arena pasa poco a poco al agua. Al mover la cámara, los detalles no parpadean ni tiemblan, y el borde de la niebla sigue siendo un degradado. Las matas, flores, matorrales y piedras dibujados se oscurecen con la niebla como el suelo, las unidades pasan por encima y se distinguen bien entre ellos.
- [ ] **Equipo** (con la cuenta del autor, en Safari y en la app instalada): sale **Equipo** en la portada; se escribe el correo con el teclado del iPad, las casillas de los permisos se tocan bien y el panel se desplaza con el dedo. Con la cuenta de un colaborador invitado, también sale **Equipo** y dice con qué ayuda; con una que no está en el equipo, no sale.
- [ ] **Campaña del equipo** (con la cuenta de un colaborador con permiso de ver la campaña, y una publicada): en **Equipo → La campaña**, **Jugar** la descarga y empieza la misión elegida; las voces aceptadas suenan y **Menú → Volver al equipo** vuelve al panel.
- [ ] **Niveles del equipo** (con la cuenta de un colaborador con permiso de niveles): en **Equipo → Tus niveles** salen sus misiones con lo que pide el autor, y dice que el editor es de escritorio (no hay botón para abrirlo).
- [ ] **Voces del equipo** (con la cuenta de un colaborador con permiso de voces): en **Equipo → Tus voces**, **● Grabar** pide el micrófono, graba y para con otro toque; la toma se oye y **Enviar** la manda. Con la cuenta del autor, en el ordenador, se oye bien y, aceptada, suena en la misión.
- [ ] **Fichas y guía:** al tocar el centro urbano, el panel dice "Edificio", lo que se deja y "Entrena: Aldeano"; al tocar un soldado, qué es y contra qué es fuerte y débil, sin que el texto se salga del panel. En **Menú → Guía**, las pestañas y las tarjetas se tocan bien, la ficha se lee al lado (en vertical, debajo) y todo se desplaza con el dedo; **Volver** deja el menú abierto.
- [ ] **Asentamientos abandonados:** en Valle, con la Nueva Era, elige un aldeano, toca **Centro urbano** y arrastra el fantasma cerca de las ruinas: se pega a ellas y se pone verde; lejos, sale rojo y arriba "solo encima de un asentamiento abandonado". Las ruinas se distinguen bien al zoom inicial.
- [ ] **Efectos de combate:** en una pelea saltan chispas al golpear; un edificio muy dañado echa humo y arde; al caer salen escombros. Con `?estres=300` y una batalla grande, los FPS no bajan de 30.
- [ ] **Ambiente:** las sombras de las nubes pasan despacio por el terreno y las unidades sin tirones; de vez en cuando cruza una bandada; en un lago a la vista salta algún pez con sus ondas; en la orilla, la espuma va y viene sin parpadear.
- [ ] **Surtur:** en el editor del ordenador, pintar un mapa con ceniza, lava y agua hirviendo (teclas 7, 8 y 9), con árboles secos, y probarlo en el iPad: la lava brilla y late sin parpadear, el agua hirviendo ondula con sus burbujas y en ninguna de las dos saltan peces. Moviendo la cámara por encima, sigue a 30 FPS o más.
- [ ] **Sombras y agua:** bajo cada unidad, árbol, mina y edificio hay una sombra suave, un poco hacia abajo a la derecha, sin bordes duros ni cuadrados alrededor; la de un edificio en obra se oscurece según sube. El agua de un lago ondula despacio (la somera, menos) sin tirones, y en lo explorado que no se ve está quieta. Con "Reducir movimiento" activado en Ajustes > Accesibilidad > Movimiento, el agua no se mueve.
- [ ] Elegir el centro urbano y tocar el botón de la edad: sale la pantalla con lo que llega, la partida se para y la lista se desplaza con el dedo sin mover el mapa. **Volver** la cierra sin gastar; **Avanzar** la pone en la cola. En horizontal y en vertical.

## 5. Rendimiento y memoria

- [ ] En Safari (no desde el icono: hace falta escribir la dirección), abrir https://age-of-serrano.web.app/?estres=300 y tocar para empezar. Arriba a la izquierda sale el panel con los FPS.
  - Objetivo: 60 FPS.
  - Mínimo: 30, también moviendo la cámara y con zoom.
  - Apunta los FPS que salen.
- [ ] Con ese mapa, mandar a todas las unidades a la otra punta: no se para ni da tirones largos.
- [ ] Mapas grandes: una escaramuza en un mapa aleatorio **Enorme (192)** va a 30 FPS o más, también moviendo la cámara de punta a punta (con `?debug` se ven los FPS). Si hay uno de 256 x 256 hecho en el editor, lo mismo con él.
- [ ] Jugar una escaramuza normal 20 minutos seguidos: el juego no se recarga solo ni se cierra (Safari cierra las páginas que gastan demasiada memoria).
- [ ] El iPad no se calienta mucho ni la batería baja deprisa (apunta cuánto bajó en esos 20 minutos).

## 6. Guardar, exportar e importar

- [ ] Menú → Guardar partida. Cerrar el juego del todo, abrirlo y tocar "Continuar partida": sigue donde estaba (recursos, unidades, cámara).
- [ ] Pasados unos días sin abrirlo, la partida guardada sigue ahí. iOS puede borrar lo guardado de una web que no se usa: por eso existe exportar.
- [ ] Menú → en la partida guardada, **Exportar**:
  - sale el menú de compartir del iPad;
  - "Guardar en Archivos" deja un `.json` con el nombre del mapa y la fecha.
- [ ] Borrar esa partida en el menú (Borrar → Sí, borrar). Volver a la portada.
- [ ] En la portada, "Importar partida…" abre Archivos.
  - Elegir el `.json`: dice "Partida importada: …".
  - "Continuar partida" la sigue.
- [ ] Lo mismo desde el menú de la partida: "Importar partida…" la añade a la lista.
- [ ] Importar un archivo que no es una partida (por ejemplo, una foto o un mapa del editor): dice por qué no se puede y no rompe nada.

## 7. Misión, diálogos y cinemáticas

- [ ] Escaramuza → Misión de ejemplo: sale la pantalla de la misión (objetivos y cuándo se pierde). "Empezar" arranca.
- [ ] Al subir un soldado a la colina del sur salta una cinemática:
  - franjas negras arriba y abajo que respetan las zonas seguras;
  - no se ve la interfaz;
  - se ve el subtítulo.
- [ ] Un toque suelto no salta la cinemática: solo enseña arriba la leyenda ("Toca para pasar el texto · Mantén pulsado para saltar la cinemática").
- [ ] Con la leyenda a la vista, un toque pasa el texto (se va la línea, o sale la siguiente).
- [ ] Mantener el dedo un segundo la salta entera: arriba se llena una barra, no sale el menú de copiar ni la lupa de Safari. La cámara vuelve a donde estaba y la partida sigue.
- [ ] Los diálogos salen con su retrato y su texto, y se pasan tocando la caja. Si la línea tiene voz grabada, suena (con el volumen general y el de los efectos).
- [ ] Al empezar la misión, el diálogo del narrador (arriba a la izquierda) y el aviso "Explora el valle" no se tapan: en horizontal, uno al lado del otro; en vertical, el aviso debajo del diálogo. Lo mismo al colocar un edificio con un diálogo en pantalla: las instrucciones van al lado (o debajo).
- [ ] Al ganar sale su cinemática y después "¡Victoria!".
- [ ] Campaña → Campaña de ejemplo: solo se puede jugar "La llegada". Ganarla (llevar a alguien al claro) da su cinemática; saltarla manteniendo pulsado deja ver "¡Victoria!" (al soltar el dedo **no** se pulsa "Siguiente misión"). "Siguiente misión" lleva a "Toca para empezar la misión 2".
- [ ] Cerrar el juego del todo y abrirlo: en Campaña, "La llegada" sigue ganada y "El cuartel" abierta.

## 7b. Aldea

- [ ] Con la sesión iniciada, en la portada sale **Aldea**; sin ella, no.
- [ ] En la aldea: arrastrar con el dedo mueve la vista; tocar un edificio lo elige y el panel de la derecha dice su nivel, lo que da y lo que cuesta mejorarlo.
- [ ] **Construir:** tocar un edificio de la lista y luego un sitio del mapa: el fantasma es verde donde cabe y rojo donde no; al tocar, se construye.
- [ ] **Mover** un edificio: lo mismo. **Cancelar** deja de hacerlo.
- [ ] Tras ganar una misión de campaña, al entrar sale "Recoger N jornadas" y, al tocarlo, lo recogido.
- [ ] En vertical, el panel baja y se desplaza con el dedo, y nada se tapa.
- [ ] **Tiendas de guerra y personajes:** con la tienda de infantería y un personaje elegido, en una misión de campaña el cuartel entrena el personaje en el botón de su tropa y las tropas llevan el equipo de diamante si la tienda está a nivel 2.
- [ ] **En la nube** (con Firestore ya activado): cambiar algo en la aldea del iPad, abrirla en el ordenador con la misma cuenta y verla igual. Con el iPad en modo avión, cambiar algo, volver a tener conexión, abrir la aldea y comprobar en el ordenador que ha subido.

## 8. Actualizaciones

Cuando se publique una versión nueva (cada fusión a `main`):

- [ ] Con conexión, abrir el juego desde el icono. Al rato, en la portada, sale "Hay una versión nueva" con "Actualizar".
- [ ] "Actualizar" recarga y la versión de abajo a la derecha cambia.
- [ ] En mitad de una partida **no** sale el aviso.
- [ ] Las partidas guardadas siguen ahí después de actualizar y se cargan.
