import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Comprueba que la regla de ESLint que aísla src/sim funciona de verdad.
const eslint = new ESLint();

async function ruleIds(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => m.ruleId ?? 'parse-error');
}

describe('aislamiento de src/sim', () => {
  const SIM_FILE = 'src/sim/fixture.ts';

  it.each([
    ["import { Application } from 'pixi.js';", 'PixiJS'],
    ["import { Graphics } from 'pixi.js/graphics';", 'subrutas de PixiJS'],
    ["import { camera } from '../render/camera';", 'render'],
    ["import { pointer } from '../input/pointer';", 'input'],
    ["import { hud } from '../ui/hud';", 'ui'],
    ["import { tools } from '../editor/tools';", 'editor'],
    ["import { sfx } from '../audio/sfx';", 'audio'],
  ])('prohíbe %s (%s)', async (code) => {
    expect(await ruleIds(`${code}\nexport { };`, SIM_FILE)).toContain('no-restricted-imports');
  });

  it.each([
    ['export const r = Math.random();', 'no-restricted-properties'],
    ['export const t = Date.now();', 'no-restricted-globals'],
    ['export const d = new Date();', 'no-restricted-globals'],
    ['export const w = document.title;', 'no-restricted-globals'],
    ['export const p = performance.now();', 'no-restricted-globals'],
    ['setTimeout(() => {}, 0);', 'no-restricted-globals'],
  ])('prohíbe "%s"', async (code, rule) => {
    expect(await ruleIds(code, SIM_FILE)).toContain(rule);
  });

  it('permite imports internos de la simulación', async () => {
    expect(await ruleIds("import { a } from './rng';\nexport { a };", SIM_FILE)).toEqual([]);
  });

  it('no restringe al resto del código', async () => {
    const code = "import { Application } from 'pixi.js';\nexport const app = new Application();";
    expect(await ruleIds(code, 'src/render/fixture.ts')).toEqual([]);
  });
});
