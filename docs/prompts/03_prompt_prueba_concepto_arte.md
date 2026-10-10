# Prompt 03: Fase 0.5, prueba de concepto de arte (pipeline 3D a sprites)

---
Ejecuta la Fase 0.5 del ROADMAP.md en una rama `feat/prueba-concepto-arte`. Lee antes docs/ART_PIPELINE.md.

Objetivo: demostrar que puedo obtener un aspecto isométrico retro y coherente sin dibujar a mano.

Tareas:
1. Instala/verifica Blender (guíame si hace falta) y crea `tools/art/` con scripts de Python para Blender en modo headless (`blender -b -P ...`).
2. Script `render_unit.py`: toma un modelo 3D con animación, cámara ortográfica isométrica fija, renderiza 8 direcciones (guarda 5 y refleja 3 si se puede) por animación y fotograma, y exporta PNG.
3. Script de postproceso (Python + Pillow o similar): reduce a baja resolución (parametrizable, p. ej. 48 px), cuantiza a una paleta fija (`tools/art/palette.json`), añade contorno oscuro de 1 px, genera color de equipo por máscara, y empaqueta en spritesheet + JSON de atlas compatible con PixiJS.
4. Usa SOLO modelos y animaciones con licencia compatible (CC0 preferiblemente: Kenney, Quaternius) y registra cada uno en CREDITS.md con enlace y licencia. No subas al repo archivos originales de Mixamo ni modelos de terceros sin licencia que lo permita: van en `art-source/` (ignorado).
5. Una unidad (caminar, reposo) y un edificio, mostrados en el motor sobre un suelo isométrico con 3 variantes de color de equipo.
6. Test automático que verifique que el atlas generado tiene todas las direcciones/fotogramas esperados.
7. Muéstrame capturas del resultado en `docs/art-poc/` y propón 2 ajustes de estilo (resolución, paleta, contorno) para que elija.

Si algún paso necesita que yo haga algo manual (descargar un modelo, abrir Blender), dímelo claramente y espera.
---
