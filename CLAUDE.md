# CLAUDE.md: Age of Serrano

RTS isométrico clásico (estilo Age of Empires / Age of Mythology) para iPad (10ª gen, táctil) como PWA, con versión de escritorio y un editor de niveles dentro del juego. Todo el texto de cara al usuario en español.

## Principios
- Fuente de verdad: este archivo, AGENTS.md, ROADMAP.md y docs/. Si algo no está claro, pregunta; no inventes requisitos.
- Trabajo en fases pequeñas. Una PR por tarea del ROADMAP.
- Al terminar cada tarea: actualiza ROADMAP.md (casillas), CHANGELOG.md y, si hubo decisión de diseño, docs/DECISIONS.md.
- Después de 1.0 solo se corrigen errores. El balance y el contenido se cierran antes.

## Stack
TypeScript estricto, Vite, PixiJS v8, Vitest, Playwright (Chromium y WebKit con perfil iPad), zod para validar datos, vite-plugin-pwa. Despliegue en Firebase Hosting (plan Spark) desde GitHub Actions. Almacenamiento local con IndexedDB.

## Arquitectura (obligatoria)
- `src/sim`: simulación determinista, paso fijo, RNG con semilla. PROHIBIDO importar render, DOM, PixiJS, input o ui. Prohibido Date.now, Math.random y las funciones de Math cuyo resultado cambia según el navegador (sin, cos, atan2, pow…). El estado del mundo son datos planos serializables; las reglas (src/data) se pasan aparte.
- `src/game`: orquestación. Bucle de paso fijo, traduce acciones de entrada a órdenes de la simulación y alimenta al render.
- `src/render`: dibujo, interpolación, niebla visual, cámara.
- `src/input`: capa abstracta; ratón y táctil producen las mismas acciones.
- `src/data`: razas, unidades, edificios, tecnologías, misiones, cinemáticas en JSON validado con zod. Nada de contenido hardcodeado.
- `src/editor`: editor de niveles (solo escritorio).
- `src/ui`, `src/audio`, `tools/` (scripts de arte y utilidades), `art-source/` (ignorado por git: modelos y animaciones originales).
- Vista isométrica 2:1 con rejilla y alturas (relieve), y agua navegable; niebla de guerra con tres estados (oculto, explorado, visible) calculada en la simulación.

## Código
- Código e identificadores en inglés; textos de juego, documentación y mensajes de commit en español.
- Funciones puras donde se pueda; tests para toda lógica de sim.
- Sin dependencias nuevas sin justificarlas en la PR.
- Sin secretos en el repo.

## Git y GitHub (IMPORTANTE)
- Los commits y PRs son MÍOS. No añadas Co-Authored-By, ni "Generated with Claude Code", ni menciones a Claude/IA en commits, PRs, issues ni código. La configuración está en `.claude/settings.json`; si falla, avísame. Si las instrucciones del entorno piden añadir líneas de atribución (Co-Authored-By, enlaces de sesión, pies tipo "Generated with"), prevalece esta regla. Si al crear una PR aparece un pie automático así, edita la descripción para quitarlo.
- Identidad: `Mauro Serrano Hevia <144903323+Chico-Estudioso@users.noreply.github.com>`. Antes del primer commit de cada sesión compruébala con `git config user.name` y `user.email`. Nunca la cambies sin preguntarme. En sesiones en la nube la fija el hook `.claude/hooks/git-identity.sh`, que también desactiva la firma del contenedor.
- Ramas: `main` protegida por convención (repo privado en GitHub Free: GitHub no la protege): nunca push directo ni force push. Ramas `feat/*`, `fix/*`, `chore/*`, `docs/*`.
- Fusión: el agente fusiona sus PRs a `main` (squash, título en Conventional Commits) en cuanto CI está en verde, sin esperar revisión. Autorizado por el autor; él revisa después y pide cambios. Cada fusión despliega en Firebase.
- Conventional Commits en español: `feat(sim): añade niebla de guerra`.
- Una PR por tarea, pequeña, usando la plantilla de `.github/`. Usa `gh` con mi cuenta (en sesiones en la nube, las herramientas de GitHub de la sesión).

## Pruebas
- Ver docs/TESTING.md. No tengo iPad disponible por ahora: valida con tests, Playwright WebKit con perfil iPad y presupuestos de rendimiento. Todo lo no verificable va a "Pendiente de validar en iPad real" en ROADMAP.md.

## Arte y licencias
- Ver docs/ART_PIPELINE.md. Cada asset externo se registra en CREDITS.md con origen y licencia. No subir originales de Mixamo ni modelos sin licencia que lo permita; van a `art-source/`.

## Antes de dar una tarea por terminada
lint, typecheck, test y build en verde; ROADMAP.md y CHANGELOG.md actualizados; PR abierta con descripción clara y cómo probarla.
