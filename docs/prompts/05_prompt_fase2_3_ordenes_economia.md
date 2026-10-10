# Prompt 05: Fases 2 y 3, órdenes, pathfinding, economía y edificios

---
Ejecuta las Fases 2 y 3 del ROADMAP.md, una PR por tarea.

Fase 2: selección (clic, caja, toque, arrastre-caja táctil con modo claro), grupos, órdenes de mover/atacar-mover/parar, pathfinding eficiente para muchas unidades (A* con rejilla y caché, o flow fields para grupos grandes; justifica la elección), evitación básica entre unidades, formaciones simples. Tests deterministas.

Fase 3: recursos oro, madera y comida (la comida al estilo Age of Mythology: granjas, caza, pesca y ganado; confírmame el detalle antes de implementar), población máxima, recolectores, almacenes, construcción de edificios con colocación válida, producción de unidades con cola, y un árbol tecnológico sencillo guiado por datos. TODO el contenido (costes, estadísticas, requisitos) en JSON validado con zod en `src/data`, nunca hardcodeado.

Dejo para más adelante: el recurso "respeto" y la aldea (no los diseñes todavía, pero no cierres puertas: el estado de campaña persistente debe poder crecer).
Actualiza ROADMAP.md, CHANGELOG.md y docs/DECISIONS.md.
---
