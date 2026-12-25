import type { Catalog } from '../data/catalog';
import type { Legend } from '../game/legend';

/**
 * Catálogo de objetos del editor: en lugar de un desplegable, pestañas (tropas,
 * héroes, animales, edificios y recursos), filtro por raza, búsqueda y tarjetas con
 * su dibujo. Debajo, la ficha de lo elegido: qué es, qué hace y sus números.
 */

export type CatalogList = 'units' | 'buildings' | 'nodes';
export type CategoryId = 'tropas' | 'heroes' | 'animales' | 'edificios' | 'recursos';

export interface CatalogItem {
  list: CatalogList;
  kind: string;
}

export interface CatalogEntry extends CatalogItem {
  name: string;
  category: CategoryId;
  /** Raza de la unidad (null: de ninguna, como el aldeano, o no es una unidad). */
  race: string | null;
}

export const CATEGORIES: readonly { id: CategoryId; name: string }[] = [
  { id: 'tropas', name: 'Tropas' },
  { id: 'heroes', name: 'Héroes' },
  { id: 'animales', name: 'Animales' },
  { id: 'edificios', name: 'Edificios' },
  { id: 'recursos', name: 'Recursos' },
];

/** Todo lo que se puede poner, en el orden del catálogo del juego. */
export function catalogEntries(catalog: Catalog): CatalogEntry[] {
  const units = Object.values(catalog.units).map((u): CatalogEntry => ({
    list: 'units',
    kind: u.id,
    name: u.name,
    category: u.hero ? 'heroes' : u.animal || u.pet ? 'animales' : 'tropas',
    race: u.race ?? null,
  }));
  const buildings = Object.values(catalog.buildings).map((b): CatalogEntry => ({
    list: 'buildings',
    kind: b.id,
    name: b.name,
    category: 'edificios',
    race: null,
  }));
  const nodes = Object.values(catalog.nodes).map((n): CatalogEntry => ({
    list: 'nodes',
    kind: n.id,
    name: n.name,
    category: 'recursos',
    race: null,
  }));
  return [...units, ...buildings, ...nodes];
}

