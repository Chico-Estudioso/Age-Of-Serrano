# Manual de Age of Serrano

Cómo se juega, para quien no ha jugado nunca. Los números (costes, vida, edades) son los del juego ahora mismo: salen de `src/data/`.

## 1. Empezar

- **En el iPad:** abre https://age-of-serrano.web.app en Safari, toca **Compartir** y **Añadir a pantalla de inicio**. Desde el icono se abre a pantalla completa y, después de la primera vez, funciona **sin conexión**.
- **En el ordenador:** abre la misma dirección en Chrome, Edge, Firefox o Safari.

En la portada:

| Botón | Qué hace |
|---|---|
| **Toca para empezar** | Una partida rápida en el mapa Valle contra la IA |
| **Continuar partida** | Sigue la última partida guardada (solo sale si hay alguna) |
| **Campaña** | Las misiones de la campaña, en orden: ganar una abre la siguiente |
| **Escaramuza** | Una partida a tu gusto: mapa (o uno aleatorio con su tamaño y semilla), dificultad del rival y la raza de cada uno |
| **Importar partida…** | Abre una partida exportada en otro aparato |
| **Iniciar sesión con Google** | Opcional. Solo hace falta para el editor de niveles, que es del autor |

**La IA** usa todo lo que tiene en cualquier dificultad, en las escaramuzas y en las misiones: almacenes y granero, herrería, mercado, una torre de vigilancia, tecnologías, asedio, el templo con sus sanadores y su criatura y, si empieza en el Futuro Arcano, una fortaleza y su tropa de élite. La dificultad cambia cuánto y cuándo:

| | Fácil | Normal | Difícil |
|---|---|---|---|
| Aldeanos | 10 | 26 | 36 |
| Hasta qué edad llega | Nueva Era | Etapa Serrana | Etapa Serrana |
| Primer ataque | minuto 10, con 5 | minuto 7, con 9 | minuto 5, con 20 |
| Militares como mucho | 10 | 24 | 60 |
| Cuarteles, armas de asedio y héroes | 1, ninguna y ninguno | 1, 2 y 1 | 3, 4 y 2 |
| Sanadores y criaturas del templo | ninguno (no levanta el templo) | 2 y 2 | 4 y 4 |
| Entrena lo que gana a tus tropas | no | sí | sí |

## 2. De qué va

Cada jugador empieza con un **centro urbano**, unos aldeanos y algo de ejército. Los aldeanos recogen recursos y construyen; con los recursos se hacen más aldeanos, edificios, tropas y avances. **Se gana cuando el bando contrario se queda sin unidades ni edificios** (los animales y las mascotas no cuentan). En las misiones de campaña, en cambio, mandan sus **objetivos**: salen al empezar y en el menú de la partida, y un aviso arriba dice cuándo se cumple cada uno.

Puede haber aliados: los del mismo bando no se atacan, ven lo mismo en la niebla y ganan juntos.

## 3. Cómo se mueve todo

Lo básico (la lista completa está en `docs/CONTROLS.md`):

| | En el iPad | Con ratón |
|---|---|---|
| Elegir una unidad o un edificio | Tocarlo | Clic |
| Elegir varias | Arrastrar un dedo por el suelo (caja) | Arrastrar con el botón izquierdo |
| Todas las de un tipo en pantalla | Doble toque | Doble clic |
| Mandar (ir, recoger, atacar, construir) | Con algo elegido, tocar el sitio, el recurso o el enemigo | Clic derecho |
| Mover la cámara | Arrastrar con dos dedos | Llevar el ratón al borde, o flechas |
| Acercar y alejar | Pellizcar | Rueda |
| Ver qué hace un botón | Mantenerlo pulsado (al soltar no se pulsa) | Pasar el ratón por encima |

Si prefieres mover la cámara con un dedo: menú de la partida → **Controles** → "Un dedo mueve la cámara" (la caja se hace entonces manteniendo pulsado y arrastrando).

## 4. La pantalla de la partida

