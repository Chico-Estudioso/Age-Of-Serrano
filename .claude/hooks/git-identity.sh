#!/usr/bin/env bash
# Las sesiones en la nube arrancan con una identidad de git y una clave de firma
# que no son del autor. Fija la identidad del autor solo en este repo y
# desactiva esa firma. En un PC propio no hace nada: manda la config global.
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
git config user.name "Mauro Serrano Hevia"
git config user.email "144903323+Chico-Estudioso@users.noreply.github.com"
git config commit.gpgsign false
