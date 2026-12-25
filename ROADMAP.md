# ROADMAP

Estado: [ ] pendiente, [~] en curso, [x] hecho. Una PR por casilla. Actualiza este archivo en cada PR.

## Niveles de entrega
- Nivel A, núcleo jugable: fases 0 a 4. Al cerrarlo hay una partida completa contra la IA.
- Nivel B, contenido y herramientas: fases 5 a 8.
- Nivel C, extras y cierre: fases 9 y 10.
Siempre debe haber algo jugable desplegado.

## Reglas transversales
- Táctil desde el principio: cada pieza de interfaz se entrega funcionando con ratón y con dedo, con su test en WebKit con perfil iPad.
- Todo contenido por datos (JSON + zod), con nombres provisionales donde el autor aún no los haya dado.

## Fase 0: Repo, herramientas y despliegue
- [x] Vite + TS estricto + PixiJS
- [x] ESLint, Prettier, Vitest, Playwright (Chromium + WebKit iPad)
- [x] Regla automática: sim no importa render/DOM
- [x] PWA + pantalla "Toca para empezar"
- [x] CI (lint, typecheck, test, build) + despliegue a Firebase Hosting (Spark)
- [x] Frenos de coste: solo Hosting en firebase.json y presupuesto de tamaño del build en CI
- [x] CI que gasta menos minutos: los e2e solo si la PR toca el juego, y el despliegue sin repetir comprobaciones ni para cambios de documentación
- [x] Verificación de autoría de commits (sin Claude)

## Fase 0.5: Prueba de concepto de arte
- [x] Pipeline Blender headless a 8 direcciones
- [x] Postproceso: baja resolución, paleta, contorno, color de equipo, atlas
- [x] 1 unidad animada + 1 edificio en el motor
- [x] Decisión de estilo (resolución/paleta) registrada en DECISIONS.md: la resolución de B (casilla de 96 px) con el contorno negro de A; modelos low poly, como Age of Mythology (los cinco primeros edificios fueron de cajas hasta la fase 15)

## Fase 1: Núcleo
- [x] Simulación determinista (tick fijo, RNG con semilla)
- [x] Mapa isométrico 2:1 con alturas (relieve) y agua, proyección y ordenación de profundidad
- [x] Formato de mapa versionado (JSON + zod) desde el principio
- [x] Estado de simulación serializable (base de guardar/cargar partida)
- [x] Cámara (ratón y táctil)
- [x] Niebla de guerra (oculto/explorado/visible)
- [x] Capa de entrada abstracta
- [x] Test de estrés 300 unidades + presupuesto de rendimiento

## Fase 2: Órdenes, pathfinding e interfaz
- [x] Selección (clic, caja, táctil), grupos
- [x] Órdenes mover/atacar-mover/parar (atacar-mover llegó con el combate de la Fase 4)
- [x] Pathfinding para muchas unidades (tierra y agua) + evitación
- [x] Formaciones simples
- [x] HUD: barra de recursos, panel de selección y botonera de órdenes
- [x] Minimapa
- [x] Grupos de control y botones rápidos (táctil y teclado) según docs/CONTROLS.md

## Fase 2.5: Kit de arte para colaboradores
- [x] Carpeta `art/` con una carpeta por asset: modelo, skin, hojas de sprites y ficha `asset.json`
- [x] Modelos y skins con Blockbench (gratis, estilo Minecraft): importar glTF con su textura y animaciones y renderizar las 8 direcciones automáticamente
- [x] Modelos low poly editables en Blockbench: piezas, huesos, animaciones y una textura de un color por material (`tools/art/export_lowpoly.py`), con el guion paso a paso para el hermano del autor en `docs/ARTISTAS.md`
- [x] Retoque directo de sprites en PNG (Piskel, LibreSprite o Aseprite), con prioridad sobre el render; color de equipo pintado en magenta
- [x] Empaquetado automático de los atlas al publicar (retocar en 2D no exige instalar Python)
- [x] Guía para artistas paso a paso (docs/ARTISTAS.md) con plantillas de ejemplo
- [x] Comprobación automática de tamaño, cuadrícula y paleta, con avisos claros
- [x] Plantillas con skin también para el arte de la Fase 3 (árbol, mina, bayas, ciervo, cabra y edificios), con guía de dónde va cada parte

## Fase 3: Economía y edificios
- [x] Oro, madera, comida (estilo Age of Mythology), población
- [x] Recolección y almacenes (comida al estilo Age of Mythology: bayas, caza y ganado que engorda; se deja en el centro urbano o en edificios especializados). Las granjas infinitas llegaron con la construcción; la pesca llega con los muelles
- [x] Construcción y producción con cola (con punto de reunión y granjas infinitas, un aldeano por granja)
- [x] Árbol tecnológico por datos (el sistema, con cinco tecnologías de economía provisionales; el árbol de verdad, con el autor)
- [x] Avance de edades por datos: Pasado Profundo, Nueva Era, Etapa Serrana y Futuro Arcano (en el centro urbano, como una investigación; costes provisionales)
- [x] Muelles y pesca con barcos (muelle en la orilla, barco pesquero y bancos de peces, en low poly; las unidades navales de combate llegan en la Fase 4)
- [x] Guardar y cargar partida en IndexedDB (menú de la partida con pausa, "Continuar partida" en la portada)

## Fase 4: Combate, IA y razas 1 y 2
- [x] Combate, armaduras, contadores (vida, ataque, tipos de daño, armaduras, bonus contra clases, atacar, atacar-mover, ataque automático, barras de vida y flechas; lancero, arquero y jinete, que se contrarrestan, en el cuartel; valores provisionales)
- [x] Diseño de razas, héroes y tropas aprobado (docs/RACES_DESIGN.md): característica especial de cada raza (y otra desde la Etapa Serrana), cinco tropas por raza con sus nombres, 4 héroes por raza entrenados en el centro urbano, personajes del respeto, mascotas, decoraciones y murallas
- [x] Voces en cualquier formato en el editor, que suenen en el iPad (Subir acepta MP3, WAV, WebM, OGG o M4A y ● Grabar la guarda en el navegador; las que no son `.m4a` se convierten a WAV; `tools/campaigns/install.ts` las pasa a AAC)
- [x] Raza por jugador (formato de mapa v6, escaramuza y editor); las tropas de ahora pasan a ser de los Sergones, con el Pistolero en lugar del arquero. Las de Lohloboh, Querberos y Sevix ya se entrenan, con los números de la tropa de los Sergones del mismo papel (desde la Fase 12, cada raza con los suyos)
- [x] Mecánicas pasivas: golpe especial cada N golpes (empujar, aturdir), ralentizar, robo de vida, daño en área y regeneración (por datos en el ataque y en la unidad; las usarán los héroes)
- [x] Habilidades activas con botón, recarga, objetivo y estados (sobre sí mismo, alrededor, un aliado, un enemigo, un punto o junto a un edificio enemigo; curar, pasar vida, daño y estados: aturdido, lento, con prisa, con furia, sin armadura, huyendo y escondido)
- [x] Héroes con habilidades (únicos, en el centro urbano, en su página de la botonera): los 16 de las cuatro razas, con sus pasivas y habilidades, y Milo siguiendo a Durotan. Números provisionales y, hasta su arte, el dibujo de otra tropa en grande (Milo, el de la cabra). La IA los entrena (uno por cada edad a la que avanza: hasta 1 en normal y 2 en difícil) y usa sus habilidades
- [x] Características de raza (la segunda, desde la Etapa Serrana): Oficio y Constructores (Sergones), Manada y Regeneración (Lohloboh), Cosecha de almas y Sacrificio (Querberos), Escudos y Teletransporte (Sevix), por datos en `src/data/races.json`. El menú de escaramuza dice lo que tiene cada raza. Lo de las murallas de Constructores llega con las murallas; el Sacrificio, sin templo hasta que lo haya
- [x] Unidades navales (la galera, en el muelle: dispara a los barcos y a la orilla; las de cada raza, con las razas)
- [x] IA básica con dificultades (fácil, normal y difícil: economía, casas, granjas, cuartel, edades, ejército, ataques y defensa; la dificultad se elige en el menú de escaramuza o con `?ia=`)
- [x] Bandos: hasta ocho, con aliados que no se atacan, ven lo mismo, pasan por sus puertas y ganan juntos (mapa v7, partida v21)
- [x] Razas 1 y 2 completas por datos: Sergones (humanos) y Lohloboh (hombres lobo), con sus héroes, su arte y la IA jugando con cualquier raza (sus tropas, sus héroes, sus habilidades y el Sacrificio). El aldeano es el mismo para todas; los edificios propios de cada raza llegaron en la fase 15
  - [x] Arte de las tropas: las cinco de los Lohloboh y el Pistolero (modelos por código, editables en Blockbench)
  - [x] Arte de los héroes: los cuatro de cada raza, a su tamaño, y Milo
- [ ] Murallas (edificio de verdad y decoración), mascotas y decoraciones en el editor, y el trigger "cambiar de bando" (hechas las mascotas: las cinco que pasean, en el editor; faltan las decoraciones) (hecho el trigger: las unidades, y si se quiere los edificios, de un jugador pasan a otro, por tipo y región; y las murallas como edificio: se ponen tramo a tramo con dos clics o toques, los aldeanos las hacen una detrás de otra, y la puerta deja pasar a las tropas de su dueño; con su modelo, la puerta con torrecillas del color del jugador)
- [x] Efectos de sonido y música básicos, con volumen (sintetizados con Web Audio desde `src/data/sounds.json` y `src/data/music.json`, sin archivos; volumen general, de efectos y de música en el menú)
- [x] Menú de escaramuza contra la IA, con victoria y derrota (Valle, Prueba o un mapa aleatorio del generador con tamaño y semilla; rival fácil, normal, difícil o nadie; se gana por conquista)
- [x] Simulaciones IA vs IA de equilibrio (`npm run balance`, informe en `docs/balance/informe.md` y conclusiones en `docs/BALANCE.md`; arreglados tres sesgos que daban ventaja a un lado del mapa y la difícil pasa a 3 cuarteles; y entre las cuatro razas, con las características ajustadas para que ninguna domine)

## Fase 5: Datos y editor de niveles (escritorio)
- [x] Formato de misión versionado + esquema + migraciones (amplía el formato de mapa de la Fase 1: versión 2 con autor, IA por jugador, regiones, objetivos y condiciones de derrota; misión de ejemplo)
- [x] Editor: terreno y alturas, agua, objetos, regiones, jugadores, objetivos
  - [x] Terreno, agua y alturas: botón "Editor de niveles" en la portada (escritorio), mapa nuevo, pinceles y problemas del mapa
  - [x] Objetos: unidades, edificios y recursos (poner, mover y borrar, con dueño; no deja ponerlos donde el juego no los aceptaría)
  - [x] Regiones, jugadores y objetivos (panel "Jugadores y misión": datos del mapa, jugadores con color, IA y recursos, regiones dibujadas en el mapa, objetivos con su texto automático y condiciones de derrota)