- **Arriba a la izquierda:** oro, madera, comida, población (ocupada / máxima) y la edad.
- **Arriba, debajo de los recursos:** los diálogos de las misiones (un toque pasa a la línea siguiente), los avisos y, al construir, las instrucciones.
- **Abajo a la derecha, la botonera:** las órdenes de lo que tengas elegido (construir, entrenar, avanzar de edad, habilidades). Con teclado, cada botón tiene su letra (Q W E R, A S D F, Z X C V) y cada edificio va siempre en la misma (Q casa, W almacén, E granero, R granja, D muelle, V centro urbano), aunque elijas a la vez aldeanos y tropas. Los militares van en su página, que se abre con **Militares** (F): Q cuartel, W campo de tiro, E establo, R herrería, A torre de vigilancia, S taller de asedio, D fortaleza, Z muralla, X puerta, C templo, y V para volver. Sin nada elegido enseña qué hacer.
- **Abajo en el centro, el panel de selección:** qué es lo elegido y qué hace (por ejemplo, "Lanceros de los Sergones: pelea cuerpo a cuerpo; fuerte contra caballería; débil contra infantería y a distancia"), con su vida, ataque y armadura; un edificio dice qué recursos se dejan en él y qué entrena; con un grupo, un botón por tipo (tocarlo deja solo ese tipo); con un edificio, su cola (tocar una unidad de la cola la quita y devuelve lo que costó).
- **Abajo a la izquierda:** el minimapa (tocarlo lleva la cámara allí; mantenerlo pulsado manda lo elegido) y, encima, los botones rápidos:
  - **1 a 4:** grupos. Mantener pulsado guarda lo elegido; tocar lo vuelve a elegir; dos toques llevan la cámara.
  - **Ejército** (el casco con espadas): todas tus tropas, sin los aldeanos.
  - **Aldeanos sin trabajo** (el sombrero con zetas): el siguiente aldeano sin trabajo.
  - **Bases** (encima, solo si tienes más de un centro urbano): un botón por base, con su número. Tocarlo te lleva allí sin soltar lo que tengas elegido; si se pone en **rojo**, la están atacando. Con teclado, `-` va derecho a la que atacan.
- **Arriba a la derecha, Menú:** pausa la partida. Desde ahí se guarda, se carga, se exporta, se ven los objetivos y se cambian el sonido y los controles. **Guía** enseña todos tus edificios, tropas y héroes, y los recursos y animales del mapa, con la ficha de cada uno: qué se deja en cada edificio, qué entrena, qué hace cada tropa, cuánto cuesta, su vida, su ataque, su armadura y contra qué es fuerte y débil.

La **niebla de guerra** tapa lo que no ves: negro lo que nunca has visto, oscuro lo que viste y ya no.

## 5. La economía

**Recursos:** oro, madera y comida. Los consiguen los **aldeanos** (50 de comida, en el centro urbano): llevan 10 de cada vez y los dejan en el edificio más cercano que los acepte.

| De dónde | Recurso | Dónde se deja |
|---|---|---|
| Árboles (también los secos de Surtur) | Madera | Centro urbano o almacén |
| Mina de oro | Oro | Centro urbano o almacén |
| Arbustos de bayas | Comida | Centro urbano o granero |
| Ciervos (se cazan) y cabras (engordan con el tiempo) | Comida (carne) | Centro urbano o granero |
| Granjas (no se acaban; un granjero en cada una) | Comida | Centro urbano o granero |
| Peces (con el barco pesquero, desde el muelle) | Comida | Muelle |

**Edificios** (los construyen los aldeanos; cuestan madera, y el centro urbano también oro):

| Edificio | Coste | Para qué |
|---|---|---|
| Centro urbano | 300 y 200 de oro | Aldeanos, héroes y avances de edad; aloja 15 de población; acepta todos los recursos. Desde la Nueva Era, y solo encima de un asentamiento abandonado |
| Casa | 25 | 10 de población más |
| Almacén | 100 | Dejar madera y oro; mejoras de recolección |
| Granero | 100 | Dejar comida; mejora de las granjas |
| Granja | 60 | Comida que no se acaba |
| Muelle | 100 | En la orilla: barcos pesqueros y de guerra |
| Mercado | 175 | Comprar y vender comida y madera por oro. Desde la Nueva Era |
| Cuartel | 150 | Infantería (el soldado y el lancero de cada raza) |
| Campo de tiro | 175 | Tropa a distancia (Pistolero, Colmillar, BlodPum, Orbital). Desde la Nueva Era |
| Establo | 175 | Caballería (Jinete, Jinete de Caos, PortaPlagas, OCNO). Desde la Nueva Era |
| Herrería | 150 | Las mejoras de ataque y armadura de las tropas. Desde la Nueva Era |
| Templo | 150 y 75 de oro | El sanador de tu raza y, desde la Etapa Serrana, su criatura. Desde la Nueva Era |
| Taller de asedio | 200 | Ariete y catapulta, para tirar edificios. Desde la Etapa Serrana |
| Fortaleza | 600 y 400 de oro | Un castillo de 4 x 4 con 4000 de vida: tira **4 flechas por andanada** (a su objetivo y a los de alrededor) a 7 casillas, y las flechas casi no le hacen nada. Entrena la tropa de élite de tu raza e investiga Saeteras, Muros de sillería y las tecnologías de élite. Desde el Futuro Arcano |
| Torre de vigilancia | 125 y 50 de oro | Dispara sola a las tropas enemigas que se acercan (alcanza 6 casillas, más que los arqueros) y ve lejos. Desde la Nueva Era. Las flechas casi no le hacen nada: se tira con tropas cuerpo a cuerpo. Investiga Torres reforzadas (desde la Etapa Serrana) |
| Muralla y puerta | 4 y 12 cada tramo | Se ponen en fila, de un punto a otro (hasta 30 tramos); la puerta solo deja pasar a los tuyos |

