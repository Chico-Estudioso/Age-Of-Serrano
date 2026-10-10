# Pipeline de arte

1. Modelos 3D low-poly con licencia permitida (CC0: Kenney, Quaternius, etc.) o propios en Blender. Héroes y villanos: modelos propios a partir de un kit modular.
2. Animaciones: del propio pack o de Mixamo (humanoides). Los originales de Mixamo no se redistribuyen: van a `art-source/` (ignorado por git).
3. Render con Blender headless: cámara ortográfica isométrica fija, 8 direcciones (5 y espejo), por animación y fotograma.
4. Postproceso: baja resolución, paleta fija (`tools/art/palette.json`), contorno de 1 px, máscara de color de equipo, atlas + JSON para PixiJS.
5. Terreno, árboles, props e interfaz: paquetes 2D con licencia clara, recoloreados a la paleta.
6. Retratos: pixel art a partir de fotos o dibujos del autor mediante script; IA generativa solo para iconos o fondos, revisados a mano.
7. Todo asset externo se registra en CREDITS.md.
