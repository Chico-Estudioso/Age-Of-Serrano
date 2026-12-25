# Mapas de la campaña

Los 20 mapas que necesitan las 22 misiones del prólogo y de los actos 1 y 2, para repartirlos entre quienes hacen mapas. Los del acto 3 van detrás, según se hacen: su guion y la propuesta de misiones están en [`ACTO_3.md`](ACTO_3.md). Aquí se apunta quién hace cada uno, si está hecho y lo que le falte. La historia de cada misión está en el guion de la campaña (un documento aparte); cómo se monta una misión, en [`GUIA_CAMPANA.md`](GUIA_CAMPANA.md).

## Cómo se usa

1. Elige un mapa que esté **Sin empezar** y pon tu nombre en **Quién** y **En curso** en **Estado**, para que nadie haga el mismo. Si el mapa sale del paquete de mapas del autor, en **Quién** va «Del paquete» y el nombre del mapa.
2. Hazlo en el editor (Archivo → Mapa nuevo, con el tamaño de su ficha) siguiendo su ficha. Solo hace falta el terreno, las alturas, los recursos, las bases y las regiones con nombre. Los objetivos, los triggers, los diálogos y las cinemáticas se ponen después.
3. Envíalo con **Equipo → Niveles** o pásaselo al autor, y pon **Hecho** en **Estado**.
4. Si para hacerlo falta algo en el juego (un terreno, un edificio…), escríbelo en **Falta**. Si ya no falta, bórralo.

Para todos los mapas:

- El jugador 1 es siempre quien juega.
- Las regiones llevan el nombre que dice la ficha (Cárcel, Mirador 1, Presos…).
- El **Puente** es un terreno (tecla 0): plano, a la altura del agua. En el M03 se rompe con el trigger **Cambiar el terreno** (Puente → Agua profunda), y las **puertas malditas** son un edificio (Catálogo → Edificios) que se pone en el mapa o aparece con **Poner un edificio**.
- En el M06, el bosque arde con el trigger **Quemar el bosque** (sus árboles desaparecen y arden un rato; con **Cambiar el terreno** queda ceniza). El **gran lanzallamas** es un edificio (Catálogo → Edificios) que aparece con **Poner un edificio**, y **Dar o quitar recursos** cobra lo reunido para hacerlo.
- Surtur (M04 a M09) es volcánica: **Ceniza** (tecla 7), **Lava** (8), **Agua hirviendo** (9), **Roca** para los riscos y el **árbol seco** (Catálogo → Recursos). La lava y el agua hirviendo no se cruzan, ni a pie ni en barco.
- El Yacimiento del 4 (M10, M17 a M19) es de **Arena** y **Roca**, con los **cristales del Yacimiento** de adorno (Catálogo → Recursos: no dan nada y no dejan pasar). Para que algo explote en una cinemática (los barcos del M10), el evento **Explosión** de la pista **Pantalla**.
- El **observatorio** del M20 es un edificio (Catálogo → Edificios): una torre vieja de 3 x 3 con cúpula y telescopio, que no se construye ni se puede atacar. Lleva la bandera del equipo de su dueño: con **Cambiar de bando** se ve que lo toma otro.
- Los Sevix llegan por el **teletransportador** (Catálogo → Edificios, M18): una puerta de energía de 3 x 3 que se pone del jugador sevix. Tiene vida (1500) y se rompe (las flechas casi no le hacen nada), pero no se construye.
- Los bosques del Khan (M12 a M16) tienen el **tótem del culto** (Catálogo → Edificios): el de los Querberos que controla a los lobos. Se pone en el mapa como cualquier edificio, del jugador enemigo; tiene vida y se rompe (las flechas casi no le hacen nada), pero no se construye.
- En Surtur la comida y la madera escasean pero no faltan: lo justo para cumplir el objetivo, cerca de la base o a la vista. El oro sí abunda.

## Estado

| Mapa | Misiones | Quién | Estado | Falta |
|---|---|---|---|---|
| M01 Granjas de Gonzard | P1 | Campaña del juego (`durotan/lecciones-en-la-granja`) | Hecho | |
| M02 La aldea tomada | P2 | Campaña del juego (`durotan/la-aldea-tomada`) | Hecho | El señor feudal: personaje propio (de momento hace de él un lancero amarillo) |
| M03 El Puente del Cachorrillo | 1 | Campaña del juego (`durotan/el-puente-del-cachorrillo`) | Hecho | |
| M04 Costa de Surtur | 2 | Campaña del juego (`durotan/aguas-hirvientes`); el mapa, del hermano del autor | Hecho | |
| M05 La aldea de ceniza | 3 | Campaña del juego (`durotan/la-aldea-de-ceniza`); el mapa, del hermano del autor | Hecho | |
| M06 El bosque que cierra el paso | 4 | Campaña del juego (`durotan/el-gran-lanzallamas`) | Hecho | |
| M07 Los miradores del volcán | 5 | Campaña del juego (`durotan/los-miradores-del-volcan`) | Hecho | |
| M08 La mina aislada | 6 | Campaña del juego (`durotan/la-mina-aislada`) | Hecho | |
| M09 Las minas de Surtur | 7 | Campaña del juego (`durotan/las-minas-de-surtur`) | Hecho | |
| M10 Loma del Yacimiento | 8 | Campaña del juego (`durotan/emboscada-en-el-yacimiento`) | Hecho | |
| M11 La linde del Khan | 9 | Campaña del juego (`durotan/la-linde-del-khan`) | Hecho | |
| M12 El bosque del Khan | 10 y 14 | Campaña del juego (`durotan/los-totems-de-rolca`, misión 10, y `durotan/el-festin-de-rolca`, misión 14) | Hecho | |
| M13 Los claros de la manada | 11 | Campaña del juego (`durotan/los-claros-de-la-manada`) | Hecho | |
| M14 La guarida de Elma | 12 | Campaña del juego (`durotan/la-guarida-de-elma`) | Hecho | |
| M15 El río de Ledal | 13 | Campaña del juego (`durotan/el-rio-de-ledal`) | Hecho | |
| M16 Las Fauces del Lobo | 15 | Campaña del juego (`durotan/las-fauces-del-lobo`) | Hecho | |
| M17 Tierra extraña | 16 y 17 | Campaña del juego (`durotan/tierra-extrana` y `durotan/los-escudos`) | Hecho | Dos mapas con el mismo Yacimiento |
| M18 Los teletransportadores | 18 | Campaña del juego (`durotan/los-teletransportadores`) | Hecho | |
| M19 La colonia | 19 | Campaña del juego (`durotan/la-colonia`) | Hecho | |
| M20 El observatorio | 20 | Campaña del juego (`durotan/el-observatorio`) | Hecho | |
| M21 La costa del oeste | 21 | Campaña del juego (`durotan/la-costa-del-oeste`) | Hecho | |
| M22 La costa del este | 22 | Campaña del juego (`durotan/la-costa-del-este`) | Hecho | |
| M23 Los campos tomados | 23 | Campaña del juego (`durotan/los-campos-tomados`) | Hecho | |
| M24 El paso de las torres | 24 | Campaña del juego (`durotan/el-paso-de-las-torres`) | Hecho | |
| M25 El encargo | 25 | Campaña del juego (`durotan/el-encargo`) | Hecho | |
| M26 Demasiado fácil | 26 | Campaña del juego (`durotan/demasiado-facil`) | Hecho | |
| M27 El campamento base | 27 | Campaña del juego (`durotan/el-campamento-base`) | Hecho | |
| M28 El asedio de Gonzard, primera parte | 28 | Campaña del juego (`durotan/el-asedio-de-gonzard`) | Hecho | |
| M29 Desde el sur | 29 | Campaña del juego (`durotan/desde-el-sur`) | Hecho | |
| M30 La manada unida | 30 | Campaña del juego (`durotan/la-manada-unida`) | Hecho | |
| M31 El asedio de Gonzard, segunda parte | 31 | Campaña del juego (`durotan/la-capital`) | Hecho | |

Estado: **Sin empezar**, **En curso** o **Hecho**.

## Fichas

Los tamaños van en casillas (ancho × alto).

### Prólogo: Gonzard

**M01 Granjas de Gonzard** (misión P1, aprender a jugar). 64 × 64. Campo verde, un río con un vado y bosques pequeños.
- Tu base abajo a la izquierda.
- Bayas, ciervos, un bosque y una mina de oro cerca de tu base.
- Un campamento de espías querberos al otro lado del vado.
- **Hecho**, con su misión «Lecciones en la granja», en la campaña Durotan (`src/data/campaigns/durotan/lecciones-en-la-granja.json`). Lo saca `node tools/campaign-maps/lecciones-en-la-granja.ts`: para cambiarlo, se cambia el script y se vuelve a sacar (o se copia la campaña al panel y se retoca en el editor).
- Es un tutorial por pasos: cada objetivo aparece al cumplir el anterior (llegar a la granja → 100 de madera y 100 de comida → una casa y un cuartel → 5 soldados → acabar con los espías), con un diálogo del Carterista que explica el paso. Empiezas sin madera ni comida, para tener que recogerlas.
- Los espías no tienen IA: su campamento espera quieto. Es a propósito, para que la primera misión no meta prisa.

**M02 La aldea tomada** (misión P2, rescate y conquista). 80 × 80. Prados y caminos de Gonzard.
- Una aldea con empalizada en el centro, ocupada por los Querberos.
- La región **Cárcel** dentro de la aldea, donde están los aldeanos encerrados.
- Tu base fuera, y dos caminos de entrada a la aldea.
- **Hecho**, con la misión entera (objetivos, triggers, diálogos y cinemáticas), en la campaña Durotan (`src/data/campaigns/durotan/la-aldea-tomada.json`): se juega en **Campaña → Durotan**, después de «Lecciones en la granja». Para retocarlo: **Panel → Campañas → Campañas del juego → Copiar «Durotan» a mis campañas** y se abre en el editor.

### Acto 1: Las minas de Surtur

**M03 El Puente del Cachorrillo** (misión 1, defensa y huida). 96 × 64. Un barranco con un río profundo y el gran puente, al norte de Gonzard.
- El puente en el centro, cruzando el río.
- Tu lado, el sur: casas que evacuar y la ciudadela al fondo.
- El otro lado, el norte: sitio para las puertas malditas.
- **Hecho**, con su misión «El Puente del Cachorrillo», en la campaña Durotan (`src/data/campaigns/durotan/el-puente-del-cachorrillo.json`), después del prólogo. Lo saca `node tools/campaign-maps/el-puente-del-cachorrillo.ts`.
- El barranco es de roca con el río en el fondo, y el puente (4 casillas de ancho) es lo único que lo cruza. Al norte, el campamento querbero; al sur, tres aldeas (oeste, este y junto al puente) que se van vaciando hacia la ciudadela amurallada, con su centro urbano y tres puertas.
- Tres partes, unos 16–17 minutos con las cinemáticas:
  1. **El puente** (12 minutos): una oleada cada 45 s, blodpums cada minuto desde las 3:20, una gran carga a las 6:30, un ariete con escolta a las 8:00 (y a los 10 s llega la guardia de la ciudadela: 3 soldados, 2 lanceros y 2 arqueros) y otra carga a las 10:30; cada 2 minutos llegan 2 soldados y un arquero de la ciudadela. Secundario: dos canteros pueden levantar una torre de vigilancia en la boca del puente (se empieza en la Nueva Era, con 300 de comida, 300 de madera y 200 de oro). Los aldeanos que llegan a la ciudadela pueden recoger oro y bayas para que el cuartel entrene más.
  2. **La huida**: a las 11:50, cinemática de las puertas malditas; al acabar, el puente cae (quien esté encima, cae con él), salen los objetivos de la huida y de la ciudadela, y los Querberos suben por el barranco por los dos lados, cada 15 s, hacia el camino de la ciudadela.
  3. **La ciudadela** (3 minutos): con Durotan dentro, el asalto llega cada 30 s por el oeste y por el este, y al minuto un ariete con escolta contra las puertas. El reloj solo corre con Durotan dentro. A los 3 minutos se retiran y se gana.
- Se pierde si cae Durotan o el centro urbano de la ciudadela.
- Con un bot sencillo se gana hacia los 15 minutos de partida, con la torre y sin ella, pero justo: en el último minuto el asalto rompe las murallas.
- La dificultad se ajustó simulando la partida: si Durotan va delante de todo, los blodpums lo tumban; con las tropas en la boca del puente y él detrás, se llega al giro con una docena de unidades.

