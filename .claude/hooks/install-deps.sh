#!/usr/bin/env bash
# Las sesiones en la nube arrancan sin node_modules: los instala para poder
# lanzar lint, tests y build desde el primer momento. En un PC no hace nada.
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
if [ -f package-lock.json ] && [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund >/dev/null 2>&1 || echo "npm ci falló; ejecútalo a mano." >&2
fi
exit 0
