import { describe, expect, it } from 'vitest';
import { CATALOG, type UnitType } from '../data/catalog';
import { damageAgainst } from '../sim/combat';
import { countersOf, troopClasses } from './counters';

/** Las tropas de cada papel, en el orden de las razas: Sergones, Lohloboh, Querberos y Sevix. */
const ROLES = {
  soldado: ['soldado', 'can', 'acolito-despertado', 'sixseven'],
  lancero: ['lancero', 'colmillo-alto', 'sangriento', 'punta-asteroidal'],
  distancia: ['pistolero', 'colmillar', 'blodpum', 'orbital'],
  caballeria: ['jinete', 'jinete-de-caos', 'portaplagas', 'ocno'],
} as const;

/** Segundos que tarda `a` en matar a `b` golpeando sin parar, cuerpo a cuerpo. */
function timeToKill(a: UnitType, b: UnitType): number {
  const hit = damageAgainst(a.attack!, b.armor, b.classes);
  return Math.ceil(b.hp! / hit) * a.attack!.reload;
}

/** Cuánto antes gana `a` a `b` en un duelo: más de 1, gana `a`. */
function edge(a: string, b: string): number {
  const ua = CATALOG.units[a]!;
  const ub = CATALOG.units[b]!;
  return timeToKill(ub, ua) / timeToKill(ua, ub);
}

describe('tabla de contadores', () => {
  it('cada papel es fuerte y débil contra lo mismo en las cuatro razas', () => {
    for (const kinds of Object.values(ROLES)) {
      const first = countersOf(CATALOG, kinds[0]);
      for (const kind of kinds) expect(countersOf(CATALOG, kind)).toEqual(first);
    }
  });

  it('el triángulo: lancero > caballería > a distancia > infantería, y soldado > lancero', () => {
    expect(countersOf(CATALOG, 'lancero')).toEqual({
      strong: ['caballeria'],
      weak: ['infanteria', 'arqueria'],
    });
    expect(countersOf(CATALOG, 'jinete')).toEqual({
      strong: ['arqueria', 'asedio'],
      weak: ['lanceros'],
    });
    expect(countersOf(CATALOG, 'pistolero')).toEqual({
      strong: ['infanteria'],
      weak: ['caballeria'],
    });
    expect(countersOf(CATALOG, 'soldado')).toEqual({
      strong: ['edificio', 'lanceros'],
      weak: ['arqueria'],
    });
  });

  it('lo que dice la tabla se cumple: en un duelo, el fuerte gana con margen', () => {
    for (let race = 0; race < 4; race++) {
      const role = (r: keyof typeof ROLES) => ROLES[r][race]!;
      expect(edge(role('lancero'), role('caballeria'))).toBeGreaterThanOrEqual(1.5);
      expect(edge(role('caballeria'), role('distancia'))).toBeGreaterThanOrEqual(1.5);
      expect(edge(role('distancia'), role('soldado'))).toBeGreaterThanOrEqual(1.2);
      expect(edge(role('distancia'), role('lancero'))).toBeGreaterThanOrEqual(1.5);
      expect(edge(role('soldado'), role('lancero'))).toBeGreaterThanOrEqual(1.5);
    }
  });

  it('las clases de la tabla son las de las tropas que se entrenan', () => {
    expect(troopClasses(CATALOG)).toEqual(
      expect.arrayContaining(['infanteria', 'lanceros', 'arqueria', 'caballeria', 'barco']),
    );
    expect(troopClasses(CATALOG)).not.toContain('aldeano');
  });

  it('un animal o un aldeano no tienen contadores propios, pero los barcos sí', () => {
    expect(countersOf(CATALOG, 'ciervo')).toEqual({ strong: [], weak: [] });
    expect(countersOf(CATALOG, 'galera')).toEqual({ strong: ['barco'], weak: ['barco'] });
  });
});
