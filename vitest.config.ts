import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    // Las pruebas de misiones simulan minutos de partida en mapas grandes: tardan
    // hasta 4 s solas y, con los 4 núcleos de CI ocupados a la vez, pasaban de los
    // 5 s de serie. Una prueba que se cuelga sigue fallando, a los 30 s.
    testTimeout: 30_000,
  },
});
