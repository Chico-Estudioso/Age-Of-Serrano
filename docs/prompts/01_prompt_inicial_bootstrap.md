# Prompt 01: Arranque del proyecto y revisión de documentos

Pega esto en Claude Code, en la raíz del repo ya con `repo_files/` copiado:

---
Hola. Vamos a construir un RTS isométrico clásico (inspirado en Age of Empires / Age of Mythology) pensado para jugarse con controles TÁCTILES en un iPad (10ª gen) como PWA, y también en navegador de escritorio con ratón. Incluye un editor de niveles dentro del propio juego (solo para escritorio), con triggers, diálogos con voces y cinemáticas con línea de tiempo. Todo el texto del juego en español.

Antes de escribir código:
1. Lee CLAUDE.md, AGENTS.md, ROADMAP.md y todo docs/. Son la fuente de verdad.
2. Comprueba `git config user.name` y `git config user.email` y dime qué identidad vas a usar. No hagas commits todavía.
3. Verifica que `.claude/settings.json` desactiva la atribución a Claude en commits y PRs. Haz un commit de prueba vacío en una rama `chore/verificar-autoria`, enséñame `git log -1 --format=full` y confirma que no aparece Claude ni Co-Authored-By. Si aparece, corrígelo. Después borra esa rama.
4. Dime qué dudas, contradicciones o riesgos ves en los documentos. NO inventes requisitos: pregúntame.
5. Propón mejoras al ROADMAP.md si ves un orden mejor, explicando por qué, y espera mi aprobación antes de cambiar nada.

Reglas permanentes: pequeñas PRs por tarea, Conventional Commits en español o inglés (elige uno y fíjalo en CLAUDE.md), y actualizar ROADMAP.md y CHANGELOG.md en cada PR.
---