- [x] Deshacer/rehacer, guardar/cargar, exportar/importar JSON (Ctrl+Z / Ctrl+Y; mapas guardados en el navegador y abrir una copia de los del juego; avisa antes de perder cambios)
- [x] Mapas más grandes: el editor hace mapas de hasta 256 x 256 casillas y cambia el tamaño de uno ya empezado, añadiendo o quitando casillas por los lados que se elijan (lo de antes se queda en su sitio); en la escaramuza, mapa aleatorio enorme (192)
- [x] Bandos y jugadores en el editor: agrupados por bando, quién lleva a cada uno (la IA y su dificultad), con qué empieza agrupado por tipo y "Cuántas" para poner varias tropas de una vez
- [x] Probar misión desde el editor (botón "▶ Probar": una partida en el mapa tal como está, con su IA, y "Volver al editor" desde la pausa o el final, con los cambios sin guardar)
- [x] Avisar al autor en cuanto se pueda empezar a crear con el editor (escribirá la historia con los guiños familiares). Avisado el 2026-10-21, con guardar, abrir y probar ya hechos

## Fase 6: Triggers, diálogos y cinemáticas
- [x] Triggers (eventos, condiciones, acciones) + editor visual
  - [x] Motor de triggers en la simulación: formato de mapa v3 con variables y triggers (eventos de inicio, tiempo, entrar en región, morir, edificio acabado, recurso y variable; condiciones; acciones de crear unidades, dar órdenes, enseñar objetivo, mensaje, variables, activar triggers y victoria o derrota), deterministas y guardados con la partida
  - [x] Editor visual de triggers (apartados Variables y Triggers del panel "Jugadores y misión": Cuando, Si y Haz con sus datos, orden, el trigger en palabras y objetivos escondidos)
- [x] Diálogos con retrato, texto y audio
  - [x] En la partida: formato de mapa v4 con personajes (y los del juego en `src/data/characters.json`) y diálogos, acción de trigger "diálogo", caja con retrato, nombre y texto que no para la partida, y voz en `public/voces/<nombre>.m4a` si está grabada (si no, subtítulo)
  - [x] En el editor: personajes, diálogos y su acción de trigger; ayuda para grabar y comprimir las voces (nombres sugeridos, guion, grabar desde el editor y `tools/voices/compress.ts`)
- [x] Exportar/importar misión en paquete con sus audios (ZIP con `mapa.json`, `voces/` y `retratos/`; las voces y retratos importados o subidos en el editor se guardan en el navegador y los usa la partida)
- [x] Cinemáticas con línea de tiempo en el editor
  - [x] En la partida: formato de mapa v5 con cinemáticas (actores y eventos en el tiempo: cámara, enseñar y esconder, andar, animar, línea de diálogo con voz, fundidos, sonido y música), reproducidas con la partida parada y el mismo motor de dibujo; un toque las salta
  - [x] En el editor: apartado Cinemáticas con sus actores y línea de tiempo con pistas (cámara, personajes, diálogo, pantalla y sonido), bloques que se arrastran, puntos elegidos en el mapa y "Ver en la partida"
- [x] Guía paso a paso para hacer cinemáticas, con un ejemplo completo (`docs/CINEMATICAS.md`)
- [x] Lanzar cinemáticas al inicio/fin de nivel y por hitos (acción de trigger "cinemática" con cualquier evento, y evento "al acabar la partida"; la pantalla del final espera a que termine)
- [x] Cinemáticas con las tropas del mapa: **"Con lo que se ve"** (la cámara del editor y las tropas en pantalla como actores, también en la barra del editor de campaña), actores que hacen de una tropa del mapa (la de verdad se esconde mientras dura), **"Lanzarla al empezar"** de un clic y voces en sus líneas (grabar, subir y escuchar en la línea de tiempo; en el guion, los nombres sugeridos y la herramienta de voces)

## Fase 7: Pulido táctil y PWA
- [x] Pulido táctil: zonas seguras, doble toque, mantener pulsado (enseña la ayuda de los botones, también de los que no se pueden usar), botones grandes (un e2e mide todo lo que se toca en el perfil de iPad), el HUD también en vertical y sin zoom de la página al pellizcar
- [x] Ajuste: esquema táctil alternativo (un dedo mueve la cámara; la caja, mantener pulsado y arrastrar), en el menú de la partida y recordado en el navegador
- [x] PWA offline, caché versionada, exportar/importar partidas (archivo `.json` con versión; en el iPad, con el menú de compartir)
- [x] Interfaz medieval al estilo de Warcraft 3: paneles de madera con marco de oro y gemas, botones de metal, letras Cinzel en títulos y botones, y portada con un paisaje de la sierra al atardecer. Mismos tamaños y sitios que antes (los e2e táctiles siguen pasando)
- [x] docs/IPAD_CHECKLIST.md: la lista paso a paso de lo que hay que probar en el iPad (instalación y sin conexión, audio, los dos esquemas de gestos, botones y ayuda, zonas seguras y rotación, rendimiento y memoria, guardar, exportar e importar, misión y cinemáticas, actualizaciones)

## Fase 8: Razas 3 y 4 y campaña
- [x] Razas 3 y 4 por datos y arte: Querberos (cultistas del infierno) y Sevix (extraterrestres)
  - [x] Arte de las tropas: las cinco de los Querberos y las cinco de los Sevix
  - [x] Arte de los héroes: los cuatro de cada raza, a su tamaño
- [ ] Equilibrio de las 4 razas
- [x] Editor de campaña: el editor preparado para las misiones de una campaña (elegir la campaña al abrir, misión N de M con anterior y siguiente, misiones nuevas con enemigo de la IA, bases, recursos y objetivo) y zonas prefabricadas de un clic (bases, campamento, bosques, oro, bayas, animales y peces)
- [x] Crear campañas más claro: el diálogo de campañas va por pasos numerados, con una guía de cómo se hace, cada misión con lo que tiene (tamaño, objetivos y su texto) y botones para añadir la abierta, hacer una nueva en blanco o añadir una guardada, y para abrir cualquiera en el editor
- [x] Estructura de campaña + campaña de ejemplo (3 misiones): en el juego (formato, menú, progreso, "Siguiente misión" y la campaña de ejemplo), en el editor (Archivo → Campañas…: ordenar misiones, jugarla, exportar e importar el paquete) y `tools/campaigns/install.ts` para meter en el juego una exportada

## Fase 9: Aldea y respeto
- [x] Diseño aprobado (docs/VILLAGE_DESIGN.md): aprobado con las respuestas del autor (jornadas, respeto que no se gasta y desbloquea personajes, tiendas de guerra de dos niveles, construir al momento, una aldea para todo con la sesión iniciada); queda concretar las cuentas y si la aldea va en la nube
- [x] Mejoras de equipo que se ven: las tecnologías de equipo (bronce, plata, oro; diamante para la aldea) mejoran ataque y armadura y tiñen el metal de soldado, lancero y jinete del color del material. Las tres del cuartel son provisionales hasta el árbol de cada raza
- [x] Modo aldea, mercado de abastecimiento, respeto persistente (decidido el 2026-11-04: en la nube con Firestore y solo con la sesión de Google iniciada). Hecho en cinco PR; falta que el autor active Firestore (README) y el arte de los cuatro personajes
  - [x] Formato: "Aldea al ganarla" en las misiones de la campaña, estado de la aldea versionado y `src/data/village.json`, con la lógica pura y sus tests (jornadas, construir, mejorar, mover, respeto, umbrales y elegir personaje), y un test de que una aldea normal llega al último personaje al acabar el juego
  - [x] Pantalla de la aldea: dibujarla, construir, mejorar, mover, recoger, elegir personajes y seguir con la campaña; botón "Aldea" en la portada con la sesión iniciada y "Ir a la aldea" al ganar una misión con "Aldea al ganarla" (de momento se guarda en el aparato, una por cuenta)
  - [x] Tiendas de guerra y personajes del respeto (Polifemo, Cerbero, AceiteQuePalma y MiloBético) que sustituyen a su tropa al entrenar, en las misiones de campaña. Su arte, pendiente: de momento, el dibujo de otra tropa (`docs/ARTISTAS.md`)
  - [x] Guardado de la aldea en la nube (Firestore) con la sesión iniciada, también sin conexión: un documento por cuenta con reglas que solo dejan leer y escribir la suya, y una copia en el aparato. Falta que el autor cree la base de datos y publique las reglas (README, "La aldea en la nube")
  - [x] Editor de campañas: "Aldea al ganarla" en cada misión (se guarda, se juega y va en el paquete), con e2e y la lista del iPad

## Fase 12: Gran mejora de jugabilidad y gráficos (antes de la 1.0)
Pedido del autor el 2026-11-04: "una mejora mayor en los gráficos y también en la jugabilidad", sin romper lo hecho; una PR por casilla.

- [x] Tabla de contadores: más marcada (lancero > caballería > a distancia > infantería > lancero), "Fuerte contra" y "Débil contra" en el panel y en la ayuda de entrenar, la tabla en el manual, un test que comprueba en duelos que se cumple y la IA normal y difícil entrenando lo que gana a lo que ve
- [x] Razas con números propios: cada raza con su carácter en las tropas (Lohloboh, rápidos; Querberos, más daño; Sevix, más alcance; Sergones, el Pistolero algo más fuerte), equilibrado con las simulaciones IA contra IA, ya con formaciones
- [x] Veteranía: las tropas que matan suben de rango (3, 7 y 12 bajas; hasta 3 galones) y cada rango da un 10 % más de vida y de ataque; los galones dorados se ven junto a la barra de vida y el panel dice las bajas
- [x] Formaciones: al mover un grupo, en filas (cuerpo a cuerpo delante, a distancia detrás y los que no pelean al final) y a la velocidad del más lento; sola, cada una va a la suya
- [x] Efectos de combate: chispas y salpicaduras al golpear, humo (desde un tercio de daño) y fuego (desde dos tercios) en los edificios dañados, astillas al golpearlos, polvo en las obras en marcha y escombros al caer; como mucho 500 partículas a la vez
- [x] Ambiente vivo: sombras de nubes que pasan con el viento, bandadas de pájaros que cruzan el mapa, espuma que va y viene en las orillas y peces que saltan en el agua profunda que se ve; quietos si el sistema pide menos movimiento
- [x] Luz y color: luz de tarde (el terreno algo más cálido en su shader y un tinte cálido en los dibujos), viñeta suave en los bordes (en el shader del terreno: no cuesta una pasada más) y lo elegido con un brillo que va y viene

