# Age of Serrano

RTS isométrico clásico para iPad (táctil) y navegador, con editor de niveles integrado. Proyecto personal hecho con cariño para mi familia.

Jugar: https://age-of-serrano.web.app (en iPad: Safari → Compartir → Añadir a pantalla de inicio).

Cómo se juega: [docs/MANUAL.md](docs/MANUAL.md). Cómo pensar y montar la campaña: [docs/GUIA_CAMPANA.md](docs/GUIA_CAMPANA.md). Los mapas de la campaña que hay que hacer, con quién hace cada uno: [docs/MAPAS.md](docs/MAPAS.md). El panel de administrador (niveles, campañas, cinemáticas, audio y copia de seguridad): [docs/PANEL_ADMIN.md](docs/PANEL_ADMIN.md).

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

### Inicio de sesión (una vez, en la consola de Firebase)

El juego tiene "Iniciar sesión con Google" en la portada, y el editor de niveles es solo para la cuenta del autor. Para que funcione en https://age-of-serrano.web.app hay que hacer dos cosas en https://console.firebase.google.com (proyecto `age-of-serrano`):

1. **Configuración del proyecto → General → Tus apps → Añadir app → Web** (`</>`). Ponle un nombre (por ejemplo "Age of Serrano") y **no** marques Hosting: ya está. No hace falta copiar nada: Firebase Hosting sirve la configuración en `/__/firebase/init.json` y el juego la lee de ahí.
2. **Authentication → Comenzar → Método de inicio de sesión → Google → Habilitar**, elige el correo de asistencia y guarda. En **Configuración → Dominios autorizados** tienen que estar `age-of-serrano.web.app` y `age-of-serrano.firebaseapp.com` (vienen puestos).

### La aldea en la nube (una vez, en la consola de Firebase)

La aldea de cada cuenta se guarda en Firestore (gratis en el plan Spark dentro de sus límites). Hasta que se haga esto, la aldea se guarda solo en el aparato y el juego funciona igual:

1. **Firestore Database → Crear base de datos**: edición **Standard**, id `(default)`, ubicación `eur3 (Europa)` o la más cercana, y **modo de producción**.
2. **Firestore Database → Reglas**: pega el contenido de `firestore.rules` y **Publicar**. Dejan a cada cuenta leer y escribir solo su aldea (`aldeas/{uid}`) y, para el equipo (`docs/TEAM_DESIGN.md`), al autor gestionarlo todo y a cada colaborador ver y enviar solo lo suyo; lo que el autor publica en el juego desde el panel (`docs/PUBLICAR.md`), que lo lea cualquiera y lo escriba solo él. Con la CLI de Firebase también vale: `firebase deploy --only firestore:rules`. Antes de publicarlas, `npm run test:reglas` las comprueba contra el emulador (hace falta Java).

El despliegue de GitHub Actions solo publica Hosting: si cambian las reglas, hay que volver a publicarlas así. Si faltan, lo dicen el panel **Equipo** y **Publicar en el juego**, con un botón para copiarlas.

La cuenta del autor va en `src/auth/owner.ts` como huella (SHA-256 del correo), no el correo. Para cambiarla: `node -e "console.log(require('crypto').createHash('sha256').update('correo@ejemplo.com').digest('hex'))"`.

Cada fusión a `main` despliega en Firebase Hosting (proyecto `age-of-serrano`, plan Spark) con GitHub Actions (`.github/workflows/deploy.yml`), salvo si solo cambia documentación (`docs/` y archivos `.md`). Construye y publica sin repetir lint, tipos ni tests, que ya pasaron en la PR (`ci.yml`; los e2e, en `e2e.yml`, solo si la PR toca el juego). Necesita el secreto de repositorio `FIREBASE_SERVICE_ACCOUNT`.

La versión de la CLI de Firebase está fijada en la 15.34.0: desde la 15.34.1 pide además el permiso `serviceusage.services.get`. Para volver a la última, en Google Cloud (proyecto `age-of-serrano`) → IAM, dar a la cuenta de servicio del secreto (si se creó con `firebase init hosting:github`, se llama `github-action-…`) el rol **Consumidor de Service Usage** (`roles/serviceusage.serviceUsageConsumer`) y quitar `firebaseToolsVersion` de `.github/workflows/deploy.yml`.
