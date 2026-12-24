# El equipo: colaborar en la campaña

**Estado:** pedido por el autor el 2026-11-08, con sus respuestas: los colaboradores entran por invitación con su correo de Google; los permisos son voces, niveles y ver la campaña (cada uno puede tener varios); todo en el plan gratuito de Firebase (Spark).

## 1. Para qué

Hacer la campaña entera lleva muchas horas. El autor quiere que otras personas le ayuden: que pongan voz a las líneas de diálogo y de las cinemáticas, que hagan algunos niveles y que prueben la campaña en desarrollo. Todo desde el propio juego, sin pasarse archivos a mano.

## 2. Quién es quién

- **El autor** (su cuenta de Google, la de `src/auth/owner.ts`): gestiona el equipo y decide qué entra en la campaña.
- **Un colaborador**: cualquiera que el autor invite con su correo de Google. Entra en el juego con «Iniciar sesión con Google» y le sale **Equipo** en la portada. Solo puede hacer lo que le permita el autor:

| Permiso | Qué puede hacer |
|---|---|
| **Voces** | Ve las líneas que el autor le asigna (personaje, texto, misión y notas de cómo decirla), las graba en el navegador o sube un archivo y las envía. |
| **Niveles** | Abre en el editor las misiones que el autor le encarga, las guarda en la nube mientras trabaja y las envía cuando acaba. |
| **Ver la campaña** | Juega la campaña en desarrollo que publique el autor, con las voces ya aceptadas. |

Nadie que no esté en el equipo ve nada. Quitar a alguien le corta el acceso al momento.

## 3. Cómo se trabaja

1. **Invitar** (fase 1): en **Equipo**, el autor escribe el correo de Google, un nombre, elige **a quién pone voz** (uno o varios personajes, fase 5) y marca los permisos. Al invitarlo sale un mensaje ya escrito, con el enlace (`…/?equipo`), el correo con el que tiene que entrar y los pasos, para **Copiar** o **Compartir…**: el juego no manda correos.
2. **Voces** (fase 2): el autor elige una misión de su editor y asigna sus líneas (de diálogos y de cinemáticas) a colaboradores, con notas. Cada uno las graba o sube y las envía. El autor las escucha y las **aprueba** (la voz se guarda en su navegador con el nombre de la línea y la misión la usa al momento, también en sus cinemáticas) o pide **repetir** con un comentario (fase 6).
3. **Niveles** (fase 3): el autor encarga una misión (un mapa de su editor, o uno nuevo) a un colaborador con notas. Este la abre en el editor, la guarda en la nube y la **envía**. El autor la prueba, la **acepta** en su editor o pide **cambios** con un comentario. El colaborador no toca la campaña: solo la misión que le toca y mientras le toca. Su copia vive en su editor (como `equipo-<id>`, con Ctrl+S); en la nube solo está cuando la guarda o la envía desde **Equipo**. Con permiso de niveles, el editor se le abre aunque no sea el autor (en el ordenador; en el iPad no hay editor). Al aceptarla, si partió de un mapa del autor, se junta con él parte por parte: en lo que es distinto (el autor puede haberlo tocado mientras tanto), el autor elige en una ventana con qué se queda, **Lo tuyo** o **Lo de** el colaborador, como en una pull request; si era nueva, queda como un mapa más.
4. **Campaña en desarrollo** (fase 4): el autor publica una campaña de su editor: el mismo paquete que exporta el editor (guion, mapas y las voces y retratos que usen, también las voces aceptadas del equipo). Publicar otra con el mismo nombre la sustituye. Quien puede verla la juega desde **Equipo**, desde la misión que quiera: se descarga, sus voces y retratos se guardan en su navegador y se juega como una campaña probada desde el editor, pero al salir vuelve a **Equipo**.

5. **Reparto** (fase 5): darle un personaje a alguien le pide **todas sus líneas, de todas las misiones**, de una vez.
   - **De dónde salen:** de la campaña del juego, con la copia del autor en lugar de la del juego si la tiene en su panel (dos mapas son el mismo si comparten alguna voz), más las misiones que solo tenga él. La de ejemplo no cuenta. Los personajes que se llaman igual son el mismo (Titoh, antes y después de liberarlo) y una voz se pide una vez.
   - **Quién hace qué** se ve en la lista del equipo («Durotan · 12 de 186 enviadas»). Con ✕ se le quita, y dárselo a otra persona se lo pasa: lo que ya se haya enviado se conserva y lo demás cambia de manos. Al quitar a alguien del equipo, sus personajes quedan libres.
   - **Lo que ya tiene voz** también se pide, para que el personaje suene igual entero; una casilla lo evita.
   - **Si la campaña cambia** (una misión nueva, un texto cambiado), sale un aviso con **Pedírselas**: las líneas nuevas van a quien ya hace ese personaje. Las enviadas no se tocan.
   - **Quien graba:** abre el enlace, entra con Google ahí mismo y ve cuántas líneas le quedan (también en la portada, con un botón). Le sale la línea que toca, con lo que le dicen justo antes y cómo decirla; la graba, la escucha y pulsa **Enviar**, y sale la siguiente. Debajo, todas por misiones. La primera vez, una **guía con flechas** señala cada botón y avanza al pulsarlo; se puede **Saltar** y volver a ver con **Ver la guía**.