**M04 Costa de Surtur** (misión 2, fundar un campamento). 96 × 96. Costa volcánica: roca, ceniza y agua hirviendo.
- Una playa de desembarco al este, por donde llegan los barcos.
- Un asentamiento abandonado cerca de la playa (ahí se construye el centro urbano).
- Mucho oro; madera y comida justas, a la vista de la base.
- Un desfiladero por el que llega la patrulla querbera.
- **Hecho**, con la misión entera («Aguas hirvientes»), en la campaña Durotan (`src/data/campaigns/durotan/aguas-hirvientes.json`), detrás del M03. El mapa lo dibujó el hermano del autor: su original está tal cual en `tools/campaign-maps/originales/costa-de-surtur.json`, y `node tools/campaign-maps/aguas-hirvientes.ts` lo retoca y le pone la misión.
- Retoques al original: las casillas que suben 3 niveles o más son de roca (lo que corta el paso es el terreno, no la altura, y la tropa subía por los acantilados); un cerro nuevo junto a la playa deja un desfiladero al este del asentamiento, la única entrada por tierra; y las cabras y los ciervos son de la naturaleza.
- En su mapa la playa queda al suroeste, no al este como decía la ficha: los barcos llegan por ahí y se deshacen en el agua hirviendo (cinemática de entrada). Se empieza con Durotan, Milo, 7 aldeanos, 4 soldados y 3 arqueros, sin centro urbano y con madera para un almacén. Hay que levantar el centro urbano en el asentamiento y juntar 300 de oro antes del minuto 10: con ese oro se arman los marineros (5 soldados y 4 pistoleros; el oro se gasta) y toca acabar con la patrulla, que sale en el minuto 9 de su puesto del noreste (13 querberos). Si en el minuto 10 no están armados, se pierde; también si cae Durotan. Por el camino vienen exploradores (a los 3:20 y a los 6:30).
- Quien se gaste la madera sin hacer el almacén recibe 100 más a los 2:30, una vez. De secundario, encontrar el valle verde del norte: sus cabras se pueden llevar al campamento. En la playa del sur, los tres pastores alemanes de su mapa guardan la carne (un guiño a Karuna).
- La dificultad se ajustó con un bot: haciendo las cosas deprisa arma a los marineros hacia el minuto 5 y medio, y tardando 15 segundos en cada decisión, hacia el 7. La patrulla le cuesta desde casi nada hasta algo más de la mitad de la tropa (con un sangriento más caía Durotan cuando iba delante de todos). Dura unos 10–12 minutos.

**M05 La aldea de ceniza** (misión 3, conquistar una aldea). 96 × 96. Volcánico.
- Una aldea minera con su guarnición querbera.
- El camino por el que llega el capataz querbero.
- **Hecho**, con la misión entera, en la campaña Durotan (`src/data/campaigns/durotan/la-aldea-de-ceniza.json`), detrás del M04. El mapa lo dibujó el hermano del autor: su original está en `tools/campaign-maps/originales/la-aldea-de-ceniza.json`, y `node tools/campaign-maps/la-aldea-de-ceniza.ts` lo retoca y le pone la aldea y la misión.
- Retoques al original: las paredes de los montes, de roca (como en el M04); una rampa que sube de la aldea a las minas del monte del centro; un paso estrecho al valle verde del sureste, que estaba cerrado por todos lados; y los animales, de la naturaleza.
- Campamento en marcha en el rincón verde del suroeste (centro urbano, cuartel, almacén, 8 aldeanos y 9 de tropa con Durotan). La aldea está en el codo del camino, entre los montes del norte y el de las minas, con una torre, 10 querberos (2 arriba, en la mina) y dos guardias por el camino. Por el sur se rodea el monte sin encontrar a nadie, con el doble de camino. Mientras la aldea sea querbera, bajan tres partidas al campamento (a los 3:30, 7:00 y 11:00).
- Al caer la guarnición, la aldea entera (la torre también) y 8 mineros pasan a Durotan. Un querbero avisa al capataz y llegan tres oleadas por el noreste, a los 1:40, 3:10 y 4:40, la última con él. Se gana al acabar con el capataz (los suyos se van). Se pierde si cae Durotan o si la aldea se queda 40 segundos sin nadie y con querberos dentro (a los 10 avisan los mineros).
- Secundarios: quemar el cuartel del capataz (la segunda oleada no sale) y encontrar el valle escondido.
- Al final los mineros hablan del bosque seco que cierra el paso y el contramaestre saca los planos del gran lanzallamas, con los que empieza el M06.
- La dificultad se ajustó con un bot: gana entre los minutos 17 y 23, aunque el primer ataque le salga mal. Con el doble de blodpums en la guarnición y en el camino (6 en vez de 3) perdía ejércitos de 24 sin tomar la aldea.

**M06 El bosque que cierra el paso** (misión 4, economía bajo presión). 96 × 96. Volcánico, con un bosque.
- Un bosque muy espeso de lado a lado del mapa (el que quema el gran lanzallamas).
- Tu base delante del bosque y el puesto querbero detrás.
- Los asaltos entran por los lados.
- **Hecho**, con la misión entera, en la campaña Durotan (`src/data/campaigns/durotan/el-gran-lanzallamas.json`, sale de `tools/campaign-maps/el-gran-lanzallamas.ts`), detrás del M05.
- Un bosque seco de 12 filas cruza el mapa: las 6 del centro sin huecos (no se cruza), los bordes más claros (de ahí sale la madera). Al sur, la base con tres minas de oro y bayas justas; delante del bosque, el claro donde se monta el lanzallamas (no se construye nada ahí). Al norte, el puesto querbero amurallado, con dos cuarteles, y lagos de lava.
- Hay que tener a la vez 800 de oro y 500 de madera. Cada 3 minutos asaltan por los dos flancos (2 acólitos y un sangriento por lado), con un blodpum más por lado desde las 9:00 y más fuertes (y un portaplagas) desde las 15:00. Al tenerlo todo, se paga, sale el gran lanzallamas (cinemática), el bosque arde entero y queda ceniza (cinemática del giro), se acaban los asaltos y sale el objetivo de destruir los dos cuarteles. El puesto contraataca contra la base y, mientras le quede un cuartel, repone a sus defensores (dos acólitos por minuto en el patio, mientras tenga menos de seis dentro) y cada 3 minutos manda una partida (2 acólitos y un sangriento) contra la base. Detrás de la base hay dos arboledas de árboles secos que no arden: después del fuego son la única madera. Se pierde si cae Durotan.
- La dificultad se ajustó simulando la partida: sin tocar nada, los asaltos se comen a los aldeanos a los 7 minutos y a Durotan a los 15; con la tropa guardando la base, aguanta hasta los blodpums de las 9:00, así que hay que entrenar y darse prisa con el oro.
- Duración (Fase 13): un bot de prueba, que juega peor que una persona (macro lenta y ataques a goteo), monta el lanzallamas hacia las 14:00 y gana hacia las 42:00; una persona debería tardar unos 25 minutos. Con dos torres en el puesto o una guarnición mayor (14, con blodpums), el bot pasaba de los 47 minutos: las torres destrozan a los soldados de la primera edad.

**M07 Los miradores del volcán** (misión 5, control de zonas). 96 × 96. Un volcán con laderas altas.
- Tres miradores en alto, regiones **Mirador 1**, **Mirador 2** y **Mirador 3**, con subidas estrechas.
- Tu base abajo.
- Bases querberas a dos lados.
- **Hecho**, con la misión entera, en la campaña Durotan (`src/data/campaigns/durotan/los-miradores-del-volcan.json`, sale de `tools/campaign-maps/los-miradores-del-volcan.ts`), detrás del M06.
- El volcán ocupa el centro: laderas de roca (no se pasa), cráter de lava y dos ríos de lava. Los miradores son rellanos de tierra: el 1 al oeste, el 3 al este y el 2, el alto, detrás del cráter. Se sube a los de los lados desde tu base (al sur) y desde el campamento de su lado; al alto, por el borde del cráter desde los de los lados o desde el norte. Cada mirador empieza con guardia querbera (el alto, la más fuerte).
- Hay que tener los tres a la vez 5 minutos: el reloj (la variable `reloj`) sube cada segundo con alguien tuyo en los tres y ningún querbero dentro; con un enemigo dentro se para y, si un mirador se queda sin nadie tuyo, vuelve a 0 (con aviso). Hay avisos al empezar a contar, a cada minuto que queda y a los 10 segundos.
- Cada campamento manda 2 acólitos y un sangriento a su mirador cada 90 segundos (y un blodpum desde las 6:00) mientras le quede el cuartel; del norte suben 2 acólitos y un blodpum al alto cada 2 minutos y medio. Solo suben si arriba tienen menos de 4, para que no se amontonen. Con el reloj en marcha contraatacan cinco veces, cada una solo la primera vez que el reloj llega a ese punto: a los 0:30, al alto con un portaplagas; a los 1:40, por los dos lados con blodpums; a los 2:40, al alto con un sangriento; a los 3:40, por los dos lados con sangrientos; y a los 4:30, la última carga, por los tres sitios a la vez. Destruir los cuarteles de los campamentos es secundario (y deja a ese lado sin tropas); Durotan avisa en los objetivos de que, sin ellos, arriba se aguanta mejor. Se pierde si cae Durotan.
- Al ganar, desde el mirador alto se ven las tres minas, al norte, al otro lado de un río de lava (no se llega): la aislada, sola al oeste (la del M08), y las dos de la fortaleza amurallada de VINAGRE, al este (las del M09). El minero enseña los puntos débiles de la fortaleza, como pide el guion para el final de la misión 5: una puerta pequeña en el lado de poniente y un arroyo de agua somera donde no hay muralla. El M09 tiene que respetarlos.
- La dificultad se ajustó simulando la partida: con la tropa del principio repartida en los tres miradores y sin entrenar más, el reloj llega a minuto y medio y luego se pierden; hay que entrenar y mandar refuerzos.
- Duración (Fase 13): con un bot sencillo, si los campamentos ya han caído, unos veinte soldados arriba aguantan los 5 minutos sin reinicios; con los campamentos en pie, sus tandas desgastan a los lados y el bot acaba perdiendo. Con la tropa del principio, el bot tira los dos campamentos en unos 4 minutos. Un jugador debería tardar unos 20–25 minutos. Que los contraataques se repitieran a cada reinicio del reloj (como antes) hacía imposible salir de la espiral con un reloj de 5 minutos.

**M08 La mina aislada** (misión 6, comando sin base). 80 × 80. Volcánico, una meseta.
- La mina en una meseta con murallas y dos puertas.
- Caminos estrechos para subir.
- La región **Presos** dentro, donde están los mineros presos.
- Sin base para ti: solo Durotan y sus soldados.
- **Hecho**, con la misión entera, en la campaña Durotan (`src/data/campaigns/durotan/la-mina-aislada.json`, sale de `tools/campaign-maps/la-mina-aislada.ts`), detrás del M07.
- La meseta, en el norte, rodeada de riscos de roca y charcas de lava; se sube por dos caminos estrechos, uno desde el sur (donde empieza Durotan con 12 soldados) y otro que rodea por el este. Cada uno acaba en una puerta de la muralla con un blodpum y dos querberos detrás, y en los caminos hay guardias en lo más estrecho.
- Dentro, la mina tiene su propio patio amurallado con otra puerta y un blodpum; allí está el **capataz** (un portaplagas) con su guardia. El corral de los presos (región **Presos**), en la esquina del noroeste, tiene su puerta y dos guardias.
- Objetivos: romper una de las dos puertas (la variable `brecha`) y acabar con el capataz. Al caer la primera llegan refuerzos de Gonzard abajo (4 soldados y 2 arqueros) y, por el camino del este, querberos de la fortaleza de VINAGRE; al minuto y cuarto suben más por el camino del sur, por detrás. Liberar a los presos es secundario: al romper la puerta del corral salen 5 mineros tuyos y la casa del corral pasa a ser tuya. Se pierde si cae Durotan.
- Al este, al otro lado de la lava (no se llega), se ve de lejos la fortaleza de VINAGRE con sus dos minas, la puerta pequeña de poniente y el arroyo, como en el final del M07. La cinemática del final los enseña y lleva al M09.
- La dificultad se ajustó simulando la partida con un jugador sencillo que pega al enemigo más cercano: por el sur se gana en unos 2 minutos y medio con 4 soldados vivos y Durotan muy tocado; liberando a los presos o yendo por el este se llega con más tropa.

**M09 Las minas de Surtur** (misión 7, asedio con base). 160 × 160. Volcánico, grande.
- Dos minas fortificadas, separadas, cada una con murallas, puertas y su base querbera.
- Tu base junto a la primera mina.
- Un punto débil en cada mina: una puerta lateral o un paso por agua somera.
- Mucho oro y poca madera: que importe dónde se construye.
- **Hecho**, con la misión entera, en la campaña Durotan (`src/data/campaigns/durotan/las-minas-de-surtur.json`, sale de `tools/campaign-maps/las-minas-de-surtur.ts`), detrás del M08. Al ganarla, la campaña pasa por la aldea (**Aldea al ganarla**).
- La fortaleza de VINAGRE ocupa el norte, contra los riscos: dos recintos amurallados, uno al lado del otro y con un muro en medio (como se ve en el final del M07 y del M08), cada uno con su mina, su centro urbano y sus casas. VINAGRE (jugador 2, IA normal) tiene las dos bases; la guarnición (jugador 3, sin IA) tiene las murallas y las puertas y no se mueve de su sitio. Las puertas grandes, al sur, están muy guardadas (dos blodpums, un portaplagas y cinco más).
- Los puntos débiles, los del M07: la mina del oeste tiene una puerta pequeña en poniente con dos de guardia; a la del este se entra andando por el arroyo, que cruza la muralla por donde no la hay, con uno solo.
- Gonzard empieza en la Nueva Era, al suroeste, con centro urbano, cuartel, tres casas y un almacén, Durotan, 8 aldeanos, 6 soldados y 4 arqueros. Hay 26 000 de oro (un campo de tres minas en el centro, con un puesto querbero, y más al este y junto a la puerta pequeña) y unos 12 000 de madera en bosquecillos secos sueltos; poca comida (bayas y granjas).
- Objetivos: destruir el centro urbano de cada mina (las variables `oeste` y `este`); derrotar a VINAGRE es secundario. Al caer la primera mina, de la otra salen a recuperarla (4 acólitos, 2 blodpums y un portaplagas). Se pierde si cae Durotan.
- Junto al centro urbano de la mina del este, la guarnición tiene una **fortaleza** (4000 de vida, 4 flechas de 9 a 7 casillas): para tirarla hacen falta arietes, del taller de asedio, en la Etapa Serrana, y la madera para el taller y los arietes es justo lo que falta. El minero lo avisa en la cinemática de entrada (la cámara pasa por ella) y en el plan.
- Primero se ajustó simulando la partida con un bot (la economía de la IA normal para Gonzard y un ejército que ataca por la puerta pequeña y luego por el arroyo): dejando 8 de guardia en el campamento se ganaba en unos 18 minutos, y atacando pronto con 20, en 13. Si Durotan va delante o el campamento se queda con 4, cae: VINAGRE ataca el campamento desde el minuto 9 con unos diez, casi todos blodpums.
- Más larga (fase 13, objetivo 45–60 minutos): se midió dejando que la IA del juego jugara de Gonzard (sin la regla de Durotan), 60–90 minutos de juego por partida. Con la IA nueva, que usa todo, la misión ya se alargaba sola: la difícil ganaba en 30–44 minutos (media 34) y la normal perdía 2 de 3. Con la fortaleza del este, la difícil gana en 30–51 (media 41) y la normal pierde 2 de 3; con una fortaleza en cada mina, ni la difícil gana, y con VINAGRE en difícil, tampoco. Una persona que conoce el juego, unos 45–55 minutos.

