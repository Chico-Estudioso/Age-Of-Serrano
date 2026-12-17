# Guía para diseñar la campaña

Cómo pensar y montar una campaña larga, al estilo de las campañas de los RTS clásicos (Age of Mythology, Warcraft III): una historia en actos, misiones distintas entre sí, cinemáticas que cuentan la historia y héroes que vuelven. Todo lo de aquí se hace con el editor tal como está; cada receta dice qué pulsar. Qué hace cada pieza con detalle: [`docs/EDITOR.md`](EDITOR.md) y [`docs/MAP_FORMAT.md`](MAP_FORMAT.md); las cinemáticas paso a paso: [`docs/CINEMATICAS.md`](CINEMATICAS.md).

## 1. La historia antes que los mapas

Antes de abrir el editor, en un papel o un documento:

1. **Una frase de toda la campaña.** Quién es el protagonista, qué quiere y quién se lo impide. Ejemplo: "Los Sergones llegan al valle y tienen que unir a las aldeas antes de que los Querberos despierten al demonio del volcán".
2. **Un enemigo principal** con cara y nombre (un héroe enemigo, un retrato, una voz). Que aparezca pronto, aunque no se le pueda vencer hasta el final.
3. **Dos o tres héroes propios** que vuelvan misión tras misión. Al jugador le importan porque los conoce.
4. **Tres actos** de 6 a 10 misiones cada uno:
   - **Acto 1, el planteamiento:** el mundo, los héroes y el enemigo. Misiones que enseñan a jugar (construir, recoger, entrenar).
   - **Acto 2, la complicación:** aparecen las otras razas, aliados que pueden traicionar, el enemigo gana terreno.
   - **Acto 3, el desenlace:** misiones grandes, varios enemigos a la vez y la batalla final.
5. **Un giro por acto:** una traición, un aliado inesperado, un lugar que cae. Es lo que se recuerda.

La campaña puede tener hasta 40 misiones. Una de 20 a 30 es una campaña larga y completa.

## 2. El ritmo: que no se repitan

Lo que más cansa en una campaña es hacer lo mismo dos veces seguidas. Reglas sencillas:

- **Nunca dos misiones del mismo tipo seguidas** (ver los tipos en el apartado 5). Detrás de una grande de construir base, una corta de héroes, de defensa o de escolta.
- **Cada misión trae algo nuevo:** una tropa, una raza enemiga, un héroe, una mecánica (agua, aliados, límite de tiempo) o un sitio nuevo del mundo.
- **Duración variada:** misiones cortas de 10 a 15 minutos entre las largas de 30 a 40.
- **La aldea, de respiro:** marca **"Aldea al ganarla"** en la última misión de cada acto (y, si quieres, en alguna del medio). Quien juega mejora su aldea antes de seguir ([`docs/VILLAGE_DESIGN.md`](VILLAGE_DESIGN.md)).
- **Dificultad en escalera:** IA fácil al principio, normal a mitad del acto 1, difícil en las del final de cada acto. Mejor subir la dificultad con lo que hay en el mapa (más enemigos, menos recursos, más prisa) que solo con la IA.
- **La edad, según el momento de la historia:** las primeras misiones empiezan en la primera edad; las del acto 2 y 3 pueden empezar más avanzadas, con **Bandos y jugadores → Empieza en** (tú y cada enemigo, cada uno en la suya), para no tener que avanzar de edad en cada misión.

## 3. La ficha de cada misión

Antes de hacer una misión, rellena su ficha. Si se la encargas a alguien del equipo (**Equipo → Niveles → Encargar un nivel**), pega la ficha en las notas: es todo lo que necesita saber.

```
Misión 7: El vado de los lobos
Acto 2 · Tipo: escolta · Duración: unos 15 minutos
Antes: (qué ha pasado en la misión anterior, en una frase)
Objetivo: lleva al héroe herido al otro lado del río.
Giro: a mitad, los Lohloboh del bosque atacan por sorpresa.
Lo nuevo: primera vez contra los Lohloboh.
Jugadores: tú (Sergones, sin base, 10 tropas y el héroe, en la Nueva Era); Lohloboh (IA normal, campamentos en el bosque).
Se pierde si: muere el héroe.
Cinemáticas: entrada (llegan al vado), giro (aullidos en el bosque), final (cruzan el río).
Diálogos: el héroe y su escudero (3 o 4 líneas en total).
Después: (cómo enlaza con la siguiente, en una frase)
```