/** Sin tildes ni mayúsculas, para buscar. */
function plain(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Lo que se ve: con texto en la búsqueda, lo que lo contenga en todas las pestañas;
 * si no, lo de la pestaña y, en tropas y héroes, de la raza elegida (con lo que no
 * es de ninguna, como el aldeano).
 */
export function filterEntries(
  entries: readonly CatalogEntry[],
  filter: { category: CategoryId; race: string | null; query: string },
): CatalogEntry[] {
  const query = plain(filter.query.trim());
  if (query) return entries.filter((e) => plain(e.name).includes(query));
  return entries.filter(
    (e) =>
      e.category === filter.category &&
      (filter.race === null || e.race === null || e.race === filter.race),
  );
}

export interface ObjectCatalogOptions {
  catalog: Catalog;
  /** La ficha de un tipo (con la raza del dueño elegido). */
  legend: (kind: string) => Legend | null;
  /** Al elegir algo. */
  onPick: (item: CatalogItem) => void;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

export class ObjectCatalog {
  readonly root: HTMLElement;
  private readonly entries: CatalogEntry[];
  private category: CategoryId = 'edificios';
  private race: string | null = null;
  private query = '';
  private selected: CatalogEntry;
  private picture: ((kind: string) => string | null) | null = null;
  private readonly search: HTMLInputElement;
  private readonly tabs = new Map<CategoryId, HTMLButtonElement>();
  private readonly races: HTMLElement;
  private readonly raceButtons = new Map<string | null, HTMLButtonElement>();
  private readonly grid: HTMLElement;
  private readonly sheet: HTMLElement;

  constructor(private readonly options: ObjectCatalogOptions) {
    this.entries = catalogEntries(options.catalog);
    this.selected = this.entries.find((e) => e.kind === 'centro-urbano') ?? this.entries[0]!;
    this.root = element('div', 'object-catalog');

    this.search = element('input', 'object-catalog-search');
    this.search.type = 'search';
    this.search.placeholder = 'Buscar…';
    this.search.setAttribute('aria-label', 'Buscar objeto');
    this.search.addEventListener('input', () => {
      this.query = this.search.value;
      this.render();
    });
    // Intro o Escape: listo, las teclas vuelven a ser atajos.
    this.search.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.search.blur();
      if (e.key === 'Enter') {
        const first = this.visible()[0];
        if (first) this.pick(first);
        this.search.blur();
      }
    });

    const tabs = element('div', 'object-catalog-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Tipo de objeto');
    for (const category of CATEGORIES) {
      const tab = element('button', 'object-catalog-tab');
      tab.type = 'button';
      tab.setAttribute('role', 'tab');
      tab.textContent = category.name;
      tab.addEventListener('click', () => {
        this.category = category.id;
        this.query = '';
        this.search.value = '';
        this.render();
      });
      this.tabs.set(category.id, tab);
      tabs.append(tab);
    }

    this.races = element('div', 'object-catalog-races');
    this.races.setAttribute('role', 'group');
    this.races.setAttribute('aria-label', 'Raza');
    for (const [id, name] of [
      [null, 'Todas'] as const,
      ...options.catalog.races.map((r) => [r.id, r.name] as const),
    ]) {
      const chip = element('button', 'object-catalog-race');
      chip.type = 'button';
      chip.textContent = name;
      chip.addEventListener('click', () => {
        this.race = id;
        this.render();
      });
      this.raceButtons.set(id, chip);
      this.races.append(chip);
    }

    this.grid = element('div', 'object-catalog-grid');
    this.grid.setAttribute('role', 'group');
    this.grid.setAttribute('aria-label', 'Objetos');

    this.sheet = element('section', 'object-catalog-sheet');
    this.sheet.setAttribute('aria-label', 'Ficha');
    this.sheet.setAttribute('aria-live', 'polite');

    this.root.append(this.search, tabs, this.races, this.grid, this.sheet);
    this.category = this.selected.category;
    this.render();
  }

  /** Lo que está elegido. */
  get item(): CatalogItem {
    return { list: this.selected.list, kind: this.selected.kind };
  }

  /** Cómo se dibuja cada tarjeta (cuando ya se puede): una URL de imagen, o null. */
  setPictures(picture: (kind: string) => string | null): void {
    this.picture = picture;
    this.render();
  }

  /** Elige algo desde fuera (sin avisar): su pestaña se abre. */
  select(item: CatalogItem): boolean {
    const entry = this.entries.find((e) => e.list === item.list && e.kind === item.kind);
    if (!entry) return false;
    this.selected = entry;
    this.category = entry.category;
    this.query = '';
    this.search.value = '';
    this.render();
    return true;
  }

  /** Las tarjetas y la ficha otra vez (ha cambiado el dueño, y con él su raza). */
  refreshOwner(): void {
    this.render();
  }

  private visible(): CatalogEntry[] {
    return filterEntries(this.entries, {
      category: this.category,
      race: this.race,
      query: this.query,
    });
  }

  private pick(entry: CatalogEntry): void {
    this.selected = entry;
    this.render();
    this.options.onPick(this.item);
  }

  private render(): void {
    const searching = this.query.trim() !== '';
    for (const [id, tab] of this.tabs) {
      tab.setAttribute('aria-selected', String(!searching && id === this.category));
    }
    this.races.hidden = searching || (this.category !== 'tropas' && this.category !== 'heroes');
    for (const [id, chip] of this.raceButtons)
      chip.setAttribute('aria-pressed', String(id === this.race));
    const visible = this.visible();
    this.grid.replaceChildren(
      ...visible.map((entry) => {
        const card = element('button', 'object-catalog-card');
        card.type = 'button';
        card.title = entry.name;
        card.setAttribute('aria-label', entry.name);
        card.setAttribute('aria-pressed', String(entry === this.selected));
        const url = this.picture?.(entry.kind) ?? null;
        const picture = element('span', 'object-catalog-picture');
        if (url) {
          const img = element('img');
          img.src = url;
          img.alt = '';
          picture.append(img);
        } else {
          picture.textContent = entry.name.charAt(0);
        }
        const label = element('span', 'object-catalog-name');
        label.textContent = entry.name;
        card.append(picture, label);
        card.addEventListener('click', () => this.pick(entry));
        return card;
      }),
    );
    if (visible.length === 0) {
      const none = element('p', 'object-catalog-empty');
      none.textContent = 'Nada con ese nombre.';
      this.grid.append(none);
    }
    this.renderSheet();
  }

  private renderSheet(): void {
    const legend = this.options.legend(this.selected.kind);
    if (!legend) {
      this.sheet.replaceChildren();
      return;
    }
    const title = element('h3');
    title.textContent = legend.name;
    const role = element('p', 'object-catalog-role');
    role.textContent = legend.role;
    const summary = element('p', 'object-catalog-summary');
    summary.textContent = legend.summary;
    const facts = element('dl');
    for (const fact of legend.facts) {
      const term = element('dt');
      term.textContent = fact.label;
      const value = element('dd');
      value.textContent = fact.value;
      facts.append(term, value);
    }
    this.sheet.replaceChildren(title, role, summary, facts);
  }
}
