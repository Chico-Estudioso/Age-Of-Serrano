# Controles

Plataformas: iPad (táctil) y ordenador (ratón y teclado). Los móviles no se soportan por ahora: la pantalla es demasiado pequeña para un RTS.

Ratón y dedo pasan por la misma capa de entrada (`src/input`) y producen las mismas acciones: seleccionar, añadir a la selección, ordenar, mover la cámara y hacer zoom.

## Táctil (iPad)

| Gesto | Acción |
|---|---|
| Tocar una unidad o edificio propio | Seleccionarlo (sustituye la selección) |
| Tocar el suelo, un recurso o un enemigo con algo seleccionado | Orden inteligente: mover, recolectar o atacar según lo que haya debajo |
| Doble toque en una unidad | Seleccionar todas las de ese tipo que se ven en pantalla |
| Mantener pulsada una unidad | Añadirla a la selección o quitarla |
| **Arrastrar con un dedo por el suelo** | **Caja de selección** |
| Arrastrar con dos dedos | Mover la cámara |
| Pellizcar | Zoom |
| Tocar el minimapa | Llevar la cámara a ese punto |
| Mantener pulsado el minimapa con algo seleccionado | Ordenar ir a ese punto |

Botones grandes (al menos 44 puntos) siempre a mano:

- Grupos 1 a 4: mantener pulsado guarda la selección en el grupo, tocar lo selecciona y un doble toque centra la cámara en él.
- Todo el ejército, aldeanos ociosos, atacar-mover (tocar el botón y después el destino), parar.
- Panel de órdenes de la selección (construir, entrenar, habilidades…).

Opción en ajustes: "un dedo mueve la cámara". En ese esquema, la caja de selección se dibuja manteniendo pulsado medio segundo en el suelo y arrastrando después.

## Ratón y teclado (ordenador)

| Entrada | Acción |
|---|---|
| Clic izquierdo | Seleccionar |
| Arrastrar con el botón izquierdo | Caja de selección |
| Mayúsculas + clic o caja | Añadir a la selección o quitar |
| Doble clic | Todas las del mismo tipo en pantalla |
| Clic derecho | Orden inteligente (mover, recolectar, atacar) |
| A y después clic | Atacar-mover |
| S | Parar |
| Ctrl + 1…9 / 1…9 | Guardar grupo / seleccionar grupo (doble pulsación: centrar cámara) |
| Rueda | Zoom |
| Flechas, botón central arrastrando o ratón en el borde | Mover la cámara |
| Espacio | Centrar la cámara en la selección |

El editor de niveles es solo para ordenador y tiene sus propios atajos (Fase 5).
