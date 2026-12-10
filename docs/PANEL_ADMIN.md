# El panel de administrador

**Estado:** pedido por el autor el 2026-12-10: un sitio para gestionarlo todo (niveles, importar y exportar mapas, cinemáticas, audios) con mejores pantallas; en el audio, que se pueda pausar al grabar, elegir el micrófono y regular después el volumen, y música de fondo con el volumen por tramos, quizá con una línea de tiempo de eventos. Fases 1 y 2 hechas; las demás, abajo.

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
| **Inicio** | Cuántos mapas, campañas, cinemáticas y líneas con voz hay; **Lo que falta** (mapas que el juego no acepta, líneas sin voz por mapa, cinemáticas sin trigger), con un botón que lleva a arreglarlo; y la **copia de seguridad**. |
| **Niveles** | Tus mapas guardados con su tamaño, cuándo se guardaron, qué tienen (misión, cinemáticas, diálogos, líneas, triggers) y si se pueden jugar (y si no, por qué). **Editar**, **Probar** y, en **Más**, **Duplicar**, **Renombrar…**, **Exportar JSON**, **Exportar paquete (ZIP)** y **Borrar…**. Un buscador. **Importar…** acepta varios archivos a la vez y reconoce cada uno: mapa (`.json`), paquete de misión, paquete de campaña o copia de seguridad (`.zip`). Debajo, los **mapas del juego**, para copiarlos a los tuyos o exportarlos. |
| **Campañas** | Las del editor de campaña con sus misiones en orden (y cuál lleva a la aldea). **Exportar paquete (ZIP)**, **Borrar…**, **Importar paquete…** y **Abrir el editor de campaña**. |
| **Cinemáticas** | Las de todos tus mapas, por mapa: cuánto duran, actores, líneas (y cuántas con voz) y qué trigger las lanza. **Ver** (se juega el mapa empezando por ella) y **Editar**. |
| **Audio** | Todas las líneas de diálogos y cinemáticas (filtro: todas, sin voz o con voz; y por mapa). **● Grabar**, **Subir** y **▶ Escuchar** en cada una; si la línea era solo subtítulo, se le pone el nombre sugerido y se guarda su mapa. Debajo, los **archivos** guardados en el navegador (voces y retratos): tipo, tamaño, qué mapas los usan, **Escuchar**, **Descargar** y **Borrar…**. |
| **Equipo** | Qué es y el botón para abrir el panel del equipo (`docs/TEAM_DESIGN.md`). |

## 4. Dónde se guarda

Lo mismo que el editor: los mapas en IndexedDB (`age-of-serrano-mapas`), las voces y retratos en IndexedDB (`age-of-serrano-archivos`) y las campañas en `localStorage`. Todo en este navegador. Por eso la **copia de seguridad**: un ZIP con `copia.json` (qué es, cuándo se hizo, la ficha de cada mapa y las campañas), `mapas/<id>.json` y las voces y retratos con sus rutas de siempre. Al importarla, lo que tenga el mismo id se sustituye y lo demás se queda. Lo del equipo sigue en la nube (Firestore), como hasta ahora.

## 5. Fases

1. **El panel** (hecho): los seis apartados, importar cualquier cosa, la copia de seguridad y volver al panel desde lo que se abre.
2. **Estudio de grabación** (hecho; cómo se usa en [EDITOR.md](EDITOR.md#grabar-las-voces)): elegir el micrófono (y recordarlo), ver el nivel mientras se graba, **pausar y seguir**, la forma de onda al acabar, recortar el principio y el final, **volumen** (y normalizar) con aviso si satura, escucharla antes de guardarla y repetir. El mismo estudio en el panel, en el editor y en las voces del equipo. Lo que se guarda es un WAV como los del juego (mono, 22 050 Hz) que ya no se vuelve a igualar: ni al guardarlo en el navegador, ni al comprimirlo (`tools/voices/compress.ts`), ni al meter la campaña en el juego (`tools/campaigns/install.ts`).
3. **Música de fondo**: subir música (MP3, M4A, OGG, WAV…) a una biblioteca y ponerla en las cinemáticas con su **volumen por tramos** (por ejemplo, baja mientras habla el narrador) y fundidos al entrar y al salir. Va en los paquetes y en la copia; `tools/campaigns/install.ts` la pasa a AAC al meterla en el juego.
4. **Línea de tiempo de eventos**: la de las cinemáticas, con pistas de audio: cada voz con su forma de onda, la música con su curva de volumen (los tramos se arrastran), reproducir con sonido desde cualquier punto, acercar y alejar.
5. **Cinemáticas sin nivel**: cinemáticas sueltas (narrador, imágenes o texto, música) que la campaña pone entre misiones, como la de los años; se hacen y se prueban en el panel.

## 6. Lo que tiene que decidir el autor (antes de las fases 3 y 5)

- **Música:** ¿solo en las cinemáticas, o también de fondo en las misiones en lugar de la sintetizada? Cada minuto de música son ~1 MB en el juego (que se descarga y se guarda para jugar sin conexión).
- **Cinemáticas sin nivel:** ¿ilustraciones pintadas con texto y narrador (como un libro), o escenas con el motor del juego en un mapa decorado, o las dos?
- **La portada:** ¿el panel sustituye para el autor a **Editor de niveles**, **Editor de campaña** y **Equipo** (que siguen dentro del panel), o se quedan los cuatro botones?