### Acto 2: Los bosques del Khan

**M10 Loma del Yacimiento** (misión 8, defensa por oleadas, con el Carterista). 80 × 80. El Yacimiento del 4: arena, roca y cristales.
- Una loma con recursos donde se defiende el Carterista.
- Tres entradas por donde llegan las oleadas.
- La costa al fondo, con los barcos para huir.
- **Hecho**, con la misión entera («Emboscada en el Yacimiento»), en la campaña Durotan (`src/data/campaigns/durotan/emboscada-en-el-yacimiento.json`, sale de `tools/campaign-maps/emboscada-en-el-yacimiento.ts`), detrás del M09.
- La loma está en alto, contra el mar del oeste, dentro de un anillo de roca (una cresta gris que llega hasta el agua, para que no se rodee por la orilla) con tres pasos de 4 a 6 casillas: el del norte, el del este y el del sur. Delante de cada paso hay un campamento querbero (jugador 2, sin IA) con un cuartel y 6 de guardia.
- El Carterista empieza en la Nueva Era con centro urbano, tres casas, cuartel, almacén, granja y un muelle en la orilla, 8 aldeanos, 6 soldados, 2 lanceros y 5 arqueros (400 de comida, 500 de madera y 300 de oro). En la loma hay dos minas de oro, bayas y tres bosquecillos; en el mar, peces. Los cristales del Yacimiento adornan dentro y fuera.
- Objetivos: aguantar 20 minutos (los barcos); destruir los tres cuarteles es secundario. Se pierde si cae el Carterista.
- Las oleadas salen de los campamentos y van a la loma. Son 10, de las 2:00 a las 18:00, una cada 1:47 más o menos (sale de una tabla en el script: la primera, la última y cuántas hay): primero por el norte (3 acólitos), luego por el este y por el sur; desde la cuarta (7:20) por dos pasos y con blodpums; desde la séptima (12:40) por los tres a la vez y con portaplagas; en la novena (16:13) llegan los **arietes** por el norte y el sur (van a por las murallas y las casas, con aviso: «salid a por ellos, los jinetes los primeros»), y la última, a las 18:00, son 30, con un ariete por paso. Un campamento sin su cuartel ya no manda a nadie por su paso (con aviso).
- Cinemática de entrada (el Yacimiento, los tres campamentos y el Carterista: «Rodeados no: emboscados») y de final: llegan tres galeras al muelle, el Carterista sube y, mar adentro, cada barco explota (evento **Explosión**). «Ninguno llegó a Gonzard».
- La dificultad se ajustó simulando la partida con un bot (la economía de la IA normal y la tropa yendo a por el que se acerca a la loma): se gana sin que el Carterista reciba un golpe. Sin hacer nada cae hacia el minuto 8, y con toda la tropa amontonada en el centro de la loma, en la última oleada. La IA normal entera (que ataca los campamentos) gana; la fácil, no.
- Más larga (fase 13, objetivo 20–25 minutos), medido con otro bot (la economía de la IA normal, un grupo en cada paso, los jinetes a por los arietes y, si algo llega al centro urbano, el Carterista se aparta y la tropa más cercana vuelve): con el mapa de antes ganaba siempre (le quedaban 24–32 soldados en el peor momento). Con oleadas cada 2 minutos ganaba sin apuros aunque fueran mucho más grandes (lo que aprieta es el ritmo, no el tamaño); con once, perdía casi siempre o acababa sin nada. Con las diez de ahora gana 4 de 6 partidas (cambiando cuántos aldeanos y lo lejos que defiende), dos de ellas muy justas. La IA del juego no sirve aquí para medir: manda al Carterista delante y lo pierde hacia el minuto 10, también en el mapa de antes. Sin hacer nada se pierde hacia el minuto 10.

**M11 La linde del Khan** (misión 9, traición). 96 × 96. La linde de un bosque muy espeso.
- El campamento de los Lohloboh junto al tuyo.
- El bosque profundo detrás.
- **Hecho**, con la misión entera («La linde del Khan»), en la campaña Durotan (`src/data/campaigns/durotan/la-linde-del-khan.json`, sale de `tools/campaign-maps/la-linde-del-khan.ts`), detrás del M10.
- El tercio norte es bosque profundo (unos 2900 árboles, algo más alto que el llano), macizo salvo por dos sendas de tierra que bajan del borde del mapa; en la linde se va aclarando. Debajo, el campamento de los Lohloboh (jugador 3, verde, aliado, con la IA fácil: centro urbano, dos cuarteles, casas, granero y granjas; 3 jinetes de caos, 12 aldeanos, 6 canes, 3 colmillos altos y 5 colmillares) y, al sur, el de Gonzard.
- Gonzard empieza en la Nueva Era con centro urbano, cuartel, tres casas, almacén y granja, Durotan, 11 aldeanos, 6 soldados, 2 lanceros y 4 arqueros. Cinco minas de oro, bayas, caza y bosquecillos sueltos.
- Objetivos: entrenar 10 soldados (secundario, para entrar en el bosque). En el minuto 8 (cinemática «Los ojos rojos», con un aviso a los 7:20: «los lobos se han quedado muy quietos») todo lo de los Lohloboh pasa a «Los lobos de LaYahYah» (jugador 4, rojo, del bando querbero, con la IA fácil, que no entrena héroes), que hasta entonces no tiene nada, y aparece el objetivo principal: destruir su centro urbano (la variable `libres`). Se pierde si cae Durotan.
- Mientras los lobos tengan su centro urbano, bajan querberos por las dos sendas camino del campamento, seis veces, una cada 2 minutos y medio y cada vez más: a las 10:30 (3 acólitos y un sangriento por senda), a las 13:00 (con un blodpum), a las 15:30, a las 18:00 (con dos), a las 20:30 (con un portaplagas, y el aviso «Cada vez bajan más»: mientras el campamento de los lobos aguante, seguirán bajando) y a las 23:00 (11 por senda).
- Al ganar, lo que queda de los lobos vuelve a ser de los Lohloboh y la cinemática final cuenta el control mental de LaYahYah. Cinemática de entrada: el informe, los bosques del Khan y el jefe de la linde, que baja a saludar a Durotan.
- La dificultad se ajustó simulando la partida con un bot (la economía de la IA normal, la tropa defendiendo el campamento y atacando con 20): gana hacia el minuto 13 sin que Durotan reciba un golpe (esperando a juntar 30, hacia el 28). Sin hacer nada se pierde hacia el minuto 12.
- Más larga (fase 13, objetivo 30–40 minutos): con la IA que usa todo, los lobos (IA fácil) ya aguantan más. Medido dejando que la IA del juego juegue de Gonzard (sin la regla de Durotan): con tres incursiones, la normal ganaba en 25–33 minutos; con las seis de ahora, gana 2 de 3 en unos 36. Se probaron también dos torres de vigilancia en el campamento de los lobos y una manada más que baja del bosque al traicionar: con cualquiera de las dos, la IA normal perdía siempre. Los lobos siguen con la IA fácil porque la normal entrenaría a Titoh, que en el guion está en las Fauces del Lobo. Quien ataque con todo justo al traicionar (unos 40) puede seguir ganando hacia el minuto 11, pero eso pide saber lo que va a pasar.

**M12 El bosque del Khan** (misiones 10, sabotaje, y 14, misión divertida). 128 × 128. Bosque con claros.
- Misión 10: tres claros con un tótem del culto en cada uno.
- Misión 14: cinco despensas escondidas por el bosque, regiones **Despensa 1** a **Despensa 5**.
- Cada misión usa su zona del mapa.
- El bosque es el mismo en las dos misiones: sale de `tools/campaign-maps/bosque-del-khan.ts`, que cada misión pinta en su mapa y luego rellena con lo suyo. Caminos de tierra unen el campamento del sur con un cruce en el centro y, de ahí, con los tres claros del norte (oeste, norte y este); un arco une los claros entre sí y dos caminos largos bajan por los lados. Las cinco despensas son huecos al final de sendas estrechas (sin usar en la misión 10). Junto a lo abierto, dos árboles de fondo macizos; dentro, árboles sueltos: unos 4500 en total.
- **Misión 10 hecha** («Los tótems de RolCa», en la campaña Durotan: `src/data/campaigns/durotan/los-totems-de-rolca.json`, sale de `tools/campaign-maps/los-totems-de-rolca.ts`), detrás del M11.
- En cada claro, un tótem del culto (jugador 2, sin IA) con su guardia en tres corros: 18 en el del oeste, 23 en el del norte y 26 en el del este (acólitos, sangrientos, colmillares, blodpums, canes y colmillos altos con los ojos rojos y, en el norte y el este, portaplagas). RolCa empieza en el del norte.
- Gonzard empieza en la Nueva Era con centro urbano, tres casas, cuartel, almacén y dos granjas, Durotan, 10 aldeanos, 4 soldados, 2 lanceros y 2 arqueros. Dos minas de oro, bayas y caza en el campamento; más oro en el cruce y en dos claros.
- Objetivo: romper los tres tótems. Se pierde si cae Durotan.
- RolCa hace la ronda de claro en claro (norte, este, oeste) y monta guardia 20 segundos en cada uno; si entran tropas de Durotan en un claro con tótem, corre a defenderlo (y grita la primera vez). Si cae, a los 25 segundos un tótem lo levanta en otro claro con tótem (con aviso): no hay que matarlo, sino quitárselo de en medio para llegar al tótem.
- Cada tótem llama a su guardia: mientras sigue en pie, cada minuto bajan dos acólitos junto a él si a su claro le falta gente (hasta su número de salida), con un aviso la primera vez. Atacar a medias no sirve: hay que juntar tropa e ir con todo.
- Cada claro con tótem manda querberos al campamento cada dos minutos y medio (2 acólitos y un sangriento); desde el minuto 10, también un blodpum, y desde el 20, un portaplagas (con aviso). Romper un tótem corta los de su claro. RolCa va despertando con cada tótem roto (diálogos) y al romper el último se une a Durotan (cinemática «RolCa vuelve en sí», en el cruce).
- La duración (unos 30–40 minutos) se ajustó simulando la partida con un bot (economía con 22 aldeanos, Durotan en el campamento y la tropa atacando los claros de uno en uno, de oeste a este) y con la IA jugando por Gonzard. El bot gana hacia el minuto 32 tanto si ataca con 20 como con 24 o con 30 (antes, entre el 15 y el 20); la IA normal, hacia el 36, y la difícil, hacia el 39. Sin hacer nada se pierde hacia el minuto 9.
- **Misión 14 hecha** («El festín de RolCa», en la campaña Durotan: `src/data/campaigns/durotan/el-festin-de-rolca.json`, sale de `tools/campaign-maps/el-festin-de-rolca.ts`), detrás del M15. Es otro mapa con el mismo bosque.
- A RolCa le ruge la tripa: hay que llevarlo a sus cinco despensas. Cada una cuenta solo cuando llega RolCa (no vale otra unidad) y da recursos; al llegar, algo baja por su vereda desde el camino.
  - **Despensa 1** (el roble, al suroeste): 400 de comida; cuatro canes.
  - **Despensa 2** (las piedras, al sur): una trampa, solo 150 de comida; tres canes y un colmillar.
  - **Despensa 3** (el tronco hueco, al sureste): 300 de madera y 150 de oro; cuatro canes y un colmillar.
  - **Despensa 4** (la cueva, al este): una trampa del culto, 200 de oro; tres acólitos, un sangriento y un BlodPum.
  - **Despensa 5** (la gran despensa, al oeste, al final del camino largo): 500 de comida y 300 de oro; cinco canes, un colmillo alto y dos colmillares.