6. **Revisión** (fase 6): de quien graba al juego de todos, sin que quien graba tenga que saber cómo se publica nada.
   - **Quien graba** pulsa **Enviar al autor** cuando la línea le gusta; hasta entonces no sale de su aparato. En **Proponer un cambio** escribe cómo diría la frase o le deja una nota al autor, junto con la voz o sola. Cada línea dice cómo va: por grabar, en revisión, repetir o aprobada. Mientras no esté aprobada, la puede mandar otra vez.
   - **Al autor** le sale en la portada «Tienes N cosas del equipo por revisar». Dentro, **Para revisar** es lo primero: escucha la voz, ve el texto que proponen al lado del suyo, lo retoca si quiere y pulsa **Aprobar** o **Pedir que la repita…**. Si le proponen un texto sin voz: **Aprobar el texto** (la línea se queda por grabar con el nuevo) o **No cambiarlo…**.
   - **Para avisar** a quien tiene algo que repetir, sale un mensaje ya escrito (qué línea, qué cambiar y un enlace que la abre, `?equipo&voz=<id>`) para copiarlo o abrirlo en WhatsApp. El juego no manda avisos ni correos.
   - **Hasta el juego de todos:** lo aprobado va a la copia de la campaña que el autor tiene en su panel, y desde ahí **Publicar en el juego** (`PUBLICAR.md`). **Llevarlas al juego** lo prepara: trae a ese navegador lo que se aprobó en otro (revisar en el móvil y publicar en el ordenador vale), copia la campaña si no la tenía y abre el panel en **Campañas**. Si a su copia le falta una misión nueva del juego, lo dice: primero **Poner al día mi copia**.

7. **Ideas** (fase 7): cualquiera del equipo, tenga los permisos que tenga, le escribe al autor desde su enlace lo que se le ocurra o lo que no le cuadre.
   - **Quien colabora** tiene **Ideas y sugerencias** al final de su panel: escribe, envía y ve cómo va cada una (enviada, leída o hecha) y qué le contesta el autor. Puede borrar la que aún no esté leída.
   - **El autor** las tiene en **Ideas del equipo**, debajo de **Para revisar**: **Contestar…**, **Leída** o **Hecha**. Las que no ha leído cuentan en el aviso de la portada; las demás quedan plegadas.
   - Se puede invitar a alguien sin marcar ningún permiso, solo para que mande ideas. La invitación lo cuenta.

8. **Demos** (fase 8): unas misiones del juego preparadas para una persona.
   - **El autor**, en la fila de cada uno: **Dejarle misiones para jugar**. Las marca de la lista, y un botón marca de golpe aquellas en las que habla el personaje que graba. La invitación lo cuenta.
   - **Quien colabora** las tiene en **Para jugar**, abiertas aunque no haya pasado las anteriores. Al ganar una sigue la siguiente de las suyas y al salir vuelve al equipo; el progreso de la campaña del juego no cambia. **Dar mi opinión** abre **Ideas y sugerencias** con la misión ya puesta.
   - Son las misiones del juego tal como están publicadas, no las copias del autor. Para enseñar algo que aún no está en el juego sigue estando **Ver la campaña** (fase 4).

## 4. Dónde se guarda: Firestore, en el plan gratuito

Todo va en Firestore, la base de datos que ya usa la aldea, por su API REST con el token de la sesión (`src/cloud/firestore.ts`), sin el SDK. Firebase Storage no: desde 2024 pide el plan de pago (Blaze).

| Colección | Qué guarda | Quién la cambia |
|---|---|---|
| `equipo/{correo}` | Nombre, permisos (`voces`, `niveles`, `ver`), fecha de alta y las misiones que se le dejan para jugar (`demo`, como `durotan/la-guarida-de-elma`, separadas por comas) | El autor |
| `voces/{id}` | Para quién, misión, dónde está la línea, personaje, texto, notas, nombre del audio (`ruta`), estado (`pendiente`, `enviada`, `aceptada`, `repetir`), comentario y, si es de un reparto, de quién es el personaje (`reparto`), lo que se dice justo antes (`antes`) y su sitio en la campaña (`orden`). De la revisión: el texto que proponen (`propuesta`), lo que le dicen al autor (`nota`), si el autor cambió el texto (`cambiado`) y cuándo aprobó algo (`aprobada`) | El autor; el colaborador solo la envía y propone |
| `voces/{id}/partes/{n}` | El audio (WAV como el del editor), en trozos de hasta 900 KB | El colaborador al enviarla; el autor |
| `sugerencias/{id}` | Una idea de alguien del equipo: de quién (`de`), texto, de qué va (`sobre`), fecha, estado (`nueva`, `vista`, `hecha`) y respuesta | Quien la manda la escribe; el autor la contesta |
| `niveles/{id}` | Para quién, nombre, notas, estado (`asignado`, `enviado`, `aceptado`, `cambios`), comentario y respuesta | El autor; el colaborador solo guarda y envía |
| `niveles/{id}/partes/{n}` | El mapa (JSON), en trozos | El colaborador mientras le toca; el autor |
| `campanas/{id}` | Nombre, descripción, nombres de las misiones, tamaño y fecha | El autor |
| `campanas/{id}/partes/{n}` | El paquete de la campaña (ZIP, como el que exporta el editor), en trozos de hasta 900 KB (hasta 64: unos 57 MB) | El autor |

