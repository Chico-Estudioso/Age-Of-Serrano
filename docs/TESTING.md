# Estrategia de pruebas

No hay iPad disponible por ahora. Capas:
1. Simulación: Vitest, determinista con semilla.
2. Carga sin pantalla: 300 unidades, presupuesto de ms por tick (a fijar en Fase 1).
3. Entrada táctil: Playwright con WebKit y perfil de iPad, eventos táctiles sintéticos.
4. Capturas de pantalla de escenas clave.
5. Presupuestos conservadores de memoria, texturas y número de unidades.
6. Lo no verificable se anota en ROADMAP.md, "Pendiente de validar en iPad real", y se pasa en docs/IPAD_CHECKLIST.md cuando haya dispositivo.
La emulación de WebKit no sustituye a un iPad real.

## Cómo se ejecutan

- Unitarios: `npm test`. Viven junto al código (`src/**/*.test.ts`) o en `tests/`.
- Determinismo: `src/sim/world.test.ts` ejecuta 2000 ticks con órdenes aleatorias (sacadas del RNG con semilla) y compara la huella del estado; `src/sim/snapshot.test.ts` guarda a mitad de partida, recarga desde JSON y comprueba que el final es idéntico al de la partida sin cortes.
- Arquitectura: `tests/architecture.test.ts` comprueba que la regla de ESLint impide a `src/sim` importar render, input, ui, editor, audio o PixiJS, y usar `Math.random`, `Date` o APIs del navegador. Además, `src/sim/tsconfig.json` compila la simulación sin los tipos del DOM.
- Arte: `tests/art-atlas.test.ts` comprueba que cada atlas de `public/art/` tiene todas las animaciones, direcciones y fotogramas de `tools/art/config.json`, con su capa de equipo y su ancla.
- E2E: `npm run test:e2e`, contra el build de producción (`vite preview`). Proyectos:
  - `chromium-escritorio`: Chrome de escritorio con ratón.
  - `webkit-ipad`: WebKit con perfil de iPad 10.ª gen en horizontal (1180 x 820, táctil). Playwright no trae ese perfil; se deriva del iPad (gen 7).
- Gestos: `src/input/gestures.test.ts` cubre todos los gestos de ratón y táctiles con tiempos simulados. `e2e/camara.spec.ts` lanza Pointer Events táctiles sintéticos (dos dedos, pellizco y un dedo) y comprueba la cámara a través del atributo `data-camera` del lienzo.
- En las sesiones en la nube solo está instalado Chromium: ahí se lanza `npx playwright test --project=chromium-escritorio`, y WebKit se ejecuta en CI.

## Presupuestos

| Qué | Límite | Dónde se comprueba |
|---|---|---|
| Tamaño total del build (`dist/`) | 30 MB | `npm run check:size`, en CI y antes de cada despliegue |
| Coste por tick con 300 unidades | A fijar en la Fase 1 | Test de estrés |