Pedido del autor el 2026-11-05:

- [x] Catálogo de objetos en el editor: pestañas (tropas, héroes, animales, edificios y recursos), filtro por raza, búsqueda y tarjetas con su dibujo, con la ficha de lo elegido (qué recursos acepta un edificio y qué entrena, qué hace cada tropa, sus números y contra qué es fuerte y débil)
- [x] Leyendas en el juego: al elegir algo, el panel dice qué es y qué hace (y un edificio, qué recursos se dejan y qué entrena), y **Guía** en el menú de pausa con todos los edificios, tropas, héroes, recursos y animales de tu raza con su ficha
- [x] Asentamientos abandonados: el centro urbano solo se construye encima de uno (desde la Nueva Era, 300 de madera y 200 de oro), repartidos en los mapas y en el editor, y la IA normal y difícil también se expande

Pedido del autor el 2026-11-06:

- [x] Ajustar a los Querberos, que se quedaban en el 39 % de victorias entre razas: Cosecha de almas pasa a 4 de oro a 7 casillas (antes, 3 a 5)

Pedido del autor el 2026-11-08: trabajo en equipo para la campaña (`docs/TEAM_DESIGN.md`), todo en el plan gratuito de Firebase:

- [x] Equipo (1/4): panel de administrador en **Equipo**: invitar por correo de Google, nombre y permisos (voces, niveles y ver la campaña), cambiarlos y quitar; cada colaborador ve con qué ayuda. Reglas de Firestore para todo el equipo, probadas con el emulador (`npm run test:reglas`)
- [x] Equipo (2/4): voces: el autor pide las líneas de diálogos y cinemáticas de una misión por personaje, el colaborador las graba o sube, el autor las escucha y las acepta (entran en la misión) o pide repetir
- [x] Equipo (3/4): niveles: el autor encarga una misión (nueva o de un mapa suyo) con notas, el colaborador la abre en su editor, la hace, la guarda en la nube y la envía con un mensaje; el autor la prueba en su editor y la acepta (queda en su editor) o pide cambios
- [x] Equipo (4/4): campaña en desarrollo: el autor publica una campaña de su editor (con sus voces, también las aceptadas del equipo) y quien puede verla la juega desde **Equipo**, desde la misión que quiera, y vuelve a **Equipo** al salir
- [x] El jugador 1 (arriba a la izquierda en Valle) ganaba el 63 % de las partidas decididas entre razas: la IA no usaba el azar y cada semilla daba casi la misma partida, decidida por un detalle de orden. Ahora cada IA piensa en una fase que sale de la semilla: 55 % (dentro del ruido) y cada semilla es una partida distinta (`docs/BALANCE.md`)
- [x] Ventaja de un lado en Valle: en las partidas de IA contra IA entre razas, el de arriba a la izquierda ganaba 98-39 (con cuatro giros del mapa) porque las unidades salían siempre por la misma esquina del edificio, hacia el centro del mapa en un lado y hacia el borde en el otro. La IA las saca ahora hacia el centro en los dos: 70-72 (`docs/BALANCE.md`, «La ventaja de un lado en Valle»)

Pedido del autor el 2026-11-13: orientar la campaña como las de los RTS clásicos (actos, misiones variadas, cinemáticas):

- [x] Guía de diseño de campaña (`docs/GUIA_CAMPANA.md`): la historia en actos, el ritmo, la ficha de cada misión, cuántas cinemáticas y cuándo, y una receta por tipo de misión (construir y conquistar, defensa por oleadas, solo héroes, escolta, rescate, traición, contrarreloj, huida, economía, con agua) con lo que hay que pulsar en el editor
- [x] Empezar una misión en una edad más avanzada: en el editor, **Bandos y jugadores → Empieza en**, con las edades de antes ya pasadas (formato de mapa v9, `age` en cada jugador)
- [x] Plantillas de misión en el editor (**Jugadores y misión → Plantilla de misión**): defensa por oleadas, escolta, rescate, traición, contrarreloj y huida, con sus regiones (según dónde estén las bases), objetivos, derrota y triggers ya puestos

Pedido del autor el 2026-12-06: la campaña de Durotan (el guion está en un documento aparte). Antes de montar las misiones, el autor da el visto bueno:

- [x] Assets de Surtur: terrenos de ceniza (se anda y se construye), lava (no se cruza; brilla y late) y agua hirviendo (no se cruza ni se navega: deshace los barcos), y el árbol seco (madera), en el editor y en la partida
- [x] Lista de mapas de la campaña en `docs/MAPAS.md`: cómo es cada uno, quién lo hace, si está hecho y lo que le falte
- [x] Piezas del M03: el terreno **Puente** (tablas y barandilla; se cruza a pie), el trigger **Cambiar el terreno** (el puente cae y quien está encima, también), las **puertas malditas** (edificio low poly de los Querberos, que no se construye ni se ataca) y el trigger **Poner un edificio**
- [x] Borrador del M02 «La aldea tomada» con su misión (P2), para ver cómo queda una misión de la campaña: se juega en la escaramuza y se abre en el editor

Pedido del autor el 2026-12-10: un panel de administrador para gestionarlo todo, con el audio de las cinemáticas bien hecho (`docs/PANEL_ADMIN.md`):

- [x] Panel (1/5): **Panel de administrador** en la portada (`?admin`), en el ordenador y en el iPad: inicio con lo que falta, niveles (editar, probar, duplicar, renombrar, exportar, importar cualquier paquete, borrar y copiar los del juego), campañas, cinemáticas, audio (las líneas sin voz, grabar y subir, y los archivos del navegador), equipo y copia de seguridad de todo; lo que se abre desde él vuelve a él
- [x] Panel (2/5): estudio de grabación: elegir micrófono, nivel en directo, pausar y seguir, forma de onda, recortar, volumen y normalizar, escuchar antes de guardar; también en el editor y en el equipo
- [x] Panel (3a/5): biblioteca de música en el panel (MP3, M4A o WAV), música de cada misión (la del juego, ninguna o una pista con su volumen), trigger **Cambiar la música** con fundido, y música de la portada; en los paquetes, la copia y la instalación de campañas
- [x] Panel (3b/5): música en las cinemáticas: pista propia con fundido de entrada (la de la misión calla y vuelve donde iba), tramos de volumen y bajar sola con las voces; en el editor, la fila **Música** de la línea de tiempo
- [x] Panel (4/5): línea de tiempo de eventos con audio: formas de onda de las voces (con aviso si se cortan y botón para que duren lo que la voz), curva de volumen de la música con puntos que se arrastran y doble clic para añadir, reproducir con sonido desde el cursor con su subtítulo, y zoom
- [x] Panel (5a/5): evento **Ilustración** en las cinemáticas: imagen a pantalla completa con fundido y movimiento lento (acercar, alejar, desplazarse), fundido entre una y la siguiente, subirla en el editor (JPEG de hasta 1920 × 1080) y llevarla en paquetes, copia e instalación
- [x] Panel (5b/5): paso **Escena** en la campaña: entre misiones, un mapa pone su primera cinemática (de ilustraciones o con el motor del juego) sin jugarlo y sigue la campaña; **+ Escena nueva** y la casilla **Escena** en el editor de campaña, y en el menú de campaña "Escena por ver" y "✓ Vista"

Pedido del autor el 2026-12-11: empezar la campaña de Durotan (el autor da el visto bueno), con todo vinculado a la campaña y el panel para incluir mapas y misiones y reordenarlos. Los mapas M04 y M05 los hizo su hermano (con sus misiones, aquí); el resto, aquí:

