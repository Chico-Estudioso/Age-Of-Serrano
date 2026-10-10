# Changelog

Formato: Keep a Changelog. Versionado semántico.

## [Sin publicar]
- Estructura inicial de documentación y prompts del proyecto en `docs/prompts/`.
- Hook de inicio de sesión que fija la identidad de git del autor en sesiones en la nube.
- Decisiones iniciales: un jugador, relieve y agua navegable con barcos.
- ROADMAP ampliado: táctil desde el principio, formato de mapa y estado serializable en la Fase 1, formaciones, HUD, minimapa, edades, guardado, sonido, escaramuza, frenos de coste y login opcional.
- Fase 0: proyecto Vite + TypeScript estricto + PixiJS v8 con ESLint, Prettier, Vitest y Playwright (Chromium escritorio y WebKit iPad).
- Regla automática que aísla `src/sim` de render, entrada, interfaz, PixiJS, el DOM, `Math.random` y `Date`, con su test.
- PWA instalable con pantalla "Toca para empezar", desbloqueo de audio y aviso de versión nueva.
- CI en cada PR y despliegue automático a Firebase Hosting en cada fusión a `main`, con presupuesto de tamaño del build.
- Pantalla inicial provisional: título, rombo isométrico y versión del build.
- El despliegue comprueba que la URL pública sirve el juego del commit recién fusionado.
