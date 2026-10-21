# Editor de niveles

El editor está dentro del juego y es solo para ordenador, con ratón y teclado. Se abre con el botón **"Editor de niveles"** de la portada (sale si hay ratón) o añadiendo `?editor` a la dirección. Lo que hace es un mapa (o misión) en el mismo formato que lee el juego: [`docs/MAP_FORMAT.md`](MAP_FORMAT.md).

Se está haciendo por partes. Por ahora:

- [x] Mapa nuevo, terreno, agua y alturas.
- [ ] Unidades, edificios y recursos.
- [ ] Regiones, jugadores y objetivos.
- [ ] Deshacer y rehacer, guardar y cargar, exportar e importar.
- [ ] Probar la misión desde el editor.

Hasta que llegue guardar, lo hecho se pierde al salir.

## Pantalla

- **Arriba:** el nombre del mapa (se puede cambiar ahí mismo), su tamaño, **"Mapa nuevo"** y **"Salir"** (vuelve a la portada).
- **A la izquierda:** el pincel (qué pinta) y su tamaño.
- **Abajo:** la casilla y la altura que hay bajo el ratón, y si el mapa tiene algún problema. Se comprueba con las mismas reglas que el juego; al pulsar en el aviso se ve la lista.

## Mapa nuevo

**"Mapa nuevo"** pide:

- el nombre;
- el ancho y el alto (de 32 a 128 casillas);
- el terreno con el que empieza todo;
- la altura (de 0 a 9).

Empieza con dos jugadores, el azul y el rojo, y sin nada encima.

## Pinceles

| Pincel | Tecla | Qué hace |
|---|---|---|
| Hierba, Tierra, Arena, Roca, Agua somera, Agua profunda | 1 a 6 | Pinta las casillas de ese terreno. La roca y el agua profunda no se pueden pisar; por el agua navegan los barcos |
| Subir | S | Sube un nivel las esquinas de las casillas que pisa (hasta 9) |
| Bajar | B | Las baja un nivel (hasta 0) |
| Allanar | A | Las deja a la altura de la esquina donde empezó el trazo: sirve para hacer mesetas y caminos llanos |

El tamaño del pincel va de 1 x 1 a 7 x 7 casillas; se cambia en el panel o con **[** y **]**. El contorno blanco sobre el mapa enseña lo que va a pintar.

## Moverse

| Acción | Cómo |
|---|---|
| Pintar | Clic izquierdo (y arrastrar) |
| Mover la vista | Clic derecho o central y arrastrar, o las flechas |
| Zoom | Rueda del ratón |