- Gonzard empieza en la Nueva Era con centro urbano, dos casas, cuartel, almacén y una granja, Durotan, RolCa, 6 aldeanos, 4 soldados, 2 lanceros y 3 arqueros, con 200 de comida, 300 de madera y 100 de oro. Una mina de oro, bayas y caza en el campamento. En los tres claros del norte están las guaridas de la gran manada (jugador 2, sin IA).
- La gran manada baja por el cruce a los 2 minutos y medio y luego cada minuto y medio, cada vez más grande (de 3 canes a 5 canes, 2 colmillos altos, 2 colmillares y un jinete del caos). Sigue el rastro de RolCa: va a la última despensa que ha vaciado o, si aún no hay ninguna, al campamento.
- Objetivo: las cinco despensas. Se pierde si cae RolCa o Durotan, o al llegar el minuto 10 (avisos a los 5 y a los 9 minutos). Al ganar, cinemática «El festín» en el campamento: pizza de pizza y, ya con fuerzas, RolCa dice que el culto tiene a Titoh en las Fauces del Lobo.
- La dificultad se ajustó simulando la partida con un bot por cada orden de despensas, con toda la tropa y con los dos héroes solos: empezando por el sur gana hacia el minuto 6 y medio o 7 y cuarto; empezando por el este, hacia el 6; empezando por el oeste (la despensa más lejos), pierde hacia el minuto 3, porque la vereda del oeste queda lejos del campamento y la primera cacería les pilla allí.

**M13 Los claros de la manada** (misión 11, control de zonas). 96 × 96. Bosque con tres claros grandes.
- Tres claros, regiones **Claro 1**, **Claro 2** y **Claro 3**, a distancias parecidas de tu base.
- Manadas de lobos alrededor.
- **Hecha** («Los claros de la manada», en la campaña Durotan: `src/data/campaigns/durotan/los-claros-de-la-manada.json`, sale de `tools/campaign-maps/los-claros-de-la-manada.ts`), detrás del M12.
- Bosque cerrado con el mismo pincel que el del M12 (`tools/campaign-maps/forest.ts`, que ahora comparten): el campamento al sur y los tres claros (oeste, norte y este) a una distancia parecida, unidos por caminos al campamento y entre sí. Detrás de cada claro, en el borde del mapa, una guarida con una senda hasta él. Regiones: **El claro del oeste**, **del norte** y **del este** (ids `claro-1` a `claro-3`), sus guaridas (`guarida-claro-1` a `3`) y **El campamento de Durotan**.
- La gran manada (jugador 2, Lohloboh sin IA) está en la Etapa Serrana: sus lobos se curan solos si no les pegan en 5 segundos. En cada claro hay una manada en corro: 6 en los de los lados (canes y colmillares) y 9 en el del norte (también colmillos altos y un jinete del caos).
- Gonzard empieza en la Nueva Era con centro urbano, tres casas, cuartel, almacén y dos granjas, Durotan, RolCa, 10 aldeanos, 10 soldados, 4 lanceros y 6 arqueros. Oro, bayas y caza en el campamento y una mina en cada claro.
- Objetivo: tener dos de los tres claros a la vez durante 7 minutos (antes 4). El tiempo corre mientras haya tropas tuyas en dos claros sin ningún lobo; se para mientras queda alguno, y si os echan de uno (con aviso) vuelve al último minuto entero que llevabais. Avisos en cada minuto, del 1 al 6. Se pierde si cae Durotan.
- Cada minuto sale una manada de la guarida de cada claro donde tengas tropas y va a por él. Crece poco a poco con lo que llevas aguantado y no pasa de 9 lobos:
  - al empezar, 3 canes y un colmillar;
  - con minuto y medio, un colmillo alto;
  - con dos y medio, otro;
  - con tres y medio, un jinete del caos;
  - con cuatro y medio, 2 canes más.

  Sin tropas en los claros no sale nadie.
- Al ganar (cinemática «El rastro»), las manadas huyen al norte, RolCa encuentra huellas el doble de grandes que las de un lobo y asoma Elma entre los árboles: su guarida está entre las rocas, al norte (hacia el M14).
- La duración (unos 20–30 minutos) se ajustó simulando la partida con un bot. El bot lleva 24 aldeanos, granjas y hasta tres cuarteles, y deja a Durotan en el campamento. Sale con 24, limpia dos claros, se reparte entre ellos y, si le quedan menos de 10, vuelve a juntarse.
  - Con el mapa de antes (4 minutos) ganaba hacia el minuto 8–11.
  - Ahora gana en los tres pares de claros: hacia el 19 (norte y este, y oeste y este) y el 27 (oeste y norte).
  - Con 6 u 8 minutos y las manadas de antes, que llegaban a 9 lobos a los tres minutos, se atascaba muchas veces en el último minuto.

**M14 La guarida de Elma** (misión 12, solo héroes). 64 × 64. Una guarida entre rocas.
- Un recorrido de caminos estrechos con sitios para emboscadas.
- El tótem que controla a Elma, al fondo.
- **Hecha** («La guarida de Elma», en la campaña Durotan: `src/data/campaigns/durotan/la-guarida-de-elma.json`, sale de `tools/campaign-maps/la-guarida-de-elma.ts`), detrás del M13.
- Todo roca menos un cañón estrecho que sube haciendo eses desde el bosque del sur hasta la guarida, al norte, con cuatro salas por medio: **La boca de la guarida**, **El paso de los huesos**, **La cornisa** y **La antesala** (ids `sala-1` a `sala-4`). Al lado del camino, **El escondrijo de los huesos** (un hueco con un paso de una casilla) y **La repisa** (en alto, con su rampa desde la cornisa). Entre la antesala y la guarida, **La bajada**, por donde bajan los lobos. El cañón sube de altura hacia la guarida.
- Solo Durotan y RolCa (y Milo, que va con Durotan), sin base ni recursos. La gran manada (jugador 2, Lohloboh sin IA) está en la Etapa Serrana: sus lobos se curan solos si no les pegan.
- En cada sala espera algo: en la boca, dos lobos de guardia; en el paso de los huesos, al entrar, salen tres lobos del escondrijo que queda atrás; en la cornisa, dos lobos y dos colmillares en la repisa; en la antesala, la guardia de Elma (2 colmillos altos, un lobo y un colmillar) y, cuando le queda uno en pie, Elma aúlla y bajan dos lobos más de la guarida.
- En la guarida, el tótem del culto con Elma (ojos rojos) delante, dos acólitos y un BlodPum. Desde que entráis, cada 20 segundos el tótem llama a la manada y bajan dos lobos. Si cae Elma, a los 20 segundos el tótem lo levanta (como a RolCa en el M12): hay que romper el tótem.
- Objetivo: romper el tótem. Se pierde si cae Durotan. Lo único que cura es la pizza de RolCa (lo dice al empezar).
- Al ganar (cinemática «Elma vuelve en sí»), a Elma se le va el rojo de los ojos, se une a Durotan y pide que liberen a Ledal, su gemela, a la que el culto se lleva río abajo hacia las Fauces (hacia el M15).
- La dificultad se ajustó simulando la partida con un bot (los dos héroes juntos, pizza al más herido): descansando hasta curarse entre sala y sala y pegando todos al mismo enemigo, gana hacia el minuto 7; sin descansar, cae Durotan en la guarida hacia el minuto 5, y pegando cada uno a lo suyo cae antes de romper el tótem.

**M15 El río de Ledal** (misión 13, contrarreloj). 128 × 64. Un río que cruza el bosque.
- Un camino largo junto al río, por el que va el convoy que lleva a Ledal.
- Vados para cortarle el paso.
- **Hecha** («El río de Ledal», en la campaña Durotan: `src/data/campaigns/durotan/el-rio-de-ledal.json`, sale de `tools/campaign-maps/el-rio-de-ledal.ts`), detrás del M14.
- Un río de oeste a este que solo se cruza por tres vados (**El vado del oeste**, **del centro** y **del este**). Por la orilla norte va el camino del convoy hasta **Las Fauces**, al este, entre dos paredes de roca. Durotan llega por el sur, sin base ni recursos: con RolCa, Elma, 5 soldados, 3 arqueros y 4 jinetes.
- El convoy es el **carro del tótem** (con Ledal atada) y su escolta (5 acólitos, 4 sangrientos, 2 BlodPum y 2 portaplagas). Al empezar descansa en la primera de sus tres paradas (`parada-1` a `parada-3`), cada una con la guardia de su campamento. Sale de la primera a los 2:30, de la segunda a los 5:30 y de la última a las 11:30, y entra en las Fauces hacia el minuto 12. Por el camino, la escolta pelea con lo que se encuentre y el carro sigue rodando.
- Cada vado sale al camino un poco al oeste de una parada. Si llegas por detrás (por el oeste, región `alerta-parada-1` o `alerta-parada-2`) a la primera o la segunda parada con el carro allí, el carro huye a la siguiente y la escolta se queda a cortarte el paso. Si llegas por delante, se queda. Al acercarte a una parada con el carro (región `cerca-parada-k`), la escolta y la guardia salen juntas a defenderla. En la última no huyen: lo defienden todos.
- Los vados del centro y del este tienen guardia en la orilla norte; el del oeste, por detrás del convoy, no.
- Objetivo: romper el carro del tótem. Se pierde si cae Durotan o al llegar el minuto 12 (avisos a los 9 y a los 11 minutos, y Elma avisa cuando el carro sale hacia las Fauces).
- Al ganar, Ledal sale libre (y se une a Durotan) en la parada del tramo por donde iba el carro. Cinemática «Los gemelos»: Elma y Ledal se juntan y prometen acudir cuando Durotan aúlle, con el guiño de que son familia suya («Qué calva tan… familiar»).
- La dificultad se ajustó simulando la partida con un bot por cada vado. Prudente (Durotan se retira por debajo de la mitad y no van a por el carro hasta que le quedan tres guardias o menos), gana por los tres vados entre el minuto 2 y medio y el 5. Mandando a los jinetes solos tras el carro, o sin retirar a Durotan, pierde la mayoría de las veces. Una persona tardará bastante más que el bot, así que el límite de 12 minutos aprieta.

**M16 Las Fauces del Lobo** (misión 15, gran asedio). 192 × 192. Bosque y roca: la gran ciudad de los lobos.
- Tres murallas, una dentro de otra, con sus puertas.
- La capital en el centro.
- Tu base fuera de la primera muralla.
- **Hecha** («Las Fauces del Lobo», en la campaña Durotan: `src/data/campaigns/durotan/las-fauces-del-lobo.json`, sale de `tools/campaign-maps/las-fauces-del-lobo.ts`), detrás de la misión 14.
- La ciudad está al fondo de un valle entre dos paredes de roca que se cierran hacia el norte, como unas fauces. Las dos primeras murallas cruzan el valle de pared a pared (**La primera muralla**, con tres puertas, y **La segunda muralla**, con dos); la tercera es la de **La capital**, un recinto con una sola puerta al sur (**La puerta de la capital**). Entre las murallas están las madrigueras y la ciudad de los lobos, con oro y bosquecillos. Fuera del valle, bosque espeso, con dos claros de oro a los lados a los que se llega por una senda desde el campamento.
- Gonzard empieza en la Etapa Serrana, al sur, con centro urbano, cuatro casas, dos cuarteles, almacén, granero, tres granjas, establo, campo de tiro y herrería; Durotan, RolCa, Elma y Ledal, 14 aldeanos, 4 soldados, 2 lanceros, 2 arqueros y 2 jinetes, y 500 de comida, 500 de madera y 400 de oro. En el campamento, tres minas de oro de 4000, bayas, caza y dos bosques a unas 20 casillas del centro urbano.
- Los lobos de Titoh (jugador 3, sin IA, en la Nueva Era: no se regeneran) guardan las dos primeras murallas, las madrigueras y su ciudad. Los querberos de LaYahYah (jugador 2, IA fácil) tienen la capital, con su guarnición detrás de la puerta. Titoh está al fondo de la capital, con los ojos rojos. LaYahYah no está en el mapa: sale en las cinemáticas.
- Defensas: dos torres en la puerta del centro de la primera muralla y una en cada puerta de los lados, una en cada puerta de la segunda y dos a los lados de la puerta de la capital, todas por dentro. Dentro de la capital, a tiro de su puerta, la **fortaleza de Titoh**: es de los lobos, así que dispara a Durotan hasta el aullido y a los querberos después.
- Objetivos, uno detrás de otro: romper una puerta de la primera muralla, una de la segunda y la de la capital, y llevar a RolCa, Elma y Ledal hasta Titoh. Al caer la primera muralla, bajan lobos de la ciudad a recuperarla; al caer la segunda, salen querberos de la capital.
- Lo que alarga la batalla (fase 13, objetivo 50–60 minutos):
  - Mientras aguanten todas sus puertas, cada muralla llama a su guardia cada minuto: dos lobos más hasta tener la de al empezar (21 en la primera y 10 en la segunda, con un aviso la primera vez). Atacarla de a poco no sirve.
  - La capital repone su guarnición cada minuto hasta el aullido: dos acólitos si le quedan menos de seis y un BlodPum si le quedan menos de cuatro, como mucho 15 veces (con aviso).
  - Mientras Titoh no vuelva en sí, cada cuatro minutos baja una manada al campamento desde la muralla que aguante. A los 15 minutos y a los 30, crecen (cuatro lobos más cada vez, con aviso).
