# Tropas nuevas para que cada era se note

**Estado:** el autor ha elegido la opción A (2026-12-25), antes de la 1.0. Los nombres de las ocho tropas son provisionales hasta que él los cambie. Las opciones B y C quedan aquí por si sirven más adelante.

## Qué pasa ahora

Al avanzar de era llega cada vez menos de tu raza:

| Era | Tropas propias que llegan | Qué más llega |
|---|---|---|
| Pasado Profundo | 2: infantería y lanceros | aldeanos, los cuatro héroes y la muralla |
| Nueva Era | 4: a distancia, a caballo, sanador y barco | otro centro urbano, torre, mercado, herrería y templo |
| Etapa Serrana | 1: la criatura del templo | ariete y catapulta (iguales para todas) y la segunda característica de la raza |
| Futuro Arcano | 1: la tropa de élite | la fortaleza |

La Nueva Era cambia la partida. Las dos últimas, que son las caras, traen una tropa propia cada una; lo demás son sobre todo mejoras de números, casi las mismas en las cuatro razas.

## Opción A: dos tropas más por raza (elegida)

Una en la Etapa Serrana y otra en el Futuro Arcano: **8 en total**. Cada una se apoya en la característica de su raza, para que las eras altas se jueguen distinto con cada una.

| Raza | Etapa Serrana (cuartel o establo) | Futuro Arcano (fortaleza) |
|---|---|---|
| **Sergones**, aguantan y construyen | **Escudero.** Lento, con un escudo de su altura: las flechas y las torres casi no le hacen nada, pero los golpes sí. Va delante cuando hay torres | **Bombardero.** Lanza bombas de lejos que dañan a todos los de alrededor. Muy bueno contra grupos, malo contra uno solo |
| **Lohloboh**, rápidos y en manada | **Aullador.** Pega poco; los lobos que tiene cerca corren y pegan más. Hay que protegerlo | **Rompehuesos.** Un lobo enorme que embiste y empuja a los que pilla delante. Abre hueco para la manada |
| **Querberos**, viven de la muerte | **Flagelante.** Barato y frágil: cuanta menos vida le queda, más pega. Al morir da almas a los suyos | **Portador de brasas.** Deja fuego en el suelo donde golpea; quien se queda encima pierde vida |
| **Sevix**, escudos y máquinas | **Dron de escudo.** No ataca: recarga los escudos de los que tiene cerca, también en pleno combate | **Trípode.** Máquina alta que dispara un rayo en línea y atraviesa a todos los que pilla |

Cada una tiene quien le gane, para que no haya una tropa que sirva para todo:

- Escudero: la infantería y la caballería.
- Bombardero y Trípode: la caballería, si llega hasta ellos.
- Aullador y Dron: cualquiera que los alcance; hay que ir a por ellos primero.
- Rompehuesos: los lanceros.
- Flagelante: las tropas a distancia.
- Portador de brasas: moverse, y las tropas a distancia.

**Lo que ya sabe hacer el juego:** el daño en área (Gominolo), empujar (Durotan), subir el ataque a los de alrededor (LaYahYah) y las armaduras distintas contra flechas y contra golpes. **Lo que habría que programar:** pegar más con menos vida, fuego en el suelo, el rayo que atraviesa y recargar escudos ajenos.

**Qué lleva:** 8 modelos con sus animaciones, 4 mecánicas, enseñar a la IA a usarlas y volver a equilibrar las cuatro razas.

### Cómo han quedado

Las ocho están en el juego. Lo que cuestan y lo que hacen, con números, está en el apartado 7 de `docs/MANUAL.md`. Cambios respecto a la tabla de arriba:

- La de la Etapa Serrana sale del **cuartel** en las cuatro razas (la tabla dudaba entre cuartel y establo).
- El **Flagelante**, al morir, cura a los suyos en vez de darles almas: los Querberos ya cosechan almas de cualquiera que cae.
- En la campaña se entrenan como cualquier otra, quien juega y la IA, en cuanto se llega a su era y se tiene su edificio. Y once misiones ya las traen puestas (abajo).
- La IA entrena las que pelean como a las demás. De las de apoyo (Aullador y Dron de escudo) saca una por cada 8 militares, hasta 2 en normal y 3 en difícil (en fácil, ninguna), y van por delante de los edificios y de la demás tropa. A las del Futuro Arcano solo llega la IA que empieza en esa era, como con la élite. El Dron va detrás del ejército. Y con el Escudero responde a las tropas a distancia.

