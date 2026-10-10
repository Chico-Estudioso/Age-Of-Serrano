# Kit de arranque: RTS isométrico para iPad + editor de niveles

Orden de uso (hazlo tal cual):

1. Crea un repositorio vacío en GitHub (privado al principio) y clónalo en tu PC.
2. Copia el contenido de `repo_files/` en la raíz del repo (incluida la carpeta oculta `.claude/` y `.github/`).
3. Antes del primer commit, comprueba tu identidad: `git config user.name` y `git config user.email` (usa el email noreply de GitHub si quieres privacidad).
4. Abre Claude Code en la raíz del repo y pega los prompts de `prompts/` EN ORDEN, uno por sesión de trabajo. No pases al siguiente hasta que el anterior esté mergeado y marcado en ROADMAP.md.
5. Tras el primer commit, ejecuta `git log -1 --format=full` y comprueba que NO aparece nada de Claude/Co-Authored-By. Si aparece, para y revisa `.claude/settings.json`.

Notas:
- Sustituye `NOMBRE_DEL_JUEGO` cuando decidas el nombre (está en CLAUDE.md, AGENTS.md y README).
- Los datos de la familia (nombres, mascotas, caras) los concretas tú en `docs/FAMILY_EASTER_EGGS.md` cuando quieras; el prompt 08 lo usa.
- Herramientas que necesitarás instalar: Node.js LTS, Git, GitHub CLI (`gh`), Firebase CLI, Blender (gratis), y un editor de imágenes si quieres (Aseprite o LibreSprite / GIMP). Claude Code te guiará en cada una cuando toque.
- Estimaciones de tiempo: no las hay a propósito. Se avanza por fases con puertas de calidad.