- Cuando los tres están dentro de la capital, le aúllan a Titoh (cinemática «El aullido»): vuelve en sí y se pasa a Durotan con sus lobos, su ciudad, sus murallas y su fortaleza. Queda destruir el centro urbano querbero de la capital. Al ganar, LaYahYah huye por detrás de la capital (cinemática «La huida») y Titoh promete que la manada acudirá cuando la llamen.
- Si cae RolCa, Elma o Ledal, los lobos se lo llevan y vuelve al campamento al minuto. Se pierde si cae Durotan. No hay límite de tiempo.
- La dificultad se ajustó simulando la partida con un bot. El campamento juega con la economía de la IA, y la tropa sale con los tres lobos de puerta en puerta en cuanto junta unos militares (dejando seis de guardia). Vuelve a defender el campamento si llega más de lo que aguanta la guardia, y Durotan se queda en casa.
  - Antes de alargarla, con la economía de la IA difícil, ganaba hacia el minuto 17–18.
  - Ahora, con la difícil, gana entre el 29 y el 64, la mitad de las veces pasado el 50 (seis partidas: 29, 32, 50, 55, 61 y 64). La primera muralla cae hacia el minuto 11–14, la segunda hacia el 21–36, y la capital es lo que más varía: de 5 a 30 minutos.
  - Con la normal, saliendo antes y con menos tropa (9 militares), la primera muralla cae hacia el minuto 7 y el aullido llega hacia el 27–29: gana hacia el 31. Atacar pronto y a menudo acorta la partida.
  - Se probaron también la fortaleza al fondo de la capital, lejos de la puerta, y que la capital dejara de llamar a su guardia al romperle la puerta: así ganaba siempre hacia el 28–38. Con 30 llamadas en vez de 15, llegaba a los 80.

### Acto 2: Los hijos de Durotan

**Escena «Los hijos de Durotan»** (el salto de años, entre la misión 15 y la 16). 48 × 36. No se juega: se ve su cinemática. **Hecha** (`src/data/campaigns/durotan/los-hijos-de-durotan.json`, sale de `tools/campaign-maps/los-hijos-de-durotan.ts`), detrás del M16.
- La aldea de Durotan en un claro del bosque, con su centro urbano, casas, cuartel, granero y granjas.
- La aldea está en un claro de los bosques del Khan: lo que se libera al acabar el acto de los lobos son los bosques (del culto de LaYahYah y de los Querberos), no Gonzard, que sigue en manos de los Querberos hasta el último acto.
- La cinemática, con el motor del juego (un minuto): la paz en los bosques del Khan, ya libres (y Gonzard, todavía querbero); Gominolo y Trofollo, ya mayores, entrenan en la plaza con Durotan y Milo; llega el Carterista por el camino del sur con la noticia: los Querberos siguen en el Yacimiento del 4 y los ayudan los Sevix; los hijos piden ir con una avanzadilla y Durotan los deja.
- Si un día hay ilustraciones para el salto de años, se puede cambiar por una cinemática **como un libro** en el editor, sin tocar la campaña.

**M17 Tierra extraña** (misiones 16, exploración, y 17, defensa). 128 × 128. El Yacimiento del 4: arena, roca y cristales raros.
- Misión 16: un asentamiento libre para fundar y cuatro lugares raros que descubrir.
- Misión 17: el campamento y la avanzada sevix.
- Cada misión usa su zona del mapa.
- El terreno lo pintan las dos misiones con `tools/campaign-maps/yacimiento-del-4.ts`: un desierto de arena con rocas sueltas y **la Sierra**, una pared de roca que baja del centro al borde sur y parte el sur en dos (el oeste y el este solo se juntan por el norte). Al suroeste, el **asentamiento abandonado** con un oasis (hierba y una charca), oro, bayas y árboles secos, y el camino por el que llega la avanzadilla. Los **cuatro lugares raros**, en vuelta: **el cráter** (ceniza con tierra en el fondo y un corro de cristales, al este del asentamiento), **las piedras que zumban** (un corro de pilares de roca, al noroeste), **la arena de cristal** (una mancha de ceniza llena de cristales, al norte) y **el pozo del Yacimiento** (un hoyo con un anillo de roca y dos bocas, al este, detrás de la Sierra). Los une un rastro de ceniza. El cráter y el pozo están más bajos que el desierto, y la roca, más alta.

**Misión 16 «Tierra extraña»** (exploración). **Hecha** (`src/data/campaigns/durotan/tierra-extrana.json`, sale de `tools/campaign-maps/tierra-extrana.ts`), detrás de la escena del salto de años.
- Gominolo y Trofollo llegan por el camino del sur con una avanzadilla (6 aldeanos, 5 soldados, 4 arqueros y 2 jinetes) en la Nueva Era, sin base: traen 300 de comida, 450 de madera y 300 de oro, lo justo para fundar y algo más.
- Objetivos: fundar el asentamiento (un centro urbano encima; secundario) y descubrir los cuatro lugares, de uno en uno; cada uno enseña el siguiente y su diálogo dice hacia dónde sigue el rastro. Un lugar cuenta cuando lo ve **Gominolo o Trofollo** y ya no queda **ningún querbero** dentro (un jinete solo no vale).
- Los querberos (sin IA) cavan en cada lugar: 3 en el cráter y en las piedras, 6 en la arena de cristal y 8 en el pozo. Tienen además dos campamentos con guardia al norte (junto a las piedras y junto a la arena de cristal) y uno junto al pozo.
- Al descubrir las piedras, una partida querbera (3 acólitos y 2 sangrientos) llega por el oeste a por el asentamiento; al descubrir la arena de cristal, otra (3 acólitos, 2 sangrientos y 2 blodpums), por el sur.
- Se pierde si cae Gominolo o Trofollo.
- Al descubrir el pozo, cinemática «El primer Sevix»: en el fondo, entre los cristales, aparece un sixseven, dice su nombre y se esfuma. Lleva a la misión 17.
- La dificultad se ajustó con un bot (el ejército de lugar en lugar, todos al mismo enemigo; los aldeanos fundan, recogen y hacen casas y un cuartel): gana hacia el minuto 7 u 8, con los dos hermanos enteros y la mitad del ejército; la segunda partida querbera arrasa el asentamiento si nadie lo defiende. Sin fundar también se gana (hacia el minuto 7). Con un jinete solo en cada lugar, como estaba al principio, se ganaba en 4 minutos sin pelear: por eso tiene que llegar uno de los dos hermanos y sin querberos dentro.

**Misión 17 «Los escudos»** (defensa). **Hecha** (`src/data/campaigns/durotan/los-escudos.json`, sale de `tools/campaign-maps/los-escudos.ts`), detrás de la misión 16. El mismo Yacimiento, esa noche.
- El campamento de Gominolo y Trofollo ya está montado en el asentamiento: centro urbano, cuatro casas, cuartel, almacén, granero y dos granjas; 12 aldeanos, 6 soldados, 4 lanceros, 6 arqueros y 3 jinetes, y 500 de comida, 500 de madera y 400 de oro.
- Los Sevix (sin IA) tienen su avanzada en el cráter, al lado del campamento: dos cuarteles, tres casas, dos torres en el borde del lado del campamento y una guardia de 8 (sixseven, punta-asteroidal y orbitales). Mientras le quede un cuartel, cada minuto repone su guardia con dos sixseven hasta tener 10.
- Cada 95 segundos (de la 1:35 a la 17:25) sale una oleada del pie del cráter hacia el campamento, cada vez más grande (de 3 sixseven a 13 tropas con ocnos), **mientras quede uno de los dos cuarteles**. Llegan en unos segundos.
- Sus **escudos** son el rasgo de la raza (un 12 % de la vida que se recarga si no les pegan en 10 segundos): el diálogo del principio lo explica, «todos a por el mismo y sin darle respiro».
- Con la sexta oleada, hacia el minuto 9 y medio, el giro (cinemática «Los héroes sevix»): llegan sus héroes, **Yeti y Perla**.
- Objetivos: aguantar 18 minutos y destruir los dos cuarteles de la avanzada. A los 18 minutos llegan los refuerzos de Gonzard por el camino del sur (6 soldados, 4 arqueros y 2 jinetes). Desde entonces, mientras les quede un cuartel, cada dos minutos contraatacan (un ocno, 3 sixseven y un orbital). Se pierde si cae Gominolo o Trofollo.
- Al ganar, cinemática «La flota»: Yeti y Perla anuncian que viene su flota por tres puertas, y se van. Lleva al M18.
- La dificultad se ajustó con un bot (el ejército defiende el campamento y en el minuto 12 va al cráter con los refuerzos; los aldeanos recogen, hacen casas y entrenan en el cuartel; Gominolo dispara desde detrás de la línea y Trofollo se retira por debajo de la mitad de vida): con la economía gana hacia el minuto 14 o 15, todos al mismo o cada uno al suyo, con Trofollo tocado en el asalto. Sin entrenar tropas pierde a uno de los hermanos hacia el minuto 9 o 10, y con los héroes a pecho descubierto, hacia el 11.
- Más larga (fase 13, objetivo 20–30 minutos), medida con un bot nuevo. Los aldeanos hacen economía y entrenan en el cuartel, el campo de tiro y el establo. La tropa defiende el campamento, toda a por el mismo enemigo. Pasado el aguante sale al cráter dejando una guardia, primero a por las torres que tenga cerca y luego a por los cuarteles. Los héroes se quedan en casa.
  - Antes ganaba hacia el minuto 14.
  - Ahora gana entre el 21 y el 23, salga con 14, 20 o 30 militares o con más aldeanos.
  - Lo que se probó y no valía: cuatro oleadas más grandes después de la undécima arrasaban el campamento hacia el minuto 13–15. Con el doble de guardia en el cráter, o con contraataques grandes, el asalto fracasaba y caía uno de los hermanos en casa (hacia el 23–30).

**M18 Los teletransportadores** (misión 18, contrarreloj). 96 × 96. El Yacimiento.
- Tres teletransportadores sevix separados y defendidos.
- **Hecha** («Los teletransportadores», en la campaña Durotan: `src/data/campaigns/durotan/los-teletransportadores.json`, sale de `tools/campaign-maps/los-teletransportadores.ts`), detrás de la misión 17. La mañana después de «Los escudos»: Perla dijo que su flota llegaba en quince minutos por tres puertas.
- Un desierto de arena con rocas sueltas. El **campamento**, al sur: centro urbano, cuatro casas, cuartel y almacén; Gominolo, Trofollo, 8 aldeanos, 7 soldados, 4 lanceros, 6 arqueros y 4 jinetes, y 500 de comida, 400 de madera y 400 de oro, con oro, bayas y árboles secos. Un rastro de tierra va del campamento a cada puerta.
- Las tres puertas, cada una con un **teletransportador** (jugador 2, Sevix sin IA) y su guardia en corro: **la de la meseta**, al oeste (un cerco de roca más alto, con la entrada hacia el campamento; 5 sixseven, una punta asteroidal y 2 orbitales); **la de la arena de cristal**, al norte, entre cristales (Perla, 6 sixseven, 2 orbitales y 3 ocnos); y **la de la hondonada**, al este (un hoyo con un anillo de roca y dos bocas, al oeste y al norte; Yeti, 5 sixseven, 2 puntas asteroidales y 2 orbitales). Regiones `puerta-oeste`, `puerta-norte` y `puerta-este`, y delante de cada una, `salida-<puerta>`.
- **La cresta**, una pared de roca de oeste a este, deja la arena de cristal detrás: se cruza por **el desfiladero** del centro (el camino corto) o rodeándola por un extremo.
- Objetivo: destruir los tres teletransportadores antes del minuto 15, cuando llega la flota (avisos a falta de 10, 5, 2 y 1 minutos). Se pierde si cae Gominolo o Trofollo, o al llegar el minuto 15.
- Mientras una puerta siga en pie, cada minuto y medio saca una oleada hacia el campamento, cada vez más grande (de 2 sixseven a 10 tropas con ocnos). Al llegar a una (alguien tuyo en su región), por ella llegan dos sixseven a defenderla, una sola vez por puerta. Al caer una, la flota empuja por las que quedan: a cada una llegan dos sixseven más y, al caer la segunda, a la última, un ocno, 2 sixseven y un orbital. Al llegar a la del norte habla Perla, y a la del este, Yeti.
- Al ganar (cinemática «La flota llega tarde»), en la arena de cristal estalla lo que queda de la puerta; la flota sevix llega a su hora, pero ya no hay ninguna puerta abierta, y un sixseven huye gritando «¡A la colonia!» (hacia el M19).
- La dificultad se ajustó con un bot (el ejército de puerta en puerta, todos al mismo enemigo y, en cada puerta, a por el teletransportador; los aldeanos recogen, hacen casas y entrenan en el cuartel, y lo nuevo defiende el campamento hasta juntar 8; Trofollo le da vida a Gominolo y, herido, vuelve a curarse). Con la economía gana empezando por el oeste o por el este (oeste, norte y este hacia el minuto 6 y medio; este, norte y oeste hacia el 6; oeste, este y norte hacia el 7 y medio). Empezando por la del norte, por el desfiladero, cae Gominolo en la última, hacia el minuto 11. Con los héroes a pecho descubierto también gana por el oeste (hacia el minuto 6 y medio), pero sin entrenar tropas cae Gominolo hacia el minuto 6, y pegando cada uno a lo suyo, hacia el 5 y medio. En una partida de verdad se tarda más que el bot: el reloj aprieta.

