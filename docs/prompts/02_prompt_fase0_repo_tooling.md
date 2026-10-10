# Prompt 02: Fase 0, repositorio, herramientas y despliegue

---
Ejecuta la Fase 0 del ROADMAP.md en una rama `feat/fase-0-tooling` y abre una PR (con `gh`) a mi nombre.

Objetivo: dejar un proyecto vacío pero profesional que compile, pase tests y se despliegue.

Tareas:
1. Vite + TypeScript en modo estricto. PixiJS v8 como render. Estructura de carpetas definida en CLAUDE.md (`src/sim`, `src/render`, `src/input`, `src/data`, `src/editor`, `src/ui`, `src/audio`, `tools/`, `art-source/` ignorado por git).
2. ESLint + Prettier, Vitest, Playwright con proyectos: Chromium escritorio y WebKit con perfil de iPad. Scripts npm: dev, build, lint, test, test:e2e, typecheck.
3. Regla de arquitectura automatizada: `src/sim` NO puede importar nada de `src/render`, `src/input`, `src/ui` ni de PixiJS ni del DOM. Hazlo con una regla de ESLint o un test que lo compruebe.
4. PWA con vite-plugin-pwa: manifest, iconos provisionales, service worker, pantalla "Toca para empezar" (necesaria por el bloqueo de audio de Safari).
5. GitHub Actions: en cada PR ejecutar lint, typecheck, test y build. En merge a main, desplegar a Firebase Hosting (plan Spark, sin Blaze). Explícame paso a paso qué debo configurar yo (proyecto Firebase, secretos).
6. Plantillas de PR e issues ya incluidas: úsalas.
7. Pantalla inicial que muestre "Age of Serrano" y un canvas de PixiJS con un rombo isométrico, solo para verificar la cadena completa en la URL desplegada.

Criterios de aceptación: CI en verde, URL de Firebase funcionando, instalable como PWA, ROADMAP.md y CHANGELOG.md actualizados, y commits sin rastro de Claude.
Pregúntame antes de instalar o ejecutar nada que cambie mi sistema o mis cuentas.
---