**Límites de Spark** (gratis, sin tarjeta): 1 GiB guardado, 50 000 lecturas, 20 000 escrituras y 20 000 borrados al día. Un documento no pasa de 1 MiB: por eso el audio y los mapas van en trozos. Una línea de 10 s en WAV (22 050 Hz, mono, como las del editor) ocupa unos 440 KB: caben más de 2000 líneas antes de llegar al giga. El id de una voz es el nombre de su audio (`voz~<ruta>`), así que la misma línea no se pide dos veces. Las voces se leen una vez al abrir **Equipo** y luego se llevan en memoria (`src/team/voice-desk.ts`): leer las casi mil a cada cambio se comería las lecturas del día. El aviso de la portada del autor solo busca las que esperan respuesta. Al aprobar una voz, el autor puede borrarla de la nube cuando ya no la necesite nadie.

## 5. Seguridad: las reglas de Firestore

Lo que decide quién puede hacer qué son las reglas (`firestore.rules`), en el servidor de Firebase; el juego solo enseña lo que cada uno puede hacer. El autor se reconoce por la huella (SHA-256) de su correo verificado, la misma que usa el juego: su correo no está en el repositorio. Cada colaborador, por su correo verificado, que es el id de su ficha en `equipo`. Lo que el autor publica en el juego (`publicaciones` y `medios`, [PUBLICAR.md](PUBLICAR.md)) lo puede leer cualquiera, documento a documento, y solo lo escribe él.

`npm run test:reglas` comprueba las reglas contra el emulador de Firestore (hace falta Java): el autor puede todo; cada colaborador solo lee su ficha y lo que tiene asignado, solo envía lo suyo y solo con el permiso que toca; sin correo verificado o fuera del equipo, nada.

Las reglas se pegan a mano en la consola de Firebase (**Firestore Database → Reglas**) cada vez que cambian (README, "Firestore"). Si Firebase aún tiene las de antes, Firestore responde 403 y el panel lo explica: al autor le da las reglas para copiarlas y el enlace a esa página; a un colaborador, que avise al autor. Con las reglas anteriores a la fase 6, grabar y enviar funciona igual, pero nadie puede proponer textos: el panel del autor lo mira al entrar (lee un documento de `sugerencias` que no existe) y saca los mismos pasos.

## 6. En el propio ordenador

En el servidor de desarrollo no hay Firebase: quien ejecuta el juego gestiona el equipo (como el editor) y todo se guarda en el navegador (`StoredFirestore`). Así se prueba sin tocar la nube, y los e2e no dependen de ella. `?equipo&como=<correo>` enseña el panel de ese colaborador, y `?como=<correo>`, su portada.

## 7. Fases

1. **Panel del equipo**: invitar, permisos, quitar; la vista del colaborador; las reglas de todo el equipo. Hecho.
2. **Voces**: asignar, grabar o subir, revisar y aceptar. Hecho.
3. **Niveles**: encargar, editar en la nube, enviar y aceptar. Hecho.
4. **Campaña en desarrollo**: publicar y jugarla. Hecho.
5. **Reparto**: un personaje entero para cada persona, la invitación con el enlace, cuántas líneas le quedan y la guía con flechas. Hecho. No ha hecho falta cambiar las reglas de Firestore. Por dentro: `src/team/cast.ts` (qué se pide, se pasa o se quita), `src/ui/team-cast.ts` (el autor), `src/ui/member-voices.ts` (quien graba), `src/ui/tour.ts` y `src/ui/voice-tour.ts` (la guía) y `src/ui/team-welcome.ts` (entrar desde el enlace).
6. **Revisión**: enviar al autor, proponer otro texto, aprobar o pedir repetir con mensaje para WhatsApp, y llevar lo aprobado al juego. Hecho. Cambia las reglas de Firestore, y ya van con lo que necesitan las fases 7 y 8, para pegarlas una sola vez. Por dentro: `src/ui/voice-review.ts` (lo que ve el autor), `src/team/voice-approval.ts` (de la nube a su copia de la campaña) y `src/ui/message-box.ts` (los mensajes).
7. **Ideas**: que cualquiera del equipo pueda mandar sugerencias desde su enlace, y el autor contestarlas. Hecho (`src/team/ideas.ts` y `src/ui/team-ideas.ts`).
8. **Demos**: dejarle a alguien unas misiones para que las juegue, por ejemplo las del personaje que graba. Hecho (`src/team/demo.ts` y `src/ui/team-demo.ts`).
