# Prompt 04: Fase 1, núcleo de simulación, isométrica, niebla y test de estrés

---
Ejecuta la Fase 1 del ROADMAP.md en ramas pequeñas (una PR por tarea). Lee antes CLAUDE.md y docs/GAME_DESIGN.md y docs/TESTING.md.

Requisitos de arquitectura (no negociables):
- Simulación determinista con paso de tiempo fijo (p. ej. 20 ticks/s), RNG con semilla, sin Date.now ni Math.random dentro de `src/sim`. Render interpolado.
- Mapa en rejilla; proyección isométrica 2:1 (rombos), con funciones puras de conversión pantalla<->casilla y tests.
- Ordenación por profundidad correcta para unidades y edificios.
- Cámara con desplazamiento y zoom (ratón y táctil: arrastrar con un dedo/dos dedos, pellizcar).
- Niebla de guerra desde el principio: capa de visibilidad por jugador con tres estados (oculto, explorado, visible), calculada en la simulación, con render de la niebla. Configurable por mapa (activada/desactivada).
- Capa de entrada abstracta: ratón y táctil producen las mismas acciones (seleccionar, añadir a selección, ordenar mover/atacar, mover cámara).

Entregables:
1. Mapa, cámara, proyección y niebla con tests unitarios.
2. Unidades de prueba moviéndose en línea recta (sin pathfinding aún).
3. TEST DE ESTRÉS: 300 unidades; test sin pantalla que mide el coste por tick; y un modo debug en pantalla con FPS y ms/tick. Define un presupuesto (p. ej. tick < 5 ms en tu máquina con CPU limitada) y documéntalo en docs/TESTING.md.
4. Documenta qué queda "Pendiente de validar en iPad real".

Si el test de estrés falla el presupuesto, para y propónme alternativas antes de seguir construyendo.
---