Para construir: elige aldeanos, toca el edificio en la botonera (el cuartel, el campo de tiro, el establo, la herrería, el taller de asedio, el templo, la fortaleza, la torre y las murallas, en la página **Militares**) y lleva el fantasma (verde si se puede, rojo si no; arriba dice por qué) adonde quieras. Toca encima para poner los cimientos. Con varios aldeanos se construye antes.

**El mercado** (tecla Z, desde la Nueva Era): con él elegido, arriba en la botonera se **compra** comida (Q) o madera (W) y se **vende** comida (E) o madera (R), de 100 en 100 y pagando o cobrando en oro. Al principio comprar 100 cuesta 130 de oro y vender 100 da 70: el mercado se queda con su parte. **Cada compra sube el precio** de lo comprado y **cada venta lo baja**, y los precios son los mismos para todos los jugadores; con el tiempo vuelven poco a poco al de partida. El panel del mercado dice los precios de ahora. Sirve cuando te sobra algo y te falta otra cosa, por ejemplo cuando se acaban las minas de oro. La IA también lo usa, en todas las dificultades.

**Asentamientos abandonados:** son ruinas repartidas por el mapa (2, 4 o 6 según su tamaño, a la misma distancia de cada jugador). Solo en ellas se puede levantar otro centro urbano (tecla V), desde la Nueva Era. Al acercar el fantasma, se pega solo al asentamiento. Ningún otro edificio se puede poner encima. Si un centro urbano cae, también el del principio, el sitio vuelve a quedar libre para quien llegue antes. Un segundo centro urbano también entrena aldeanos, sirve para dejar recursos lejos de casa y te salva si cae el primero. La IA normal y la difícil también se expanden cuando llegan a su última edad.

El **punto de reunión** (botón Reunión del edificio): las unidades nuevas van allí y, si es un recurso, se ponen a recogerlo.

## 6. Las edades y las mejoras

Se avanza de edad en el centro urbano. Cada edad abre edificios, tropas y mejoras nuevas. El botón de la edad (R) abre una pantalla con todo lo que llega, lo que cuesta y lo que tarda; ahí se confirma con **Avanzar**. Mientras la miras, la partida espera, y puedes abrirla aunque aún no tengas para pagarla.

| Edad | Cuesta | Tarda |
|---|---|---|
| Pasado Profundo | (se empieza aquí) | — |
| Nueva Era | 400 de comida | 60 s (abre los centros urbanos en los asentamientos) |
| Etapa Serrana | 800 de comida y 200 de oro | 90 s |
| Futuro Arcano | 1000 de comida y 800 de oro | 120 s |

| Mejora | Dónde | Desde | Qué hace |
|---|---|---|---|
| Hacha de doble filo, Sierra de arco, Sierra de dos hombres | Almacén | Nueva Era, Etapa Serrana, Futuro Arcano | Un 15 % más de madera cada una |
| Pico de minero, Minería de vetas, Pozo profundo | Almacén | Nueva Era, Etapa Serrana, Futuro Arcano | Un 15 % más de oro cada una |
| Arado | Granero | Nueva Era | Las granjas dan un 20 % más |
| Rotación de cultivos, Regadío | Granero | Etapa Serrana, Futuro Arcano | Las granjas dan un 15 % más cada una |
| Cestos y lazos | Granero | Nueva Era | Los aldeanos recogen un 20 % más rápido la comida que no es de granja (bayas y caza) |
| Carretilla, Carro de mano | Centro urbano | Nueva Era, Etapa Serrana | Los aldeanos llevan más (3 y luego 4 más) y van un 10 % más rápido cada una |
| Mampostería | Centro urbano | Etapa Serrana | Un 15 % más de vida para todos los edificios |
| Murallas de piedra | Centro urbano | Etapa Serrana | Un 80 % más de vida para las murallas y las puertas |
| Torres reforzadas | Torre de vigilancia | Etapa Serrana | Un 25 % más de daño y de vida para las torres de vigilancia |
| Equipo de bronce, plata y oro | Herrería | Nueva Era, Etapa Serrana, Futuro Arcano | Un 10 % más de ataque y algo más de armadura cada uno para la infantería, los de contra caballería y la caballería; sus armas y armaduras cambian de color |
| Munición de bronce, plata y oro | Herrería | Nueva Era, Etapa Serrana, Futuro Arcano | Un 10 % más de ataque cada una para la tropa a distancia |
| Peto de cuero, malla y escamas | Herrería | Nueva Era, Etapa Serrana, Futuro Arcano | Un 5 % más de armadura cada uno para la tropa a distancia |
| Barda de cuero y malla | Herrería | Etapa Serrana, Futuro Arcano | Un 5 % más de armadura cada una para la caballería |
| Saeteras | Fortaleza | Futuro Arcano | Una flecha más por andanada para las fortalezas |
| Muros de sillería | Fortaleza | Futuro Arcano | Un 40 % más de vida para las fortalezas |
| Infantería, Lanceros, Tiradores y Caballería de élite | Fortaleza | Futuro Arcano | Cada una, para lo suyo (la infantería, los de contra caballería, la tropa a distancia o la caballería): un 15 % más de ataque y un 10 % más de armadura |

