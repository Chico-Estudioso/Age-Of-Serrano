import type { Catalog } from '../data/catalog';

/** Una pestaña de la guía de la partida: su nombre y lo que lleva, en orden. */
export interface GuideSection {
  id: string;
  name: string;
  kinds: string[];
}

/**
 * Lo que sale en la guía del menú de pausa para un jugador de la raza `race`: sus
 * edificios, las tropas que puede entrenar (las de su raza y las que no son de
 * ninguna, como el aldeano), sus héroes y los recursos y animales del mapa.
 */
export function guideSections(catalog: Catalog, race: string): GuideSection[] {
  const ofRace = (unitRace: string | undefined) => !unitRace || unitRace === race;
  const trained = new Set(Object.values(catalog.buildings).flatMap((b) => b.trains));
  const units = Object.values(catalog.units);
  return [
    { id: 'edificios', name: 'Edificios', kinds: Object.keys(catalog.buildings) },
    {
      id: 'tropas',
      name: 'Tropas',
      kinds: units.filter((u) => trained.has(u.id) && !u.hero && ofRace(u.race)).map((u) => u.id),
    },
    {
      id: 'heroes',
      name: 'Héroes',
      kinds: units.filter((u) => trained.has(u.id) && u.hero && ofRace(u.race)).map((u) => u.id),
    },
    {
      id: 'mapa',
      name: 'Recursos y animales',
      kinds: [...Object.keys(catalog.nodes), ...units.filter((u) => u.animal).map((u) => u.id)],
    },
  ];
}
