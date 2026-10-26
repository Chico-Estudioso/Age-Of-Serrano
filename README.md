# Age of Serrano

RTS isométrico clásico para iPad (táctil) y navegador, con editor de niveles integrado. Proyecto personal hecho con cariño para mi familia.

Jugar: https://age-of-serrano.web.app (en iPad: Safari → Compartir → Añadir a pantalla de inicio).

Documentación: CLAUDE.md, ROADMAP.md y la carpeta docs/.

## Desarrollo

Necesitas Node.js 22 (ver `.nvmrc`).

```bash
npm ci              # instala dependencias
npm run dev         # servidor de desarrollo
npm run lint        # ESLint + Prettier
npm run typecheck   # TypeScript (app, configuración y simulación aislada)
npm test            # tests unitarios (Vitest)
npm run build       # build de producción en dist/
npm run check:size  # presupuesto de tamaño del build
npm run test:e2e    # tests e2e (Playwright: Chromium escritorio y WebKit iPad)
```

La primera vez en tu PC, instala los navegadores de Playwright con `npx playwright install chromium webkit`.

## Despliegue

Cada fusión a `main` despliega en Firebase Hosting (proyecto `age-of-serrano`, plan Spark) con GitHub Actions (`.github/workflows/deploy.yml`). Necesita el secreto de repositorio `FIREBASE_SERVICE_ACCOUNT`.

La versión de la CLI de Firebase está fijada en la 15.34.0: desde la 15.34.1 pide además el permiso `serviceusage.services.get`. Para volver a la última, en Google Cloud (proyecto `age-of-serrano`) → IAM, dar a la cuenta de servicio del secreto (si se creó con `firebase init hosting:github`, se llama `github-action-…`) el rol **Consumidor de Service Usage** (`roles/serviceusage.serviceUsageConsumer`) y quitar `firebaseToolsVersion` de `.github/workflows/deploy.yml`.
