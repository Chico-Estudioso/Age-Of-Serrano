# Prueba de concepto de arte (Fase 0.5)

Pipeline completo de modelo 3D a sprites isométricos, sin dibujar a mano: un soldado animado (andar y reposo, 8 direcciones) y una casa, con 3 colores de equipo.

## En el motor

![Escena en el juego](motor-escritorio.png)

Captura de la prueba de concepto. Desde la Fase 1, el juego muestra ya una partida en el mapa de prueba; la casa volverá con los edificios en la Fase 3.

## Decisión

El autor eligió **la resolución de B con el estilo de A**: casilla de 96 px y contorno negro de 1 px. Al empezar la partida, cada píxel del arte ocupa un píxel físico de la pantalla (zoom 0,5 en el iPad, 1 en una pantalla normal): se ve nítido y cabe mucho mapa.

## Propuestas de estilo

### Con el arte de la Fase 3

La misma escena con el arte actual (centro urbano, casa, árboles, bayas, aldeanos y un ciervo), con el mismo zoom que en el juego:

![Estilo A a la izquierda y estilo B a la derecha, con el arte de la Fase 3](estilos-fase-3.png)

### Las de la prueba de concepto

### A. 48 px por unidad, contorno negro (la actual)

![Estilo A](estilo-a.png)

- Casilla de 64 px. El soldado mide unos 36 px.
- Contorno negro de 1 px: las unidades destacan mucho sobre el terreno, muy "retro".
- Atlas más pequeños (el soldado ocupa 24 KB): más unidades y razas caben en memoria en el iPad.

### B. 1,5 veces más resolución, contorno de color

![Estilo B](estilo-b.png)

- Casilla de 96 px. El soldado mide unos 54 px: más detalle en caras, armas y escudos.
- Contorno "sombra" (versión oscura del color de al lado): aspecto más suave y menos "píxel".
- Atlas unas 2,25 veces más grandes. En pantalla se ve más grande con el mismo zoom, así que cabe menos mapa.

En ambos casos la paleta es la misma: "Serrano 32" (`tools/art/palette.json`). Se puede mezclar: por ejemplo, la resolución de A con el contorno de B, o al revés.

## Decisión de modelos: low poly (salvo los edificios)

![Cúbico, low poly y mezcla](estilos-low-poly.png)

Con la casilla de 96 px y el contorno negro ya elegidos, el autor comparó tres formas de hacer los modelos: todo de cajas (como en Minecraft), todo low poly (como en Age of Mythology) o una mezcla. Eligió **low poly para todo menos los edificios que ya estaban hechos de cajas** (centro urbano, casa, almacén, granero y granja), porque están muy detallados.
