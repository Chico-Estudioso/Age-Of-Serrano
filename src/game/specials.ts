import type { UnitType } from '../data/catalog';
import { andList } from './text';

const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const percent = (fraction: number) => `${Math.round(fraction * 100)} %`;
const tiles = (n: number) => `${decimal.format(n)} ${n === 1 ? 'casilla' : 'casillas'}`;

/** Lo que una tropa tiene de especial, dicho en palabras: para su ficha y para la guía. */
export function specialsOf(
  unit: Pick<UnitType, 'attack' | 'aura' | 'lastBreath'>,
): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  const { desperation, fire, pierce } = unit.attack ?? {};
  if (desperation) {
    out.push({
      label: 'Desesperación',
      value: `pega más cuanta menos vida le queda, hasta ×${decimal.format(1 + desperation)}`,
    });
  }
  if (fire) {
    out.push({
      label: 'Deja fuego',
      value: `${decimal.format(fire.damage)} de daño por segundo a quien se quede encima, durante ${decimal.format(fire.seconds)} s`,
    });
  }
  if (pierce) {
    out.push({
      label: 'Atraviesa',
      value: `${percent(pierce.fraction)} del golpe a los que pille en línea, hasta ${tiles(pierce.length)}`,
    });
  }
  if (unit.aura) {
    const { radius, attack, speed, shield } = unit.aura;
    const gives = [
      attack ? `pegan un ${percent(attack - 1)} más` : '',
      speed ? `van un ${percent(speed - 1)} más rápido` : '',
      shield ? `recuperan ${decimal.format(shield)} de escudo por segundo` : '',
    ].filter(Boolean);
    out.push({ label: 'Aura', value: `los tuyos a ${tiles(radius)} ${andList(gives)}` });
  }
  if (unit.lastBreath) {
    const { radius, heal } = unit.lastBreath;
    out.push({
      label: 'Al morir',
      value: `cura ${decimal.format(heal)} de vida a los tuyos a ${tiles(radius)}`,
    });
  }
  return out;
}
