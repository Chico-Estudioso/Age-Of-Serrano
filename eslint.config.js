import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// La simulación es determinista y no sabe nada de pantalla, entrada ni navegador.
const SIM_FORBIDDEN_IMPORTS = {
  patterns: [
    {
      regex: '(^|/)(render|input|ui|editor|audio)(/|$)',
      message: 'src/sim no puede depender de render, input, ui, editor ni audio.',
    },
    {
      regex: '^(pixi\\.js|@pixi/)',
      message: 'src/sim no puede depender de PixiJS.',
    },
  ],
};

const SIM_FORBIDDEN_GLOBALS = [
  'window',
  'document',
  'navigator',
  'location',
  'performance',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'setTimeout',
  'setInterval',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'fetch',
  'Audio',
  'AudioContext',
].map((name) => ({ name, message: 'src/sim no puede usar APIs del navegador.' }));

export default defineConfig(
  {
    ignores: [
      'dist/',
      'dev-dist/',
      'coverage/',
      'playwright-report/',
      'test-results/',
      'art-source/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['src/**/*.ts'],
    ignores: ['src/sim/**'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['*.config.{js,ts}', 'tools/**/*.{js,mjs,ts}', 'e2e/**/*.ts', 'tests/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', SIM_FORBIDDEN_IMPORTS],
      'no-restricted-globals': [
        'error',
        ...SIM_FORBIDDEN_GLOBALS,
        { name: 'Date', message: 'src/sim usa el tick de la simulación, no la hora.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'src/sim usa su RNG con semilla.' },
        { object: 'Date', property: 'now', message: 'src/sim usa el tick de la simulación.' },
        {
          object: 'globalThis',
          message: 'src/sim no puede usar globalThis.',
        },
      ],
    },
  },
  prettier,
);
