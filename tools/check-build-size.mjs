// Freno de coste: falla si el build supera el presupuesto de tamaño.
// Firebase Hosting en el plan Spark tiene transferencia diaria limitada.
// Uso: npm run build && npm run check:size   (BUILD_BUDGET_MB para cambiar el límite)
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const BUDGET_MB = Number(process.env.BUILD_BUDGET_MB ?? 30);

if (!existsSync(DIST)) {
  console.error('No existe dist/. Ejecuta antes "npm run build".');
  process.exit(1);
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield { path: relative(DIST, path), bytes: statSync(path).size };
  }
}

const files = [...walk(DIST)].sort((a, b) => b.bytes - a.bytes);
const totalMb = files.reduce((sum, f) => sum + f.bytes, 0) / 1024 / 1024;

console.log(`Tamaño del build: ${totalMb.toFixed(2)} MB (presupuesto ${BUDGET_MB} MB)`);
for (const f of files.slice(0, 5)) {
  console.log(`  ${(f.bytes / 1024).toFixed(1).padStart(9)} KB  ${f.path}`);
}

if (totalMb > BUDGET_MB) {
  console.error(`El build supera el presupuesto de ${BUDGET_MB} MB.`);
  process.exit(1);
}