**M19 La colonia** (misión 19, construir y conquistar). 160 × 160. El Yacimiento.
- Una gran base sevix.
- Tu base en una esquina.
- **Hecha** («La colonia», en la campaña Durotan: `src/data/campaigns/durotan/la-colonia.json`, sale de `tools/campaign-maps/la-colonia.ts`), detrás de la misión 18. Siguiendo al sixseven que huyó, Gominolo y Trofollo cruzan el Yacimiento hasta la colonia.
- Un desierto de arena con rocas sueltas, dos manchas de ceniza con cristales y, al norte, el monte al que huyen al final. El **campamento de Gonzard**, en la esquina del suroeste, junto a un oasis con árboles: centro urbano, tres casas, cuartel y almacén; Gominolo, Trofollo, 10 aldeanos, 6 soldados, 4 lanceros, 6 arqueros y 3 jinetes, y 500 de comida, 500 de madera y 400 de oro, **ya en la Etapa Serrana**. Dos minas de oro, bayas y árboles secos. En medio del desierto, un **asentamiento libre** con dos minas de oro, y más oro y bosquecillos secos sueltos.
- **La colonia**, en la esquina del noreste, contra los riscos (por detrás no se entra), detrás de una muralla con dos puertas de dos casillas, al oeste y al sur. La muralla, dos torres en cada puerta (por dentro, a los lados), la guardia de cada puerta (10: ocnos, sixseven, puntas asteroidales y orbitales) y la del corazón (6) son de **la guarnición** (jugador 3, sin IA: no se mueve). Mientras aguante una puerta (le quede una de sus dos piezas), la guarnición le repone la guardia cada minuto con dos sixseven, hasta 10. La base es de **la colonia sevix** (jugador 2, **IA normal**, también en la Etapa Serrana: con el Teletransporte, sus cimientos se levantan solos): dos centros urbanos (**el corazón** y **el barrio del este**), dos cuarteles, ocho casas, dos almacenes, un granero con cuatro granjas, tres minas de oro, 12 aldeanos y su teletransportador, que ya no se abre. **TheHitano** manda la colonia desde el corazón. Regiones `colonia`, `corazon`, `barrio-este`, `puerta-oeste`, `puerta-sur` y `asentamiento`.
- Objetivo: destruir todos sus centros urbanos (también uno que levanten fuera, en el asentamiento libre). Derrotar a TheHitano es secundario. Al caer el primero, del otro salen a recuperarlo (2 ocnos, 4 sixseven, 2 puntas asteroidales y 2 orbitales). Se pierde si cae Gominolo o Trofollo; no hay límite de tiempo.
- Entrada (cinemática «La colonia desde lejos»): la cámara cruza el desierto desde el campamento hasta la colonia, su corazón y su puerta («su flota se quedó al otro lado»). Al ganar («Hacia el observatorio»), los pocos que quedan huyen hacia el monte del norte, al viejo observatorio desde el que se ve toda la península, y los hermanos deciden subir y mandar desde allí una señal a Durotan (hacia el M20).
- La dificultad se ajustó con un bot: la economía de Gonzard la lleva la IA (la normal o la difícil, sin mover las tropas) y el ejército sale cuando junta tantos, rompe una puerta y va de centro urbano en centro urbano, peleando todos al mismo; la guardia defiende el campamento, Trofollo le da vida a Gominolo y los héroes heridos se apartan. Con la economía de la IA normal y saliendo con 20 por la puerta del oeste gana entre los minutos 15 y 27 con los héroes en el campamento, y entre el 11 y el 20 con ellos en el ejército; por la puerta del sur, hacia el 26 o 27 (el primer centro cae antes, hacia el 9). Con la de la IA difícil, saliendo con 30, hacia el 13 a 16, y dejando 10 de guardia, hacia el 15 a 22. Con todo de una vez y sin guardia, entre el 26 y el 38. Con la economía normal y solo 16 en el ejército (8 de guardia) no la rompe ni en 50 minutos. Con la colonia empezando con 16 aldeanos y más recursos, el bot perdía a un héroe en cuatro partidas de cada diez: por eso empieza con 12 y poco en el almacén.
- Más larga (fase 13, objetivo 40–60 minutos): las torres y la guardia que se repone en las puertas. Medido con el mismo bot, que ahora va también a por las torres que le disparan.
  - Antes, con la IA que usa todo, ganaba hacia el minuto 14 con la economía normal y saliendo con 20, y hacia el 22–36 con la difícil (24 y 10 de guardia).
  - Ahora, con la difícil, gana hacia el 42 (24 y 10 de guardia) o el 46 (30, sin guardia), y la primera puerta cae hacia el 30–35. Por la puerta del sur, hacia el 36. Con los héroes en el ejército (Trofollo cura), hacia el 29.
  - Con la normal y saliendo con 20, hacia el 66. Con 16 y 8 de guardia no acaba en 80 minutos.
  - Salir con la tropa del principio contra la puerta ya no sirve: la pierde entera, y la colonia arrasa el campamento hacia el minuto 21.
  - Se probaron también una fortaleza junto al corazón y una avanzadilla de la colonia en el asentamiento libre (su centro urbano, dos torres y guardia): con las dos, de 60 a 65 minutos con la difícil. Solo con la avanzadilla, 44 con la difícil, pero con la normal caía Gominolo hacia el minuto 21: la colonia, con el asentamiento, crecía más y atacaba desde más cerca.
  - Si cae TheHitano (el secundario), la IA de la colonia entrena a Yeti en su centro urbano: era así ya antes.

**M20 El observatorio** (misión 20, subida a la cima). 96 × 128. Una montaña con terrazas.
- Un camino de subida por terrazas hasta el observatorio, en la cima.
- Los Sevix bajan desde arriba.
- **Hecha** («El observatorio», en la campaña Durotan: `src/data/campaigns/durotan/el-observatorio.json`, sale de `tools/campaign-maps/el-observatorio.ts`), detrás de la misión 19. Siguiendo a los Sevix que escaparon de la colonia, los hermanos llegan al pie del monte del norte. Es la última misión del acto 2.
- Toda la montaña es roca salvo **el pie** (al sur), **cuatro terrazas** y **la cima** (al norte), cada una más alta que la anterior (alturas 0, 2, 3, 5, 6 y 8). Entre dos terrazas hay un risco con **una sola rampa**, una vez al este y otra al oeste: el camino de tierra sube en zigzag de rampa en rampa y cruza por un paso estrecho las peñas de en medio, que también se pueden rodear. Árboles secos y dos manchas de ceniza con cristales. El **observatorio** (de los Sevix, con su bandera morada) está en la cima.
- Gominolo, Trofollo, 10 soldados, 6 lanceros, 10 arqueros y 4 jinetes, al pie, sin base ni recursos. Los Sevix (jugador 2, sin IA) tienen guardia en cada terraza, un poco más allá de cada rampa (al subir hay sitio para formar antes de pelear), y en la cima, delante del observatorio: 45 en total entre sixseven, puntas asteroidales, orbitales y ocnos. Cada minuto y medio bajan de la cima por el camino 2 sixseven, una punta asteroidal y un orbital, y cada tres minutos, además, un ocno y un sixseven. Al llegar a la cuarta terraza dejan de bajar y se quedan arriba. Cada dos minutos llegan por el borde sur del pie refuerzos del campamento de la colonia: 2 soldados y 2 arqueros (la primera vez lo dicen los hermanos).
- Objetivos: primero, llevar a Gominolo y Trofollo a lo alto, junto al observatorio (región `arriba`; los dos a la vez). Al llegar, lo toman (su bandera pasa a ser la azul) y encienden la señal. Luego sale el segundo: mantener la cima hasta que la señal arda 8 minutos. Solo arde mientras hay alguno de los suyos junto al observatorio y ningún Sevix; si no, se para (lo que ya ha ardido no se pierde). Cada minuto suben por la cuarta terraza, desde encima de su rampa, 3 sixseven y un orbital a apagarla, y cada dos minutos, además, un ocno y una punta asteroidal. Hay un aviso por cada minuto de señal, y hablan al encenderla, con la primera subida, a la mitad y al faltar un minuto. Se pierde si cae cualquiera de los dos; no hay límite de tiempo.
- Entrada (cinemática «La montaña del observatorio»): la cámara sube desde los hermanos hasta el observatorio y vuelve. Al ganar («La señal»): desde arriba se ve la península; abajo, los Sevix que quedan bajan por la otra ladera hacia el sur a unirse a los Querberos; los hermanos mandan la señal desde el observatorio y, ya a oscuras, Durotan la ve, reúne un ejército y decide ir él también a Gonzard: los hermanos entrarán por el este y él por el oeste (hacia el M21). En esa cinemática los hermanos no son actores: la partida se para al ganar y se ve a los de verdad, junto al observatorio.
- La dificultad se ajustó con un bot que sube de recodo en recodo del camino. Con el ejército delante y todos al mismo enemigo gana hacia el minuto 7 y medio, con 4 tropas y los dos hermanos enteros; limpiando cada tramo con los hermanos un tramo atrás, hacia el 6 y medio; con ataque en marcha y sin concentrar, hacia el 5 y medio, y con los hermanos delante del ejército, hacia el 8 y medio. Esperando 3 minutos al pie (le llegan dos bajadas) gana hacia el 8 y medio si concentra, y pierde si no. Si los hermanos corren arriba solos, caen en la segunda terraza. Con la guardia encima de cada rampa y bajadas más grandes (62 Sevix de guardia), el bot perdía siempre en la segunda terraza.
- Más larga (fase 13, objetivo 20–30 minutos), medida con el mismo bot: sube igual y, arriba, el ejército espera delante del observatorio, sobre la última rampa, todos a por el mismo Sevix. Los hermanos se quedan detrás (Trofollo cura a Gominolo) y no suben hasta que quedan como mucho dos Sevix junto al observatorio. Los refuerzos se juntan al llegar donde están los hermanos.
  - Antes ganaba entre el minuto 5 y medio y el 8 y medio.
  - Ahora gana entre el 14 y el 15 y medio, todos al mismo, limpiando cada tramo o con ataque en marcha. Llega arriba hacia el 6 o el 7 y acaba con 9 a 17 tropas.
  - Lo que se probó y no valía: sin refuerzos, el ejército llegaba arriba casi sin tropa y los hermanos caían al defender la cima. Con los 5 Sevix de más que se encerraban arriba al llegar a la cuarta terraza, caían al tomarla. Con 6 minutos de señal ganaba hacia el 12 o el 13 y medio, y con refuerzos cada minuto subía con 37 tropas y la cima no costaba nada.

**M21 La costa del oeste** (misión 21, la primera del acto 3: desembarco y primera aldea). 144 × 128. La costa de Gonzard.
- El mar al oeste y al norte; un prado con un asentamiento libre; al norte, detrás de unas peñas, el cabo de los Sevix.
- **Hecha** («La costa del oeste», en la campaña Durotan: `src/data/campaigns/durotan/la-costa-del-oeste.json`, sale de `tools/campaign-maps/la-costa-del-oeste.ts`), detrás de la misión 20. Las puertas malditas cierran el norte de la península (M03), así que se entra por mar y en dos frentes: este es el de Durotan y el Carterista.
- **El desembarco**: la flota encalla en un banco de arena, con Durotan, el Carterista, 8 soldados, 3 lanceros, 6 arqueros, 3 pistoleros, un sanitas, 10 aldeanos y 4 galeras, ya en la Etapa Serrana y con 500 de comida, 700 de madera y 600 de oro. Hasta la playa se cruza andando por **agua somera**, por la que también pasan las galeras. La guardan 18 de la guarnición sevix (jugador 3, sin IA).
- **El prado**: el asentamiento, tres minas de oro, bayas, ciervos, peces y bosques. Al sur y en el camino del este, dos **caseríos** con guardia de la guarnición: al caer, sus casas, su granero y sus granjas pasan a Durotan, con cuatro vecinos cada uno.
- **El cabo** (jugador 2, IA normal, Etapa Serrana): centro urbano, cuartel, campo de tiro, establo, seis casas, granjas, un muelle, 9 aldeanos, Perla y el **teletransportador**. Entre las peñas hay **dos pasos**, el de la costa y el del camino, cada uno con dos torres y 9 de guardia. Por la orilla no se rodean, pero el cabo también se ataca desde el mar.
- **El puesto querbero** (jugador 4, sin IA), en el camino del este: cuartel, torre, dos casas y 11 de guardia.
- Objetivos: tomar la playa; levantar un centro urbano, y destruir el teletransportador y todos los centros urbanos sevix. Secundarios: liberar los dos caseríos y quemar el cuartel de los Querberos. Se pierde si cae Durotan o el Carterista; no hay límite de tiempo.
- Lo que pasa: por el teletransportador llegan 2 sixseven y un orbital cada 4 minutos, desde el 8, mientras esté en pie (los manda la IA). Los Querberos llegan en el minuto 10 (5) y luego cada 5 (8), mientras aguante su cuartel. Cada 7 minutos salen 2 barcos sevix de su muelle hacia la bahía.
- Entrada («Dos frentes»): los barcos llegan al banco, y la cámara va a la playa y a la puerta del cabo. Un diálogo avisa de que es el acto más difícil. Al levantar la aldea («Humo en el prado»), un emisario querbero y Perla se reparten el ataque. Al ganar («La primera aldea»), Durotan se acuerda de sus hijos, y el narrador lleva a la otra costa (hacia el M22).
- La dificultad se ajustó con un bot, como en el M19: la economía la lleva la IA, el ejército sale al juntar tantos y va de objetivo en objetivo, todos al mismo, y los héroes se apartan si hay pelea en casa. Con la economía de la IA difícil gana entre el minuto 23 y el 32 y medio, por cualquiera de los dos pasos, con los secundarios o sin ellos. Con la normal, dejando 8 de guardia, entre el 31 y el 37. Con la normal y dejando 4 o 6, o con los héroes delante, pierde a uno entre el 16 y el 27. Los Sevix empezaban antes (la puerta desde el minuto 4, 11 aldeanos y los Querberos en el 8): con la economía normal el bot perdía a Durotan hacia el 13.