Las mejoras de una misma línea (la madera, el oro, las granjas, la carretilla, el equipo, la munición, el peto, la barda) van en el mismo botón: al acabar una sale la siguiente, cuando llegues a su edad.

Mantén pulsado (o pasa el ratón por) cada botón para ver lo que cuesta y lo que hace exactamente.

## 7. El ejército

Todas las razas tienen los mismos cinco papeles, y cada uno gana a otro. Al elegir una tropa, el panel dice **"Fuerte contra"** y **"Débil contra"**, y la ayuda del botón de entrenarla, lo mismo.

| Tropa | Fuerte contra | Débil contra |
|---|---|---|
| **Infantería** (soldado, Can, Acólito Despertado, SixSeven; de élite, Carcelero de Bestias y Poseido; por era, Escudero, Aullador, Flagelante, Dron de escudo y Portador de brasas) | Lanceros (×1,5) y edificios (×1,5) | A distancia |
| **Lanceros** (lancero, Colmillo Alto, Sangriento, Punta Asteroidal) | Caballería (×6) | Infantería y a distancia |
| **A distancia** (Pistolero, Colmillar, BlodPum, Orbital; de élite, Phosmiko; por era, Bombardero) | Infantería y lanceros (×3) | Caballería |
| **Caballería** (jinete, Jinete de Caos, PortaPlagas, OCNO; de élite, Buen Bull; por era, Rompehuesos) | A distancia (×2) | Lanceros |
| **Barco de guerra** | Barcos (×1,5) | Barcos |
| **Asedio** (ariete, catapulta; por era, Trípode) | Edificios (×4 el ariete, ×3 la catapulta, ×1,5 el Trípode) | Caballería (×2) |

En resumen: **los lanceros paran a la caballería, la caballería arrolla a los de a distancia, los de a distancia acribillan a la infantería y la infantería deshace a los lanceros**. Un ejército de un solo tipo pierde contra el que le gana; mezclar es lo que funciona. La IA normal y la difícil entrenan lo que gana a las tropas tuyas que ven.

La infantería se entrena en el **cuartel**, la tropa a distancia en el **campo de tiro**, la caballería en el **establo**, los sanadores y las criaturas en el **templo**, la tropa de élite en la **fortaleza**, el asedio en el **taller de asedio** y los barcos en el **muelle**. El campo de tiro, el establo, el templo y el barco de guerra piden la Nueva Era; el taller de asedio y las criaturas, la Etapa Serrana; la fortaleza y su tropa de élite, el Futuro Arcano.

**Los sanadores** (uno por raza: el Sanitas de los Sergones, el Üngüentista de los Lohloboh, el Matasanos de los Querberos y el Nebuloso de los Sevix; 40 de comida y 60 de oro) no pelean: curan solos, sin botón, **3 de vida cada segundo y medio** al más herido de los tuyos (o de tus aliados) que tengan a 3 casillas, también mientras andan. No se curan a sí mismos, ni al asedio, ni a los barcos, ni a los edificios. Si están parados y ven a un herido, van hasta él. Tienen poca vida (35): llévalos detrás del ejército. La IA normal y la difícil levantan el templo después del mercado y llevan un sanador por cada cinco militares (hasta dos en normal y cuatro en difícil); la fácil no.

**Las criaturas del templo** (una por raza, desde la Etapa Serrana) son grandes, aguantan mucho y cuestan 150 de comida y 150 de oro y 3 de población. No mejoran con la herrería ni con las tecnologías de élite, y ninguna tropa tiene bonus contra ellas. Cada una tiene lo suyo:

- **Quejo** (Sergones): un gigante con armadura y un martillo de guerra; cada tres golpes pega un 50 % más y aturde 1 segundo.
- **Cerberin** (Lohloboh): un lobo de tres cabezas, rápido; cada mordisco hace la mitad del daño a los enemigos que haya a 1,2 casillas.
- **Sevillista** (Querberos): un demonio rojo y blanco con alas; se cura la mitad del daño que hace.
- **Antropomorfo** (Sevix): un ser de cristal que dispara rayos a 4 casillas.

La IA normal lleva hasta dos y la difícil hasta cuatro.

**Las tropas de élite** (una por raza, en la fortaleza, desde el Futuro Arcano) son la mejor tropa de su papel: cuestan 120 de comida y 100 de oro (el Phosmiko, 80 de madera y 120 de oro) y 2 de población, y ganan y pierden como las de su papel (tabla de arriba). No mejoran con la herrería ni con las tecnologías de élite: ya salen así.

