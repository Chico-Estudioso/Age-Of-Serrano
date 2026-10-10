# Prompt 07: Fase 5, formato de datos y editor de niveles (escritorio)

---
Ejecuta la Fase 5. Es la fase más importante para mí.

1. Formato de misión versionado en JSON con esquema (zod) y migraciones: terreno, alturas si procede, recursos, jugadores, facciones, unidades y edificios iniciales, regiones, configuración de niebla, objetivos y metadatos. El juego carga misiones desde este formato; las misiones de ejemplo son archivos, no código.
2. Editor dentro del juego, solo escritorio (ratón y teclado): pintar terreno, colocar/borrar/mover objetos, regiones, propiedades de jugadores, objetivos, deshacer/rehacer, guardar/cargar, exportar/importar JSON (y paquete con audios), y botón "Probar misión" que lanza la misión desde el editor.
3. Tests del formato (round-trip, migraciones, validación) y e2e con Playwright de un flujo de crear-guardar-cargar.
4. Interfaz en español, usable, con atajos y ayuda. Nada de la lógica del editor puede meterse en `src/sim`.
Hazlo por tareas pequeñas. Al acabar de cada una, enséñame cómo probarla yo.
---