**M22 La costa del este** (misión 22: desembarco de noche y tres fortines). 136 × 112. La otra costa de Gonzard, la misma noche que el M21.
- El mar al este y al sur; un río de norte a sur con tres vados; tres fortines, cada uno en un corro de peñas con dos entradas, y el campamento de los Sevix al otro lado del río.
- **Hecha** («La costa del este», en la campaña Durotan: `src/data/campaigns/durotan/la-costa-del-este.json`, sale de `tools/campaign-maps/la-costa-del-este.ts`), detrás de la misión 21.
- **De noche, sin aldea**: Gominolo, Trofollo, 10 soldados, 4 lanceros, 10 arqueros, 4 jinetes y 2 sanitas desembarcan en la esquina del sureste. Hay que tomar, en el orden que se quiera, el fortín de la **playa** (9 de guardia y una torre), el de la **loma** (13, dos torres, un centro urbano y un cuartel) y el del **cabo** (14, una torre y un campo de tiro).
- **Los mensajeros** (jugador 4): en cada fortín espera uno. Si alguien entra, o si cae uno de la guardia, sale corriendo por el oeste hacia el campamento. A pie no se le alcanza; a caballo, sí. Si llega, viene una columna de 8 al último fortín atacado, y cada oleada del alba trae 4 más. Que no llegue ninguno es un objetivo secundario.
- Al caer un fortín, sus edificios se pasan a Gonzard, con la gente que tenían presa (5, 10 y 6). De secundario, la **cantera** al sur del camino, con 8 presos más.
- **Al amanecer**, con los tres: hay que aguantar 8 minutos en la loma sin perder su centro urbano, con los aldeanos liberados y 400 de comida, 400 de madera y 250 de oro. Vienen seis oleadas, por el vado de la loma, el del norte y el del sur; en la quinta, **Habitación**, que manda el campamento.
- **Vuelve la flota** con 17 más (dos catapultas) y se cruza el río: se gana al destruir el teletransportador y el centro urbano del campamento. Repone su guardia por el teletransportador cada minuto y medio, hasta 28.
- Se pierde si cae Gominolo o Trofollo, o el centro urbano de la loma mientras se aguanta.
- La entrada y el principio del amanecer van oscurecidos con el fundido a medias (0,5), para que parezca de noche. Al jugar se ve como siempre: el juego no tiene noche.
- Ajustada con un bot, que toma los fortines en 3–6 minutos (una persona tardará el doble): mandando antes a los jinetes al camino gana casi siempre, en 17–23 minutos; de frente y con los tres mensajeros llegando, pierde la mitad de las veces. Con la guardia que tenía antes la loma (18) perdía siempre a un héroe. El mensajero iba a ser un OCNO, pero a caballo no lo alcanzaba nadie. Y sin tope, la guardia del campamento pasaba de 70 si se tardaba en cruzar.

**M23 Los campos tomados** (misión 23, control de zonas). 128 × 128. El sitio del M01, al doble de tamaño.
- El río en diagonal, con tres vados; la granja del prólogo al suroeste, y, donde estaba el campamento de los espías, la hacienda de los Sevix.
- **Hecha** («Los campos tomados», en la campaña Durotan: `src/data/campaigns/durotan/los-campos-tomados.json`, sale de `tools/campaign-maps/los-campos-tomados.ts`), detrás de la misión 22.
- Durotan y el Carterista llegan por el oeste, sin aldea, con 8 soldados, 3 lanceros, 7 arqueros, 3 pistoleros, 2 jinetes, 2 sanitas y 8 aldeanos, y 400 de comida, 500 de madera y 350 de oro. Lo primero es **la granja** (15 de guardia): al caer, su centro urbano, su cuartel, sus casas y seis vecinos pasan a Gonzard.
- **Los cinco campos**: el molino viejo y el manzanar, a este lado del río; la huerta, junto al vado del centro; los trigales y la viña, al otro lado. Cada uno tiene granero, casa y cuatro granjas, y de 11 a 18 de guardia (los tres últimos, también una torre). Un campo es de quien tiene gente en él cuando al otro no le queda nadie. Al cambiar de manos, cambian sus edificios, también los que hayáis puesto dentro. La primera vez salen cuatro vecinos.
- **La cosecha**: cada campo vuestro da 24 sacos por minuto y 30 de comida. Hacen falta 1000 sacos; hay avisos cada 200.
- **Las columnas** (los capataces, jugador 3): cada dos minutos y medio sale una de la hacienda a por uno de vuestros campos, por turno y con aviso. Son de 8, de 13 o de 18, según van los sacos. Si no tenéis ningún campo, espera una sola.
- **Los Querberos** (jugador 4) bajan por el norte a por la granja: 5 en el minuto 10 y luego 8 cada seis minutos, desde el 14.
- **Con los mil sacos** los vecinos se levantan (8 soldados, 4 lanceros y 2 catapultas), sale una última columna de 18 y a la hacienda ya no le llega nadie. Se gana al destruir su teletransportador y su centro urbano; la guardan 24, un Antropomorfo y cuatro torres.
- Secundarios: reunir la cosecha sin perder ningún campo, y llevar al Carterista a un pozo seco, al norte del molino, donde enterró 300 de oro. Se pierde si cae Durotan o el Carterista.
- Ajustada con un bot: gana entre el minuto 25 y el 41, con los campos en distinto orden, dejando guardia en cada uno o acudiendo con todo. Llevando a los héroes delante pierde al Carterista hacia el 10. Con la primera versión (guardias de 7 a 13 y 28 de tropa al empezar) tenía tres campos antes del minuto 4.

**M24 El paso de las torres** (misión 24, asedio). 168 × 92. El desfiladero que va de la costa del este a la ciudad.
- Alargado, de este a oeste: al este, el campamento, en campo abierto; al oeste, entre dos paredes de roca, dos valles y la fortaleza, separados por tres líneas de muralla, puerta y torres.
- **Hecha** («El paso de las torres», en la campaña Durotan: `src/data/campaigns/durotan/el-paso-de-las-torres.json`, sale de `tools/campaign-maps/el-paso-de-las-torres.ts`), detrás de la misión 23.
- Gominolo y Trofollo empiezan con centro urbano, cuartel, almacén, granero, cuatro casas, dos granjas, 12 aldeanos, 8 soldados, 4 lanceros, 7 arqueros, 4 jinetes y 2 sanitas, y 500 de comida, 800 de madera y 500 de oro.
- **La caravana** sale de la costa a los cinco minutos: dos catapultas, dos arietes y dos aldeanos. Ocho segundos después salen cinco OCNO de un barranco a por ella. Que lleguen las cuatro máquinas es un objetivo secundario: si cae una por el camino, ya no se cumple, aunque se haga otra en un taller de asedio.
- **Las tres líneas** (los torreros, jugador 2, sin IA): 3 torres y 11 de guardia; 5 torres y 16 de guardia; 4 torres, 19 de guardia y la fortaleza. Al caer todas las torres de una línea, lo que quede de su muralla y su puerta pasa a Gonzard.
- **La piedra**: si cae una torre de la segunda línea, la vuelven a levantar en unos 50 segundos, de una en una, mientras aguante su almacén de piedra (7 de guardia). Está en la montaña del norte, en una **senda** que sale del primer valle y acaba en el segundo, detrás de la línea. Quemarlo es secundario.
- **La cantera**, al sur del primer valle (7 de guardia): al liberarla se unen 4 aldeanos y 4 soldados, y cuentan lo de la senda. También es secundaria.
- **Las patrullas** (jugador 3) bajan al campamento cada tres minutos, desde el 3 y medio: 6 desde el primer valle, 10 desde el segundo cuando cae la primera línea y 14 desde la fortaleza cuando cae la segunda. Los **Querberos** (jugador 4) vienen por el norte: 5 en el minuto 11 y luego 8 cada seis minutos, desde el 18.
- Se gana al destruir la fortaleza. Se pierde si cae Gominolo o Trofollo.
- Ajustada con un bot: gana entre el minuto 21 y el 35, escoltando la caravana o no, con la cantera y la piedra o yendo de frente. De frente suele tardar más y perder más máquinas. Sin máquinas de asedio, a espada, no la acabó en 50 minutos (una sola prueba).

**M25 El encargo** (misión 25, infiltración sin aldea). 176 × 84. El arrabal de Gonzard, debajo de la muralla de la ciudad.
- Alargado, de oeste a este: los campos, un arroyo con un solo puente y su control, el arrabal, una peña con la puerta del este y el campo con el molino quemado. Al norte se ve la ciudad, con su muralla cerrada.
- **Hecha** («El encargo», en la campaña Durotan: `src/data/campaigns/durotan/el-encargo.json`, sale de `tools/campaign-maps/el-encargo.ts`), detrás de la misión 24.
- El Carterista, 6 lanceros, 5 arqueros, 2 jinetes y 2 sanitas, sin aldea ni recursos.
- **Las capas**: están en la lavandería, al sur (6 de guardia). Hay que esperar minuto y medio a que se sequen, con alguien allí. A los 30 segundos llega el segundo turno (7).
- **El disfraz**: con las capas, los Sevix del puente y del arrabal pasan del jugador 2 al 3, que es del bando de Gonzard. **La alarma** salta si entra un jinete en la plaza, si se pasa en ella más de 45 segundos en total (a los 25 avisan) o si cae un Querbero en la calle grande con alguno de los vuestros allí. Entonces vuelven todos al jugador 2.
- **Los callejones**, al norte y al sur de la calle grande: por ellos van las rondas de Querberos (4 y 5), que atacan siempre. Dos minutos después de caer una, sale otra.
- **La salida**, de dos maneras. Con la **contraseña**: media la sabe la panadera (al noroeste, da 4 soldados) y media el herrero (al sureste, tarda un minuto en acordarse mientras llegan 6 Querberos, y da 4 lanceros). O por el **agujero de la abuela** (al noreste), que pide una barra de la panadera y se abre en un minuto, también con 6 Querberos encima. El agujero sirve aunque haya saltado la alarma.
- **El campo del este**: al salir se acaba el disfraz. Los persiguen los 9 de la puerta y 6 más cada minuto, y en el segundo puente hay 6 Querberos. Se gana cuando el Carterista llega al molino.
- Secundarios: liberar a los 4 soldados del corral, al noroeste (6 de guardia); cruzar sin que salte la alarma, y llegar con al menos diez de los vuestros. Se pierde si cae el Carterista.
- Entrada («El encargo») de noche, con el fundido a medias. Al ganar («Dos hermanos callados»), los del molino también iban disfrazados. Acaba en negro, sin contar qué le hicieron.
- Ajustada con un bot, que no se para a pensar ni a leer: con la contraseña o por el agujero gana entre el minuto 9 y el 11, y corriendo sin pelear, en 6. A una persona le llevará más; falta medirlo. Pierde si va a las bravas por el puente (minuto 2) o si pasa a caballo por la plaza, aunque llegue a salir. También cayó una vez de las dos en que fueron todos juntos al molino en vez de aguantar el segundo puente.

**M26 Demasiado fácil** (misión 26, conquista sin aldea y fácil a propósito). 132 × 92. El depósito de los Sevix, entre el frente del este y el centro de Gonzard.
- El camino va de este a oeste. Primero, tres puestos: la loma (al norte, en alto), el cruce y los hornos (al sur). Después, el depósito, con dos patios, dos murallas y una fortaleza.
- **Hecha** («Demasiado fácil», en la campaña Durotan: `src/data/campaigns/durotan/demasiado-facil.json`, sale de `tools/campaign-maps/demasiado-facil.ts`), detrás de la misión 25.
- Gominolo, Trofollo y el Carterista, con 8 soldados, 4 lanceros, 8 arqueros, 3 jinetes y 2 sanitas, sin aldea ni recursos.
- **Los puestos** (12 de guardia y una torre cada uno): cuando quedan 7 y hay alguien de Gonzard allí, se van. El puesto pasa a Gonzard y se unen 2 más.
- **El contraataque**: con los tres puestos, al pasar el cruce salen 16 del depósito; cuando quedan 9, se van.
- **La puerta**: el Carterista pide un minuto delante de ella, a solas. Mientras está allí las torres no disparan, y si se va el minuto se para. A los 12 segundos aparecen 12 Querberos por el norte, lo huelen y se van.
- **La segunda puerta** se abre en cuanto se acerca, y la fortaleza se rinde. Se gana al llegar a ella.
- Los que se van pasan al jugador 5, del bando de Gonzard, y rodean el depósito hasta la ciudad.
- Secundario: **las tres pistas**, que sí se defienden. La jaula de los Querberos (11), al norte de la loma, con un pañuelo como el del Carterista. La garita del sur (9 y una torre), con la orden de correr cuando lleguen. Y el almacén vacío del primer patio (7).
- Se pierde si cae alguno de los tres héroes.
- Cinemáticas: «Sin un rasguño», al empezar, y «Demasiado fácil», al ganar. Nadie dice todavía qué le pasa al Carterista.
- Ajustada con un bot, que no se para a leer: derecho a la fortaleza gana en 6 minutos, y con las tres pistas, en 9. A una persona le llevará más; falta medirlo.