- **Buen Bull** (Sergones, caballería): un jinete de armadura dorada sobre un toro negro, con más del doble de vida que el jinete pero algo más lento; cada tres golpes pega un 50 % más y empuja 1,5 casillas.
- **Carcelero de Bestias** (Lohloboh, infantería): un hombre lobo con cadenas y un mayal; cada cuatro golpes aturde 1,5 segundos.
- **Poseido** (Querberos, infantería): un cultista con cuernos y grietas que brillan, rápido; se cura el 30 % del daño que hace.
- **Phosmiko** (Sevix, a distancia): un extraterrestre con un bastón de seta; dispara a 6 casillas y su disparo hace un 40 % del daño a los que haya a 1 casilla.

La IA también las entrena si tiene fortaleza, es decir, en las misiones que empiezan en el Futuro Arcano.

**Las tropas por era** (dos por raza) hacen que las dos últimas eras se jueguen distinto con cada una. La primera se entrena en el **cuartel** desde la Etapa Serrana y la segunda en la **fortaleza** desde el Futuro Arcano. No mejoran con la herrería ni con las tecnologías de élite. En la campaña salen desde la misión 14 y se entrenan igual. Cada una tiene quien le gane:

- **Escudero** (Sergones, 60 de comida y 40 de madera): lento, detrás de un escudo casi de su altura; las flechas y las torres le hacen menos de la sexta parte. Ponlo delante cuando haya torres, y cuidado con la infantería y la caballería.
- **Bombardero** (Sergones, 80 de madera y 110 de oro): lanza bombas a 5 casillas que dañan a todos los que estén a 1,4. Muy bueno contra grupos y flojo contra uno solo; la caballería lo arrolla.
- **Aullador** (Lohloboh, 70 de comida y 50 de oro): pega poco, pero los tuyos que tenga a 4 casillas pegan un 15 % más y corren un 10 % más. Con uno por grupo basta: dos juntos no suman.
- **Rompehuesos** (Lohloboh, 140 de comida y 90 de oro): un lobo enorme que golpea en área y, cada tres golpes, embiste y empuja a todos los que pille. Lo paran los lanceros.
- **Flagelante** (Querberos, 50 de comida): barato y frágil. Cuanta menos vida le queda, más pega (hasta el doble), y al morir cura a los tuyos de alrededor. Le ganan las tropas a distancia.
- **Portador de brasas** (Querberos, 100 de comida y 110 de oro): deja fuego en el suelo donde golpea. El fuego no lo para la armadura: contra él, muévete o dispárale de lejos.
- **Dron de escudo** (Sevix, 40 de madera y 70 de oro): no ataca. Recarga los escudos de los tuyos que tenga cerca, también en pleno combate; parado, va solo hasta quien lo necesite. Hay que ir a por él primero.
- **Trípode** (Sevix, 150 de madera y 140 de oro): una máquina alta, lenta y cara; su rayo atraviesa a todos los que pille en línea. La caballería acaba con él si llega.

**El asedio** (las mismas armas para todas las razas) es lento y caro, pero tira edificios como nada:

- **Ariete** (160 de madera y 75 de oro): **solo ataca edificios**. Si lo mandas contra una tropa, solo va hasta ella, y si le pegan no contesta. Las flechas casi no le hacen nada (90 % de armadura contra perforación): protégelo de la infantería y, sobre todo, de la caballería.
- **Catapulta** (200 de madera y 150 de oro): tira piedras a 7 casillas, que hacen daño **en área** (la mitad a lo que hay a 1,2 casillas), también a la tropa. Tiene un **alcance mínimo** de 2,5 casillas: no tira a lo que tiene encima, así que se aparta o cambia a otro enemigo más lejos. Sola es una presa fácil.

La IA normal y la difícil levantan su taller en la Etapa Serrana, después de la herrería y el mercado, y llevan como mucho dos armas de asedio (cuatro en difícil). La fácil no pasa de la Nueva Era, así que no llega al taller.

**Las órdenes** de cualquier tropa, en su botonera:

- **Atacar y mover** (A): van hasta un punto peleando con lo que encuentren.
- **Parar** (S): dejan lo que estén haciendo.
- Mandar tropas sobre un enemigo (o un edificio enemigo que ya has visto) es atacarlo.

**Formaciones.** Al mover un grupo, los de cuerpo a cuerpo se ponen delante y los de a distancia detrás, y todos van a la velocidad del más lento para llegar juntos. Si quieres que la caballería corra, mándala sola.

**Veteranía.** Cada tropa cuenta las bajas que hace (la baja es de quien da el golpe que mata). Con **3, 7 y 12 bajas** gana su primer, segundo y tercer **galón**: cada uno, un 10 % más de vida y de ataque. Los galones dorados se ven junto a su barra de vida, y el panel dice cuántas bajas lleva. Cuida a tus veteranos.

## 8. Las razas

Cada raza tiene una característica desde el principio y otra desde la **Etapa Serrana**. En la escaramuza se elige la tuya y la del rival; en las misiones la pone el mapa.

