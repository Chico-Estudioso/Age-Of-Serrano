# Estrategia de pruebas

No hay iPad disponible por ahora. Capas:
1. Simulación: Vitest, determinista con semilla.
2. Carga sin pantalla: 300 unidades, presupuesto de ms por tick (a fijar en Fase 1).
3. Entrada táctil: Playwright con WebKit y perfil de iPad, eventos táctiles sintéticos.
4. Capturas de pantalla de escenas clave.
5. Presupuestos conservadores de memoria, texturas y número de unidades.
6. Lo no verificable se anota en ROADMAP.md, "Pendiente de validar en iPad real", y se pasa en docs/IPAD_CHECKLIST.md cuando haya dispositivo.
La emulación de WebKit no sustituye a un iPad real.