- [x] Campañas en el panel: **Nueva campaña**, **Añadir** mapas guardados (también desde Niveles), **↑**/**↓**, **Escena** y **Aldea al ganarla**, quitar, renombrar, **▶ Jugar** desde cualquier paso y volver al panel, el audio de cada paso (voces grabadas, músicas, ilustraciones) con **Grabar sus voces**, y **Copiar a mis campañas** las del juego para cambiarlas
- [x] Prólogo en el juego: la campaña **Durotan** con M01 «Lecciones en la granja» (P1, tutorial por pasos: cada objetivo aparece al cumplir el anterior, con un diálogo que lo explica) y M02 «La aldea tomada» (P2, que deja la escaramuza); nuevo objetivo **Tener tropas**; los mapas los sacan scripts de `tools/campaign-maps/`
- [x] Pieza del M07: objetivo **Que una variable llegue a un valor** (un reloj o un contador de los triggers), en el editor y en el formato de mapa, con la receta «Controlar zonas» en la guía de campaña
- [x] Voces de la campaña mientras crece: cada línea de los mapas de Durotan trae su nombre de voz fijo, y en el panel **Poner al día mi copia** trae lo nuevo del juego a tu copia sin repetir mapas ni perder las voces grabadas
- [x] Las cinemáticas esperan a la voz: si una voz grabada dura más que su línea, en la partida no se corta; la cinemática va más despacio en esa línea (cámara, actores y música a la vez) hasta que acaba la voz
- [x] Un toque sin querer no salta la cinemática: el primer toque enseña la leyenda, con ella a la vista cada toque pasa el texto (o Espacio, Intro o Esc) y mantener pulsado un segundo la salta entera, con una barra que se llena
- [x] La música baja mucho mientras suena una voz: en los diálogos de las misiones y en las cinemáticas, toda la música (la del juego, la pista de la misión y la de la cinemática) se queda al 15 % mientras habla alguien y vuelve poco a poco cuando acaba; también en la vista previa de la línea de tiempo del editor
- [x] Durotan, calvo: su modelo ya no lleva pelo (solo la barba), en todas sus animaciones y direcciones
- [x] «Poner al día mi copia» sabe cuándo ya está al día: la copia recuerda la versión de la campaña del juego de la que salió, y abajo sale **✓ Al día** hasta que el juego la cambia
- [x] Juntar mapas como en una pull request: al poner al día una copia, cada mapa se junta parte por parte (terreno, tropas, edificios, recursos, cada trigger, diálogo, cinemática, región, objetivo…); lo que solo cambió uno se junta solo y, lo que cambiasteis los dos, se elige en una ventana (lo tuyo o lo del juego, con qué cambia y la parte entera). Lo mismo al aceptar una misión del equipo que partió de un mapa tuyo
- [x] Cambiar el texto de las líneas desde **Audio** y el estudio de grabación, sin ir al editor; se mantiene al poner la copia al día y se puede copiar para meterlo en el juego
- [x] Acto 1, M03 «El Puente del Cachorrillo»: aguantar 8 minutos en el puente (oleadas, blodpums, una gran carga y refuerzos de la ciudadela) mientras se evacúan tres aldeas; el giro de las puertas malditas, el puente que cae y la huida de Durotan a la ciudadela; cinemáticas de entrada, giro y final (el señor feudal manda al Carterista al Yacimiento del 4 y a Durotan a Surtur)
- [x] Piezas del M06: trigger **Quemar el bosque** (los árboles de una región desaparecen y en la partida arden unos segundos), trigger **Dar o quitar recursos** y el edificio **gran lanzallamas** (low poly)
- [x] Acto 1, M06 «El gran lanzallamas»: tener a la vez 600 de oro y 400 de madera con asaltos por los dos flancos cada 3 minutos; el lanzallamas sale en el claro, quema el bosque entero (cinemática del giro) y hay que destruir los cuarteles del puesto querbero, que contraataca
- [x] Acto 1, M07 «Los miradores del volcán»: tener a la vez los tres miradores del volcán durante 3 minutos (el reloj se para con un enemigo dentro y vuelve a 0 si se pierde uno), con los campamentos de los lados y el norte subiendo a recuperarlos y contraataques con el reloj en marcha; al ganar se ven las tres minas y los puntos débiles de la fortaleza
- [x] Acto 1, M08 «La mina aislada»: con Durotan y 12 soldados, sin base, romper una de las dos puertas de la muralla de la meseta y acabar con el capataz en el patio de la mina; al caer la puerta llegan refuerzos de Gonzard y querberos de la fortaleza (y más por detrás al minuto y cuarto); liberar a los mineros presos es secundario
- [x] Acto 1, M09 «Las minas de Surtur»: asedio con base en la Nueva Era contra las dos minas amuralladas de VINAGRE (IA normal) y su guarnición; destruir sus dos centros urbanos, entrando por la puerta pequeña de poniente o por el arroyo; al caer una mina, salen de la otra a recuperarla; al ganar nace la aldea de Durotan
- [x] Pantalla completa en el ordenador: la portada recomienda jugar a pantalla completa con la tecla de cada sistema (F11, o ⌃⌘F en un Mac) y un botón que la pone; el menú de pausa la pone y la quita; y el ratón en el borde mueve la cámara también encima de la interfaz (la barra de recursos o el botón del menú), mirando su posición en toda la ventana
- [x] Acto 1, M04 «Aguas hirvientes» (misión 2), en el mapa del hermano del autor: los barcos se deshacen en el agua hirviendo, hay que fundar el campamento en el asentamiento abandonado y juntar 300 de oro para armar a los marineros antes del minuto 10, cuando llega la patrulla querbera; de secundario, el valle verde; cinemáticas de entrada, de la patrulla y dos finales
- [x] Acto 1, M05 «La aldea de ceniza» (misión 3), en el mapa del hermano del autor: acabar con la guarnición de la aldea minera, que se une a Durotan, y aguantarla cuando su capataz viene a recuperarla en tres oleadas; de secundario, quemar su cuartel y encontrar el valle escondido; cinemáticas de entrada, de la aldea libre y dos finales
- [x] Piezas del M10: los **cristales del Yacimiento** (un adorno low poly que no da nada y no deja pasar) y el evento de cinemática **Explosión** (fuego, humo, escombros y estruendo en un punto del mapa)
- [x] Pieza del M15: el **carro del tótem**, una unidad low poly de los Querberos (un acólito tira de un carro de dos ruedas con un tótem encima) que anda despacio, no ataca y se rompe como un edificio; no se entrena
- [x] Pieza del M12: el **tótem del culto**, un edificio low poly de los Querberos (un poste con una calavera de lobo de ojos rojos) que tiene vida y se rompe, pero no se construye
- [x] Acto 2, M10 «Emboscada en el Yacimiento»: defensa por oleadas con el Carterista en una loma junto al mar, cercada por un anillo de roca con tres pasos; aguantar 15 minutos con oleadas cada vez más grandes (por un paso, por dos y por los tres); un campamento sin cuartel deja de mandar; al final los barcos explotan en el mar
- [x] Acto 2, M11 «La linde del Khan»: Durotan acampa al lado de los Lohloboh, en la linde de un bosque que solo se cruza por dos sendas; en el minuto 8 se les ponen los ojos rojos y todo lo suyo pasa a los lobos de LaYahYah; hay que destruir su centro urbano mientras bajan querberos por las sendas; al ganar, los que quedan vuelven a ser aliados
- [x] Acto 2, M12 misión 10 «Los tótems de RolCa»: sabotaje en el bosque del Khan; romper los tres tótems del culto, uno en cada claro, mientras RolCa hace la ronda y corre a defender el claro donde entras (si cae, un tótem lo levanta en otro claro); cada claro con tótem manda querberos al campamento; al romper el último, RolCa vuelve en sí y se une a Durotan
- [x] Acto 2, M13 misión 11 «Los claros de la manada»: control de zonas en el bosque del Khan; tener dos de los tres claros a la vez 4 minutos contra la gran manada, que se cura sola si no le pegan; cada minuto sale una manada de la guarida de cada claro con tropas tuyas, más grande cuanto más llevas; si os echan de uno, el tiempo vuelve al último minuto entero; al ganar, el rastro lleva a la guarida de Elma
- [x] Acto 2, M14 misión 12 «La guarida de Elma»: solo Durotan y RolCa suben por un cañón entre rocas con cuatro salas y sus emboscadas hasta el tótem que controla a Elma; Elma se levanta a los 20 segundos mientras el tótem siga en pie, y desde que entráis el tótem llama a dos lobos cada 20 segundos; al romperlo, Elma vuelve en sí, se une a Durotan y pide que liberen a Ledal
- [x] Acto 2, M15 misión 13 «El río de Ledal»: contrarreloj junto a un río que solo se cruza por tres vados; el convoy del culto lleva a Ledal atada en el carro del tótem de parada en parada hasta las Fauces; si llegas por detrás a una parada, el carro huye y la escolta se queda; si llegas por delante, lo defienden con la guardia; hay que romper el carro antes del minuto 12; al ganar, Ledal se une a Durotan y los gemelos prometen acudir cuando los llame
- [x] Acto 2, M12 misión 14 «El festín de RolCa»: misión divertida en el bosque del Khan; llevar a RolCa a sus cinco despensas escondidas, que solo se abren con él (dos son trampas, una del culto), mientras la gran manada baja por el cruce cada minuto y medio siguiendo su rastro; 10 minutos; al ganar, el festín y el rumbo a las Fauces del Lobo
- [x] Acto 2, M16 misión 15 «Las Fauces del Lobo»: gran asedio a la ciudad de los lobos, al fondo de un valle entre paredes de roca; romper una puerta de cada una de las tres murallas (la última, la de la capital de LaYahYah), y al caer cada una salen de la siguiente a recuperarla; dentro de la capital, RolCa, Elma y Ledal le aúllan a Titoh, que vuelve en sí y se pasa a Durotan con sus lobos; queda destruir el centro urbano querbero; al ganar, LaYahYah huye
- [x] Acto 2, escena «Los hijos de Durotan» (el salto de años, entre la misión 15 y la 16): una cinemática con el motor del juego en la aldea de Durotan; pasan los años, Gominolo y Trofollo entrenan, y el Carterista trae la noticia de los Sevix
- [x] Acto 2, M17 misión 16 «Tierra extraña»: exploración en el Yacimiento del 4 con Gominolo y Trofollo; fundar el asentamiento abandonado (secundario) y descubrir cuatro lugares raros de uno en uno (el cráter, las piedras que zumban, la arena de cristal y el pozo), cada uno con querberos que hay que echar y que tiene que ver uno de los dos hermanos; al descubrir dos de ellos llega una partida querbera al asentamiento; al final, el primer Sevix
- [x] Acto 2, M17 misión 17 «Los escudos»: defensa del campamento en el Yacimiento del 4; una oleada sevix por minuto desde la avanzada del cráter mientras quede uno de sus dos cuarteles, con escudos que se recargan; en el minuto 6, sus héroes Yeti y Perla; aguantar 12 minutos, hasta los refuerzos de Gonzard, y destruir la avanzada; al final, la flota sevix
- [x] Pieza del M18: el **teletransportador**, un edificio low poly de los Sevix (un anillo de pie con un portal de energía sobre una plataforma de seis lados) que tiene vida y se rompe, pero no se construye
- [x] Acto 2, M18 misión 18 «Los teletransportadores»: contrarreloj en el Yacimiento del 4; romper las tres puertas sevix (la de la meseta, la de la arena de cristal detrás de la cresta y la de la hondonada) antes del minuto 15, cuando llega su flota; cada puerta en pie saca una oleada cada minuto y medio hacia el campamento, por la que atacas llegan más a defenderla, y al caer una la flota empuja por las que quedan; Perla y Yeti guardan dos; al ganar, la flota llega tarde y un Sevix huye a su colonia
- [x] Acto 2, M19 misión 19 «La colonia»: construir y conquistar en el Yacimiento, ya en la Etapa Serrana; el campamento en la esquina del suroeste y la colonia sevix (con IA y sus cimientos que se levantan solos) detrás de su muralla en la del noreste, con dos puertas muy guardadas; hay que destruir todos sus centros urbanos, y al caer el primero salen del otro a recuperarlo; TheHitano la manda (derrotarlo, secundario); al ganar, los que quedan huyen hacia el observatorio
- [x] Pieza del M20: el **observatorio**, un edificio low poly (una torre redonda de piedra con cúpula de cobre, telescopio y un mástil con la bandera del equipo) que no se construye ni se puede atacar; al cambiar de dueño, cambia el color de la bandera
- [x] Acto 2, M20 misión 20 «El observatorio»: subida a la cima del monte del norte del Yacimiento, de terraza en terraza por una rampa en cada risco, con guardia sevix en cada terraza y Sevix que bajan de la cima cada minuto y medio hasta que llegan a la cuarta; se gana con Gominolo y Trofollo arriba, junto al observatorio, que toman (cambia su bandera); al final, la señal, Durotan parte con un ejército y «Próximamente: Acto 3»
- [ ] Acto 3, el último del juego base: reconquistar Gonzard, en manos de los Querberos y los Sevix. Ya tiene guion: va en la fase 16

## Fase 13: Profundidad de contenido y misiones más largas (antes de la 1.0)
Pedido del autor el 2026-12-17: más profundidad (tropas, edificios, tecnologías) y las misiones importantes más largas, de 15 a 60 minutos según su importancia, con más dificultad si hace falta. El diseño está en `docs/CONTENIDO_NUEVO.md`. Una PR por casilla.

- [x] Plan: el diseño de lo nuevo, los tiempos objetivo de cada misión y la lista de tropas de raza para el autor
- [x] Torre de vigilancia: los edificios que disparan (en la simulación), la torre con su modelo y su ayuda; los edificios militares del aldeano, en su propia página de la botonera
- [x] Establo y campo de tiro: la caballería y las tropas a distancia salen del cuartel; los edificios con su modelo; la IA los construye; las misiones con base hecha los tienen donde haga falta
- [x] Herrería y sus tecnologías: el equipo de bronce, plata y oro pasa del cuartel a la herrería; ataque y armadura a distancia y armadura de la caballería
- [x] Mercado: comprar y vender recursos con precios que cambian
- [x] Taller de asedio, ariete y catapulta (solo ataca edificios; alcance mínimo y daño en área)
- [x] Fortaleza: dispara varias flechas; sus tecnologías
- [x] Tecnologías de economía, de edificios y de élite
- [x] Tecnologías de cada raza (dos por raza)
- [x] La IA usa todo lo nuevo y el equilibrio IA contra IA: por decisión del autor, todo en cualquier dificultad (almacenes, granero, herrería, mercado, taller, una torre, tecnologías y, en el Futuro Arcano, la fortaleza); la dificultad cambia cuánto y cuándo. Un test avisa de lo que se le quede fuera. El Oficio de los Sergones baja a un 25 %; resultados en `docs/BALANCE.md`
- [x] Templo y sanadores de cada raza (Sanitas, Üngüentista, Matasanos y Nebuloso): el templo (Nueva Era) con su modelo; los sanadores curan a los suyos cercanos, con su modelo y su gesto de curar; la IA normal y la difícil levantan el templo y llevan un sanador por cada cinco militares (hasta dos y cuatro), detrás del ejército
- [x] Criaturas del templo de cada raza (Quejo, Cerberin, Sevillista y Antropomorfo), desde la Etapa Serrana: grandes y caras (150 de comida y 150 de oro, 3 de población), cada una con lo suyo (aturdir, morder en área, robar vida y disparar rayos) y su modelo; la IA normal y la difícil llevan hasta dos y cuatro
- [x] Tropas de élite de cada raza en la fortaleza (Buen Bull, Carcelero de Bestias, Poseido y Phosmiko), desde el Futuro Arcano: la mejor tropa de su papel (2 de población), cada una con lo suyo (empujar, aturdir, robar vida y disparar en área) y su modelo; la IA las entrena si tiene fortaleza
- [x] Misiones más largas: M03 El Puente del Cachorrillo (15–20 min): 12 minutos en el puente (con un ariete, la guardia de la ciudadela y otra carga), una torre de vigilancia secundaria en la boca del puente y, tras la huida, 3 minutos de asalto a la ciudadela; se pierde también si cae su centro urbano
- [x] Misiones más largas: M06 El gran lanzallamas (20–30 min): el lanzallamas cuesta 800 de oro y 500 de madera; tras el fuego, el puesto repone a sus defensores (hasta seis) y cada 3 minutos manda una partida contra la base mientras le quede un cuartel; dos arboledas que no arden dan la madera de después
- [x] Misiones más largas: M07 Los miradores del volcán (20–30 min): hay que aguantar los tres miradores 5 minutos (antes 3) y, con el reloj en marcha, contraatacan cinco veces (tres nuevas: al alto, por los lados y una última carga por los tres sitios), cada una solo la primera vez
- [x] Misiones más largas: M09 Las minas de Surtur (45–60 min): una fortaleza de la guarnición junto al centro urbano de la mina del este, que pide arietes (Etapa Serrana); la IA que usa todo ya la alargaba (VINAGRE investiga, comercia y levanta su taller)
- [x] Misiones más largas: M10 Emboscada en el Yacimiento (20–25 min): aguantar 20 minutos en vez de 15, con diez oleadas de las 2:00 a las 18:00 y arietes en las dos últimas
- [x] Misiones más largas: M11 La linde del Khan (30–40 min): seis incursiones querberas por las sendas en vez de tres, una cada 2 minutos y medio y cada vez más grandes (con portaplagas y aviso en la quinta)
- [x] Misiones más largas: M12 Los tótems de RolCa (30–40 min): guardia más grande en cada claro (18, 23 y 26), que el tótem repone cada minuto mientras sigue en pie; portaplagas en las incursiones desde el minuto 20, y algo menos de tropa al empezar
- [x] Misiones más largas: M13 Los claros de la manada (20–30 min): hay que aguantar los dos claros 7 minutos (antes 4), con manadas que crecen más despacio y no pasan de 9 lobos
- [x] Misiones más largas: M16 Las Fauces del Lobo (50–60 min): torres en las puertas y la fortaleza de Titoh en la capital (dispara a Durotan hasta el aullido); cada muralla repone su guardia cada minuto mientras aguanten sus puertas, y la capital la suya hasta 15 veces; las manadas bajan al campamento y crecen a los 15 y a los 30 minutos; menos tropa al empezar, con más oro y la madera más cerca
- [x] Misiones más largas: M17 Los escudos (20–30 min): aguantar 18 minutos (antes 12), con las once oleadas cada 95 segundos; dos torres en el borde del cráter y una guardia que se repone cada minuto hasta 10, y, llegados los refuerzos, un contraataque cada dos minutos mientras quede un cuartel
- [x] Misiones más largas: M19 La colonia (40–60 min): dos torres en cada puerta de la muralla, y mientras aguante una puerta la guarnición le repone la guardia cada minuto hasta 10; salir contra la puerta con la tropa del principio ya no basta
- [x] Misiones más largas: M20 El observatorio (20–30 min): tras tomar el observatorio hay que mantener la cima hasta que la señal arda 8 minutos (solo arde sin Sevix junto a él, con un aviso cada minuto), mientras cada minuto suben más Sevix por la cuarta terraza; cada dos minutos llegan al pie refuerzos del campamento (2 soldados y 2 arqueros), y ya no se encierran 5 Sevix más arriba
- [x] Manual y ayudas al día con todo lo nuevo: el manual (`docs/MANUAL.md`) y los controles (`docs/CONTROLS.md`) con el templo, sus sanadores y criaturas, la tropa de élite y todas las teclas de la página Militares; la guía, las fichas y la ayuda de los botones ya salen de los datos
- [x] Equilibrio entre razas con el templo, las criaturas y la élite: los Sergones ganaban el 92 % de las partidas de IA contra IA y los Querberos el 20 %; con el Oficio al 10 %, Constructores al 25 %, el Pistolero con 6 de daño, el Quejo con 1 s de aturdimiento, 6 de oro por alma y escudos del 15 %, los Sergones ganan el 55 %, los Lohloboh el 58 %, los Sevix el 51 % y los Querberos el 37 % (`docs/BALANCE.md`)
- [x] Equilibrio: subir a los Querberos (ganaban el 36 % de las partidas de IA contra IA). El autor eligió que Hambre de almas cure en la pelea; como la tecnología llega tarde, cada alma cura ya 10 de vida a los suyos de alrededor desde el principio, y 15 con ella. VINAGRE, 11 de daño (antes 9), también pedido del autor. Con 24 partidas por pareja ganan el 54 %, los Lohloboh el 51 %, los Sergones el 50 % y los Sevix el 46 % (`docs/BALANCE.md`, «Las almas curan»)
- [x] Repasar el equilibrio entre razas: la ventaja de un lado en Valle lo tapaba. Sin ella, en las partidas de IA contra IA los Sergones ganaban el 68 %, los Querberos el 51 %, los Lohloboh el 44 % y los Sevix el 37 %; con el reajuste, el 52 %, el 53 %, el 49 % y el 46 % en 288 partidas (`docs/BALANCE.md`, «Reajuste de las razas sin la ventaja de un lado»)

## Fase 14: Voces seguras, cambio de era y frases de las unidades (antes de la 1.0)
Pedido del autor el 2026-12-22. La primera casilla, hecha; las demás, apuntadas y sin empezar hasta que él lo diga. Una PR por casilla.

- [x] Que no se pierdan voces al poner al día la copia, o gestionarlas de otra manera. Al autor le salió que varios mapas ya no existían y se quedó sin muchas voces. Con copias de versiones anteriores no se ha podido repetir: poner al día no borra ninguna grabación, tampoco si faltan mapas; se pierden al borrar mapas y archivos a mano. El autor dio el visto bueno el 2026-12-22:
  - [x] Arreglado: a la segunda puesta al día se perdía sin avisar lo que el autor había cambiado en sus mapas (textos, triggers, diálogos)
  - [x] El panel y el editor piden al navegador que no borre los mapas ni las voces (antes solo se pedía al guardar una partida), y Inicio avisa si no lo asegura y de cuántas voces no están publicadas
  - [x] Copia automática antes de poner al día, y poder volver a ella; y una papelera de 30 días para lo que se borra y las tomas que se cambian (`docs/PANEL_ADMIN.md`, sección 9)
  - [x] Si falta un mapa, se dice antes de poner al día y vuelve (de la papelera o del juego), y las voces grabadas se unen otra vez con sus líneas: ya no salen como «Sin usar»
  - [x] El nombre de una voz no pasa a otra frase, tampoco al meter líneas en medio (en el editor, al poner al día, al publicar y en los scripts de los mapas), y el panel avisa si cambia el texto de una línea ya grabada. Al alargar misiones ya había pasado: en M09 (`objetivos-05`, `oeste-02`, `oeste-03`, `entrada-05` y `entrada-06`) y en M16 (`titoh-02` y `capital-02`), una grabación anterior al 2026-12-22 sonaría con otra frase y no avisa (no se sabe lo que decía)
  - [x] Guardar las voces fuera del navegador: **Publicar en el juego**, en el panel, sube los mapas y las voces a la nube y un robot los mete en el repositorio y los publica (pedido del autor el 2026-12-22; `docs/PUBLICAR.md`)
- [x] Editar una voz ya grabada (botón **Editar**), con cortar, silenciar y deshacer, y que quitar silencios, igualar el volumen y quitar el ruido funcionen de verdad (pedido del autor el 2026-12-22)
- [x] Repartir las voces por personas (pedido del autor el 2026-12-24): al invitar a alguien se le da un personaje con todas sus líneas, entra desde el enlace, ve cuántas le quedan y una guía con flechas le enseña a grabar (`docs/TEAM_DESIGN.md`, fase 5)
- [x] Que lo que graben llegue al autor para revisarlo (pedido del autor el 2026-12-24): **Enviar al autor**, proponer otro texto o dejar una nota, aviso en la portada del autor, aprobar retocando el texto o pedir repetir con un mensaje para WhatsApp, y lo aprobado listo para publicar (`docs/TEAM_DESIGN.md`, fase 6)
- [x] Ideas y sugerencias desde el enlace de cada persona, y que el autor las conteste (fase 7); se puede invitar a alguien solo para eso
- [x] Demos: dejarle unas misiones a una persona, por ejemplo las del personaje que graba, para que las juegue desde su enlace (fase 8)
- [ ] Mejora por si surge algo mejor: un quitarruidos más fuerte (una red neuronal como RNNoise) u otro editor de audio para el estudio. Si aparece, se pone antes de la 1.0; de momento vale el de ahora
- [x] Cambio de era con su propia pantalla, como en Age of Mythology: enseña lo que se consigue en la era nueva (edificios, unidades y mejoras) antes de confirmarla. De momento hay una sola opción; que esté preparada para elegir entre varias más adelante
- [ ] Frases de los héroes, como en los clásicos: una distinta al elegirlos, al darles una orden y al mandarlos atacar
- [ ] Frases de las tropas normales de cada raza (al elegirlas, al darles una orden y al atacar), después de las de los héroes y antes de la 1.0
- [x] Tropas nuevas para que cada era se note (pedido del autor el 2026-12-24; el 2026-12-25 eligió la opción A de `docs/TROPAS_POR_ERA.md`): dos por raza, una en la Etapa Serrana y otra en el Futuro Arcano
  - [x] Lo que el juego aún no sabía hacer: un aura que mejora a los de al lado, pegar más con menos vida, fuego en el suelo, un disparo que atraviesa y recargar escudos ajenos
  - [x] Las ocho tropas con su modelo, y la IA las usa: Escudero y Bombardero, Aullador y Rompehuesos, Flagelante y Portador de brasas, Dron de escudo y Trípode (nombres provisionales)
  - [x] En la campaña: se entrenan en todas las misiones, también la IA, y once ya las traen puestas
  - [x] Equilibrio de las cuatro razas con ellas: entre el 49 % y el 51 % (`docs/BALANCE.md`)
- [x] Arreglado: el agua profunda, el agua hirviendo y la lava salían en negro (lo vieron el autor y su hermano)

## Fase 15: Mejoras visuales (antes del acto 3)
Pedido del autor el 2026-12-23: que el mundo no se vea tan low poly (la referencia es el Age of Mythology antiguo), que las animaciones no sean rígidas, que los personajes se muevan al hablar en las cinemáticas y que haya iconos donde solo hay texto. Una PR por casilla.

- [x] Sitio para más fotogramas: los dibujos se guardan recortados y sin repetir (de 520 a 91 MB de memoria gráfica con todos cargados)
- [x] Animaciones con más vida (lo más importante para el autor): rodillas, codos y cintura en todas las figuras, más fotogramas, y andar, reposo y ataque con peso y con impulso
- [x] Cinemáticas: los personajes gesticulan mientras dicen su línea y miran a quien hablan
- [x] Modelos menos low poly: formas redondeadas, telas y metales con textura, más tonos y un contorno más suave, en unidades, héroes y animales
- [x] Edificios, árboles y recursos con textura, tejas, sillares, hojas y sombras en los rincones; los dibujos ocupan la cuarta parte
- [x] Los cinco edificios de cajas (centro urbano, casa, almacén, granero y granja), rehechos como los demás: el autor los prefiere a los de cajas (2026-12-24)
- [x] Edificios propios para cada raza (pedido del autor, 2026-12-24): los 17 que levantan los aldeanos, para Lohloboh, Querberos y Sevix; los de los Sergones se quedan. Los edificios tomados conservan el estilo de quien los levantó
- [x] El mundo con más detalle: hierba, matorrales, flores y piedras que llenan el suelo sin tapar las unidades
- [x] Iconos donde solo hay texto (órdenes, tecnologías, habilidades, edades, datos de lo elegido y botones rápidos), con una tarjeta que lo explica al pasar el ratón o al mantener pulsado
- [ ] Validar en iPad real que todo lo nuevo va a 30 FPS o más y cabe en memoria

## Fase 16: Acto 3, la reconquista de Gonzard (antes de la 1.0)
Guion del autor del 2026-12-23 y propuesta de misiones en `docs/ACTO_3.md`. Empieza al acabar la fase 15. Una PR por misión.

- [x] Visto bueno del autor a la lista de misiones, y qué pasa con el Carterista al final (no se sabe: es el protagonista de la próxima parte)
- [x] Aviso al empezar el acto: es el más difícil del juego
- [x] Un botón por base para saltar de una a otra, en rojo la que atacan (para las cuatro bases del asedio; sale en cualquier partida con dos centros urbanos o más)
- [x] Misión 21 «La costa del oeste»: Durotan y el Carterista desembarcan, toman la playa por el agua somera, levantan la primera aldea libre de Gonzard y acaban con la base sevix del cabo y su teletransportador, con refuerzos querberos por el camino
- [x] Misión 22 «La costa del este»: Gominolo y Trofollo desembarcan de noche, toman tres fortines sin que sus mensajeros avisen al campamento, aguantan al amanecer hasta que vuelve la flota y cruzan el río
- [x] Misión 23 «Los campos tomados»: Durotan y el Carterista recuperan la granja del prólogo y cinco campos, reúnen la cosecha mientras los Sevix intentan quitárselos y toman la hacienda
- [x] Misión 24 «El paso de las torres»: Gominolo y Trofollo esperan a la caravana con las máquinas de asedio, la protegen de los OCNO y abren un desfiladero con tres líneas de torres hasta destruir la fortaleza
- [x] Misión 25 «El encargo»: el Carterista cruza el arrabal de Gonzard disfrazado de Sevix, con una escolta y sin aldea, y al llegar al molino lo emboscan
- [x] Misión 26 «Demasiado fácil»: Gominolo, Trofollo y el Carterista toman el depósito de los Sevix, fácil a propósito, con tres pistas de por qué
- [x] Misión 27 «El campamento base»: los cuatro se juntan en el puente del canal, cada uno iza su bandera en una plaza de la parte alta y aguantan cuatro minutos a las puertas de la capital
- [x] El Carterista transformado: modelo mitad querbero y mitad sevix, dos habilidades, el trigger que lo transforma y los héroes enemigos que usan sus habilidades sin IA
- [x] Misión 28 «El asedio de Gonzard, primera parte»: una base para cada uno de los cuatro, derribar las dos puertas de la capital, la traición del Carterista y aguantar 12 minutos con las dos plazas que quedan hasta que llegan los lobos
- [x] La primera de las misiones de los lobos desde el sur: «Desde el sur» (29), sin aldea y liberando manadas
- [x] La segunda, «La manada unida» (30): los lobos levantan su aldea, RolCa junta a las cinco manadas a base de ollas y se rompe el cerco de cuatro fortines
- [x] Misión 31 «El asedio de Gonzard, segunda parte» y el «Continuará…»: una aldea de Gonzard y otra de los lobos, la base del Carterista y la capital entera
- [x] Escena final de la 31: LaYahYah manda en la capital, canta en el patio del Alcázar, y el Carterista desaparece mientras todos la miran
- [ ] Si da tiempo, y para desbloquear después de la 1.0: dos o tres misiones de la resistencia sevix

## Fase 10: Endurecimiento para 1.0
- [x] Auditoría de tests, rendimiento, guardado, licencias: resumen en `docs/TESTING.md` ("Auditoría para la 1.0"). CI vuelve a estar en verde (#103), un fallo táctil de verdad arreglado (#102), empezar una partida de 5,4 a 1,5 s (#101), test de la partida guardada más vieja y `CREDITS.md` al día. Lo del iPad real sigue en su lista
- [x] Documentación de usuario en español: `docs/MANUAL.md` (empezar e instalar en el iPad, de qué va, controles, la pantalla, economía, edades y mejoras, ejército, razas, héroes, mascotas, guardar y llevar partidas, ajustes y qué hacer si algo no va), con los números sacados de los datos
- [ ] Lanzamiento 1.0 (después: solo corrección de errores)

## Fase 11: Estética de toda la aplicación
Pedido del autor: "mejoraremos TODA LA ESTÉTICA de la aplicación, todo el tema de UIS GUIS Y demás (y si eso algún modelo de personajes)". Los modelos que faltaban ya están (tropas de las otras razas, héroes, Milo, murallas y mascotas).

- [x] Menús: los diálogos dejan de transparentar lo de detrás; la escaramuza y la pausa, en dos columnas que caben en la pantalla del iPad sin desplazar, con Empezar y Cancelar siempre a la vista; cada raza, en una tarjeta con su retrato (el dibujo de su infantería, hecho al publicar)
- [x] HUD: los diálogos, los avisos y las instrucciones al colocar van en una pila arriba y ya no se tapan (al lado si caben; en vertical, uno debajo del otro); sin nada elegido, la botonera enseña un escudo y qué hacer en lugar de doce huecos vacíos
- [x] Terreno: cada casilla con su tono (manchas de varias casillas más claras o más secas y un poco de grano), paso suave entre terrenos (un camino ya no es una escalera de rombos, la orilla se funde con el agua) y detalles en algunas casillas: matas y flores en la hierba, piedrecitas en la tierra y la arena, grietas en la roca y ondas en el agua
- [x] Sombras y agua: unidades, árboles, minas, bayas y edificios echan una sombra suave en el suelo (más larga la de los edificios, y crece con la obra), y el agua brilla con unas ondas lentas (la somera, menos; quieta en lo explorado no visible y si el sistema pide menos movimiento)
- [x] Más realismo visto desde lejos (pedido del autor: "se ve como un mapa demasiado poco realista… sombras, que los bordes estén un poco más suavizados"): el suelo se pinta píxel a píxel y el borde entre dos terrenos sale irregular, como pintado, en vez de en rombos, con un grano fino en la tierra firme; las unidades, los árboles y las minas echan la sombra de su silueta, tumbada hacia abajo a la derecha (la de una unidad sigue su animación), y los edificios la de su planta, alargada según lo altos que son; las sombras que se pisan ya no se oscurecen el doble
- [x] Ropa con detalle en los personajes (pedido del autor: "tienen un color sólido y ya"): el color del equipo va en un tabardo, un fajín o el escudo y no en toda la túnica, con mangas, cinturón, ribetes y botas de otro color. Los soldados humanos llevan cota de malla con tabardo, y el aldeano túnica con camisa de lino y cinto de cuerda. Los lobos llevan tahalí, taparrabos con ribete y collar de garras; el culto, estola, borlas doradas y medallón; los sevix, traje con cuello, núcleo de energía y rodilleras; el pistolero, vueltas oscuras, botones dorados y chorrera

## Cuentas
- [x] Inicio de sesión con Google (Firebase Authentication) y editor de niveles solo para la cuenta del autor (en `localhost`, para todos)

## Opcional (solo si hace falta)
- [ ] Login obligatorio con cuentas que da el autor (Firebase Auth, gratis en Spark) para restringir la URL

## Pendiente de validar en iPad real
Cómo probar cada cosa, paso a paso: `docs/IPAD_CHECKLIST.md`.

- [ ] Las ocho tropas por era: que se distinga cada una de un vistazo entre las demás de su raza, que se entienda qué hace el aura del Aullador y del Dron de escudo, y que el fuego del Portador de brasas se vea bien en el suelo
- [ ] Los edificios de cada raza: que se distinga cada uno de un vistazo en la pantalla del iPad (el cuartel, el campo de tiro y el establo de cada raza, sobre todo) y que la partida con cuatro razas (la misión 31) quepa en memoria
- [ ] La pantalla del cambio de era: se lee sin acercarse, la lista se desplaza con el dedo sin mover el mapa de detrás y **Avanzar** y **Volver** se tocan bien en horizontal y en vertical
- [ ] «El asedio de Gonzard, primera parte» (M28): que vaya fluida con cuatro aldeas a la vez, que los cuatro botones de base se toquen bien, que se entienda la traición sin saber lo que viene y que los 12 minutos de aguante no se hagan largos ni injustos
- [ ] «Desde el sur» (M29): que se entienda que hay que ir al tótem y no matar a la manada, que la senda de la cantera y el prado de RolCa se encuentren sin ayuda, que se vea quién es de cada bando (los lobos libres cambian de rojo a naranja) y que las partidas de caza no cansen
- [ ] «La manada unida» (M30): que se entienda que RolCa cocina al dejarlo junto al granero (y que gasta la comida), que se vea venir la ayuda de los fortines de al lado, que ir a por dos a la vez se pueda manejar con los dedos y que las partidas no agobien mientras se levanta la aldea
- [ ] «El asedio de Gonzard, segunda parte» (M31): que vaya fluida con la ciudad entera, que se entienda que la aldea de la Fuente entrena lobos y que el Carterista no se queda en el suelo mientras haya una luz, que se encuentre cómo abrir la puerta este y que no se haga larga
- [ ] Iconos del panel: que se distingan a su tamaño real en la mano y que la tarjeta al mantener pulsado se lea sin que la tape el dedo
- [ ] Aldea en la nube (con Firestore ya activado): cambiar la aldea en el iPad y verla igual en el ordenador; sin conexión, cambiarla en el iPad y que suba al volver la conexión
- [ ] Rendimiento con 300 unidades en el mapa grande (Valle, 96 x 96): abrir https://age-of-serrano.web.app/?estres=300 y leer los FPS del panel (objetivo 60, mínimo 30)
- [ ] «Aguas hirvientes» (M04) y «La aldea de ceniza» (M05): que los 10 minutos de la M04 aprieten sin agobiar jugándola por primera vez, que se entienda que el desfiladero es la única entrada, y que la M05 dure unos 15–25 minutos y la aldea se pueda aguantar
- [ ] Rendimiento en «Las Fauces del Lobo» (M16, 192 x 192, unos 8800 árboles, 290 edificios, casi todos piezas de muralla, y más de 100 unidades): jugarla hasta la segunda muralla y leer los FPS del panel (objetivo 60, mínimo 30)
- [ ] «Las Fauces del Lobo» (M16) más larga: que dure unos 50–60 minutos jugándola de verdad, que la fortaleza de Titoh no haga imposible la puerta de la capital y que los avisos de las llamadas y de las manadas se entiendan
- [ ] «Los escudos» (M17) más larga: que dure unos 20–25 minutos jugándola de verdad y que el asalto al cráter, con sus torres, se pueda hacer con los refuerzos
- [ ] «La colonia» (M19) más larga: que dure unos 40–60 minutos jugándola de verdad y que las torres de las puertas se vean y se entiendan antes de llegar
- [ ] «El observatorio» (M20) más larga: que dure unos 20–30 minutos jugándola de verdad, que se entienda que la señal solo arde sin Sevix junto al observatorio (no hay barra: el objetivo y un aviso por minuto) y que los refuerzos del pie lleguen arriba a tiempo
- [ ] Templo y sanadores: que se vea bien el gesto de curar de los cuatro sanadores, que se entienda que curan solos (sin botón) y que la ficha del templo y la de cada sanador se lean bien en la pantalla del iPad
- [ ] Criaturas del templo: que se distingan bien en el iPad (sobre todo las tres cabezas del Cerberin y el rayo del Antropomorfo) y que su tamaño no tape a las tropas de alrededor
- [ ] Tropas de élite: que se distingan bien de la tropa normal en el iPad (el toro del Buen Bull, la cadena del Carcelero, los cuernos del Poseido y la seta del Phosmiko) y que la ficha de la fortaleza se lea bien con su botón de entrenar
- [ ] Audio tras el primer toque
- [ ] Sonido y música: que se oigan bien por el altavoz del iPad con los volúmenes de siempre (general y efectos al 80 %, música al 60 %), que los deslizadores del menú funcionen con el dedo y que al volver a la app (o tras una llamada) el sonido siga
- [ ] Gestos (arrastrar, pellizcar, caja de selección)
- [ ] Mantener pulsado un botón de la botonera: sale su ayuda encima y al soltar no se pulsa; pellizcar sobre la barra de recursos o el menú no amplía la página
- [ ] Guardado e IndexedDB tras reiniciar: guardar en la PWA instalada, cerrarla del todo, abrirla otra vez y "Continuar partida"; y que las partidas sigan ahí pasados unos días
- [ ] Instalación como PWA y modo offline: abrirla una vez con conexión, ver "funciona sin conexión" en la portada, poner el modo avión, cerrarla del todo y jugar (partida, escaramuza y misión con su voz)
- [ ] Exportar una partida desde el menú (menú de compartir → "Guardar en Archivos"), borrarla e importarla en la portada desde Archivos; y el aviso de versión nueva al publicar otra
- [ ] Rotación y zonas seguras
- [ ] Tamaño del zoom inicial (0,5: un píxel del arte por píxel de la pantalla): que unidades y edificios se distingan bien sin acercar
- [ ] Campaña: que el progreso siga al cerrar la app del todo y pasados unos días
- [ ] Mejoras de equipo: que el color del metal (bronce, plata, oro) se distinga en el iPad al zoom inicial
- [ ] Voces convertidas en el editor (WAV): que suenen en el iPad al importar el paquete de una misión grabada en el ordenador
- [ ] Murallas con el dedo: tocar dos veces donde empieza y dos donde acaba pone los tramos, y el fantasma con las casillas de cada tramo se ve bien
- [ ] Iniciar sesión con Google en el iPad (en Safari y en la app instalada): sale la ventana de Google, se vuelve con la sesión hecha y sigue al cerrar la app
- [ ] Mapas grandes: una partida en un mapa aleatorio enorme (192) y otra en uno de 256 hecho en el editor van a 30 FPS o más, también moviendo la cámara
- [ ] Terreno nuevo en Safari: los caminos y las orillas se ven con el paso suave, las matas y las piedrecitas no parpadean al mover la cámara, el borde de la niebla sigue siendo un degradado y una escaramuza Enorme (192) va igual de fluida que antes
- [ ] Interfaz medieval en Safari: marcos, textura de los paneles, letras Cinzel (también sin conexión) y el brillo de "Toca para empezar" sin tirones
- [ ] Arriba en la partida (misión de ejemplo): el diálogo del narrador y el aviso "Explora el valle" no se tapan, en horizontal al lado y en vertical uno debajo del otro; sin nada elegido, la botonera enseña el escudo y "Elige una unidad o un edificio para darle órdenes"
- [ ] Equipo en el iPad: el panel se usa bien con el dedo y el teclado, y a un colaborador invitado le sale **Equipo** al iniciar sesión
- [ ] Voces del equipo en el iPad: un colaborador graba una línea con el micrófono del iPad (Safari pide permiso), la escucha y la envía; el autor la oye en el ordenador y suena en la misión
- [ ] Campaña del equipo en el iPad: quien puede verla pulsa **Jugar** en **Equipo → La campaña**, la misión empieza con sus voces y **Volver al equipo** vuelve al panel
- [ ] Niveles del equipo en el iPad: a un colaborador con permiso de niveles, en **Equipo → Tus niveles**, el iPad le dice que el editor es de escritorio y le enseña sus misiones y lo que pide el autor
- [ ] Saltar una cinemática manteniendo pulsado no pulsa el botón que sale debajo al acabar (en la campaña, la victoria espera a que se toque "Siguiente misión"), tampoco al pasar con un toque el último texto
- [ ] Cinemáticas con el dedo en el iPad: un toque suelto solo enseña la leyenda, con ella a la vista cada toque pasa el texto, y mantener pulsado un segundo la salta entera sin que salga el menú de copiar ni la lupa de Safari
- [ ] Centro urbano con el dedo: el fantasma se pega al asentamiento abandonado al acercarlo, y las ruinas se distinguen bien al zoom inicial
- [ ] Menús de escaramuza y de pausa en el iPad, en horizontal y en vertical: se leen bien, caben sin desplazar (o se desplazan con el dedo en vertical), Empezar y Cancelar siempre a la vista, y tocar en cualquier parte de la tarjeta de una raza la elige
- [ ] Guía y fichas en el iPad: el panel de selección se lee con la línea de qué es y qué hace sin taparse, y la guía del menú se toca y se desplaza con el dedo en horizontal y en vertical
- [ ] Efectos de combate en Safari: las chispas, el humo y el fuego se ven bien y una batalla grande (con `?estres=300`) no baja de 30 FPS
- [ ] Aldea con el dedo: el panel de la derecha se lee y se desplaza en horizontal y en vertical, arrastrar mueve la vista, tocar un edificio lo elige y el fantasma verde o rojo sigue al dedo al construir o mover
- [ ] Ambiente en Safari: las sombras de las nubes pasan suaves, se ven los pájaros y los peces, y la espuma de la orilla no parpadea
- [ ] Surtur en Safari: la lava brilla y late sin parpadear, el agua hirviendo ondula y va a 30 FPS o más
- [ ] Sombras y agua en Safari: las sombras se ven suaves (sin cuadrados ni bordes duros) bajo unidades, árboles y edificios, y el agua ondula sin tirones; una escaramuza Enorme (192) va igual de fluida que antes
- [ ] Suelo pintado y sombras de silueta en Safari: el borde de los caminos y las orillas sale irregular y nítido (sin escalones ni dientes de sierra), el grano del suelo no parpadea al mover la cámara, las sombras de las unidades siguen su animación, y el bosque de «Los tótems de RolCa» (unos 4500 árboles, cada uno con su sombra) va a 30 FPS o más
- [ ] Ropa con detalle de las tropas a tamaño real en la pantalla del iPad: se distingue el tabardo del equipo sobre la malla gris, el fajín de los lobos, la estola del culto y el núcleo de los sevix; los ribetes finos no parpadean al andar
- [ ] Cinemáticas: que las franjas negras respeten las zonas seguras, que un toque las salte (el e2e la prueba con ratón, en escritorio) y que la voz de sus líneas suene
- [ ] Panel de administrador en el iPad: se abre desde la portada con la cuenta del autor, los apartados se tocan bien en horizontal y en vertical, **Más** se abre con el dedo, **● Grabar** pide el micrófono y la voz suena, e **Importar…** y **Exportar todo (ZIP)** funcionan con Archivos
- [ ] Ilustraciones de las cinemáticas en el iPad: se ven a pantalla completa sin saltos, el movimiento y los fundidos van suaves con Safari, y **Subir imagen** acepta una foto de Fotos o de Archivos (también HEIC)
- [ ] Campaña de Durotan en el iPad: en «Lecciones en la granja», los diálogos se leen sin tapar lo que explican, el vado se distingue del río y se llega a él con el dedo, y la cinemática de entrada y la del final suenan
- [ ] «El Puente del Cachorrillo» en el iPad: la batalla en la boca del puente va fluida con las oleadas, se elige a Durotan aparte para dejarlo detrás, y la dificultad (oleadas y refuerzos) se siente justa jugando con el dedo
- [ ] «El Puente del Cachorrillo» más larga en el iPad: dura unos 15–20 minutos la primera vez, la torre se levanta bien con el dedo en la boca del puente, y el asalto a la ciudadela se aguanta sin que se haga injusto (aldeanos dentro, soldados en las puertas)
- [ ] Bosque quemado en el iPad: con muchos árboles ardiendo a la vez (un bosque entero) la partida sigue fluida, y el fuego se ve
- [ ] «El gran lanzallamas» en el iPad: el bosque de casi 900 árboles se mueve fluido, la cinemática del fuego se ve arder de lado a lado y la misión se gana en 20 a 30 minutos (unos 10–12 para reunir el oro y la madera y otros tantos para el puesto)
- [ ] «Los miradores del volcán» en el iPad: las laderas y los miradores se distinguen bien, se manda a tres grupos a la vez sin perderse, los avisos del reloj se leen y la misión dura unos 20–25 minutos
- [ ] Explosiones en el iPad: varias seguidas en una cinemática (los barcos del M10) se ven bien y no tiran la fluidez
- [ ] «Emboscada en el Yacimiento» en el iPad: con la última oleada (30 querberos y 3 arietes por los tres pasos) y tu ejército la partida va fluida, y la cresta de roca y los pasos se distinguen bien en la pantalla del iPad
- [ ] «Emboscada en el Yacimiento» más larga en el iPad: dura unos 20–25 minutos la primera vez, y mandar los jinetes a por los arietes con el dedo, en medio de una oleada, no se hace imposible
- [ ] «La linde del Khan» en el iPad: con el bosque profundo (unos 2900 árboles) la partida va fluida, y al pasarse los Lohloboh a los lobos (cambian de color de golpe) se entiende qué ha pasado
- [ ] «La linde del Khan» más larga en el iPad: dura unos 30–40 minutos la primera vez, y defender el campamento de las incursiones mientras se ataca el de los lobos, que está al lado, no se hace pesado con el dedo
- [ ] «Los claros de la manada» en el iPad: la cuenta de los 7 minutos se entiende con los avisos (no hay barra de progreso para un objetivo de variable) y defender dos claros a la vez con el dedo no se hace pesado, ni siquiera en una partida de 20–30 minutos
- [ ] «Los tótems de RolCa» en el iPad: con el bosque del Khan (unos 4500 árboles en 128 × 128) la partida va fluida al mover la cámara por todo el mapa, y los caminos y los claros se distinguen del bosque
- [ ] «Los tótems de RolCa» más larga en el iPad: dura unos 30–40 minutos la primera vez, se entiende que el tótem repone su guardia (con el aviso) y juntar 25–30 unidades para un claro no se hace pesado con el dedo
- [ ] «Las minas de Surtur» en el iPad: la partida va fluida con las murallas de la fortaleza, dos jugadores querberos y un mapa de 160 × 160, y la puerta pequeña, el arroyo y la fortaleza del este se ven en la cinemática de entrada
- [ ] «Las minas de Surtur» más larga en el iPad: dura unos 45–60 minutos la primera vez, y los arietes contra la fortaleza del este se mandan bien con el dedo (la fortaleza no se lleva por delante a la escolta sin dar tiempo a reaccionar)
- [ ] «La mina aislada» en el iPad: las murallas y las puertas se distinguen en la meseta, se elige la puerta con el dedo para atacarla y los subtítulos de la cinemática del final se leen
- [ ] Escenas de la campaña en el iPad: "Toca para ver la escena" suena (voces y música) y, al acabar o al saltarla, se pasa al paso siguiente sin que asome la partida
- [ ] Puente en Safari: las tablas y la barandilla se ven nítidas sobre el río y, cuando cae, el agua aparece en su sitio sin parpadeos ni huecos en el terreno
- [ ] Música en el iPad: la de una misión suena (también una subida al navegador en MP3), los fundidos de **Cambiar la música** se oyen, el volumen de **Música** del menú le afecta, y la de la portada empieza con el primer toque y se va al empezar la partida. En una cinemática con su pista, la de la misión calla y vuelve donde iba, los tramos y la bajada con las voces se oyen, y saltarla la apaga
- [ ] Voces sobre la música en el iPad: en un diálogo con voz y en una cinemática con voz, la música baja mucho al empezar a hablar (sin chasquidos), no sube y baja entre una línea y la siguiente, y vuelve poco a poco al acabar
- [ ] Estudio de grabación en el iPad: la lista de micrófonos (el del iPad y unos auriculares con micro) y el elegido se recuerda, la barra de nivel se mueve al hablar, pausar y seguir dan una sola toma, las marcas de la forma de onda se arrastran con el dedo y un trozo se elige arrastrando por ella, quitar el ruido no tarda más de un par de segundos, **▶ Escuchar** suena y la voz guardada suena igual en la partida
- [ ] Grabar para el equipo desde un iPad o un iPhone: el enlace de la invitación abre Safari, **Entrar con Google** entra (la ventana de Google no se bloquea), el permiso del micrófono sale una vez, la guía señala bien cada botón y la línea enviada se oye en el panel del autor
- [ ] Revisar las voces desde el iPad o el móvil: el aviso de la portada, **▶ Escuchar** suena al primer toque, **Abrir en WhatsApp** abre la aplicación con el mensaje, el enlace abre esa línea a quien graba, y lo aprobado ahí sale al publicar desde el ordenador
- [ ] Una demo desde un iPad o un iPhone que no ha abierto nunca el juego: el enlace de la invitación, **Para jugar → Jugar**, empieza la misión, y al salir vuelve al equipo
- [ ] Una voz más larga que su línea en el iPad: la cinemática va más despacio hasta que acaba la voz, sin cortes, y con el volumen de las voces a cero no espera

## Pendiente de validar en un ordenador real
- [ ] **Publicar en el juego** de principio a fin con la cuenta del autor (`docs/PUBLICAR.md`): poner las reglas nuevas, publicar una voz, ver en el panel cómo va y oírla en el juego en otro aparato. Aquí se ha probado con una nube de mentira y con el emulador de las reglas; el robot de GitHub, solo por partes. Mirar también si llega a pasar solo: en las dos primeras horas no lo hizo ninguna vez
- [ ] Papelera del panel en el iPad: borrar una voz y recuperarla funciona en Safari (guarda y devuelve la grabación, que se oye), y si Safari dice que conserva lo guardado, en **Inicio** no sale el aviso
- [ ] Pantalla completa con la tecla del navegador (F11 en Chrome, Edge y Firefox; ⌃⌘F en Safari): el consejo de la portada se esconde y vuelve al salir; con el botón, Esc llega a la partida (en Chrome y Edge se sale manteniéndolo pulsado) y, en Firefox y Safari, Esc la quita
- [ ] Con dos pantallas, a pantalla completa: el ratón en el borde que da a la otra pantalla sigue moviendo la cámara (la ventana no lo suelta) y, en una ventana normal, al salir del navegador la cámara se para

## Pendiente de validar con Blockbench real
- [x] Abrir los `.bbmodel` de `art/*/modelo/` en Blockbench (generados por script): el autor confirma que funcionan
- [x] Exportar a glTF desde Blockbench y renderizar: orientación (`rotation`), escala (`scale`) y nombres de animación. Comprobado con Blockbench 5.2.2 (la versión web, compilada desde sus fuentes, en un navegador sin pantalla): los low poly salen idénticos y los de cajas casi (como mucho, un 2 % de píxeles con otro tono)
- [ ] Que el hermano del autor haga el recorrido del guion (`docs/ARTISTAS.md`, caminos 1 y 2) en su Blockbench

## Pendiente del autor
- Qué tecnologías habrá en el árbol de cada raza (las ocho de ahora son de prueba: las cinco de economía y las tres de equipo del cuartel)
- Guiños familiares y contenido con nombre propio: la lista entera, con dónde va cada cosa, en docs/FAMILY_EASTER_EGGS.md (héroes, personajes del respeto, decoraciones de la aldea, mascotas, retratos, voces, nombres de tecnologías…)

## Riesgos abiertos
- Coste de arte isométrico de 8 direcciones x 4 razas
- Rendimiento en iPad no medido
- Alcance de aldea/respeto
- Relieve y agua navegable: más coste de render, pathfinding y arte
- Grupos muy dispersos por el mapa tardan unos segundos en arrancar todos (cada parte busca su camino dentro del presupuesto); mejora posible: búsqueda jerárquica
- Edificios (Fase 3): ya bloquean casillas y la rejilla se rehace al cambiar; con la construcción habrá que recalcular los caminos que atraviesen un edificio nuevo
- Arte de colaboradores sin experiencia: se edita en Blockbench siguiendo el guion de `docs/ARTISTAS.md`; los avisos al empaquetar dicen qué falta
- Transferencia diaria limitada de Firebase Hosting en Spark: el juego se cachea como PWA y el build tiene presupuesto de tamaño