| Raza | Desde el principio | Desde la Etapa Serrana |
|---|---|---|
| **Sergones** (humanos) | **Oficio:** sus tecnologías y sus avances de edad cuestan un 7 % menos y tardan un 7 % menos | **Constructores:** sus edificios tienen un 25 % más de vida y sus murallas cuestan la mitad |
| **Lohloboh** (hombres lobo) | **Manada:** cada unidad pega un 6 % más por cada otra suya a 3 casillas o menos, hasta un 30 % más | **Regeneración:** sus unidades recuperan 1 de vida por segundo si no les pegan en 5 segundos |
| **Querberos** (cultistas del infierno) | **Cosecha de almas:** cada enemigo que muere a 7 casillas o menos de una de sus unidades les da 6 de oro y cura 8 de vida a las suyas que estén a esa distancia | **Sacrificio:** un aldeano se puede sacrificar para curar 60 de vida a los suyos de alrededor |
| **Sevix** (extraterrestres) | **Escudos:** cada unidad lleva, además de su vida, un escudo del 20 % de ella que se lleva el daño primero y se recarga si no le pegan en 10 segundos | **Teletransporte:** sus cimientos se construyen solos, sin aldeanos, aunque más despacio |

Cada raza tiene además **dos tecnologías propias** en el centro urbano, que mejoran sus características (una desde la Nueva Era, por 150 de comida y 100 de oro; otra desde la Etapa Serrana, por 300 de comida y 200 de oro). Solo las ve y las investiga esa raza:

| Raza | Nueva Era | Etapa Serrana |
|---|---|---|
| **Sergones** | **Escuela de oficios:** sus tecnologías y avances de edad cuestan y tardan otro 20 % menos (del 93 % al 74 %) | **Cantería serrana:** Constructores da un 50 % más de vida a sus edificios, no un 25 % |
| **Lohloboh** | **Aullido de la manada:** Manada da un 9 % por cada una cerca, hasta un 45 % | **Sangre de lobo:** se regeneran 2 de vida por segundo, ya a los 3 segundos sin que les peguen |
| **Querberos** | **Cosecha mayor:** 9 de oro por alma, no 6 | **Hambre de almas:** cada alma cura 13 de vida, no 8, y las cosechan hasta a 10 casillas y media, no 7 |
| **Sevix** | **Escudos mayores:** el escudo es del 30 % de la vida, no del 20 % | **Forja autónoma:** sus cimientos se levantan solos más deprisa (como ocho décimos de aldeano, no medio) |

Sus tropas:

| Papel | Sergones | Lohloboh | Querberos | Sevix | Cuesta |
|---|---|---|---|---|---|
| Infantería | Soldado | Can | Acólito Despertado | SixSeven | 60 comida, 20 oro |
| Contra caballería | Lancero | Colmillo Alto | Sangriento | Punta Asteroidal | 50 comida, 25 madera |
| A distancia | Pistolero | Colmillar | BlodPum | Orbital | 35 madera, 25 oro |
| Caballería | Jinete | Jinete de Caos | PortaPlagas | OCNO | 70 comida, 50 oro |
| Barco de guerra | Galera | Barco Lohloboh | Barco Querberos | Barco Sevix | 90 madera, 40 oro |
| Sanador (templo) | Sanitas | Üngüentista | Matasanos | Nebuloso | 40 comida, 60 oro |
| Criatura (templo) | Quejo | Cerberin | Sevillista | Antropomorfo | 150 comida, 150 oro |
| Élite (fortaleza) | Buen Bull | Carcelero de Bestias | Poseido | Phosmiko | 120 comida, 100 oro (el Phosmiko, 80 madera y 120 oro) |
| Etapa Serrana (cuartel) | Escudero | Aullador | Flagelante | Dron de escudo | cada una, lo suyo (apartado 7) |
| Futuro Arcano (fortaleza) | Bombardero | Rompehuesos | Portador de brasas | Trípode | cada una, lo suyo (apartado 7) |

Cada papel hace lo mismo en las cuatro razas y gana y pierde contra lo mismo, pero cada raza tiene su carácter en los números:

- **Sergones:** las tropas de referencia; su fuerza está en Oficio y Constructores.
- **Lohloboh:** los más rápidos. Sus tropas y su barco van un 25 % más deprisa.
- **Querberos:** pegan fuerte. El Acólito Despertado, el BlodPum, el PortaPlagas y el Barco Querberos hacen 1 de daño más por golpe; el Acólito aguanta menos (53 de vida; la infantería de las otras razas, 60).
- **Sevix:** de lejos. El Orbital y el Barco Sevix disparan una casilla más lejos (6, no 5).

## 9. Los héroes

Cada raza tiene cuatro. Se entrenan en el centro urbano, en su página (botón **Héroes**), y cuestan 200 de comida y 150 de oro. Son más fuertes que una tropa y solo puedes tener uno de cada a la vez; si muere, se vuelve a entrenar. Las habilidades **activas** son un botón en su botonera (fila de arriba) con su tiempo de recarga; las demás van solas.

