import {
  ABILITY_PREFIX,
  AGE_PREFIX,
  BUILD_PREFIX,
  BUY_PREFIX,
  iconUrl,
  type ResourceView,
  RESEARCH_PREFIX,
  SELL_PREFIX,
  TRAIN_PREFIX,
} from './hud-model';

/** El dibujo de un botón: el retrato de una unidad o un edificio, o un icono de `art/iconos`. */
export type CommandPicture = { portrait: string } | { icon: string };

/**
 * El dibujo de una orden, por su id: entrenar y construir llevan el retrato de lo
 * que sale; lo demás, su icono, que se llama como la tecnología, la edad, la
 * habilidad o la orden (`comprar-madera`, las del mercado).
 */
export function commandPicture(id: string): CommandPicture {
  for (const prefix of [TRAIN_PREFIX, BUILD_PREFIX]) {
    if (id.startsWith(prefix)) return { portrait: id.slice(prefix.length) };
  }
  for (const prefix of [RESEARCH_PREFIX, AGE_PREFIX, ABILITY_PREFIX]) {
    if (id.startsWith(prefix)) return { icon: iconUrl(id.slice(prefix.length)) };
  }
  for (const prefix of [BUY_PREFIX, SELL_PREFIX]) {
    if (id.startsWith(prefix)) return { icon: iconUrl(id.replace(':', '-')) };
  }
  return { icon: iconUrl(id) };
}

/** Icono de cada dato del panel de selección, por su nombre. */
const STAT_ICONS: Readonly<Record<string, string>> = {
  Vida: 'vida',
  Veteranía: 'veterania',
  Escudo: 'escudo',
  Ataque: 'ataque',
  Dispara: 'ataque',
  Flechas: 'flechas',
  Alcance: 'alcance',
  Objetivos: 'objetivo',
  'Fuerte contra': 'fuerte',
  Bonus: 'fuerte',
  Especial: 'golpe',
  'En área': 'area',
  'Roba vida': 'sangre-de-lobo',
  'Se cura': 'dar-vida',
  Cura: 'cura',
  Armadura: 'armadura',
  'Débil contra': 'debil',
  Estado: 'estado',
  Velocidad: 'velocidad',
  Visión: 'vision',
  Trabajo: 'trabajo',
  'Va a construir': 'construccion',
  Construye: 'construccion',
  Construcción: 'construccion',
  'Ataca a': 'objetivo',
  Lleva: 'carga',
  Población: 'poblacion',
  Granjero: 'granjero',
  'Se deja': 'deposito',
  Entrena: 'entrena',
  Aura: 'aura',
  Desesperación: 'desesperacion',
  'Al morir': 'al-morir',
  'Deja fuego': 'deja-fuego',
  Atraviesa: 'atraviesa',
};

/**
 * El icono de un dato del panel: el suyo o, si es de un recurso («Comida», «100 de
 * madera»), el del recurso. Null si no tiene: entonces se escribe su nombre.
 */
export function statIcon(label: string, resources: readonly ResourceView[]): string | null {
  const own = STAT_ICONS[label];
  if (own) return iconUrl(own);
  const name = label.replace(/^\d+ de /, '').toLowerCase();
  return resources.find((r) => r.name.toLowerCase() === name)?.icon ?? null;
}
