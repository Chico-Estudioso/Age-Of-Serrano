import { describe, expect, it } from 'vitest';
import { TEAMS, TeamSchema } from './teams';

describe('equipos', () => {
  it('carga al menos 8 colores de equipo con ids únicos', () => {
    expect(TEAMS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(TEAMS.map((t) => t.id)).size).toBe(TEAMS.length);
  });

  it('rechaza colores mal formados', () => {
    expect(() => TeamSchema.parse({ id: 'x', name: 'X', color: 'azul' })).toThrow();
  });
});