| Raza | Héroe | Qué hace |
|---|---|---|
| Sergones | **Durotan** | Cada 3 golpes, una patada que empuja. Le sigue su perro **Milo** |
| Sergones | **Carterista** | Rápido; se cura con lo que quita al pegar |
| Sergones | **Gominolo** | Dispara de lejos y la bala daña también alrededor |
| Sergones | **Trofollo** | Mucha vida. **Dar vida:** le pasa 60 de vida a uno de los tuyos y él la recupera poco a poco |
| Lohloboh | **Titoh** | **Furia roja:** 6 segundos como hombre lobo rojo, con un 50 % más de golpe y un 30 % más rápido |
| Lohloboh | **RolCa** | **Pizza:** cura 40 de vida a uno de los tuyos |
| Lohloboh | **Elma** | **Compartir vida:** pasa hasta 25 de su vida a cada uno de los tuyos de alrededor y la recupera rápido |
| Lohloboh | **Ledal** | Cada 4 golpes, uno en la cabeza que aturde 2 segundos |
| Querberos | **VINAGRE** | Ataca de lejos. **Escupir vinagre:** un enemigo pierde un 30 % de armadura durante 8 segundos |
| Querberos | **LaYahYah** | **Canto:** los tuyos de alrededor pegan un 30 % más durante 8 segundos |
| Querberos | **Optimus Teeth** | **Mordisco:** 45 de daño a un enemigo pegado, y se cura lo que quita |
| Querberos | **Silvidos del Campanario** | **Silbido:** los enemigos de alrededor huyen 4 segundos |
| Sevix | **Yeti** | Mucha vida y mucho golpe, pero lento |
| Sevix | **Perla** | Ataca de lejos. **Curar:** cura 40 de vida a los tuyos de alrededor |
| Sevix | **TheHitano** | Se cura con lo que quita. **Esconderse:** 5 segundos dentro de un edificio enemigo cercano, donde nadie lo ve ni lo puede atacar |
| Sevix | **Habitación** | Un 40 % más de daño a los edificios |

## 10. Mascotas y animales

- **Ciervos y cabras:** comida. Los ciervos se cazan; las cabras engordan con el tiempo.
- **Mascotas** (Karuna, Nero, Gansito, Tritonman y ChicoPercebe): salen en algunos mapas y pasean por ahí. No se cazan, no se pueden atacar y no cuentan para ganar ni perder.

## 10b. La aldea

Con la sesión de Google iniciada tienes **una aldea**, la misma para todas las campañas. Se abre desde la portada (**Aldea**) y, en las misiones que lo digan, al ganarlas (**Ir a la aldea**, y luego **Seguir con la campaña**).

- **Jornadas:** cada misión de campaña que ganas es una jornada. Al entrar, **Recoger** te da lo que han producido tus edificios en las jornadas que faltaban.
- **Edificios:** la **casa del héroe** es el centro; su nivel es el de la aldea y ningún edificio puede pasar de él. La **granja**, el **aserradero** y la **mina** dan comida, madera y oro en cada jornada; el **almacén** dice cuánto cabe de cada recurso. Construir y mejorar es al momento: se paga y ya está. Para construir, toca el edificio en la lista y luego dónde ponerlo (verde, cabe; rojo, no). Un edificio elegido se puede **mejorar** o **mover**.
- **Respeto:** el **mercado de abastecimiento** (desde la casa a nivel 3) convierte en cada jornada parte de lo producido en **respeto**, que no se gasta y solo sube. Con 20, 60, 110 y 1000 de respeto se desbloquean **Polifemo**, **Cerbero**, **AceiteQuePalma** y **MiloBético**: en **Personajes del respeto** eliges si se entrenan en lugar de su tropa.
- **Tiendas de guerra:** desde la casa a nivel 2 (la de caballería y la de barcos, a nivel 3). Cada una mejora sus tropas en todas las misiones de campaña: a nivel 1, un 5 % más de ataque y un 5 % más de armadura; a nivel 2, un 10 % de cada y equipo de **diamante**. La de infantería vale para la infantería y los lanceros; la de a distancia, para las tropas a distancia; la de caballería y la de barcos, para lo suyo.
- **Personajes en las misiones:** el personaje elegido se entrena en el mismo botón que su tropa. **Polifemo** (en lugar del soldado) es un tanque, más lento; **Cerbero** (en lugar del Can) sale de tres en tres, más pequeños y rápidos, y cada uno ocupa su plaza de población; **AceiteQuePalma** (en lugar del Acólito Despertado) tiene **Aceite**, que deja a los enemigos de alrededor a la mitad de velocidad 6 segundos; **MiloBético** (en lugar de OCNO) tiene **Ladrido**, que los aturde 2 segundos. Cada uno sirve a su raza.
- Lo de la aldea vale en las **misiones de campaña**, no en la escaramuza.