**M27 El campamento base** (misión 27, conquista de cuatro plazas y defensa, con aldea). 160 × 116. El centro de Gonzard, con la muralla de la capital cerrando el norte.
- De norte a sur: la capital, detrás de su muralla y su foso (no se puede entrar); la parte alta, una meseta con cuatro plazas y tres rampas; y la parte baja, con la avenida. Un canal de norte a sur corta la parte baja, y solo tiene un puente.
- **Hecha** («El campamento base», en la campaña Durotan: `src/data/campaigns/durotan/el-campamento-base.json`, sale de `tools/campaign-maps/el-campamento-base.ts`), detrás de la misión 26.
- Durotan empieza en el campamento, al oeste, con 14 aldeanos y 17 de tropa. Gominolo, Trofollo y el Carterista llegan por el este con el resto del ejército.
- **El puente**: hay que limpiarlo y juntar allí a los cuatro héroes. Hasta entonces, cada 110 segundos bajan 6 Sevix por la rampa del oeste hacia el campamento.
- **Las cuatro banderas**: cada plaza tiene su héroe, y solo él puede izar la bandera, con 20 segundos allí y sin enemigos. El Mercado es del Carterista, el Patio de Armas de Durotan, la Fuente de Gominolo y la plaza de la Muralla de Trofollo. Al izarla, los edificios de la plaza pasan a Gonzard, se unen 6 (en el Mercado, 500 de oro) y los vecinos traen 40 de comida cada 30 segundos.
- **Las columnas**: desde la capital salen 8 cada 3 o 4 minutos hacia cada plaza con bandera. Si llegan y no hay nadie de Gonzard, la bandera cae y tiene que volver su héroe. Los Querberos van al campamento cada 5 minutos.
- **La defensa**: con las cuatro en alto hay que aguantar 4 minutos y seis asaltos. Si cae una, el reloj se para hasta que vuelva a estar izada.
- **Al Mercado no va nadie**: su guardia se marcha al ver al Carterista, no le mandan ninguna columna y el enemigo que entra se da la vuelta. Dicen que será el olor a pescado.
- Secundarios: la cárcel del sureste (5 soldados y 3 arqueros) y que no caiga ninguna bandera.
- Se pierde si cae alguno de los cuatro héroes.
- Las casas de los vecinos quedan lejos de las calles por donde pasan las columnas, que si no se paran a tirarlas.
- Cinemáticas: «A los dos lados del canal», al empezar; «Los cuatro», en el puente, donde Durotan y Gominolo cuentan dos versiones distintas de lo de la escolta; y «La primera guardia», al ganar.
- Ajustada con un bot: jugando con cabeza gana en 24 o 25 minutos. Pierde si manda a los héroes por delante, y se atasca si casi no hace aldeanos. A una persona le llevará más; falta medirlo.

**M28 El asedio de Gonzard, primera parte** (misión 28, asedio y defensa, con cuatro aldeas). 176 × 132. La parte alta de la misión 27, más grande, con la capital al norte.
- De norte a sur: la capital, detrás de su muralla y su foso, con dos puertas; las cuatro plazas, cada una con su aldea; y tres rampas que bajan al campo, por donde suben los Querberos.
- **Hecha** («El asedio de Gonzard, primera parte», en la campaña Durotan: `src/data/campaigns/durotan/el-asedio-de-gonzard.json`, sale de `tools/campaign-maps/el-asedio-de-gonzard.ts`), detrás de la misión 27.
- Cada héroe empieza en la plaza donde izó su bandera, con centro urbano, casas, granjas, 6 aldeanos, tropa y minas. La cámara empieza con Durotan, en el Patio de Armas, y hay un botón por base.
- **El asedio**: hay que derribar las dos puertas. Cada dos minutos y medio sale una columna sevix de la capital, por turnos hacia la Muralla, la Fuente y el Patio de Armas, y cada vez son más. Cada cinco minutos y medio suben Querberos por el sur.
- **Al Mercado no va nadie**: es la pista de lo que viene, como en la 26 y la 27.
- **La traición**: con las dos puertas en el suelo, el Carterista pide volver al Mercado (y va solo si no lo mandas). Al llegar se desvela y se transforma: el Mercado pasa a ser suyo y la Fuente cae en manos de los Sevix, con un teletransportador. Los aldeanos y la tropa de esas dos plazas siguen siendo de quien juega y huyen a las otras dos.
- **El aguante**: Gominolo tiene que llegar a la Muralla con Trofollo, y hay que resistir 12 minutos y 16 asaltos desde los cuatro lados. Entonces suben por el sur Titoh y la manada, y la misión se corta ahí.
- El Carterista transformado no puede morir en esta misión: si cae, se levanta a los 75 segundos.
- Secundarios: las dos torres de señales delante del foso (mientras siguen en pie, cada columna trae 4 más) y que no caiga ninguna de las dos plazas que quedan.
- Se pierde al quedarse sin ningún centro urbano, o si el Carterista muere antes de la traición. Si cae otro héroe se puede volver a entrenar; al Carterista no.
- Cinemáticas: «Buenos días, pared», al empezar; «Mitad y mitad»; y «Todos», al ganar.
- Ajustada con un bot: jugando con cabeza gana en unos 26 minutos. Si va con prisa pierde una de las dos plazas, y si casi no hace tropa pierde. A una persona le llevará más; falta medirlo.

**M29 Desde el sur** (misión 29, avance sin aldea, liberando manadas). 104 × 176. El sur de Gonzard, desde los bosques del Khan hasta el cruce que da a la capital. Pasa unas semanas antes del asedio de la 28.
- De sur a norte: la linde del bosque, el río con un solo vado, el valle (la cantera al oeste y la loma al este), la sierra del portazgo con su muralla, la perrera al noroeste y el cruce.
- **Hecha** («Desde el sur», en la campaña Durotan: `src/data/campaigns/durotan/desde-el-sur.json`, sale de `tools/campaign-maps/desde-el-sur.ts`), detrás de la misión 28.
- Titoh, RolCa y un unguentista, con 12 canes, 6 colmillares, 5 colmillos altos y 3 jinetes de caos. No hay aldea ni recursos: los lobos se curan solos fuera de combate.
- **Las manadas**: cada una pelea contra Titoh mientras su tótem siga en pie. Al caer el tótem, los que queden vivos se unen: conviene llegar al tótem, no acabar con ellos. Son cuatro, y a cada una se llega de una manera: el vado (8), de frente; la cantera (12), por una senda de detrás, antes de que suban; la loma (12), cuando bajan a beber; y la perrera (8), con RolCa de cebo en el prado.
- **El portazgo** se pasa rompiendo la puerta, con una torre encima, o por el portillo del este, que abren los vecinos si alguien los saca del granero (secundario).
- **El cruce**: tres tótems, y cada uno manda en una parte de la gran manada, que está en medio. A los 25 segundos de estar junto a uno, el cuerno la llama. Con los tres abajo hay que aguantar tres oleadas del norte.
- **Partidas de caza**: desde la primera manada libre, cada 200 segundos sale una de Querberos hacia donde esté Titoh, más grande cuantas más manadas haya libres.
- Si quedan 15 o menos, bajan 6 del Khan (como mucho, cada dos minutos y medio). Si cae RolCa, se levanta al minuto. Se pierde si cae Titoh.
- Otro secundario: acabar con 40 lobos o más.
- Cinemáticas: «Semanas antes», al empezar; «Tres tótems», al ver el cruce; y «Una cocina», al ganar.
- Ajustada con un bot: jugando con cabeza gana en 17 y en 24 minutos (dos formas de jugarla), y yendo de frente a todo pierde hacia el 15. A una persona le llevará más; falta medirlo.

**M30 La manada unida** (misión 30, aldea y cuatro fortines). 152 × 120. El sur de la ciudad de Gonzard: el cruce, el camino de las carretas y la muralla del cerco. Acaba en el momento en que llegan los lobos en la 28.
- De sur a norte: el cruce, con un asentamiento, un granero (la cocina de RolCa) y las minas; el molino, al oeste; el camino de las carretas, de lado a lado; la muralla, con cuatro fortines (el Lavadero, el Olivar, el Pozo y la Ermita) separados por peñas; el arrabal y la subida a la ciudad.
- **Hecha** («La manada unida», en la campaña Durotan: `src/data/campaigns/durotan/la-manada-unida.json`, sale de `tools/campaign-maps/la-manada-unida.ts`), detrás de la misión 29.
- Titoh y RolCa empiezan con 19 lobos y 10 aldeanos. Lo primero es levantar el centro urbano.
- **Las ollas**: con RolCa junto al granero y comida de sobra (200, 300, 400, 500 y 600), se gasta la comida y a los 40 segundos llega una de las manadas de la 29: la del vado, la de la loma, la de la cantera, la de la perrera y la gran manada. Hacen falta las cinco. Mientras cocina, RolCa no pelea.
- **Los fortines**: se toman al dejarlos sin enemigos, y sus torres cambian de dueño. Si se ataca uno, los de al lado mandan gente cada 75 segundos, salvo que también los estén atacando: lo bueno es ir a por dos a la vez.
- **Las partidas**: a los 5 minutos de tener aldea, y luego cada dos minutos y medio, sale una de un fortín distinto, cada vez más grande. Los fortines tomados ya no mandan.
- **Las carretas**: cada tres minutos y medio cruza una con un tótem y escolta. Si llega, el fortín se la queda; si se vuelca, da 250 de comida.
- Para ganar: las cinco manadas, los cuatro fortines y subir a la ciudad con Titoh y 30 lobos, pasando por la última guardia.
- Secundarios: echar a los Sevix del molino (da tres granjas, tres aldeanos y comida) y volcar tres carretas.
- Si cae RolCa, se levanta al minuto junto al granero. Se pierde si cae Titoh, o al quedarse sin centro urbano antes de romper el cerco.
- Cinemáticas: «El cruce», al empezar; «La cena», con la quinta olla; y «Todos», al ganar.
- Ajustada con un bot, en ocho partidas. Cocinando pronto y yendo de dos en dos gana en 23, 29 y 31 minutos. De uno en uno gana una vez en 38 y pierde otra. Si deja las ollas para el final o sale a lo loco al principio, a los 40 minutos no ha acabado. A una persona le llevará más; falta medirlo.

**M31 El asedio de Gonzard, segunda parte** (misión 31, dos aldeas y la capital). 176 × 132. El mapa de la 28 con la cámara más al norte: las mismas cuatro plazas y la capital entera. Es la última del acto 3.
- De sur a norte: el Patio de Armas, con Durotan, Gominolo y Trofollo; la Fuente, al este, con la aldea de los lobos y Titoh; el Mercado, al oeste, que es del Carterista y está amurallado; la Muralla, con un puesto sevix; el foso y las dos puertas; un barrio detrás de cada una; y el Alcázar, en medio.
- **Hecha** («El asedio de Gonzard, segunda parte», en la campaña Durotan: `src/data/campaigns/durotan/la-capital.json`, sale de `tools/campaign-maps/la-capital.ts`), detrás de la misión 30.
- **Dos aldeas** con los mismos recursos: la del Patio entrena gente de Gonzard y la de la Fuente, lobos. De los héroes lobo solo está Titoh. Cada cuatro minutos llegan seis lobos más del sur.
- **Las columnas**: cada dos minutos y medio sale una, por turnos: del Carterista, de los Sevix (puerta oeste) o de los Querberos (puerta este). Crecen a partir de la quinta y de la undécima. Dejan de salir las del Carterista al caer su aldea, y las de cada puerta al caer el teletransportador de su barrio.
- **Las plazas**: hay que destruir el centro urbano del Carterista, que se va al Alcázar, y recuperar la Muralla, donde se puede levantar otro.
- **Las puertas**: basta con abrir una. La del oeste, con arietes. La del este la abren los vecinos si llega Titoh con 12 más y no hay enemigos delante.
- **Las dos luces**: un teletransportador en cada barrio. Si entran 6 o más, manda gente cada minuto. Mientras quede uno, el Carterista se levanta a los 75 segundos de caer.
- **El Alcázar**: sin luces, hay que tumbar al Carterista y destruir el centro urbano. En el patio está LaYahYah, que es quien manda, con dos antropomorfos: canta y lleva sus habilidades aunque no tenga IA.
- Secundarios: liberar a los vecinos encerrados en cada barrio (se unen 9) y apagar las dos luces sin haber perdido ninguna aldea.
- Se pierde sin centros urbanos. Si cae un héroe se puede volver a entrenar.
- Cinemáticas: «Queda una plaza», al empezar; «La bandera verde», al caer el Mercado; y «Continuará», al ganar.
- Con un robot (dificultad normal, sin aprovechar la puerta que abren los vecinos), defendiendo las dos aldeas y saliendo con 55 se gana en 44 minutos; en difícil, con 60, en 43. Saliendo con 45 y perdiendo tropa por el camino, a los 60 minutos quedaba solo el Alcázar. A una persona le llevará lo suyo; falta medirlo. Con LaYahYah en el patio, en difícil y saliendo con 60 gana en 35 y 38 minutos (dos semillas); en normal, si pierde el primer asalto al Alcázar, tiene que rehacer la tropa y se va a más de una hora. Por eso la guardia del patio tiene tres menos que antes de ponerla.
