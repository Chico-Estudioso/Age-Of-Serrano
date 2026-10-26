# Diseño del juego (v0)

- Género: RTS clásico con campaña, héroes, cuatro razas, ambientación de fantasía con guiños familiares (nombres, mascotas, retratos en pixel art).
- Razas:
  1. Sergones: humanos.
  2. Lohloboh: hombres lobo.
  3. Querberos: cultistas del infierno.
  4. Sevix: extraterrestres.

  Las dos primeras llegan en la Fase 4 y las dos últimas en la Fase 8. Cada una con su característica especial (y otra desde la Etapa Serrana), cinco tropas (lancero, infantería, a distancia, caballería y barco) y 4 héroes que se entrenan en el centro urbano. Diseño en docs/RACES_DESIGN.md.
- Recursos: oro, madera, comida (granjas, caza, pesca, ganado, estilo Age of Mythology). Población máxima. El recurso "respeto" llegará con la aldea (Fase 9).
- Edades: avance de edad que desbloquea unidades, edificios y tecnologías. Son cuatro, en este orden: Pasado Profundo, Nueva Era, Etapa Serrana y Futuro Arcano.
- Modo: un jugador (campaña y escaramuzas contra la IA). Sin multijugador antes de 1.0.
- Acceso: URL pública. Si hace falta, login obligatorio con cuentas que da el autor.
- Vista: isométrica 2:1, rejilla. Estética retro de baja resolución.
- Terreno: relieve con alturas y agua navegable (muelles, barcos pesqueros, unidades navales).
- Niebla de guerra: oculto, explorado, visible. Configurable por mapa.
- Plataformas: iPad y ordenador. Móviles no por ahora (pantalla demasiado pequeña).
- Controles: táctil (iPad) y ratón, detallados en docs/CONTROLS.md. En táctil, un dedo dibuja la caja de selección y dos dedos mueven la cámara; sin depender de clic derecho ni teclado.
- Editor (escritorio): terreno, objetos, regiones, jugadores, objetivos, triggers, diálogos, cinemáticas con línea de tiempo.
- Voces: grabadas por el autor y su familia, algunas sintetizadas; si falta audio, subtítulo.
- Idioma: solo español.
- Campaña: misiones con cinemáticas al inicio/fin y por hitos. Nodos de aldea entre misiones (Fase 9).
- Aldea (Fase 9, diseño en docs/VILLAGE_DESIGN.md): una sola aldea para todas las campañas, con la sesión iniciada. Produce por jornadas (misiones ganadas); construir y mejorar es al momento; tiendas de guerra por tipo de unidad (nivel 1, mejora general breve; nivel 2, una tecnología nueva para las misiones).
- Respeto: lo produce el mercado de abastecimiento de la aldea, no se gasta y solo sube. Al pasar ciertos umbrales desbloquea **personajes**: unidades especiales, con guiño familiar si se quiere, que pueden sustituir a otra al entrenarlas en el cuartel y en los demás edificios (en la aldea se elige qué versión se entrena). Los umbrales se ponen para que al final del juego esté todo desbloqueado.
- Mejoras de equipo visibles: las tecnologías de armas y escudos (bronce, plata, oro, diamante…) cambian el color del metal de las unidades a las que afectan.
- Tras 1.0: solo corrección de errores.

Pendiente de concretar con el autor: árbol tecnológico y efecto del relieve en combate. Héroes, tropas, mascotas y decoraciones, en docs/RACES_DESIGN.md. Los guiños familiares irán en nombres de algunos héroes y demás, y sobre todo en la historia que el autor creará con el editor (Fase 5).