## 11. Guardar, cargar y llevar partidas a otro aparato

- **Menú → Guardar partida.** Las partidas se guardan en el propio aparato (en ese navegador o en la app del icono).
- **Continuar partida** en la portada sigue la última; en el menú están todas, para **Cargar**, **Exportar** (un archivo) o **Borrar**.
- **Importar partida…** (en la portada o en el menú) abre una exportada, por ejemplo para pasarla del ordenador al iPad.
- Una partida de campaña guardada sigue siendo de su campaña: si la pierdes, **Reintentar** empieza esa misión otra vez.
- La campaña recuerda qué misiones has ganado.

Ojo: borrar los datos de Safari (o desinstalar la app del icono) borra las partidas. Exporta las que quieras conservar.

## 12. Sonido y ajustes

En el menú de la partida: volumen **general**, de **efectos** y de **música**, y el esquema de controles. Se recuerdan en ese aparato. En el iPad, el sonido empieza con el primer toque (lo pide Safari). Las voces van con el volumen general y el de efectos; mientras habla alguien (en un diálogo o en una cinemática), la música baja mucho para que se le entienda y vuelve poco a poco al acabar.

## 13. Si algo no va

| Pasa | Qué hacer |
|---|---|
| No suena nada | Toca la pantalla una vez (Safari no deja sonar antes) y mira el volumen del iPad y el del menú |
| Sale "Hay una versión nueva" | Toca **Actualizar**: se recarga con la versión nueva y las partidas siguen ahí |
| No aparece una partida guardada | Se guarda en cada aparato y navegador por separado: ábrela donde la guardaste, o expórtala e impórtala |
| Va a tirones en un mapa enorme | Prueba un mapa más pequeño en la escaramuza |
| El botón del editor no sale | El editor de niveles es solo para la cuenta del autor (en el propio ordenador, con `localhost`, sale siempre) |

## 14. Para el autor: el editor

El editor de niveles y el de campaña (botones en la portada, con tu cuenta) hacen mapas, misiones con objetivos, triggers, diálogos con voces, cinemáticas y campañas. Está explicado en `docs/EDITOR.md`; las cinemáticas, paso a paso, en `docs/CINEMATICAS.md`; el formato de los mapas, en `docs/MAP_FORMAT.md`.

**El equipo** (botón **Equipo** en la portada): invita a quien te ayude con su correo de Google, ponle un nombre y marca lo que puede hacer: **voces** (grabar las líneas que le asignes), **niveles** (hacer misiones en el editor) y **ver la campaña** (jugar la campaña en desarrollo). Puedes cambiar los permisos o quitarlo cuando quieras. Para las **voces**: al invitarlo, elige **a quién pone voz** (o después, con **Darle un personaje**): le salen todas las líneas de ese personaje, de todas las misiones. Te sale un mensaje con el enlace y los pasos: **Copiar** o **Compartir…** y se lo mandas. Al abrirlo entra con Google, ve cuántas líneas le quedan y una guía con flechas le enseña a grabar la primera. Si solo quieres pedir las de una misión, en **Pedir voces** eliges la misión y, en cada personaje, a quién y cómo decirlas. Cuando te llega algo, te sale un aviso en la portada; dentro, en **Para revisar**, escúchalo y **Aprueba** o **Pide que la repita…** con lo que hay que cambiar (te sale el mensaje para mandárselo por WhatsApp, con un enlace que le abre esa línea). Quien graba también puede proponerte otro texto: lo ves al lado del tuyo, lo retocas si quieres y decides. Con lo aprobado, **Llevarlas al juego** abre el panel donde se publica para todos. Desde su enlace, cada persona puede mandarte además **ideas y sugerencias**, aunque no le hayas marcado ningún permiso: te salen en **Ideas del equipo**, y ahí las contestas o las marcas como hechas. Y con **Dejarle misiones para jugar**, en su fila, le preparas una demo: marcas las misiones que quieras (o de un toque las de su personaje) y le salen en su enlace, abiertas. Para los **niveles**: en **Encargar un nivel**, elige a quién, ponle nombre, parte de una misión nueva o de un mapa tuyo y escribe qué tiene que pasar. Esa persona la abre en su editor (en el ordenador), la hace, la guarda con Ctrl+S y, desde **Equipo**, la **envía**. Tú la abres en tu editor para probarla y la **Aceptas** (queda en tu editor) o **Pides cambios…**. Para **ver la campaña**: en **Campaña en desarrollo**, elige una campaña de tu editor de campaña y pulsa **Publicar** (va con las voces que tengas, también las aprobadas). Quien tenga ese permiso la juega desde **Equipo → La campaña**, desde la misión que quiera, y al terminar vuelve a **Equipo**. Si la cambias, publícala otra vez. A quien invites, mándale su **invitación** (en su fila de la lista): tiene que entrar con el correo que pusiste. Cómo funciona por dentro, en `docs/TEAM_DESIGN.md`.