El aspecto es una propuesta (modelos en `tools/art/era_models.py`): el **Escudero**, un infante con capacete detrás de un pavés casi de su altura, con la cruz y el color del equipo, y una espada corta; el **Bombardero**, un artificiero rubio con casco de cuero, gafas, mandil del equipo y una mochila de pólvora; el **Aullador**, un hombre lobo gris y viejo con el estandarte de la manada a la espalda y un cuerno de guerra, que aúlla cuando está parado; el **Rompehuesos**, un lobo enorme y negro con un cráneo por yelmo y placas de hueso; el **Flagelante**, un penitente de piel roja, vendado, con cadenas al pecho y un azote de tres colas; el **Portador de brasas**, un cultista corpulento con un brasero encendido a la espalda y una maza que es una jaula de ascuas; el **Dron de escudo**, una esfera de metal que flota con un ojo de energía y cuatro placas alrededor; y el **Trípode**, una cabina sobre tres patas largas con un cañón de rayos.

### En qué misiones salen

Donde el enemigo no tiene IA (casi todo el acto 3) no se entrenan solas: van en las guarniciones y en las oleadas. Cada una sustituye a tropa de antes que costaba más o menos lo mismo, así que las misiones siguen siendo igual de difíciles.

| Misión | Quien juega | El enemigo |
|---|---|---|
| 14 El festín de RolCa | | El primer Aullador: en un claro, en la última cacería y en la gran despensa |
| 15 Las Fauces del Lobo | El Escudero, en el cuartel | Aullador en la primera muralla, un Rompehuesos en la ciudad, y Flagelantes y un Portador de brasas en la capital |
| 17 Los escudos | Escuderos en los refuerzos | Dron de escudo en las tres últimas oleadas |
| 19 La colonia | El Escudero, en el cuartel | Dron de escudo en las dos puertas y el primer Trípode en el corazón |
| 20 El observatorio | Tres Escuderos | Un Dron en la cuarta terraza y un Trípode en la cima |
| 23 Los campos tomados | Tres Escuderos | Un Dron en la última columna y Flagelantes con los Querberos del norte |
| 27 El campamento base | Tres Escuderos | Dron y Trípode en los últimos asaltos, y Flagelantes por el oeste |
| 28 El asedio, primera parte | Escuderos en la Muralla y un Bombardero con Gominolo; al final, los lobos traen Aulladores y Rompehuesos | Dron, Trípode y Flagelantes en los asaltos |
| 29 Desde el sur | Un Aullador con Titoh | Un Rompehuesos en la gran manada (se une al liberarla), y Flagelantes y Portadores de brasas |
| 30 La manada unida | El Aullador, en el cuartel, y un Rompehuesos con la última olla | Drones en las partidas y el Pozo, y un Trípode en la subida |
| 31 El asedio, segunda parte | Escuderos, un Bombardero, un Aullador y un Rompehuesos | Trípodes, Flagelantes y Portadores de brasas en las columnas |

## Opción B: elegir camino al avanzar, como los dioses de Age of Mythology

Al pasar a la Etapa Serrana y al Futuro Arcano salen dos tarjetas y se elige una. Cada camino da una tropa y una mejora, y el otro se pierde en esa partida. Por ejemplo, con los Sergones, al llegar a la Etapa Serrana:

- **Camino del muro:** el Escudero, y las torres tiran más lejos.
- **Camino de la pólvora:** una tropa a distancia nueva, y el Pistolero recarga antes.

La pantalla del cambio de era ya está preparada para enseñar varias tarjetas. Es la que más se parece a Age of Mythology y la que más ganas da de repetir partida, pero son **16 tropas** en vez de 8 y mucho más equilibrio. La opción A se puede ampliar a esta más adelante: sus 8 tropas serían el primer camino de cada era.

## Opción C: las mismas tropas, que cambian con la era

Sin tropas nuevas. Al avanzar, las que ya hay cambian de nombre y de aspecto: el Soldado lleva peto en la Etapa Serrana y armadura completa en el Futuro Arcano, por ejemplo. Se ve en qué era está cada uno, pero se juega igual que ahora.

## Mi recomendación

La **A**. Arregla el problema (que las eras caras casi no traigan nada propio) con la mitad de trabajo que la B, y no cierra la puerta a ella.

En cualquier caso tendría que entrar **antes de la 1.0**, porque después solo se corrigen errores.

## Lo que ha decidido el autor

1. La opción A, «de momento es la más viable».
2. Entran ahora, antes de la 1.0.

Queda por decidir: los nombres.
