# El panel de administrador

**Estado:** pedido por el autor el 2026-12-10: un sitio para gestionarlo todo (niveles, importar y exportar mapas, cinemáticas, audios) con mejores pantallas; en el audio, que se pueda pausar al grabar, elegir el micrófono y regular después el volumen, y música de fondo con el volumen por tramos, quizá con una línea de tiempo de eventos. Las cinco fases, hechas. El autor decidió lo de la sección 6 el mismo día.

## 1. Para qué

Hasta ahora, cada cosa estaba en un sitio distinto: los mapas en **Archivo → Abrir…** del editor, las campañas en el editor de campaña, las voces línea a línea en el panel **Jugadores y misión**, y nada decía qué faltaba. El panel junta todo en una pantalla con apartados y dice lo que está a medias: mapas que no se pueden jugar, líneas sin voz, cinemáticas que ningún trigger lanza.

## 2. Quién y dónde

- Se abre con **Panel de administrador** en la portada, o con `?admin` en la dirección (`?admin=audio` va directo a un apartado).
- Es del **autor** (su cuenta de Google, como el editor) y, en el propio ordenador (`npm run dev`), de quien ejecuta el juego.
- Va en el ordenador y en el iPad. En el iPad no hay editor: no salen **Editar** ni **Abrir el editor**, pero sí todo lo demás (probar, ver cinemáticas, grabar voces con el micrófono del iPad, importar y exportar).
- Lo que se abre desde el panel vuelve a él al salir: el editor (**Salir**), una prueba (**Menú → Volver al panel**) y el equipo (**Volver a la portada** del equipo lleva al panel).

## 3. Los apartados

| Apartado | Qué hay |
|---|---|
| **Inicio** | Cuántos mapas, campañas, cinemáticas y líneas con voz hay; **Lo que falta** (mapas que el juego no acepta, líneas sin voz por mapa, cinemáticas sin trigger), con un botón que lleva a arreglarlo; la **copia de seguridad**, y debajo las **copias automáticas** y la **papelera** (sección 9). |
| **Niveles** | Tus mapas guardados con su tamaño, cuándo se guardaron, qué tienen (misión, cinemáticas, diálogos, líneas, triggers) y si se pueden jugar (y si no, por qué). **Editar**, **Probar** y, en **Más**, **Duplicar**, **Renombrar…**, **Exportar JSON**, **Exportar paquete (ZIP)** y **Borrar…**. Un buscador. **Importar…** acepta varios archivos a la vez y reconoce cada uno: mapa (`.json`), paquete de misión, paquete de campaña o copia de seguridad (`.zip`). Debajo, los **mapas del juego**, para copiarlos a los tuyos o exportarlos. |
| **Campañas** | Tus campañas, cada una con sus **pasos en orden** (misiones y escenas). **Nueva campaña**; en cada paso, **↑** y **↓** para cambiar el orden, la casilla **Escena** y, en las misiones, **Aldea al ganarla**; en su **Más**, **Jugar desde aquí**, **Editar en el editor**, **Grabar sus voces** (lleva a Audio con sus líneas sin voz) y **Quitar de la campaña**. Debajo, **Añadir** cualquier mapa guardado (también desde **Niveles → Más → Añadir a la campaña…**). Cada paso dice si es «Misión N» o «Escena», si tiene problemas y cómo va su audio (voces grabadas de las que tiene, músicas e ilustraciones), y la campaña, si **se puede jugar**. **▶ Jugar** la prueba y vuelve al panel; **Exportar paquete (ZIP)** lleva mapas, voces, retratos, música e ilustraciones; en su **Más**, **Renombrar…**, **Cambiar la descripción…**, **Cambiar el autor…** y **Borrar…**. Abajo, las **campañas del juego**: **Copiar a mis campañas** guarda sus mapas en Niveles y la campaña aquí, para cambiarla (meter mapas nuevos, reordenar) y volver a meterla en el juego con su paquete; si ya la tienes, el botón es **Poner al día mi copia**: trae lo nuevo del juego sin repetir mapas ni perder las voces grabadas. Lo que habéis cambiado los dos, tú y el juego, en una misma parte de un mapa (un trigger, un diálogo, el terreno…) se elige en una ventana, como los conflictos de una pull request; lo demás se junta solo. Cuando tu copia ya está al día con la del juego, en vez del botón sale **✓ Al día** (y, en su **Más**, **Volver a traerla del juego**, que lo compara todo, por si quieres volver a lo del juego en algo que cambiaste); si el juego cambia la campaña, vuelve el botón con el aviso «El juego trae cambios desde tu última puesta al día». También **Importar paquete…** y **Abrir el editor de campaña**. |
| **Cinemáticas** | Las de todos tus mapas, por mapa: cuánto duran, actores, líneas (y cuántas con voz) y qué trigger las lanza. **Ver** (se juega el mapa empezando por ella) y **Editar**. |
| **Audio** | Todas las líneas de diálogos y cinemáticas (filtro: todas, sin voz, con voz o las que dicen otro texto; y por mapa). Lo que dice cada una está en un **cuadro de texto**: se cambia ahí mismo (se guarda al salir del cuadro o con Intro) o en el **estudio de grabación**, que lo enseña igual mientras grabas. **● Grabar**, **Subir**, **▶ Escuchar** y **Editar** (abre la voz ya grabada en el estudio para arreglarla) en cada una; si la línea era solo subtítulo, al grabarla o al cambiar su texto se le pone el nombre sugerido y se guarda su mapa. Si has cambiado textos, **Copiar los textos cambiados** copia la lista (mapa, línea, quién y el texto nuevo) para pasarla y que salgan así en el juego. Debajo, la **música** (sección 7): **Subir música…** (varias a la vez), la **música de la portada** con su volumen, y cada pista con su formato, tamaño, dónde suena, **Escuchar**, **Descargar** y **Borrar…**. Y los **archivos** de voces, retratos e ilustraciones guardados en el navegador: tipo, tamaño, qué mapas los usan, **Escuchar**, **Descargar** y **Borrar…**. |
| **Equipo** | Qué es y el botón para abrir el panel del equipo (`docs/TEAM_DESIGN.md`). |

