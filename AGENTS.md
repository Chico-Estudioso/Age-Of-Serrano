# AGENTS.md

Instrucciones para cualquier agente de programación (Claude Code, Codex u otros). La fuente principal de reglas es CLAUDE.md; lee ese archivo entero y sigue exactamente lo que dice, en especial:

1. Arquitectura: `src/sim` determinista y sin dependencias de render/DOM.
2. Contenido por datos (JSON + zod), nunca hardcodeado.
3. Una PR pequeña por tarea; actualiza ROADMAP.md y CHANGELOG.md.
4. Commits y PRs a nombre del propietario del repo: sin Co-Authored-By ni menciones a agentes o IA.
5. Textos de cara al usuario en español.
6. Si falta información, pregunta al propietario antes de suponer.

Comandos: `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`.
