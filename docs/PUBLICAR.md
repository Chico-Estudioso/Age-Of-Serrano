# Publicar en el juego

**Publicar en el juego** (panel de administrador → **Campañas**, en cada campaña tuya) lleva al juego, para todo el mundo, los mapas que hayas cambiado y las voces, los retratos, la música y las ilustraciones que hayas puesto. No hace falta exportar nada ni tocar el repositorio. Pedido por el autor el 2026-12-22.

## Una sola vez

Sin estos dos pasos el botón no llega al final:

1. **Las reglas nuevas en Firebase.** La primera vez que pulses el botón, si faltan, el panel lo dice y trae los pasos: **Copiar las reglas**, abrir la consola de Firebase (**Firestore Database → Reglas**), pegarlas y **Publicar**. Es el archivo `firestore.rules` del repositorio.
2. **Permiso para que el robot abra su PR.** En GitHub, en el repositorio: **Settings → Actions → General**, abajo del todo, marca **Allow GitHub Actions to create and approve pull requests** y **Save**.

## Cómo se usa

1. Si el juego trae cambios que tu copia no tiene, pulsa antes **Campañas del juego → Poner al día mi copia** ([PANEL_ADMIN.md](PANEL_ADMIN.md#poner-voz-a-una-campaña-que-todavía-crece)). Si se te olvida, el botón lo dice.
2. **Publicar en el juego** compara tu copia con el juego y enseña lo que va a cambiar: qué mapas, cuántas voces nuevas y cuántas cambiadas. **Lo publicado es público**: cualquiera puede descargarlo.
3. Al aceptar, lo sube. Si se corta, vuelve a pulsar: lo que ya se había subido no se repite.
4. Pulsa **Que la recoja ya** y, en GitHub, **Run workflow** dos veces (la primera abre un cuadro; la segunda, la verde, lo lanza). En unos 15 minutos está en el juego. Si no lo pulsas, saldrá sola cuando GitHub ponga en marcha al robot, y eso puede tardar horas.
5. Debajo de la campaña sale cómo va: **enviada**, **probando**, **publicada** o **no se ha publicado** y por qué. Puedes cerrar el panel: sigue solo.
6. Cuando sale, recarga el juego. Tu copia queda al día con lo publicado y sigues editando desde ahí.

**Lo que graba tu equipo:** en **Equipo → Para revisar**, cuando haya algo aprobado que no esté en el juego, **Llevarlas al juego** lo deja en tu copia de la campaña y abre este apartado. Úsalo sobre todo si revisas en un aparato y publicas en otro: es lo que trae lo aprobado al que publica ([TEAM_DESIGN.md](TEAM_DESIGN.md), apartado 3).

Se puede volver a publicar antes de que salga lo anterior: la última lleva todo.

Las voces publicadas no dependen ya de tu navegador: están en el repositorio y en la nube. En otro navegador, tu copia las enseña como **Con voz (la del juego)** y se pueden escuchar.

- **Cambiar el título** de un mapa o de tu copia no cambia su nombre por dentro, así que nadie pierde el progreso.
- **Quitar un paso** de la campaña lo quita del juego.
- Una **campaña nueva** (que no sale de una del juego) se publica entera, en el menú de campaña.
- **No se publican** con el botón los mapas sueltos que no están en una campaña ni la música de la portada.
- La música y las imágenes que no sean tuyas necesitan una licencia que lo permita, y van apuntadas en `CREDITS.md`.

## Si no se publica

| Lo que dice | Qué hacer |
|---|---|
| Faltan las reglas nuevas | El paso 1 de **Una sola vez** |
| Lleva más de dos horas sin publicarse | Abre **Mira el robot**. Si no ha pasado desde que la enviaste, **Run workflow** dos veces. Si su última pasada está en rojo, dentro dice por qué: casi siempre es el paso 2 de **Una sola vez**. Arréglalo y vuelve a publicar |
| El juego ha cambiado desde que se hizo tu copia | Recarga el juego, **Poner al día mi copia** y publica otra vez |
| Dos líneas distintas usan la misma voz | Cambia el **nombre de audio** de una en el editor |
| No pasa las pruebas del juego | Algo de la campaña no funciona (un mapa que no se puede empezar, por ejemplo). El juego sigue como estaba |
| El juego pesaría demasiado | Se ha pasado el límite del tamaño (`npm run check:size`): hay que decidir qué se quita o subirlo |

GitHub apaga las tareas programadas si el repositorio pasa 60 días sin cambios. Se vuelve a encender en **Actions → Publicar desde el panel → Enable workflow**.

## Cómo funciona

1. **El panel** (`src/editor/publish.ts`, `src/team/publications.ts`) compara y sube a Firestore solo lo que cambia:
   - `medios/{sha256}` y sus trozos: cada grabación una vez, por su contenido.
   - `publicaciones/juego/partes/{n}`: un ZIP con el guion y los mapas que cambian.
   - `publicaciones/juego`: la ficha, lo último. Hasta que no está, no hay nada publicado.
2. **El robot** (`.github/workflows/publicar.yml` y `tools/campaigns/publish.ts`) mira si hay una ficha nueva cuando se lanza a mano y, además, cada cuarto de hora. Lo segundo no es de fiar: GitHub avisa de que sus tareas programadas se pueden retrasar o saltar, y en las dos primeras horas no pasó ninguna vez. Lee Firestore sin cuenta: las reglas dejan leer lo publicado a cualquiera y escribirlo solo al autor. No hay ningún secreto nuevo.
3. Comprueba las huellas de todo, que sale de la versión que hay en `main` y que lo que queda es lo que vio el panel. Pasa las voces a AAC con ffmpeg.
4. Abre su PR (rama `feat/publicacion-<id>`), pasa lint, tipos, build, tamaño y todas las pruebas de `npm test`, la fusiona y lanza el despliegue. Los e2e no se pasan: tardan más de 20 minutos y prueban el programa, no la campaña. Si uno se queda viejo por un texto cambiado, lo dice la siguiente PR.
5. Si algo falla, el título de la PR pasa a ser `No publicado: <motivo>`: es lo que enseña el panel, que lo lee de la API pública de GitHub. La siguiente publicación cierra las que se quedaron así.

`src/data/campaigns/published.json` dice qué ha llegado del panel:

- `id`, `date` y `version`: la última publicación.
- `media`: la huella de cada archivo publicado, para no volver a subir lo que no cambia y sustituir lo regrabado.
- `maps`: los mapas que el autor ha cambiado desde el panel. Su JSON es ya el original: los scripts de `tools/campaign-maps/` se niegan a volver a generarlos.
- `review`: las misiones cuyas pruebas de diseño hay que poner al día.

### Las pruebas de una misión

`src/data/campaigns/durotan.test.ts` comprueba que cada misión sigue siendo como se pensó (cuántas tropas hay, qué pasa en cada momento). Si el autor cambia una misión, es normal que alguna de esas pruebas deje de valer, y eso no puede impedirle publicar. Por eso van por misión, con su mapa en el título (`[durotan/la-colonia]`): si solo fallan esas, la publicación sigue, el mapa se apunta en `review`, sus pruebas dejan de pasarse y la PR lo dice. Quien programa las pone al día después y quita el mapa de `review`.

Lo que tiene que cumplir cualquier campaña está en `src/data/campaigns/campaigns.test.ts` (cada mapa se entiende y se puede empezar, cada línea tiene su nombre de voz y ninguna usa la de otra). Si eso falla, no se publica.