## 4. Las cinemáticas: cuántas y cuándo

Cada misión cuenta su parte de la historia con tres momentos, todos con triggers en su mapa ([`docs/CINEMATICAS.md`](CINEMATICAS.md), "Paso 5"):

| Momento | Cuánto | Trigger |
|---|---|---|
| **Entrada** | 30 a 60 segundos: dónde estamos, qué pasa, qué hay que hacer | Cuando: **Al empezar** → Haz: **Cinemática** |
| **El giro** | 10 a 20 segundos, solo si la misión tiene giro | Cuando: **Al entrar en una región**, **Al morir una unidad** o **Al llegar a un tiempo** → Haz: **Cinemática** |
| **Final** | 20 a 40 segundos: cómo acaba y qué viene | Cuando: **Al acabar la partida** (Victoria) → Haz: **Cinemática** |

- **Mientras se juega, diálogos y no cinemáticas.** Un diálogo (Haz: **Diálogo**) sale con retrato y voz sin parar la partida. Úsalos para avisos de la historia ("¡Están cruzando el río!") y para que los héroes hablen entre ellos.
- **Lo que pasa entre misiones** (un salto de años, un viaje, el final de un acto) va en una **escena**: un paso de la campaña que no se juega, solo se ve su cinemática, que puede ser de **ilustraciones con el narrador** (como un libro) o con el motor del juego en un mapa decorado ([`docs/CINEMATICAS.md`](CINEMATICAS.md#entre-misiones-escenas)).
- **Cinemáticas cortas:** mejor tres de 20 segundos que una de un minuto. Si hay mucho que contar, que lo cuente un diálogo durante la partida.
- **La primera y la última misión de cada acto**, con cinemáticas más largas; las del medio, solo entrada y final.
- **Las tropas del mapa como actores:** en el Editor de campaña, **"🎬 Cinemática con lo que se ve"** hace una con la cámara de ahora y las tropas que se ven.
- **Las voces, al final:** se escriben primero las líneas (subtítulos) y, cuando la misión ya funciona, se piden por personaje en **Equipo → Voces**.

## 5. Tipos de misión y cómo montar cada uno

Combinando objetivos, derrotas y triggers salen estos tipos (y más). En cada receta, "Jugadores" es el apartado **Bandos y jugadores** del panel **"Jugadores y misión"**, y las regiones se dibujan con la herramienta **Región** (R).

**Atajo:** la defensa por oleadas, la escolta, el rescate, la traición, el contrarreloj y la huida tienen **plantilla**: en **Jugadores y misión → Plantilla de misión**, se elige y **Poner la plantilla** monta lo de su receta en el mapa abierto (regiones según dónde estén las bases, objetivos, derrota y triggers). Después se cambia lo que haga falta: mover las regiones, los números, los mensajes por diálogos ([`docs/EDITOR.md`](EDITOR.md), "Jugadores y misión").

### Construir y conquistar

La clásica: dos bases y gana quien acaba con el otro. Es la que trae el Editor de campaña al hacer una misión nueva.

- **Objetivos:** **Derrotar a un jugador** (el enemigo) o **Destruir un tipo** (su centro urbano, si basta con eso).
- **Para variarla:** dos enemigos en el mismo bando, un aliado tuyo (**+ Jugador en el bando 1**, con IA normal), más o menos recursos al empezar, o el enemigo con base ya grande y tú sin nada.

### Defensa por oleadas

Aguantar unos minutos mientras llegan ataques cada vez más fuertes.

- **Regiones:** "Entrada" (por donde llegan) y "Base" (lo que defiendes).
- **Variables:** `oleada`, empezando en 0.
- **Objetivo:** **Resistir** hasta el minuto 15.
- **Trigger "Oleada"** (sin **Solo una vez**): Cuando **Al llegar a un tiempo**, cada 90 segundos → Haz: **Crear unidades** (enemigo, 4 soldados en Entrada), **Mandar unidades** (enemigo, de Entrada a Base, atacando), **Cambiar una variable** (`oleada` +1), **Mensaje** ("¡Otra oleada!").
- **Trigger "La grande"**: Cuando **Al cumplirse una variable** (`oleada` = 5) → Haz: **Diálogo** (el jefe enemigo amenaza), **Crear unidades** (el héroe enemigo y 10 tropas), **Mandar unidades**.
- **Para variarla:** dos entradas (dos triggers, cada uno con su región), oleadas por agua con barcos, o que paren al destruir su campamento: en el trigger "Oleada", Si: **Cuántas unidades hay** (del enemigo, de ese edificio) mayor que 0. Al destruirlo, no salen más.

### Solo héroes, sin base

Un grupo pequeño, sin centro urbano ni aldeanos, que avanza por el mapa.

- **Jugadores:** tú empiezas solo con los héroes y unas pocas tropas (**Empieza con**), sin edificios.
- **Derrota:** **Perder un tipo**, el héroe principal.
- **Objetivo:** **Llegar a una región** con el héroe ("La cueva del brujo").
- **Triggers:** emboscadas por el camino (Cuando **Al entrar en una región** tu héroe → **Crear unidades** enemigas cerca y **Mandar unidades** atacando) y refuerzos al llegar a sitios clave (Cuando **Al entrar en una región** → **Crear unidades** tuyas + **Diálogo**).
- **Para variarla: entrar rompiendo una puerta** (así va la mina aislada, el M08). Una muralla con dos puertas, cada una con una región encima. Un trigger por puerta, Cuando **Al llegar a un tiempo**, cada 1 segundo, Si: **Cuántas unidades hay** del enemigo, de tipo puerta, en su región, = 0 → **Cambiar una variable** `brecha` a 1. Y uno más, Cuando **Al cumplirse una variable** `brecha` = 1, con lo que pasa al entrar (refuerzos, un contraataque, un diálogo): así salta una vez, caiga la que caiga. El objetivo, **Que una variable llegue a un valor** `brecha` ≥ 1.

### Escolta

Llevar a alguien débil (una caravana, un aldeano importante, un héroe herido) de un sitio a otro.

- **Objetivo:** **Llegar a una región** con ese tipo de unidad.
- **Derrota:** **Perder un tipo**, el mismo.
- **Triggers:** ataques a lo largo del camino, cada uno con su región (Cuando **Al entrar en una región** → **Crear unidades** + **Mandar unidades** contra la región por donde pasa).
- **Truco:** que lo que se escolta sea un tipo del que solo tengas uno y no puedas entrenar (un héroe, o una tropa de otra raza), para que no valga con llevar cualquiera.

### Rescate

Liberar a prisioneros que se unen al jugador.

- **Mapa:** una región "Prisión" (con una empalizada o unas casas alrededor, de decoración) y guardias enemigos cerca.
- **Trigger "Liberados"**: Cuando **Al entrar en una región** (tú, en Prisión) → Haz: **Crear unidades** (tuyas, en Prisión: los prisioneros), **Diálogo** (dan las gracias), **Enseñar un objetivo** (uno escondido: "Ahora, destruye la fortaleza").
- Los prisioneros aparecen al llegar, y no antes: puestos desde el principio, los guardias los atacarían (no hay jugadores neutrales).
- **Para variarla:** tres prisiones en distintos sitios (un trigger y un objetivo secundario por cada una), o prisioneros de una tropa que aún no puedes entrenar.
- **Con una puerta:** encierra la prisión con murallas y una puerta del enemigo, y que el trigger sea Cuando **Al llegar a un tiempo**, cada 1 segundo, Si: **Cuántas unidades hay** (puerta, en Prisión) = 0. Con **Cambiar de bando** (con edificios) las casas de dentro pasan a ser tuyas.

### Sabotaje

Romper unas cuantas cosas del enemigo repartidas por el mapa (así van los tótems de RolCa, la misión 10).

- **Mapa:** lo que hay que romper son edificios del enemigo, cada uno con su región alrededor y unos guardias. El **tótem del culto** y el **teletransportador** sevix (Catálogo → Edificios) están hechos para esto: tienen vida y se rompen, pero no se construyen, y las flechas casi no les hacen nada (hay que llegar hasta ellos).
- **Objetivo:** **Destruir un tipo** (el tótem del culto del enemigo): se cumple cuando no le queda ninguno.
- **Triggers:** uno por tótem, Cuando **Al llegar a un tiempo**, cada 1 segundo, con **Solo una vez**, Si: **Cuántas unidades hay** (tótem, en su región) = 0 → un **Diálogo** («Quedan dos»).
- **Para variarla:** que al romperlos todos un héroe enemigo vuelva en sí y se una a ti (**Cambiar de bando** de ese tipo, del enemigo a ti), o que cada tótem que cae despierte a sus guardias (**Mandar unidades** atacando).

### Traición

Un aliado que, a mitad de misión, se pasa al enemigo.

- **Jugadores:** un aliado en tu bando (IA normal) y el enemigo en el suyo, con su base y tropas.
- **Trigger "La traición"**: Cuando **Al llegar a un tiempo** (minuto 12) o **Al acabar un edificio** (cuando construyas algo concreto) → Haz: **Cinemática** o **Diálogo** (el aliado se descubre), **Cambiar de bando** (del aliado al enemigo, con sus edificios), **Enseñar un objetivo** (escondido: "Destruye el centro urbano del traidor").
- Lo contrario también vale: un enemigo que se une a ti (Cambiar de bando del enemigo a ti).

### Contrarreloj

Hacer algo antes de que se acabe el tiempo.

- **Derrota:** **Límite de tiempo** (por ejemplo, 20 minutos).
- **Objetivo:** **Destruir un tipo** (el templo enemigo antes de que acabe el ritual) o **Llegar a una región**.
- **Triggers de aviso:** Cuando **Al llegar a un tiempo** (minuto 15) → **Mensaje** ("¡Quedan 5 minutos!"); y otro al 19 con un **Diálogo** de urgencia.
- **Para variarla:** que lo que hay que alcanzar se mueva. El **carro del tótem** (Catálogo → Unidades, de los Querberos) es un convoy que no ataca y se rompe como un edificio: con **Mandar unidades** (sin atacar) de región en región por un camino, con paradas, y el objetivo **Destruir un tipo** (el carro), hay que alcanzarlo antes de que llegue (así va el río de Ledal, la misión 13).
- **Con varias cosas que romper:** tres **teletransportadores** (Catálogo → Edificios, de los Sevix), cada uno con su región y su guardia, y el objetivo **Destruir un tipo**. Para que importe el orden: un trigger por cada uno, Cuando **Al llegar a un tiempo** (cada minuto y medio), Si: **Cuántas unidades hay** (el teletransportador, en su región) ≥ 1 → **Poner unidades** delante y **Mandar unidades** al campamento; y otro que, al caer uno, sume 1 a una variable (`rotas`), con triggers Cuando **Una variable llega a un valor** que pongan más guardia en los que quedan (así van los teletransportadores, la misión 18).

### Huida

Escapar con lo que se pueda mientras el enemigo persigue.

- **Jugadores:** tú sin base, con tropas y el héroe; el enemigo con un ejército grande detrás.
- **Objetivo:** **Llegar a una región** ("El paso de la montaña") con el héroe.
- **Derrota:** **Perder un tipo**, el héroe.
- **Trigger "Persecución"** (sin Solo una vez): Cuando **Al llegar a un tiempo**, cada 60 segundos → **Crear unidades** enemigas en una región detrás de ti y **Mandar unidades** atacando hacia donde vas.
- **Para variarla:** que caiga el camino de vuelta. Pinta un **Puente** (tecla 0) sobre el río, con una región encima; en el giro, **Cambiar el terreno** (Puente → Agua profunda) en esa región: quien esté encima cae, y ya no hay vuelta atrás. Con **Poner un edificio** aparece lo que lo ha roto (las **puertas malditas**).

### Economía y construcción

Para el principio de la campaña (enseñar a jugar) o para misiones tranquilas entre dos grandes.

- **Objetivos:** **Reunir un recurso** (500 de oro), **Construir** (un cuartel, tres casas), y uno secundario.
- **Triggers:** un **Diálogo** al acabar cada edificio importante (Cuando **Al acabar un edificio**) que explique para qué sirve.
- **Para variarla:** con un ataque pequeño a mitad (Cuando **Al llegar a un tiempo** → Crear y Mandar unidades) para que no sea solo recoger.
- **Reunir para hacer algo de la historia** (así va el gran lanzallamas del M06): un objetivo **Construir** el edificio que sale (el gran lanzallamas), con el texto de lo que hay que reunir («Ten a la vez 600 de oro y 400 de madera…»), y un trigger Cuando **Al llegar a un tiempo**, cada 1 segundo, Si: **Recursos** de oro ≥ 600 **y** de madera ≥ 400. Haz: **Dar o quitar recursos** con −600 y −400 (lo paga), **Poner un edificio** y **Enseñar un objetivo** (el siguiente, escondido hasta ahora: así no se gana antes de tiempo). Mejor que dos objetivos **Reunir un recurso**: esos se apuntan cada uno por su lado y se quedan cumplidos aunque luego se gaste, y saldrían marcados sin que pase nada.
- **Varias cinemáticas seguidas** (el montaje del lanzallamas y luego el bosque que arde): una variable `fase` y un trigger por paso, Cuando **Al cumplirse una variable** `fase` = 1, = 2… Cada uno pone la `fase` siguiente y su cinemática. Ponlos en la lista **antes** del que los empieza: así cada uno salta en el tick siguiente al anterior, que es cuando acaba su cinemática (la partida está parada mientras se ve). Lo que tiene que verse arder (**Quemar el bosque**) va en el mismo trigger que la cinemática que lo enseña: durante una cinemática se ve todo el mapa.

**Tutorial por pasos** (así va «Lecciones en la granja», la P1): cada objetivo aparece al cumplir el anterior, con un **Diálogo** que explica el paso. Todos los objetivos menos el primero van **escondidos**, y una variable `paso` dice por dónde va.

- Por cada paso, un trigger Cuando **Al llegar a un tiempo**, cada 1 segundo (repetir), con **Solo una vez**. Si: `paso` = el de ahora **y la misma condición que cumple el objetivo de ahora** (por ejemplo, **Cuántas unidades hay** de soldado ≥ 5 si el objetivo es tener 5 soldados). Haz: `paso` + 1, **Enseñar un objetivo** (el siguiente) y su **Diálogo**.
- Si un paso tiene dos objetivos (madera y comida), cada uno se apunta en su variable con un trigger igual (cada 1 s, si se cumple → variable = 1), y el del paso siguiente mira las dos.
- Por qué así: los objetivos se miran una vez por segundo y se gana en cuanto están cumplidos todos los que se ven. Si el siguiente se enseñara con otro evento (al acabar un edificio) o un poco después, habría un momento con todo lo visible hecho y se ganaría antes de tiempo.
- Para el paso de entrenar, el objetivo **Tener tropas** (tantas unidades de un tipo).

### Con agua

Islas, ríos o una costa: barcos para transportar, pescar y atacar.

- **Mapa:** agua navegable entre las bases ([`docs/EDITOR.md`](EDITOR.md), "Pinceles").
- **Objetivos:** **Destruir un tipo** (los muelles enemigos) o llegar a una isla.
- **Para variarla:** oleadas que llegan por mar, o la base enemiga solo alcanzable en barco.

### Controlar zonas

Tomar varios sitios y aguantarlos todos a la vez un rato mientras el enemigo intenta recuperarlos (así van los miradores del volcán, el M07).

- **Regiones:** una por sitio ("Mirador 1", "Mirador 2", "Mirador 3").
- **Variable:** `reloj`, que empieza en 0.
- **Objetivo:** **Que una variable llegue a un valor**: `reloj` mayor o igual que 180 (los segundos), con el texto de lo que hay que hacer ("Aguanta los tres miradores a la vez durante 3 minutos").
- **Trigger "Cuenta"** (sin Solo una vez): Cuando **Al llegar a un tiempo**, cada 1 segundo, Si: en cada región, **Cuántas unidades hay** tuyas mayor o igual que 1 y del enemigo igual a 0. Haz: **Cambiar una variable**, `reloj`, Sumar 1. Con un enemigo dentro, el reloj se para.
- **Triggers "Se pierde"**, uno por región (sin Solo una vez, cada 1 segundo), Si: tus unidades en ella igual a 0 **y** `reloj` mayor o igual que 1. Haz: **Mensaje** ("Se ha perdido el mirador 1: el tiempo vuelve a empezar") y **Cambiar una variable**, `reloj`, Poner a 0. Lo de `reloj` ≥ 1 es para que el aviso salga una vez y no cada segundo. Si quieres que también vuelva a 0 con un enemigo dentro, otro trigger igual con el enemigo 1 o más (las condiciones de un trigger van todas a la vez, y; cada «o» es un trigger aparte).
- **Avisos:** Cuando **Al cumplirse una variable** (sin Solo una vez), `reloj` igual a 1 → **Mensaje** ("¡Los tres son nuestros!"); otros a 60 y a 120. Sin Solo una vez, vuelven a salir si el reloj empieza de nuevo.
- **Para variarla:** que el enemigo mande tropas a retomarlos (Cuando **Al llegar a un tiempo**, cada 90 segundos → **Crear unidades** y **Mandar unidades** atacando hacia una región). Con la condición **Cuántas unidades hay** suyas en la región menor que 4, solo suben si arriba hay pocas: si nadie les planta cara, no se amontonan cientos. Y contraataques cuando el reloj va por la mitad (Cuando **Al cumplirse una variable**, `reloj` igual a 100).

### Misiones con varios objetivos a la vez

Las misiones grandes del final de cada acto quedan mejor con dos o tres objetivos: uno principal, uno secundario y uno escondido que aparece con el giro. Por ejemplo: "Destruye las torres del brujo" (principal), "Salva la aldea del río" (secundario) y, al llegar a su isla, "Mata al brujo" (escondido, con una cinemática y un **Diálogo** al enseñarlo).

No hay un evento "al destruir un edificio". Para que algo pase al caer un edificio: Cuando **Al llegar a un tiempo**, cada 5 segundos, Si: **Cuántas unidades hay** (de su dueño, de ese tipo) menor que las que había → Haz lo que sea. Con **Solo una vez** marcado, salta la primera vez que se cumple.

## 6. Cómo trabajar en equipo

- **Tú escribes la historia y las fichas;** los mapas se pueden repartir (los de la campaña de Durotan, con quién hace cada uno, en [`MAPAS.md`](MAPAS.md)). En **Equipo → Niveles → Encargar un nivel**, la ficha va en las notas y se parte de una **misión nueva** (ya trae lo básico) o de un mapa tuyo empezado.
- **Las voces, por personaje:** cuando la misión ya funciona, **Equipo → Voces** con la misión elegida; a cada actor, sus líneas.
- **Probarla todos:** **Equipo → Campaña en desarrollo → Publicar**. Quien tiene "ver la campaña" la juega y te cuenta qué le ha parecido.
- **Antes de dar por buena una misión**, con **"▶ Probar"**:
  1. Se puede ganar y se puede perder (prueba las dos).
  2. Las cinemáticas de entrada y final salen, y la del giro solo una vez.
  3. Los objetivos escondidos aparecen cuando toca.
  4. Dura más o menos lo que dice la ficha.
  5. El aviso de abajo del editor no dice ningún problema.

## 7. Lo que falta

- No hay (de momento) caminos que se bifurquen en la campaña ni objetos que recoger y llevar (reliquias).
