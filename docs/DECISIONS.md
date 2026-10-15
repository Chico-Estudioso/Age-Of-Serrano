# Registro de decisiones

| Fecha | Decisión | Motivo |
|---|---|---|
| 2026-10-09 | Web primero: TypeScript + Vite + PixiJS, PWA en iPad | Sin Mac; el port a navegador sale gratis |
| 2026-10-09 | Hosting en Firebase Hosting plan Spark | Gratis; Blaze solo si hace falta, con alertas de presupuesto |
| 2026-10-09 | Vista isométrica pura 2:1 | Fidelidad con Age of Empires/Mythology |
| 2026-10-09 | Arte: 3D low-poly renderizado a sprites de 8 direcciones, baja resolución y paleta limitada | No hay artista; automatizable |
| 2026-10-09 | Niebla de guerra obligatoria | Pilar del género |
| 2026-10-09 | 4 razas antes de 1.0: 2 primero (Fase 4), 2 después (Fase 8) | Validar motor con 2 |
| 2026-10-09 | Editor solo escritorio; el juego funciona en escritorio y táctil | El autor trabaja en PC |
| 2026-10-09 | Sin iPad por ahora: validar con Playwright WebKit iPad + tests + presupuestos | Dispositivo no disponible |
| 2026-10-09 | Aldea y respeto como módulo posterior (Fase 9) | Reducir riesgo de alcance |
| 2026-10-10 | Solo un jugador antes de 1.0: campaña y escaramuzas contra la IA | Reducir alcance; el determinismo sirve para tests, IA contra IA y repeticiones, sin aritmética de punto fijo |
| 2026-10-10 | Terreno con relieve (alturas) y agua navegable con muelles, barcos pesqueros y unidades navales | Decisión del autor; afecta a proyección, profundidad y pathfinding desde la Fase 1 |
| 2026-10-10 | Commits con la identidad noreply de GitHub del autor, fijada por hook en sesiones en la nube | Privacidad del email; las sesiones en la nube traen otra identidad |
| 2026-10-10 | Flujo: `main` + ramas `feat/*`, `fix/*`, `chore/*`, `docs/*`, una PR por tarea; Conventional Commits en español | Historial limpio y revisable |
| 2026-10-10 | Prompts del kit guardados en `docs/prompts/` | Cada sesión en la nube parte solo del repo |
| 2026-10-10 | Con avance de edades; nombres provisionales estilo Age of Mythology hasta que el autor dé los suyos | Pilar de la saga; al ir por datos, renombrar no toca código |
| 2026-10-10 | El agente fusiona sus PRs (squash) cuando CI está en verde; el autor revisa después | Avanzar sin esperas entre PRs |
| 2026-10-10 | Frenos de coste: seguir en Spark sin facturación (no puede cobrar), desplegar solo Hosting y presupuesto de tamaño del build en CI | Evitar sorpresas y no agotar la transferencia diaria gratuita |
| 2026-10-10 | URL pública aceptada; login obligatorio solo si hace falta más adelante | Decisión del autor |
| 2026-10-10 | Táctil desde el principio; formato de mapa y estado serializable en la Fase 1; HUD, minimapa, sonido, escaramuza y guardado añadidos al ROADMAP | Evitar rehacer trabajo y cerrar el Nivel A con una partida completa |
| 2026-10-10 | TypeScript 6.0 (no 7) | typescript-eslint aún no admite TypeScript 7 |
| 2026-10-10 | Playwright fijado en 1.56.1 | Coincide con los navegadores preinstalados en las sesiones en la nube; subir cuando el entorno se actualice |
| 2026-10-10 | Node 22 (`.nvmrc`) en local y en CI | Mismo entorno en todas partes |
| 2026-10-10 | PWA con actualización "prompt": aviso "Hay una versión nueva" y el jugador decide | Nunca recargar en mitad de una partida |
| 2026-10-10 | Manifiesto en pantalla completa y horizontal; PixiJS con WebGL | Un RTS se juega en horizontal; WebGL es lo más compatible en iPad |
| 2026-10-10 | Presupuesto del build: 30 MB | Transferencia diaria limitada en Spark; la PWA cachea el juego tras la primera descarga |
| 2026-10-10 | Iconos provisionales generados por script (`tools/make-icons.mjs`) | Sin dependencias ni assets externos hasta tener arte |
| 2026-10-11 | Blender como módulo de Python (`bpy` 5.2) y render con Cycles en CPU | Se instala con pip en cualquier máquina; EEVEE y Workbench necesitan GPU |
| 2026-10-11 | Modelos de la prueba de concepto hechos por código (`tools/art/models.py`) | Sin licencias de terceros; las webs de modelos CC0 no son accesibles desde la nube |
| 2026-10-11 | Color de equipo en una capa gris aparte que el juego tiñe | Un único atlas sirve para todos los equipos: menos memoria en el iPad |
| 2026-10-11 | 5 direcciones guardadas y 3 reflejadas en el juego | Ahorra un 37 % de atlas; el reflejo cambia de mano escudo y espada, aceptable |
| 2026-10-11 | Paleta "Serrano 32" e iluminación plana (sol + relleno, sin luz ambiente) | Caras de tono uniforme, sin moteado ni bandas al cuantizar |
| 2026-10-11 | Simulación a 20 ticks/s con RNG sfc32 y números de coma flotante, usando solo operaciones exactas de Math (sqrt, floor, abs, imul…) | Determinismo entre navegadores sin la complejidad de la coma fija (no hay multijugador) |
| 2026-10-11 | El mundo son datos planos (sin clases); las reglas de las unidades se pasan a `step` aparte | Guardar y cargar es serializar a JSON; los tests pueden inyectar reglas propias |
| 2026-10-11 | La simulación solo cambia mediante órdenes (`move`, `stop`…) aplicadas al inicio del tick | Base para repeticiones, IA y triggers con el mismo camino |
| 2026-10-11 | Nueva carpeta `src/game` para el bucle de paso fijo y la orquestación | Ni la simulación ni el render deben conocerse entre sí |
| 2026-10-11 | Mapa en JSON con el terreno como filas de letras y las alturas como filas de dígitos por esquina | Legible y editable a mano, compacto, y el mismo formato vale para el estado guardado |
| 2026-10-11 | Alturas por esquina de casilla (0-9) en lugar de por casilla | Pendientes suaves como en Age of Empires II sin casillas especiales de rampa |
| 2026-10-11 | Agua somera transitable a pie y por barcos; profunda solo barcos | Vados y costas jugables, como en la saga |
| 2026-10-11 | Documentos versionados con migraciones encadenadas (`src/data/migrations.ts`) | Mapas y partidas antiguos siguen funcionando tras actualizar el juego |
| 2026-10-11 | Mensajes de validación de zod en español (`z.locales.es`) | El autor verá errores de mapas comprensibles en el editor |
| 2026-10-11 | Táctil: un dedo dibuja la caja de selección, dos dedos mueven la cámara, pellizcar hace zoom; el esquema contrario queda como opción | Seleccionar grupos es lo más frecuente en un RTS; decisión del autor |
| 2026-10-11 | Móviles fuera del soporte oficial por ahora | Pantalla demasiado pequeña; decisión del autor |
| 2026-10-11 | Arte de colaboradores en `art/` con una carpeta por asset; lo dibujado a mano tiene prioridad sobre el render | Sustituir un archivo y listo |
| 2026-10-11 | Herramienta recomendada para colaborar: Blockbench (modelos de cajas y skins estilo Minecraft) más un editor de píxeles para retoques | El colaborador conoce las skins de Minecraft; los modelos de la prueba ya son de cajas |
| 2026-10-11 | En ordenador, la cámara se mueve con el ratón (borde y botón central) y las letras son atajos: cuadrícula de órdenes `QWER/ASDF/ZXCV` | Propuesta del autor; atajos coherentes con los botones visibles |
| 2026-10-11 | Terreno como mallas de color por vértice (shader propio de PixiJS), en trozos de 32 x 32 casillas | Relieve con pendientes reales en una sola llamada de dibujo por trozo; rápido en iPad |
| 2026-10-11 | Cada nivel de altura sube 12 px; tono plano por triángulo en escalones de 0,1 según la pendiente | Relieve legible y coherente con el estilo de los sprites |
| 2026-10-11 | Orden de dibujo por la posición en el suelo (x + y), sin contar la altura | Pintor isométrico clásico; las unidades sobre colinas se ordenan bien |
| 2026-10-11 | Entrada con Pointer Events y un reconocedor de gestos puro (`src/input/gestures.ts`) | Un solo código para ratón, dedo y lápiz, probado sin navegador |
| 2026-10-11 | Zoom por niveles 0,5 / 1 / 2 / 3 / 4; el pellizco acumula hasta saltar de nivel | El pixel art solo se ve nítido a escalas enteras |
| 2026-10-11 | Zoom inicial con la misma escala física en todas las pantallas (zoom 1 en iPad, cuya pantalla ya es x2; zoom 2 en pantallas normales) | Las unidades se ven del mismo tamaño en iPad y en el ordenador |
| 2026-10-11 | Niebla con "sellos" de revisión por casilla y jugador (visible = vista en la revisión actual, explorada = vista alguna vez) | No hay que borrar nada en cada tick; barato con muchas unidades y fácil de guardar |
| 2026-10-11 | La niebla se dibuja oscureciendo los colores del terreno por esquina (media de 4 casillas), 5 veces por segundo y solo en los trozos que cambian | Sigue el relieve exactamente, bordes suaves y poco trabajo para la GPU del iPad |
| 2026-10-11 | Presupuesto del tick con 300 unidades: media < 2 ms y p95 < 5 ms en CI | Un tick dura 50 ms; con lo medido (0,14 ms) sobra margen para IA, pathfinding y combate |
| 2026-10-11 | Modo `?estres=N` y panel de depuración en la propia web publicada | Sin iPad a mano: el autor podrá medir el rendimiento real solo con abrir un enlace |
| 2026-10-11 | La selección es estado de la interfaz (`src/game`), no de la simulación | No afecta al determinismo ni al guardado; cada jugador tiene la suya |
| 2026-10-11 | Las órdenes de grupo se reparten en una rejilla alrededor del destino, cada hueco para la unidad más cercana | Evita que el grupo se amontone en un punto y que las unidades se crucen |
| 2026-10-11 | Zona táctil de una unidad: 24 x 44 px de mundo alrededor de los pies; si se solapan, gana la de delante | Fácil de tocar con el dedo y coherente con lo que se ve |
| 2026-10-11 | Caminos con A* por casillas (8 vecinos, sin cortar esquinas, costes enteros 10 y 14) y después "estirar la cuerda" con líneas rectas; antes, si hay línea recta, no se busca | Mapas de hasta 256 x 256 y destinos distintos por unidad (formación): un campo de flujo costaría el mapa entero en cada orden |
| 2026-10-11 | Zonas conexas precalculadas por dominio; un destino inalcanzable (agua, roca, otra isla) se cambia por el punto alcanzable más cercano | Saber al instante si hay camino y no explorar el mapa entero para nada |
| 2026-10-11 | Presupuesto de búsqueda de 4000 casillas por tick, con la cola de peticiones dentro del estado de la partida | Ningún tick se dispara aunque lleguen muchas órdenes; cuenta casillas y no tiempo, así sigue siendo determinista y se guarda con la partida |
| 2026-10-11 | Un grupo comparte un único camino: la guía (la unidad más cercana al centro) busca, y las demás entran en él por el punto más avanzado que ven; si no ven ninguno, buscan hasta el centro y dejan su camino para las siguientes | 100 unidades cruzan el mapa con una sola búsqueda (unos 3,5 ms) |
| 2026-10-11 | La formación pasa a la simulación y se orienta según el último tramo del camino; la primera fila es para las unidades a las que menos camino les queda | La IA usará lo mismo; ninguna unidad tiene que atravesar a las que ya llegaron |
| 2026-10-11 | Evitación por empujes entre unidades del mismo dominio que se solapan (radio de cada unidad en `units.json`): la parada cede ante la que se mueve, chocan y se apartan a un lado, y nunca se empuja hacia terreno no transitable | Barato, determinista y sin bloqueos de frente; los barcos y los soldados no chocan entre sí |
| 2026-10-11 | Puntos de paso "blandos": a 0,75 casillas de una esquina, si ya se ve la siguiente, se da por pasada. Atascos: medio segundo sin avanzar da la orden por cumplida cerca del destino o recalcula el camino; tras 4 recálculos sin avanzar, se rinde | Un grupo no se embudece en el punto exacto de cada esquina y nadie se queda empujando para siempre |
| 2026-10-11 | Partida guardada en versión 2 (caminos y cola), con migración desde la 1 | Las partidas antiguas siguen cargando |
| 2026-10-11 | HUD en HTML y CSS sobre el lienzo, no dibujado con PixiJS | Texto nítido a cualquier escala, botones táctiles nativos, accesible y fácil de maquetar; solo se toca el DOM cuando cambia lo que muestra |
| 2026-10-11 | Órdenes de la botonera como datos (`commands.json`, con su tecla) y cada unidad lista las suyas; recursos también como datos (`resources.json`) | Nada de contenido en el código; la tecla y la posición del botón son la misma cosa y el catálogo comprueba que no choquen |
| 2026-10-11 | Retratos del HUD sacados del propio sprite en reposo con el color del dueño | Sin arte extra; cuando haya retratos dibujados se sustituyen |
| 2026-10-11 | Minimapa en un lienzo 2D del HUD que dibuja la vista isométrica en pequeño (rombo 2:1): una imagen de una casilla por píxel, transformada | El rectángulo de la cámara sale recto y la conversión de puntos es trivial; el terreno solo se repinta con la niebla (5 veces por segundo) |
| 2026-10-11 | En el minimapa, el toque con el dedo mueve la cámara al soltar y mantener pulsado ordena sin moverla; con ratón, la cámara salta al pulsar y el clic derecho ordena | Mantener pulsado para ordenar no debe hacer perder de vista lo que se estaba mirando |
| 2026-10-11 | Grupos de control como estado de la interfaz (`src/game`), igual que la selección | No afectan a la simulación ni al determinismo; las unidades muertas se olvidan solas |
| 2026-10-11 | Botones de grupos 1 a 4 y de todo el ejército encima del minimapa; mantener pulsado guarda (con dedo y con ratón) | Al alcance del pulgar izquierdo en el iPad, sin tapar el centro de la pantalla |
| 2026-10-11 | Cuando el juego usa una tecla (Ctrl+1, Espacio…), se anula lo que haría el navegador | Ctrl+1 cambiaría de pestaña y Espacio desplazaría la página |
| 2026-10-11 | Una carpeta por asset en `art/<id>/` con su ficha `asset.json`, validada con zod y con errores que dicen la carpeta y el campo | Un colaborador sin experiencia toca solo su carpeta; el render y el empaquetado leen la misma ficha |
| 2026-10-11 | El render deja hojas de sprites (una tira por animación y dirección) en `art/<id>/render/`, guardadas en git; los atlas los monta `tools/art/pack.ts` en Node antes de `dev` y `build` y no se guardan en git | Retocar o sustituir una hoja no exige instalar Python ni Blender; lo que se edita y lo que se publica no pueden desincronizarse |
| 2026-10-11 | Color de equipo pintado en magenta en las hojas (4 tonos) | Lo mismo para el render y para lo pintado a mano: cualquier editor de píxeles sirve |
| 2026-10-11 | Dependencia `pngjs` (MIT, sin dependencias propias) solo para las herramientas | Leer y escribir PNG en Node sin reinventar un decodificador; no llega al juego publicado |
| 2026-10-11 | Herramientas en TypeScript ejecutadas directamente con Node 22 (sin compilar) | Mismo lenguaje que el juego, con tipos comprobados y sin paso de compilación |
| 2026-10-11 | Una hoja en `art/<id>/sprites/` sustituye a la del render con el mismo nombre; las direcciones reflejadas dibujadas a mano se guardan y dejan de reflejarse; puede haber assets sin modelo | Retocar es copiar una hoja y editarla, y deshacerlo es borrarla; quien dibuja a mano decide cada dirección |
| 2026-10-11 | Las comprobaciones de las hojas se hacen al empaquetar (antes de `dev` y `build`): los fallos de tamaño o de fotogramas impiden publicar; los colores fuera de paleta, la semitransparencia o los bordes solo avisan | Un error de exportación no llega nunca al juego publicado, y un retoque en curso no bloquea a nadie |
| 2026-10-11 | Modelos de Blockbench a través de glTF: el render importa la textura y las animaciones por nombre, y vuelve a la pose de reposo antes de cada pose | Blockbench exporta glTF gratis y es el formato estándar; el render no depende de un plugin |
| 2026-10-11 | Plantilla de personaje con la skin de Minecraft (64 x 64) y la UV de caja estándar, mirando al norte como en Blockbench | El colaborador ya sabe pintar skins de Minecraft y puede usar las que tenga; lo que exporte desde Blockbench encaja sin tocar nada |
| 2026-10-11 | Cuantización a la paleta "coherente": si una cara lisa cae a medias entre dos colores, se decide con su color medio y por mayoría de vecinos | El ruido mínimo del render alternaba los dos colores al azar (moteado) |
| 2026-10-11 | Guía para artistas con tres caminos (skin, retoque de hojas, modelo en Blockbench) y la paleta en formato GIMP (`art/paleta.gpl`) | Empezar por lo que el colaborador ya sabe hacer; la paleta se importa en cualquier editor de píxeles |
| 2026-10-11 | Comida al estilo Age of Mythology: bayas, caza, ganado que engorda, pesca con barcos y granjas infinitas con un aldeano por granja | Decisión del autor |
| 2026-10-11 | Los recolectores dejan lo recogido en el centro urbano (todo) o en edificios especializados (almacén: madera y oro; granero: comida) | Decisión del autor |
| 2026-10-11 | Los recursos de cada jugador son parte del estado de la partida; la economía general (recursos iniciales, población base y máxima) va en `src/data/economy.json` y cada mapa puede dar otros recursos iniciales | Contenido por datos y misiones que empiezan con lo que diga el mapa |
| 2026-10-11 | Población máxima base provisional de 10 hasta que haya edificios que la den; máximo absoluto 200 | Que se pueda jugar ya; los valores se equilibran al final de la Fase 4 |
| 2026-10-11 | Partida guardada en versión 3 (recursos de cada jugador), con migración desde la 2 | Las partidas antiguas siguen cargando |
| 2026-10-15 | Todo el arte nuevo (recursos, animales y edificios) se hace como plantilla de cajas con skin, igual que el aldeano, en lugar de modelos por código | El colaborador sabe pintar skins de Minecraft: así puede rehacer cualquier cosa del juego sin programar |
| 2026-10-15 | Edificios y recursos a 16 píxeles de skin por casilla (un bloque de Minecraft); personajes y animales a la escala del aldeano | Texturas pequeñas que se pintan cómodas; el detalle de los personajes no cambia |
| 2026-10-15 | La UV de cada caja se coloca sola en la skin (por filas, de la más alta a la más baja) y cada plantilla genera una guía con los nombres de cajas y caras | No hay que calcular la UV a mano y quien pinta sabe qué es cada zona; en edificios se oscurecen las caras que nunca se ven |
| 2026-10-15 | Edificios y nodos de recursos ocupan casillas enteras desde su esquina de arriba; tienen ids comunes con las unidades | Rejilla simple para caminos y construcción; la selección mezcla todo sin confusiones |
| 2026-10-15 | La rejilla de navegación incluye edificios y nodos y se rehace cuando cambia un contador del estado (`obstacleRevision`) | Recalcular solo cuando se pone o se quita algo; el contador va en la partida guardada |
| 2026-10-15 | Población base 0: la dan los edificios (centro urbano 15, casa 10, como en Age of Mythology), con máximo absoluto 200 | Sustituye a la base provisional de 10; los valores se equilibran al final de la Fase 4 |
| 2026-10-15 | Los edificios rivales y los recursos se ven donde el jugador ha explorado (oscurecidos si ahora no los ve) | Hasta que haya construcción y combate no cambian, así que no desvelan nada; la memoria de lo último visto llegará con ellos |
| 2026-10-15 | Para tocar edificios y recursos se usa el rectángulo de lo que se ve de su sprite (`meta.bounds` del atlas) | Se toca donde se ve el dibujo (la torre del centro urbano, la copa del árbol) sin datos a mano |
| 2026-10-15 | Partida guardada en versión 4 (edificios y nodos), con migración desde la 3 | Las partidas antiguas siguen cargando |
| 2026-10-15 | Recolección como en Age of Empires: el aldeano lleva hasta 10 y lo deja en el edificio propio más cercano que admite ese recurso; si cambia de recurso, tira lo que llevaba; si el nodo se agota, busca otro igual a menos de 8 casillas | Lo que espera cualquiera que haya jugado a la saga |
| 2026-10-15 | Ritmos provisionales por segundo: madera 0,5, oro 0,45 y comida 0,6; recursos y cargas en números enteros (se acumula la fracción en el trabajo) | Sin errores de redondeo y con la misma partida en todos los navegadores; se equilibran al final de la Fase 4 |
| 2026-10-15 | Los aldeanos que van al mismo nodo se reparten las casillas libres de alrededor (cada casilla ya elegida cuenta como 3 casillas de rodeo) | Que no se amontonen en el mismo punto de una mina |
| 2026-10-15 | La caza (ciervos) y el ganado que engorda (cabras) van en una PR aparte, con los animales como unidades de la naturaleza | PRs pequeñas; necesitan animales que se mueven y una forma de cazarlos |
| 2026-10-15 | "Ejército" y la coma eligen solo las unidades militares; los aldeanos sin trabajo tienen su botón y la tecla del punto | Como en Age of Empires: el ejército no arrastra a los aldeanos |
| 2026-10-15 | Partida guardada en versión 5 (trabajo y carga de cada unidad), con migración desde la 4 | Las partidas antiguas siguen cargando |
| 2026-10-15 | Los animales son unidades con dueño 0 (la naturaleza); el ganado pasa al jugador que tenga unidades a 2 casillas, y otro se lo queda si el dueño no tiene ninguna cerca | Como en Age of Mythology; sin un jugador "naturaleza" aparte en la partida |
| 2026-10-15 | Cazar es instantáneo al alcanzar al animal (a 1,2 casillas); el animal se convierte en un nodo de carne que se puede pisar con la comida que tenga | El combate llega en la Fase 4; la carne no puede cerrar el paso porque los cazadores están encima |
| 2026-10-15 | Valores provisionales: ciervo 100 de comida; cabra de 50 a 150, +10 por minuto | Se equilibran al final de la Fase 4 |
| 2026-10-15 | El ganado propio no entra en la caja de selección si hay otras unidades dentro, ni en "Ejército" | Que mover el ejército o los aldeanos no arrastre a las cabras |
| 2026-10-15 | Partida guardada en versión 6 (comida de los animales y caza), con migración desde la 5 | Las partidas antiguas siguen cargando |
| 2026-10-15 | Edades (en orden): Pasado Profundo, Nueva Era, Etapa Serrana y Futuro Arcano | Decisión del autor; sustituyen a los nombres provisionales |
| 2026-10-15 | Razas: Sergones (humanos), Lohloboh (hombres lobo), Querberos (cultistas del infierno) y Sevix (extraterrestres); las dos primeras en la Fase 4 y las otras dos en la Fase 8 | Decisión del autor; el orden de llegada sigue el de su lista |
| 2026-10-15 | Los guiños familiares van en nombres de algunos héroes y, sobre todo, en la historia que el autor creará con el editor; hay que avisarle cuando el editor permita crear | Decisión del autor |
| 2026-10-15 | Los modelos de Blockbench generados por script abren bien en Blockbench | Comprobado por el autor |
| 2026-10-15 | Producción como en Age of Empires: se paga al poner en la cola (hasta 5), la primera solo avanza si hay plazas de población y cancelar devuelve todo | Lo que espera quien conoce la saga; "necesitas más casas" sin bloquear la cola |
| 2026-10-15 | Cada unidad tiene coste y tiempo de entrenamiento en `units.json`; cada edificio lista lo que entrena en `buildings.json` (en el orden de la botonera) | Contenido por datos; las razas añadirán sus unidades sin código |
| 2026-10-15 | Las unidades salen por la casilla libre más cercana al frente del edificio (la esquina de abajo en pantalla); el punto de reunión llegará con la construcción | Que se vean salir; la siguiente PR añade dónde se reúnen |
| 2026-10-15 | Partida guardada en versión 7 (cola de cada edificio), con migración desde la 6 | Las partidas antiguas siguen cargando |
| 2026-10-15 | Estilo de arte: la resolución del estilo B (casilla de 96 px) con el contorno negro del estilo A; al empezar, cada píxel del arte ocupa un píxel físico de la pantalla (zoom 0,5 en el iPad, 1 en el ordenador) | Decisión del autor: que quepa mucho mapa sin saturar y que se vea el detalle |
| 2026-10-15 | Construcción como en Age of Empires: se paga al poner los cimientos; cada aldeano suma un tick de trabajo por tick (dos aldeanos, el doble de rápido); los cimientos cierran el paso desde el principio | Lo que espera quien conoce la saga; trabajo en números enteros, sin errores de redondeo |
| 2026-10-15 | No se pueden poner cimientos encima de unidades (de nadie), en terreno no edificable (agua somera, roca) ni en casillas sin explorar | Regla simple y sin empujar unidades; se puede revisar si molesta al jugar |
| 2026-10-15 | Valores provisionales: casa 25 de madera y 25 s; almacén y granero 100 de madera y 35 s (como en Age of Empires II) | Se equilibran al final de la Fase 4 |
| 2026-10-15 | Al acabar un almacén o un granero, los aldeanos que lo construían se ponen a recoger el recurso más cercano (a 8 casillas) que se deja en él | Como en Age of Empires: no hay que mandarlos a mano |
| 2026-10-15 | Colocar edificios: con el ratón el fantasma sigue al puntero y el clic construye (mayúsculas para varios); con el dedo, el fantasma sale en el centro de la pantalla, tocar o arrastrar lo mueve y tocarlo otra vez construye, con botones "Construir aquí" y "Cancelar" en la botonera | En el iPad no hay puntero que seguir y un solo toque construiría sin querer |
| 2026-10-15 | Los cimientos se dibujan con el edificio en transparente y la parte construida en color, que sube desde el suelo; no hace falta arte nuevo | Se ve cuánto falta sin barras encima del mapa; el hermano no tiene que pintar más |
| 2026-10-15 | Partida guardada en versión 8 (cimientos y trabajo de construir), con migración desde la 7 | Las partidas antiguas siguen cargando |
| 2026-10-15 | Iconos de los recursos y la población: PNG de 24 x 24 en `art/iconos/<id>.png` (el id del recurso), generados con Blender con la misma paleta y contorno que los sprites y retocables a mano | Petición del autor: los rombos de colores no decían qué era cada recurso; a 24 px salen nítidos en el iPad (x2) y a tamaño real en el ordenador |
| 2026-10-15 | El mapa por defecto es Valle (96 x 96, dos jugadores), hecho por un generador con semilla y simétrico respecto al centro; el de 32 x 32 queda para los tests (`?mapa=prueba`) | Petición del autor (el mapa era pequeño); un mapa normal de Age of Empires para dos mide unas 120 x 120. El generador servirá para la escaramuza; la simulación tarda lo mismo (0,3 ms por tick con 328 unidades) |
| 2026-10-15 | El archivo del mapa generado se guarda en el repositorio y un test comprueba que coincide con lo que sale del generador | Se puede leer, editar y comparar; si cambia el generador, el test avisa de que hay que regenerarlo |
| 2026-10-15 | Punto de reunión como en Age of Empires: con ratón, clic derecho con el edificio elegido; con el dedo, botón "Reunión" (V) y tocar el sitio (tocar el suelo con un edificio elegido sigue quitando la selección); marcado sobre un recurso, las unidades que saben lo recogen | En el iPad, un toque en el suelo no puede ser a la vez quitar la selección y poner el punto |
| 2026-10-15 | La bandera del punto de reunión solo se ve con el edificio elegido y se dibuja con formas sencillas, sin arte nuevo | Que el mapa no se llene de banderas; el hermano no tiene que pintar más |
| 2026-10-15 | Partida guardada en versión 9 (punto de reunión de cada edificio), con migración desde la 8 | Las partidas antiguas siguen cargando |
| 2026-10-15 | Granjas como en Age of Mythology: comida sin fin, un solo granjero (los demás que se manden van hasta ella sin más), se pueden pisar y el granjero trabaja dentro; quien la acaba se queda a cultivarla | Lo que espera quien conoce la saga; un granjero por granja hace que haya que construir más |
| 2026-10-15 | La granja es un edificio con `farm` (recurso y ritmo) y `blocking: false` en los datos; la navegación usa la ocupación sin lo que se pisa, y para construir cuentan todas las casillas | No hace falta un tipo nuevo de cosa en el mapa; el mismo campo servirá para otros edificios que se pisen |
| 2026-10-15 | Valores provisionales: granja de 2 x 2, 60 de madera, 15 s, 0,4 de comida por segundo (las bayas dan 0,6) | Se equilibran al final de la Fase 4 |
| 2026-10-15 | Modelos low poly, como en Age of Mythology, para unidades, animales y recursos; los edificios ya hechos de cajas (centro urbano, casa, almacén, granero y granja) se quedan como están | Decisión del autor tras comparar cúbico, low poly y mezcla (`docs/art-poc/estilos-low-poly.png`): los edificios de cajas están muy detallados |
| 2026-10-15 | Los modelos low poly se hacen por código en `tools/art/models.py` (formas sencillas y una función de pose por animación), como el soldado; las plantillas de cajas del aldeano, los animales y los recursos se quitan del repositorio (siguen en el historial de git) | Sin dependencias ni modelos de terceros; cómo los edita el hermano del autor está por decidir (él se lo preguntará) |
| 2026-10-15 | La celda del aldeano pasa a 72 x 84 (punto de apoyo 0,87) | Al trabajar mirando al norte, la azada levantada no cabía en 72 x 72 |