## 4. Dónde se guarda

Lo mismo que el editor: los mapas en IndexedDB (`age-of-serrano-mapas`), las voces, retratos, música e ilustraciones en IndexedDB (`age-of-serrano-archivos`, la música en `musica/<pista>.m4a` y las ilustraciones en `ilustraciones/<nombre>.jpg`) y las campañas y la música de la portada en `localStorage`. Todo en este navegador, menos lo que publiques en el juego ([PUBLICAR.md](PUBLICAR.md)). Por eso la **copia de seguridad**: un ZIP con `copia.json` (qué es, cuándo se hizo, la ficha de cada mapa y las campañas), `mapas/<id>.json` y las voces, retratos, música e ilustraciones con sus rutas de siempre. Al importarla, lo que tenga el mismo id se sustituye (antes se hace una copia automática, y las voces sustituidas van a la papelera) y lo demás se queda. Lo del equipo sigue en la nube (Firestore), como hasta ahora.

## 5. Fases

1. **El panel** (hecho): los seis apartados, importar cualquier cosa, la copia de seguridad y volver al panel desde lo que se abre.
2. **Estudio de grabación** (hecho; cómo se usa en [EDITOR.md](EDITOR.md#grabar-las-voces)): elegir el micrófono (y recordarlo), ver el nivel mientras se graba, **pausar y seguir**, la forma de onda al acabar, recortar, **cortar o silenciar un trozo**, **quitar silencios** (también las pausas largas) y **ruido de fondo**, **volumen** (e igualarlo) con aviso si es demasiado, **deshacer**, escucharla antes de guardarla y repetir. Una voz ya guardada se abre igual con **Editar**. El mismo estudio en el panel, en el editor y en las voces del equipo. Lo que se guarda es un WAV como los del juego (mono, 22 050 Hz) que ya no se vuelve a igualar: ni al guardarlo en el navegador, ni al comprimirlo (`tools/voices/compress.ts`), ni al meter la campaña en el juego (`tools/campaigns/install.ts`).
3. **Música de fondo**, en dos partes:
   - **3a** (hecho; sección 7): la **biblioteca de música** del panel, la música de cada **misión** (la del juego, ninguna o una pista) y un trigger para **cambiarla con fundido**, y la música de la **portada**. Va en los paquetes y en la copia; `tools/campaigns/install.ts` la pasa a AAC al meterla en el juego.
   - **3b** (hecho; sección 7): la música en las **cinemáticas** con su **volumen por tramos**, que **baja sola mientras hablan** si se quiere, y fundidos al entrar y al salir. Las de entre misiones (fase 5) usarán lo mismo.
4. **Línea de tiempo de eventos** (hecho; cómo se usa en [EDITOR.md](EDITOR.md#línea-de-tiempo)): la de las cinemáticas, con pistas de audio: cada voz con su forma de onda (y aviso si es más larga que su línea), la música con su curva de volumen (sus puntos se arrastran y con doble clic se pone uno), reproducir con sonido desde cualquier punto, acercar y alejar. Lo que suena sale de las mismas cuentas que la partida (`trackAt` en `src/game/cinematic.ts`).
5. **Cinemáticas sin nivel**: cinemáticas sueltas que la campaña pone entre misiones, como la de los años, de las dos clases (sección 6), en dos partes:
   - **5a** (hecho; cómo se usa en [CINEMATICAS.md](CINEMATICAS.md#como-un-libro-ilustraciones-con-narrador)): el evento **Ilustración** en la línea de tiempo: una imagen a pantalla completa con su fundido y un movimiento lento (acercar, alejar o desplazarse), que se funde con la siguiente. Con las líneas del narrador y la música sale la cinemática «como un libro», y sirve también dentro de las misiones. Las imágenes se suben en el editor y se guardan en JPEG de hasta 1920 × 1080; van en los paquetes, en la copia y, al meter la campaña en el juego, a `public/ilustraciones/`.
   - **5b** (hecho; cómo se usa en [CINEMATICAS.md](CINEMATICAS.md#entre-misiones-escenas)): el paso **Escena** en la campaña: entre dos misiones, un mapa pone su primera cinemática (de ilustraciones o con el motor del juego, en el mapa decorado), sin jugarlo, y la campaña sigue con el paso siguiente. Se hace con **+ Escena nueva** (o la casilla **Escena**) en el editor de campaña y se prueba con **▶ Desde aquí**; en el panel, la campaña dice qué pasos son escenas.

Después de las cinco fases, pedido del autor el 2026-12-11: **montar las campañas en el panel** (hecho, sección 8), también en el iPad: incluir mapas y misiones, reordenarlos, marcar escenas y aldea, probarlas y ver cómo va su audio.

## 6. Lo que decidió el autor (2026-12-10)

- **Música:** también en las **misiones** (cada una elige la suya, y la del juego sigue para las que no), en las **cinemáticas**, también las de entre misiones, y en la **portada**. Cada minuto de música son ~1 MB en el juego (que se descarga y se guarda para jugar sin conexión).
- **Cinemáticas sin nivel:** **las dos**: ilustraciones pintadas con texto y narrador (como un libro) y escenas con el motor del juego en un mapa decorado.
- **La portada:** se quedan los **cuatro botones** (**Editor de niveles**, **Editor de campaña**, **Equipo** y **Panel de administrador**).

## 7. La música

- **Dónde está:** las pistas que trae el juego van en `public/musica/<pista>.m4a` (AAC) con su nombre en `src/data/soundtrack.json` (`tracks`), que también dice la música de la portada (`menu`; de momento, ninguna). Las que sube el autor van al navegador, en el panel (**Audio → Música → Subir música…**, varias a la vez) o en el editor (**Jugadores y misión → Música → Subir música…**). El nombre de la pista sale del archivo («Batalla final.mp3» es `batalla-final`); subir otra con el mismo nombre la sustituye.
- **Formatos:** MP3, M4A (AAC) y WAV se guardan tal cual: los suenan todos los navegadores, también Safari en el iPad. Otro formato (OGG, FLAC…) se convierte en el navegador a WAV estéreo, que ocupa unas diez veces más: mejor convertirla antes.
- **En una misión:** el mapa dice la que suena al empezar (`music`, [`MAP_FORMAT.md`](MAP_FORMAT.md#campos)): **la del juego** (la sintetizada de siempre, que cambia con la batalla), **ninguna** o **una pista** en bucle con su volumen. Un trigger **Cambiar la música** pone otra con un fundido cruzado de los segundos que se diga. Lo que suena es parte de la partida guardada (versión 25 de las partidas; las de antes, la del juego): al cargar, vuelve la que sonaba. Si una pista no se puede cargar, suena la del juego en su lugar.
- **En una cinemática:** el evento **Pista de música** pone su propia música (fila **Música** de la línea de tiempo) con su fundido de entrada; la de la misión calla mientras tanto y, al acabar o saltarla, vuelve donde iba (suenan por `<audio>` distintos). **Volumen de la música** es un **tramo**: lleva el volumen a otro valor en unos segundos. **Con las voces** baja la música a esa parte mientras hay una línea de diálogo, desde un poco antes hasta un poco después, sin tener que poner tramos a mano. Al acabar, la música de la cinemática se va en un segundo. Cómo se usa, en [`CINEMATICAS.md`](CINEMATICAS.md).
- **En la portada:** **Audio → Música → Portada** elige la de este navegador: la del juego (`soundtrack.json`), ninguna o una pista, con su volumen. Safari no deja que suene nada antes de tocar la pantalla, así que empieza con el primer toque (no con el de **Toca para empezar**, que ya empieza la partida) y se va con un fundido al empezar la partida.
- **El volumen:** el de cada pista multiplica al de **Música** del menú (y al general). En el iPad el volumen de un `<audio>` no se puede cambiar, así que la música pasa por Web Audio con su propio volumen; por eso los fundidos también funcionan allí.
- **Paquetes y copia:** el paquete de una misión o de una campaña lleva la música del mapa y la de sus triggers (`musica/<pista>.m4a`, o `.mp3`/`.wav` si lo es), igual que la copia de seguridad. `tools/campaigns/install.ts` deja la de una campaña en `public/musica/` en AAC estéreo de 128 kbps.
- **Lo que no se puede comprobar aquí:** que suene en el iPad, el primer toque de la portada y los fundidos con Safari (ROADMAP, "Pendiente de validar en iPad real").

## 8. Montar una campaña en el panel

En **Campañas** está todo lo de una campaña sin abrir el editor (también en el iPad):

1. **Nueva campaña** (o **Copiar a mis campañas** una del juego, o **Importar paquete…**).
2. **Añadir** sus mapas guardados, en el orden que sea; luego **↑** y **↓** los colocan. Un mapa va una vez por campaña. Los mapas llegan a **Niveles** como siempre: hechos en el editor, importados (un `.json` o el paquete de quien lo haya hecho) o copiados del juego.
3. Marcar las **escenas** (pasos que no se juegan: solo su primera cinemática) y las misiones que llevan a la **aldea**. Las escenas no cuentan como misión: «Misión 1, Escena, Misión 2».
4. Mirar el **audio** de cada paso: «Voces: 3 de 8 líneas» son las que tienen voz, guardada en este navegador o publicada en el juego; **Más → Grabar sus voces** lleva a **Audio** con las que faltan de ese mapa. Una línea sin voz sale con subtítulo.
5. **▶ Jugar** (o **Más → Jugar desde aquí** en un paso) la prueba en la partida; **Volver al panel** (en la pausa o al acabar) vuelve aquí.
6. **Publicar en el juego** la lleva al juego para todo el mundo ([PUBLICAR.md](PUBLICAR.md)). **Exportar paquete (ZIP)** la descarga entera, para pasársela a alguien o guardarla.

Para cambiar una campaña que ya está en el juego (meter un mapa que ha hecho otra persona, cambiar el orden): **Campañas del juego → Copiar a mis campañas**, cambiarla y **Publicar en el juego**. El progreso de quien la juega se mantiene, aunque cambies los títulos.

### Poner voz a una campaña que todavía crece

La copia es una foto: cuando el juego amplía la campaña (misiones nuevas, diálogos cambiados), tu copia no cambia sola. Para traer lo nuevo:

1. **Campañas del juego → Poner al día mi copia** (sale en lugar de **Copiar a mis campañas** cuando ya tienes una campaña con ese nombre). Si sale **✓ Al día**, no hay nada nuevo que traer: la copia recuerda la versión del juego de la que salió.
2. Cada mapa tuyo que se llama como uno del juego se **junta** con el del juego (en el mismo sitio de **Niveles**: no se repite); los nuevos se añaden; el orden, las escenas y la aldea pasan a ser los del juego, y los pasos que añadiste tú se quedan al final.
   - Se junta **parte por parte**, como una pull request: el terreno, las tropas, los edificios, los recursos, los jugadores, la música, el nombre y la descripción, las variables, cuándo se pierde y, una a una, cada región, objetivo, trigger, personaje, diálogo y cinemática.
   - La copia recuerda cómo venía cada parte en el juego la última vez. Lo que solo ha cambiado el juego entra; lo que solo has cambiado tú se queda.
   - Lo que **habéis cambiado los dos** sale en una ventana: cada parte con **Lo tuyo** y **Lo del juego** en pocas palabras, qué cambia («Cambia: nombre, acciones») y **Ver entero**. Eliges una en cada parte (o **Todo: lo tuyo** / **Todo: lo del juego**) y **Poner al día**. Empieza con lo del juego elegido. **Cancelar** (o Esc) lo deja todo como estaba.
   - Una copia puesta al día antes del 22 de diciembre de 2026 no lo recuerda bien: la primera vez salen todas las partes distintas, y después ya solo las que habéis cambiado los dos.
   - **Volver a traerla del juego** (en el **Más** de una copia al día) también lo compara todo: sirve para volver a lo del juego en lo que quieras.
   - Antes de tocar nada se guarda una **copia automática**: en **Inicio** se puede volver a ella.
   - Si a tu copia le **falta un mapa** (lo borraste de **Niveles**), lo dice antes, con su nombre, y vuelve: de la papelera, tal como lo tenías, o como está en el juego. El que no está en ningún sitio se quita de la campaña.
3. Las **voces grabadas se quedan**: cada línea de la campaña del juego trae su nombre de voz fijo (`<mapa>-<diálogo>-<número>`, como `el-puente-del-cachorrillo-objetivos-01`) y la grabación va por ese nombre. En **Audio**, lo que falta sale como «Falta la voz».

Si una línea ya grabada cambia de texto en el juego, la grabación sigue diciendo el texto viejo: se vuelve a grabar desde **Audio**.

### Cambiar lo que dicen las líneas

Para retocar una frase mientras grabas no hace falta ir al editor: en **Audio** (o en el estudio) se cambia en su cuadro y se guarda en su mapa. El cambio se apunta en tus campañas que llevan ese mapa, por el nombre de voz de la línea, así que **Poner al día mi copia** lo vuelve a poner aunque el mapa venga nuevo del juego. Cuando el juego ya trae ese mismo texto, se deja de apuntar, y lo que cambie después en el juego se ve. Para que tus textos lleguen al juego, **Publicar en el juego** ([PUBLICAR.md](PUBLICAR.md)).

## 9. Que no se pierda nada

Todo lo que haces vive en este navegador hasta que lo publicas o lo exportas. Para que un descuido no se lleve horas de grabación (pedido del autor el 2026-12-22):

- **Papelera** (en **Inicio**): lo que borras (mapas, campañas, voces, música, imágenes), en el panel o en el editor, se queda 30 días, y también la toma que cambias por otra. **Recuperar** lo deja en su sitio; si allí hay otra voz, esa pasa a la papelera. **Recuperar los archivos que faltan** devuelve de una vez el último de cada uno. Como mucho ocupa 500 MB: si se pasa, sale lo más viejo.
- **Copias automáticas** (en **Inicio**): antes de poner al día una campaña, de importar una copia o de volver a una anterior, se guarda cómo estaban todos los mapas y las campañas. Quedan las 5 últimas. Las voces no van dentro porque nada de eso las borra.
- **Mapas que faltan:** si una campaña lleva un mapa que ya no está en **Niveles**, su paso dice cuál es y tiene **Recuperar**; también sale en **Lo que falta** y al poner al día.
- **Voces sin su mapa:** borrar un mapa no borra sus voces. En **Audio**, las de un mapa del juego que ahora no tienes salen como **Falta su mapa** (no «Sin usar»): vuelven a sonar solas en cuanto el mapa vuelve.
- **Voces que dicen otro texto:** con cada voz se guarda lo que decía su línea al grabarla. Si después cambia el texto (lo cambias tú o llega cambiado del juego), la línea sale como **Dice otro texto**, con lo que dice la voz, y también en **Lo que falta** y antes de publicar. Se graba otra vez o, si la toma sirve, **Vale así**. Las comas y las mayúsculas no cuentan. De las grabadas antes del 2026-12-22 no se sabe lo que dicen: no avisan.
- **Cada voz, con su frase:** si el juego mete una línea en medio de un diálogo, las demás conservan su voz y la nueva estrena nombre (`…-02-2`): ninguna suena con la voz de otra.
- **Voces que solo están aquí:** **Inicio** dice cuántas no están todavía en el juego.
- Al abrir el panel o el editor se pide al navegador que **no borre lo guardado** si le falta sitio. Firefox pregunta; los demás deciden solos. Si dice que no, **Inicio** lo avisa.

La papelera y las copias automáticas también están en este navegador: si se borran sus datos, se van con ellos. Lo único que está a salvo de eso es lo **publicado** y las copias **exportadas**.

Por dentro: `src/editor/safekeeping.ts` (IndexedDB `age-of-serrano-papelera`), `src/editor/missing-maps.ts`, `src/editor/voice-names.ts` (los nombres de las voces) y `src/editor/author-stores.ts`, que abre los mapas y las voces ya con su papelera para el panel, el editor y el equipo.
