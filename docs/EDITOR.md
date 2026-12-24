# Editor de niveles

El editor está dentro del juego y es solo para ordenador, con ratón y teclado, y **solo para el autor**: en la web hay que **iniciar sesión con Google** (arriba a la derecha de la portada) con su cuenta; en el propio ordenador (`npm run dev`, `localhost`) está siempre abierto. Se abre con el botón **"Editor de niveles"** de la portada (sale con ratón y con la cuenta del autor) o añadiendo `?editor` a la dirección. Al lado está el **"Editor de campaña"** (`?editor=campana`): el mismo editor, pensado para hacer las misiones de una campaña (ver [Editor de campaña](#editor-de-campaña)). Lo que hace es un mapa (o misión) en el mismo formato que lee el juego: [`docs/MAP_FORMAT.md`](MAP_FORMAT.md).

Se está haciendo por partes. Por ahora:

- [x] Mapa nuevo, terreno, agua y alturas.
- [x] Unidades, edificios y recursos.
- [x] Regiones, jugadores y objetivos.
- [x] Deshacer y rehacer, guardar y cargar, exportar e importar.
- [x] Probar la misión desde el editor.

Lo hecho se guarda en el navegador con **Archivo → Guardar** (Ctrl+S) y se puede llevar a otro ordenador con **Exportar JSON**.

Para ver todos tus mapas, campañas, cinemáticas y voces de un vistazo (y lo que les falta), importar y exportar de todo y hacer una copia de seguridad, está el **Panel de administrador** de la portada ([`docs/PANEL_ADMIN.md`](PANEL_ADMIN.md)). Si abres el editor desde el panel, **Salir** vuelve al panel.

## Pantalla

- **Arriba:** el nombre del mapa (se puede cambiar ahí mismo), su tamaño (se pulsa para [cambiarlo](#cambiar-tamaño)), si está **Guardado** o **Sin guardar**, **deshacer** (↶) y **rehacer** (↷), el menú **Archivo**, **"Jugadores y misión"** (abre y cierra el panel de la derecha), **"▶ Probar"** y **"Salir"** (vuelve a la portada).
- **A la izquierda:** el pincel (qué pinta) y su tamaño, las herramientas de objetos y qué se pone y de quién es.
- **Abajo:** la casilla y la altura que hay bajo el ratón, por qué no se puede poner algo donde está el ratón (en rojo) y si el mapa tiene algún problema. Se comprueba con las mismas reglas que el juego; al pulsar en el aviso se ve la lista.

## Archivo, deshacer y rehacer

| Qué | Cómo | Qué hace |
|---|---|---|
| Deshacer | ↶ o Ctrl+Z | Vuelve atrás un paso: un trazo de pincel, poner o mover algo, una región, lo escrito en un campo… |
| Rehacer | ↷ o Ctrl+Y (o Ctrl+Mayús+Z) | Rehace lo deshecho |
| Guardar | Archivo → Guardar, o Ctrl+S | Guarda el mapa **en este navegador**. La primera vez crea uno nuevo; después lo sobrescribe |
| Abrir… | Archivo → Abrir… | Lista **tus mapas** (con su tamaño y cuándo se guardaron; también se pueden borrar) y los **mapas del juego**, que se abren como copia para hacer uno a partir de ellos |
| Exportar JSON | Archivo → Exportar JSON | Descarga el mapa como archivo `.json`: el mismo formato que lee el juego ([`docs/MAP_FORMAT.md`](MAP_FORMAT.md)). Sirve de copia de seguridad y para llevarlo a otro ordenador |
| Exportar paquete (ZIP) | Archivo → Exportar paquete (ZIP) | Descarga la misión **con sus voces y retratos** en un `.zip` (ver [Paquete de misión](#paquete-de-misión)) |
| Importar… | Archivo → Importar… | Abre un mapa (`.json`) o un paquete (`.zip`). Si es de una versión anterior, se convierte solo; si no es un mapa, dice por qué |
| Cambiar tamaño… | Archivo → Cambiar tamaño…, o pulsar el tamaño | Añade o quita casillas por los lados (ver [Cambiar tamaño](#cambiar-tamaño)) |
| Mapa nuevo | Archivo → Mapa nuevo | Ver abajo |

Junto al nombre pone **Guardado** o **Sin guardar**. Si hay cambios sin guardar, el editor pregunta antes de abrir otro mapa, hacer uno nuevo o salir (y el navegador, antes de cerrar la pestaña).

Lo guardado en el navegador se queda en ese navegador y en ese ordenador: para no perderlo, exporta de vez en cuando. Abrir, importar o hacer un mapa nuevo empieza el historial de deshacer de cero.

## Mapa nuevo

**"Mapa nuevo"** pide:

- el nombre;
- el ancho y el alto (de 32 a 256 casillas);
- el terreno con el que empieza todo;
- la altura (de 0 a 9).

Empieza con dos jugadores, el azul y el rojo, y sin nada encima.

## Cambiar tamaño

Un mapa ya empezado se agranda (o se recorta) por los lados que se quiera: pulsa el tamaño de la barra de arriba (por ejemplo, **48 x 48**) o **Archivo → Cambiar tamaño…**.

- Hay un campo por cada lado del rombo del mapa: **arriba a la izquierda**, **arriba a la derecha**, **abajo a la izquierda** y **abajo a la derecha**. En cada uno se escribe cuántas casillas añadir por ese lado; con un número negativo, se quitan.
- El dibujo del centro marca en dorado los lados que crecen y en rojo los que se recortan. Los botones **+8 por cada lado** y **+16 por cada lado** agrandan los cuatro a la vez.
- **Lo nuevo, de**: el terreno de las casillas nuevas. Con "lo que haya en el borde", el mapa sigue como acaba (si el borde es agua, sigue el agua). Las esquinas nuevas siguen la altura del borde, sin escalones.
- Antes de aceptar dice el tamaño que quedará (de 8 a 256 casillas por lado) y lo que cambia: las unidades, edificios y recursos que se quedan fuera (se quitan), las regiones que se recortan y los puntos de las cinemáticas que pasan al borde. Las regiones nunca desaparecen, para que ningún trigger ni objetivo se quede sin la suya.

Todo lo que ya había se queda donde estaba sobre el terreno; la cámara sigue mirando lo mismo. Se deshace con **Ctrl+Z** como todo lo demás.

Los mapas de más de 128 casillas por lado son grandes para el iPad: antes de usarlos en una misión, conviene probarlos allí (ver `docs/IPAD_CHECKLIST.md`).

## Pinceles

| Pincel | Tecla | Qué hace |
|---|---|---|
| Hierba, Tierra, Arena, Roca, Agua somera, Agua profunda, Ceniza, Lava, Agua hirviendo, Puente | 1 a 9 y 0 | Pinta las casillas de ese terreno. El **Puente** (0) se cruza a pie y no se construye encima: para que caiga a mitad de partida, el trigger **Cambiar el terreno** lo pasa a agua profunda. La roca, el agua profunda, la lava y el agua hirviendo no se pueden pisar; por el agua somera y la profunda navegan los barcos (por la hirviendo, no). La ceniza, la lava y el agua hirviendo son para Surtur, con el **árbol seco** (pestaña **Recursos**) |
| Subir | S | Sube un nivel las esquinas de las casillas que pisa (hasta 9) |
| Bajar | B | Las baja un nivel (hasta 0) |
| Allanar | A | Las deja a la altura de la esquina donde empezó el trazo: sirve para hacer mesetas y caminos llanos |

El tamaño del pincel va de 1 x 1 a 7 x 7 casillas; se cambia en el panel o con **[** y **]**. El contorno blanco sobre el mapa enseña lo que va a pintar.

Si se sube o se baja el suelo debajo de algo, sube o baja con él. Si se pinta agua o roca debajo de un edificio, el aviso de abajo lo dice.

## Unidades, edificios y recursos

| Herramienta | Tecla | Qué hace |
|---|---|---|
| Poner | P | Pone lo elegido en el **Catálogo** donde está el ratón. Arrastrando, pone uno en cada casilla nueva: así se planta un bosque de una pasada |
| Mover | M | Se coge algo con el clic y se suelta donde se quiera. Con **Escape** se deja donde estaba |
| Borrar | X | Quita lo que hay bajo el ratón. Arrastrando, borra todo lo que toca |

En el **Catálogo** se elige qué poner. Tiene pestañas (**Tropas**, **Héroes**, **Animales**, **Edificios** y **Recursos**), en tropas y héroes se filtra por raza, y **Buscar** encuentra cualquier cosa por su nombre, sin tildes ni mayúsculas (Intro elige la primera). Cada tarjeta lleva el dibujo de lo que se pone. Al elegir una, se pasa solo a la herramienta de **Poner**.

Debajo del catálogo sale la **ficha** de lo elegido, con lo que dice el propio juego:

- **Edificio:** qué recursos se dejan en él, qué entrena (las tropas de la raza del dueño elegido), qué investiga, su coste, su vida, su tamaño y la población que da.
- **Tropa o héroe:** qué es (infantería de los Sergones…), lo que hace (cuerpo a cuerpo o a distancia, contra qué es fuerte y débil), dónde se entrena, su coste, su vida, su ataque, su armadura, su velocidad y sus habilidades.
- **Recurso:** qué da, cuánto y quién lo recoge.

Los **cristales del Yacimiento** (pestaña **Recursos**) son un adorno: no dan nada, no se recogen y no dejan pasar (como una roca pequeña).

El **tótem del culto** (pestaña **Edificios**) es el de los Querberos que controla a los lobos: tiene vida y se rompe, pero no se construye en la partida (para los sabotajes; las flechas casi no le hacen nada).

El **teletransportador** (pestaña **Edificios**) es la puerta por la que llegan los Sevix: igual que el tótem, tiene vida (más: 1500) y se rompe, pero no se construye, y las flechas casi no le hacen nada.

La **torre de vigilancia** (pestaña **Edificios**) dispara sola a las tropas enemigas que se le acercan (a 6 casillas de su borde): sirve para defender un paso o el campamento de un rival. Puesta en el mapa ya está acabada y dispara desde el principio.

El **observatorio** (pestaña **Edificios**) es una torre vieja de piedra con una cúpula de cobre y un telescopio, y un mástil con la bandera del equipo: como las puertas malditas, no se construye ni se puede atacar, y ve lejos. Con **Cambiar de bando** pasa a otro jugador y la bandera cambia de color (así se manda la señal en el M20).

El **carro del tótem** (pestaña **Unidades**) es un tótem en un carro del que tira un acólito: una unidad de los Querberos que anda despacio, no ataca y se rompe como un edificio (1000 de vida; las flechas casi no le hacen nada). No se entrena: se pone en el mapa y se mueve con triggers (para los convoyes que hay que alcanzar).

El **asentamiento abandonado** está en la pestaña **Recursos**: es el único sitio donde, en la partida, se construye un centro urbano (desde la Nueva Era). Se pisa, así que no corta caminos. Un centro urbano puesto en el mapa justo encima de uno lo ocupa desde el principio; si cae, el asentamiento vuelve.

En **"Qué poner"**, debajo, se elige:

- **Cuántas:** las unidades que se ponen de un clic (hasta 50), en formación alrededor del ratón.
- **Dueño:** uno de los jugadores o la **Naturaleza**. Solo los animales (los salvajes y el ganado que aún no es de nadie) y las mascotas pueden ser de la naturaleza; los edificios y las demás unidades son de un jugador. Los recursos no son de nadie.
- **Mascotas:** Karuna (pastor alemán), Nero (gato negro), Gansito (ganso), Tritonman (un tritón que va de pie) y ChicoPercebe (un percebe que va dando saltos), en la pestaña **Animales** del catálogo. Con dueño **Naturaleza** pasean solas por los alrededores; no se cazan, no se pueden atacar y no cuentan para ganar o perder. Milo no está aquí: sale con Durotan.

Mientras se pone o se mueve algo, se ve en transparente encima del mapa con sus casillas en **verde** si cabe ahí o en **rojo** si no. No se puede poner nada donde el juego no lo aceptaría:

- los edificios, en lo que se puede construir (no en roca ni agua); el muelle, en el agua;
- los recursos, en tierra; los peces, en el agua;
- las unidades de tierra, donde se puede andar; los barcos, en el agua;
- nada encima de un edificio o un recurso; solo las unidades pueden estar sobre lo que se pisa (la carne y los asentamientos), y un centro urbano, justo encima de un asentamiento.

Los edificios y los recursos se centran en el ratón como al construir en la partida; las unidades se ponen donde está el ratón, a cuartos de casilla, y puede haber varias en la misma casilla.

### Zonas prefabricadas

En **"Zonas prefabricadas"** hay grupos ya hechos que se ponen de un clic, centrados en el ratón (se ve en transparente su primera pieza):

| Zona | Qué pone |
|---|---|
| Base inicial | Centro urbano y tres aldeanos del **Dueño** elegido y, alrededor, una mina de oro, cinco arbustos de bayas, un bosque y cuatro ciervos |
| Campamento | Cuartel, una casa y seis soldados del **Dueño** elegido |
| Bosque | Unos veinte árboles, con el borde irregular |
| Bosque grande | Unos sesenta árboles |
| Mina de oro | Una mina |
| Bayas | Cinco arbustos de bayas |
| Ciervos | Cuatro ciervos salvajes |
| Cabras | Tres cabras sin dueño |
| Peces | Tres bancos de peces (en el agua) |

Lo que no cabe donde cae (fuera del mapa, en agua o roca, encima de otra cosa) no se pone; lo demás sí. El mismo sitio da siempre el mismo bosque. Se deshace de una vez, con Ctrl+Z.

## Jugadores y misión

El botón **"Jugadores y misión"** de arriba abre un panel a la derecha con sus apartados (cada uno se abre y se cierra pulsando en su título):

- **Mapa:** la descripción, el autor y si hay niebla de guerra.
- **Música:** la que suena al empezar la misión: **La del juego** (la sintetizada de siempre), **Sin música** o una pista con su **Volumen (%)** y **▶** para escucharla. **Subir música…** guarda una del ordenador en el navegador (MP3, M4A o WAV; otro formato se convierte a WAV, que ocupa mucho más) y la pone. La pista suena en bucle; para cambiarla a mitad de partida (al llegar el enemigo, en la batalla final), un trigger con **Cambiar la música**. Todas las pistas se gestionan en el panel de administrador → **Audio** → **Música** ([`PANEL_ADMIN.md`](PANEL_ADMIN.md#7-la-música)).
- **Plantilla de misión:** pone en el mapa lo de un tipo de misión, ya enlazado: regiones, variables, objetivos, derrota y triggers. Se elige el tipo (debajo dice qué hace) y **Poner la plantilla**:

  | Plantilla | Qué pone |
  |---|---|
  | Defensa por oleadas | Regiones Base y Entrada, la variable `oleada`, resistir 15 minutos, una oleada cada 90 segundos de la Entrada a la Base y la grande en la quinta |
  | Escolta | Tu héroe (el que tengas o uno de tu raza), regiones Salida, Emboscada y Destino, llegar con él al Destino, perder si muere y una emboscada a mitad |
  | Rescate | Región Prisión; al llegar, seis prisioneros se unen a ti y aparece el objetivo escondido de acabar con el enemigo |
  | Traición | Un aliado de la IA (si no hay, uno nuevo) que en el minuto 10 se pasa al enemigo con sus edificios |
  | Contrarreloj | Destruir su centro urbano con límite de 20 minutos y avisos a los 15 y a los 19 |
  | Huida | Tu héroe, la región Paso en la esquina más lejos de las dos bases, llegar con él y perseguidores cada minuto por detrás |

  Las regiones salen según dónde estén tu base y la del enemigo; si no están donde quieres, dibuja otras y cámbialas en los objetivos y los triggers. Si falta el enemigo (o el aliado de la traición), lo crea con la IA normal. Los objetivos y la derrota del mapa se cambian por los de la plantilla (lo pregunta); lo demás se añade. Los avisos son **Mensajes**: cámbialos por **Diálogos** con voz cuando la misión ya funcione. **Ctrl+Z** lo deshace todo de una vez. Más ideas y cómo combinarlas: [`docs/GUIA_CAMPANA.md`](GUIA_CAMPANA.md).
- **Bandos y jugadores:** hasta ocho jugadores, agrupados por **bando** (cada bando en su caja; el tuyo dice "el tuyo"). Los del mismo bando son aliados: no se atacan, ven lo mismo, pasan por sus puertas y ganan juntos al acabar con todos los de los otros bandos. De cada jugador:
  - su **color** y su **nombre**;
  - **Lo lleva:** el primero eres tú (quien juega la misión); a los demás, la **IA fácil, normal o difícil**, o nadie (se queda quieto);
  - su **raza** (Sergones, Lohloboh, Querberos o Sevix: dice qué tropas entrena) y su **bando** (para pasarlo a otro);
  - **Empieza en:** la edad en la que empieza la misión, con las de antes ya pasadas (lo normal, la primera). Para las misiones del final de una campaña, sin tener que avanzar de edad cada vez;
  - con cuánto de cada recurso empieza (vacío es lo normal);
  - **Empieza con:** sus unidades y edificios del mapa, agrupados por tipo ("Soldado × 6"). Pulsar una ficha lleva la cámara a ese grupo; **+** pone más de ese tipo y **✕** quita todas las de ese tipo. **+ Poner tropas o edificios** elige la herramienta Poner con ese jugador de dueño: se elige qué y **Cuántas** a la izquierda y se toca el mapa (con más de una, salen en formación alrededor del ratón; las que no caben no se ponen).
  - **+ Jugador en el bando N** añade un aliado en ese bando; **Añadir jugador**, uno en un bando nuevo (enemigo de todos). **Quitar jugador** quita también sus unidades y edificios (pregunta antes si tiene algo).
- **Regiones:** zonas del mapa con nombre, para los objetivos de llegar (y, más adelante, para los eventos). Se dibujan con la herramienta **Región** (R): se arrastra sobre el mapa de una esquina a la otra y, al soltar, se escribe su nombre en el panel (Intro para terminar). Se ven en el mapa en amarillo con su nombre.
- **Objetivos:** lo que hay que hacer para ganar. Se elige el tipo y **"Añadir objetivo"**:

  | Tipo | Qué hay que hacer |
  |---|---|
  | Derrotar a un jugador | Que no le quede nada |
  | Destruir un tipo | Que a un jugador no le quede nada de un tipo (su centro urbano, por ejemplo) |
  | Construir | Tener tantos edificios de un tipo |
  | Tener tropas | Tener tantas unidades de un tipo (cinco soldados, por ejemplo) |
  | Reunir un recurso | Tener guardado tanto de un recurso |
  | Llegar a una región | Llevar una unidad (de un tipo, o cualquiera) a una región |
  | Resistir | Aguantar hasta el minuto que se diga |
  | Que una variable llegue a un valor | Que una variable de los triggers (un reloj, un contador…) cumpla una comparación: «reloj mayor o igual que 180». Sale cuando el mapa ya tiene alguna variable (apartado **Variables**) |

  Cada objetivo trae un **texto** que se escribe solo con sus datos ("Reúne 500 de oro") y cambia si cambian (también al cambiar el nombre de un jugador o una región). Si se escribe otro a mano, ese se queda. **Secundario** quiere decir que no hace falta para ganar. Sin ningún objetivo, el mapa es libre: se gana conquistando.
- **Derrota:** además de quedarse sin nada, cuándo pierde quien juega: al llegar a un **límite de tiempo** o al **perder** todo lo de un tipo (el centro urbano, un héroe…).

Si algo no cuadra (un objetivo contra un jugador que se ha quitado, destruir algo que el rival no tiene al empezar…), el aviso de abajo lo dice.

## Personajes y diálogos

En el panel **"Jugadores y misión"**, los apartados **Personajes** y **Diálogos** cuentan la historia de la misión. Los diálogos salen en la partida arriba a la izquierda, con el retrato y el nombre de quien habla, sin pararla. El formato está en [`docs/MAP_FORMAT.md`](MAP_FORMAT.md#personajes-y-diálogos).

- **Personajes:** se escribe el nombre y **"Añadir personaje"**. Cada uno tiene:
  - su **nombre**, que se puede cambiar cuando se quiera (las líneas lo nombran por su id, que sale del primer nombre y no cambia);
  - su **retrato**: el de una unidad con un **color** de equipo, una **imagen** de pixel art (el archivo `public/retratos/<nombre>.png`, o el PNG que se suba con **Subir**) o ninguno.
  - El **Narrador** ya viene con el juego y vale en cualquier mapa.
- **Diálogos:** **"Añadir diálogo"** crea uno con una línea del narrador. Cada línea tiene:
  - **quién** la dice;
  - el **texto**;
  - la **voz**: el nombre de su archivo de audio. Vacía, la línea sale solo con el subtítulo. Gris, el nombre que se le sugiere;
  - **● Grabar**, **Subir** (una voz en cualquier formato de audio), **▶** para escucharla y **Quitar línea**.
  - **"Añadir línea"** pone otra al final, del mismo personaje que la última.
- Para que salga un diálogo, un trigger con la acción **"Diálogo"** (en "Haz"). Por ejemplo, "Al empezar" para la presentación, o "Entra en una región" para que hable un vigía.
- Si se quita un personaje que habla en alguna línea, el aviso de abajo dice cuál hay que cambiar.

### Grabar las voces

Las voces son opcionales: se puede escribir toda la misión y grabar después. En el juego van en `public/voces/<nombre>.m4a`, en AAC (comprimido, y lo reproduce cualquier navegador, también Safari en el iPad).

1. **Nombres:** **"Poner nombres de voz"** (debajo de los diálogos) pone a cada línea sin voz, de los diálogos y de las cinemáticas, el nombre sugerido, `<mapa>-<diálogo o cinemática>-<número>` (por ejemplo `mision-1-intro-01`), para que no se pisen entre misiones.
2. **Guion:** **"Guion para grabar"** descarga un texto con cada línea (también las de las cinemáticas, al final), quién la dice y el archivo que le toca. Sirve para leerlo mientras se graba.
3. **Grabar:** **● Grabar** en una línea abre el **estudio de grabación** (el mismo en el editor, en el panel de administrador y en las voces del equipo; en las del equipo, los retoques van plegados en **Retocarla** y en lugar de **Guardar** pone **Enviar**), con el texto de la línea para leerlo:
   - **Micrófono:** la lista de los que tiene el ordenador (el navegador pide permiso la primera vez); se recuerda el elegido.
   - **Nivel:** la barra se mueve mientras se habla: verde está bien, amarilla es fuerte y, si se pone roja (se marca un momento), satura y se oirá roto: aléjate un poco o habla más bajo.
   - **● Grabar**, **❚❚ Pausar** y **▶ Seguir** (para respirar o pasar la página: es la misma toma) y **■ Parar**.
   - **Al acabar:** la forma de onda, con el principio y el final ya recortados (sin el silencio de los extremos) y el volumen igualado al de las demás voces. Para arreglarla:
     - **Recortar:** arrastra las marcas de los lados (o **Empieza en** y **Acaba en**).
     - **Un trozo:** arrastra por la onda para elegirlo (sale en azul) y **Cortar** lo quita y junta los lados, o **Silenciar** lo deja callado sin cambiar lo que dura (una respiración, un golpe). Con un trozo elegido, **▶ Escuchar el trozo** oye solo ese.
     - **Quitar silencios:** recorta el principio y el final, y las pausas de más de 0,6 s se quedan en un tercio de segundo. Sabe cuándo hablas aunque haya ruido de fondo o se oiga el clic del ratón, y dice cuánto ha quitado.
     - **Quitar el ruido de fondo:** **No**, **Normal** o **Mucho**. Aprende cómo suena el sitio cuando no hablas y lo baja en toda la toma, así que deja medio segundo callado al empezar. Se recuerda para las siguientes; si la voz suena rara, quita menos.
     - **Igualar volumen:** la deja igual de fuerte que las demás voces como las oye una persona, no por su punto más alto (un golpe ya no deja la voz baja). **Volumen** la sube o la baja a mano (de −24 a +24 dB); los picos no se rompen, pero avisa si es tanto que suena aplastada.
     - **↶ Deshacer** vuelve atrás, cambio a cambio; **▶ Escuchar** la oye tal como quedará y **↺ Grabar otra vez** tira la toma.
   - **Guardar:** la voz queda guardada en este navegador, lista para la partida y el paquete, tal como se ha dejado (WAV mono, sin volver a igualarla), y además se descarga como `<nombre>.wav`. También vale grabar con otro programa (Audacity, el móvil…) y subirla con **Subir** (esas sí se recortan y se igualan solas).
   - **Editar una voz ya guardada:** **Editar**, al lado de **▶**, la abre en el mismo estudio tal como está (también la de un `.m4a` y las que vienen con el juego), para arreglarla sin volver a grabar. La de antes va a la papelera del panel 30 días.
   - Consejos: un sitio sin eco, a un palmo del micrófono, y la barra de nivel en verde o amarillo.
4. **Comprimir:** se dejan las grabaciones en `art-source/voces/` (no se sube a git) y se ejecuta:

   ```
   node tools/voices/compress.ts --map mi-mision.json
   ```

   Deja cada una en `public/voces/<nombre>.m4a`: AAC mono a 64 kbit/s, con el volumen igualado y sin el silencio de los extremos (unos 8 KB por segundo); las `.wav` del estudio, como salieron de él (ya vienen recortadas y con su volumen). Las que ya están no se rehacen (`--force` para rehacerlas). Con `--map` (el JSON que exporta el editor, se puede repetir) dice qué líneas no tienen todavía su voz. Necesita [ffmpeg](https://ffmpeg.org/download.html) (en Windows, `winget install ffmpeg`; en macOS, `brew install ffmpeg`).
5. **Ponerlas en la misión**, de una de estas dos formas:
   - **En el juego** (misiones que van con el juego): las de `public/voces/` se suben a git con la PR de la misión.
   - **En el navegador** (sin tocar el repositorio): **Subir** en cada línea guarda su voz en este navegador, **en cualquier formato que lea el navegador** (MP3, WAV, WebM, OGG, M4A…). Un `.m4a` se guarda tal cual; los demás se convierten a WAV (mono, sin el silencio de los extremos y con el volumen igualado), que suena en todas partes, también en el iPad. Así se graba en el ordenador y se escucha en el iPad: se lleva con [el paquete](#paquete-de-misión), sin volver a subirla desde él.
6. **Escuchar:** **▶** en la línea la reproduce (la subida al navegador o, si no, la del juego, con `npm run dev`).

## Paquete de misión

Un **paquete** es la misión en un solo `.zip`, con todo lo que necesita: sirve para pasársela a otra persona o llevarla a otro ordenador sin perder las voces.

- **Exportar:** Archivo → **Exportar paquete (ZIP)**. Lleva `mapa.json` (el mismo que "Exportar JSON"), las voces de las líneas en `voces/` (`.m4a`, o `.wav` las convertidas en el editor), los retratos dibujados en `retratos/`, la música en `musica/` y las ilustraciones de las cinemáticas en `ilustraciones/`. Los toma de los subidos a este navegador o, si no, de los del juego. Si falta alguno, avisa: la misión va sin él (la línea sale con subtítulo, el personaje sin retrato).
- **Importar:** Archivo → **Importar…** y el `.zip`. Abre el mapa y guarda sus voces y retratos en este navegador, donde los usa la partida (y "▶ Probar"). Si se rehízo el `.zip` con la carpeta dentro, vale igual; lo que no es del paquete se deja fuera y lo dice.
- Las voces y retratos guardados en el navegador sirven para todos los mapas: una voz con el mismo nombre que una del juego la sustituye en ese navegador.

## Cinemáticas

En el panel **"Jugadores y misión"**, el apartado **Cinemáticas**: escenas con la partida parada (cámara que se mueve sola, personajes que andan, subtítulos con voz, fundidos, sonidos y música). **Paso a paso y con un ejemplo, en [`docs/CINEMATICAS.md`](CINEMATICAS.md).** El formato está en [`docs/MAP_FORMAT.md`](MAP_FORMAT.md#cinemáticas).

- **"Añadir cinemática"** crea una que empieza desde negro, con la cámara en el centro del mapa, y abre su **línea de tiempo**.
- Cada cinemática tiene su **nombre**, **Línea de tiempo**, **▶ Ver** (prueba el mapa con ella al empezar, sin tener que poner un trigger) y **Quitar**.
- **Actores:** se escribe el nombre y **"Añadir actor"**. Cada uno tiene:
  - el **sprite** de un tipo de unidad y su **color**;
  - **📍 En el mapa** para elegir dónde empieza (se toca el mapa; Esc no elige).
  - Empiezan escondidos: los enseña el evento "Enseñar un actor".
  - **Hace de la tropa del mapa:** mientras dura, la unidad de su tipo que hay donde empieza el actor no se ve en la partida (el actor la sustituye); al acabar sigue donde estaba.
- **"🎬 Con lo que se ve"** crea una cinemática con la cámara del editor como está (sitio y zoom) y, de actores, las tropas de los jugadores que se ven en pantalla (hasta 20), haciendo de las del mapa y a la vista desde el principio. En el editor de campaña también está en la barra de arriba.
- Cada cinemática dice qué trigger la lanza. Si ninguno, **"Lanzarla al empezar"** añade el trigger que la pone al empezar la partida.

### Línea de tiempo

Abajo, una pista por clase de evento: **Cámara**, **Personajes**, **Ilustraciones** (imágenes a pantalla completa), **Diálogo**, **Pantalla** (fundidos), **Sonido** (efectos) y **Música** (la propia de la cinemática, con sus tramos de volumen, y callar o volver a poner la de la misión). Cada evento es un bloque, tan largo como lo que dura.

- **Tocar la regla o una pista vacía** pone ahí el **cursor** (la raya roja). **"+"** en una pista añade en el cursor un evento de esa pista.
- **− y +** (o **Ctrl y la rueda**, o pellizcar en el trackpad) alejan y acercan: de 12 a 192 píxeles por segundo, sin perder de vista el cursor (con la rueda, lo que hay debajo del ratón).
- **♪ Reproducir** la hace **sonar desde el cursor**: las voces (desde donde vayan si se empieza a mitad de una línea), los efectos y la música con su volumen, como en la partida. Una raya verde va marcando por dónde va, arriba sale el subtítulo de lo que se dice y la vista la sigue; **■ Parar** la calla y el cursor se queda donde estaba, para volver a oír el mismo trozo. Lo que se cambie mientras suena se oye la próxima vez.
- Las **líneas con voz** llevan su **forma de onda** en el bloque. Si la voz dura más que la línea, el bloque se marca en rojo por la derecha: en la partida no se corta, la cinemática va más despacio en esa línea hasta que acaba la voz (aquí, al reproducir, se oye cortada). Al elegirla dice lo que dura la voz y **Que dure lo que la voz** le pone ese largo.
- Debajo de los bloques de la **Música**, su **curva de volumen**: la raya dorada es el volumen por tramos y lo verde de debajo es lo que suena de verdad (baja con las voces si la pista lo pide, y entra y se va con sus fundidos). Cada **Pista de música** y cada **Volumen de la música** tienen un **punto** donde acaban de llegar a su volumen: **arrastrarlo** de lado cambia lo que tardan (el fundido o lo que dura el tramo) y de arriba abajo su volumen, de 5 en 5 %. **Doble clic** en la curva pone un punto nuevo ahí: un tramo de un segundo que llega a ese volumen.
- **Tocar un bloque** lo elige, y sus datos salen a la derecha:
  - el segundo en que empieza y lo que dura;
  - el actor, el punto (con **📍 Elegir en el mapa**) y el zoom;
  - la **ilustración**: su nombre, el efecto (quieta, se acerca, se aleja, hacia la izquierda o hacia la derecha), su fundido, la imagen en pequeño y **Subir imagen** (PNG, JPEG o WebP; se guarda en el navegador en JPEG de hasta 1920 × 1080). Su bloque lleva la imagen de fondo;
  - la animación, quién habla, el texto y la voz, con **● Grabar**, **Subir** y **▶** para escucharla, como en los diálogos;
  - el fundido o el sonido;
  - la **pista de música** (de las del juego o subidas al navegador, con **Subir música…**), su fundido de entrada, su volumen, cuánto baja **con las voces** y **▶** para escucharla; o el volumen de un **tramo**. Cómo se usan, en [`CINEMATICAS.md`](CINEMATICAS.md).
  - **Quitar evento** lo borra.
- **Arrastrar un bloque** lo cambia de segundo, de décima en décima.
- **▶ Ver en la partida** la pone al empezar una partida en el mapa, como "▶ Probar".
- Para que salga en una misión, un trigger con la acción **"Cinemática"**: al empezar, al cumplir un hito (cualquier evento) o al acabar la partida.
- Todo se deshace y se rehace como lo demás.

## Variables y triggers

En el panel **"Jugadores y misión"**, los apartados **Variables** y **Triggers** dan vida a la misión: emboscadas, refuerzos, avisos, objetivos que aparecen a mitad de partida… Qué hace cada cosa, con detalle, está en [`docs/MAP_FORMAT.md`](MAP_FORMAT.md#triggers).

- **Variables:** números que los triggers miran y cambian (por ejemplo, cuántas oleadas han llegado). Se escribe el nombre (se pasa solo a minúsculas sin tildes) y **"Añadir variable"**; después se elige con qué valor empieza.
- **Triggers:** **"Añadir trigger"** crea uno nuevo. Cada uno tiene:
  - su **nombre**, **↑** y **↓** para cambiar el orden (se miran de arriba abajo) y **Quitar**;
  - **Activo al empezar** (si no, otro trigger lo tiene que activar) y **Solo una vez** (si no, salta cada vez que pase);
  - **Cuando:** el evento (al empezar, a un tiempo, al entrar en una región, al morir una unidad, al acabar un edificio, al llegar a un recurso, al cumplirse una variable o al acabar la partida), con sus datos;
  - **Si:** las condiciones que se tienen que cumplir además (una variable, cuántas unidades hay, cuánto tiene de un recurso). Sin ninguna, siempre;
  - **Haz:** las acciones, en orden (crear unidades, mandar unidades, enseñar un objetivo, mensaje, diálogo, cinemática, cambiar la música, cambiar de bando, **cambiar el terreno** (lo de una región pasa a otro terreno; quien se queda sin suelo cae), **poner un edificio** (acabado, en una región: las puertas malditas, una torre enemiga…), **quemar el bosque** (los árboles de una región desaparecen y arden un rato), **dar o quitar recursos** (con una cantidad negativa, quita; sin bajar de 0), cambiar una variable, activar o desactivar un trigger, ganar o perder). Las cinemáticas se hacen en su apartado ([Cinemáticas](#cinemáticas)).
  - **Cambiar la música** pone otra (la del juego, ninguna o una pista con su volumen) con un **fundido** de los segundos que digas (0, de golpe). Por ejemplo, una más tensa cuando entra el enemigo en una región y otra al ganar.
  - **Cambiar de bando** sirve para los villanos de la campaña (un héroe que se une al jugador o lo traiciona), o para lo que se quiera: elige de quién son las unidades (también la naturaleza, para domar a sus animales), de qué tipo (o cualquiera), dónde (o todo el mapa), a quién pasan y si se llevan también los edificios.
- Debajo del nombre, el trigger **en palabras** ("Cuando entre en El vado un soldado de Jugador, si oleadas = 0: crea 3 de soldado de Rival en El bosque…") para ver de un vistazo lo que hace.
- Lo que no se puede en ese mapa sale apagado: por ejemplo, entrar en una región si no hay regiones, o cambiar una variable si no hay variables.
- **Objetivos escondidos:** en "Objetivos", la casilla **Escondido** hace que no se vea ni cuente hasta que un trigger lo enseñe ("Enseñar un objetivo").

Para ver si funcionan, **"▶ Probar"**: los triggers saltan en la partida igual que en una misión de verdad.

## Probar

**"▶ Probar"** juega una partida en el mapa tal como está, sin tener que guardarlo antes:

1. Si el mapa tiene algún problema (los del aviso de abajo), dice cuáles hay que arreglar y no sigue.
2. Si no, se abre la portada con **"Toca para probar el mapa"**. Al tocar empieza la partida. Juegas con el primer jugador y los demás llevan la IA que les hayas puesto en "Jugadores y misión". Si el mapa tiene objetivos, es una misión: sale su pantalla al empezar, los objetivos en el menú y su final.
3. Para volver, **"Volver al editor"** en el menú de la partida (pausa) o en la pantalla del final. El mapa sigue como estaba, también lo que no estaba guardado.

## Campañas

Una **campaña** son tus misiones en orden: en el juego, cada una se abre al ganar la anterior (formato en `docs/MAP_FORMAT.md`, "Campañas"). Cómo pensarla (actos, ritmo, cinemáticas) y recetas para cada tipo de misión (defensa, escolta, rescate, traición…): [`docs/GUIA_CAMPANA.md`](GUIA_CAMPANA.md). Se hacen en Archivo → **Campañas…**, que va por pasos numerados (y, arriba, **"¿Cómo se hace una campaña?"** lo resume):

1. **Elige la campaña.** **Nueva campaña** empieza una; si hay varias, se elige en la lista con cuál trabajar. **Importar paquete…** trae una exportada.
2. **Sus datos:** **Nombre**, **Autor** y **Descripción**, que es lo que enseña el menú de campaña del juego.
3. **Sus misiones, en orden.** Cada misión es un mapa guardado del editor. Hay tres formas de meterlas, al final de la lista:
   - **+ Añadir la abierta: …** mete el mapa que tienes abierto (si tiene cambios, lo guarda antes).
   - **+ Escena nueva** hace lo mismo con una **escena** ("Escena 3"…): un paso entre misiones que no se juega, solo se ve su primera cinemática. Se abre en el editor para hacerle la cinemática en **Jugadores y misión → Cinemáticas** (de ilustraciones con el narrador o con el mapa decorado; [`docs/CINEMATICAS.md`](CINEMATICAS.md#entre-misiones-escenas)).
   - **+ Misión nueva** hace un mapa en blanco de 48 x 48 (en el [Editor de campaña](#editor-de-campaña), una misión ya lista de 64 x 64) ("Misión 2", "Misión 3"…), lo guarda, lo mete y lo abre con el panel "Jugadores y misión" en **Mapa** (nombre y texto de presentación) y **Objetivos**: lo primero que hay que ponerle. Para cambiarle el tamaño, [Cambiar tamaño](#cambiar-tamaño).
   - **+ Añadir el guardado** mete cualquier otro mapa guardado (la lista de al lado).

   Cada misión enseña su número, su nombre, su tamaño, cuántos objetivos tiene (en rojo si no tiene ninguno: sin objetivos no es una misión) y el principio de su texto de presentación. Sus botones: subir (↑) y bajar (↓), **Editar** (la abre en el editor para cambiarla; guarda con Ctrl+S y vuelve con Archivo → Campañas…), **▶ Desde aquí** (jugar desde ella) y quitar (✕, el mapa no se borra). Con **Aldea al ganarla** marcada, quien la gane con la sesión iniciada pasa por su aldea antes de la siguiente (`docs/VILLAGE_DESIGN.md`). Con **Escena** marcada, el paso no se juega: se ve la primera cinemática de su mapa y sigue la campaña (su número sale en morado y dice qué cinemática enseña, o en rojo si aún no tiene ninguna). Un mapa va una vez. Las cinemáticas de antes y después de cada misión se ponen en su mapa, con triggers "al empezar" y "al acabar la partida" (ver [`docs/CINEMATICAS.md`](CINEMATICAS.md)).
4. **Pruébala y compártela.** **▶ Jugar la campaña** la juega en la partida desde la primera. Al ganar, "Siguiente misión" sigue con la próxima; "Volver al editor" (en la pausa o en el final) vuelve con el mapa que tenías abierto, tal como estaba. Si algún mapa tiene problemas, dice cuáles y en qué misión antes de jugar. **Exportar paquete (ZIP)** descarga la campaña entera: `campana.json`, sus mapas en `mapas/` y las voces y retratos de todos (de este navegador o del juego; si falta alguno, lo dice). Importado en otro navegador, sus mapas se guardan como tuyos y sus voces y retratos en el navegador.

- El id de la campaña (el que va en la dirección y en el progreso) sale de su nombre, y el de cada misión del nombre de su mapa: si cambias un nombre, el progreso de esa campaña o misión empieza de cero.
- Las campañas se guardan en este navegador. Para que salgan en el juego para todos (también en el iPad y sin conexión), en el panel de administrador, **Campañas → Publicar en el juego** ([PUBLICAR.md](PUBLICAR.md)). A mano, con la herramienta de campañas (abajo).

### Meter una campaña en el juego

Lo normal es **Publicar en el juego**, en el panel ([PUBLICAR.md](PUBLICAR.md)). A mano, con el paquete exportado (`mi-campana.zip`), en el repositorio:

```
node tools/campaigns/install.ts mi-campana.zip
npm test
```

- Deja el guion y los mapas en `src/data/campaigns/<id>/` (una carpeta por campaña; el juego toma todas las que haya), las voces y retratos en `public/voces/` y `public/retratos/`, la música en `public/musica/` y las ilustraciones en `public/ilustraciones/`.
- Si ya hay una campaña con ese id, no la toca; con `--force` la cambia por la del paquete. Una voz o un retrato que ya esté y sea distinto no se pisa: lo dice.
- Las voces en `.wav` (las convertidas en el editor) se pasan a `.m4a` con ffmpeg, como hace `tools/voices/compress.ts`: en el juego todas van en AAC. La música en `.mp3` o `.wav`, también: a AAC estéreo de 128 kbps (unos 1 MB por minuto).
- `npm test` comprueba que la campaña y todos sus mapas son válidos. Después, con una PR como siempre, sale en el menú de campaña del juego publicado.
- Borrar una campaña no borra sus mapas.
- Para cambiar una que ya está en el juego (meter un mapa nuevo, cambiar el orden): en el **panel de administrador**, **Campañas → Campañas del juego → Copiar a mis campañas**, cámbiala allí y **Publicar en el juego** ([PANEL_ADMIN.md](PANEL_ADMIN.md#8-montar-una-campaña-en-el-panel)).

## Editor de campaña

El **"Editor de campaña"** de la portada (o `?editor=campana`) es el mismo editor, con todo lo de arriba, pero preparado para hacer las misiones de una campaña:

- **Se empieza eligiendo la campaña:** al abrirlo sale Campañas para elegir con cuál trabajar o hacer una nueva. Se recuerda la elegida.
- **En la barra de arriba,** una segunda fila con la campaña (**Campaña: …**, que abre Campañas), qué misión es la abierta (**Misión 2 de 5**, o "Esta no es de la campaña") y **◀ ▶** para abrir la anterior o la siguiente. Antes de cambiar, si hay cambios sin guardar, lo pregunta.
- **"🎬 Cinemática con lo que se ve"**, a la derecha de esa fila: una cinemática con la cámara de ahora y las tropas que se ven como actores (ver [Cinemáticas](#cinemáticas)). Se abre su línea de tiempo y el apartado Cinemáticas del panel.
- **Las misiones nuevas ya traen lo básico,** con **+ Misión nueva** en Campañas (de 64 x 64) o con **Archivo → Mapa nuevo** (del tamaño que se pida):
  - tú (jugador 1) y un **Enemigo** que lleva la IA normal, cada uno en su bando;
  - una base inicial de cada uno en esquinas opuestas, y un campamento del enemigo;
  - dos bosques grandes, uno en el medio y dos minas de oro por el centro;
  - el objetivo **Derrota a Enemigo**.

  A partir de ahí se cambia lo que se quiera: la dificultad de la IA y con qué empieza cada uno en **Bandos y jugadores**, más zonas, regiones, triggers, diálogos y cinemáticas.
- **Las zonas prefabricadas salen arriba** en las herramientas de la izquierda.
- **El panel "Jugadores y misión" está abierto** en **Mapa** (nombre y texto de presentación), **Bandos y jugadores** y **Objetivos**.

Lo que se hace en uno se abre en el otro: los dos guardan en el mismo sitio y en el mismo formato. Si se recarga la página o se vuelve de **▶ Probar**, sigue siendo el de campaña.

## Moverse

| Acción | Cómo |
|---|---|
| Pintar, poner, mover o borrar | Clic izquierdo (y arrastrar) |
| Dibujar una región | Herramienta Región (R) y arrastrar |
| Mover la vista | Clic derecho o central y arrastrar, o las flechas |
| Zoom | Rueda del ratón |

Mientras se escribe el nombre del mapa o se elige en una lista, las teclas no cambian de herramienta. **Intro** o un clic en el mapa terminan.
