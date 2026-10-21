import { defineConfig } from 'vitest/config';

// Simulaciones de equilibrio (`npm run balance`): partidas IA contra IA largas, fuera de `npm test`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tools/balance/**/*.sim.ts'],
  },
});
