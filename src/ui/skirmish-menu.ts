import { CATALOG } from '../data/catalog';
import { RANDOM_MAP, RANDOM_SIZES, type Skirmish } from '../game/skirmish';
import type { Difficulty } from '../sim/ai';

/** Un mapa del menú: id, nombre visible y si es una misión (trae objetivos y su rival). */
export interface MapOption {
  id: string;
  name: string;
  mission?: boolean;
}

const SIZE_NAMES = ['Pequeño', 'Mediano', 'Grande', 'Enorme'];
const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  facil: 'Fácil',
  normal: 'Normal',
  dificil: 'Difícil',
};

/**
 * Menú de escaramuza de la portada: mapa (fijo o aleatorio, con tamaño y
 * semilla), dificultad del rival y la raza de cada uno. "Empezar" devuelve lo elegido.
 */
export class SkirmishMenu {
  private readonly dialog: HTMLDialogElement;
  private readonly seed: HTMLInputElement;
  private readonly randomOnly: HTMLElement;
  private readonly rival: HTMLElement;
  private readonly races: HTMLElement;
  /** Lo que tiene de especial la raza elegida. */
  private readonly raceHelp: HTMLElement;
  private readonly missionNote: HTMLElement;
  private readonly missions: ReadonlySet<string>;

  constructor(
    root: HTMLElement,
    maps: readonly MapOption[],
    initial: Skirmish,
    private readonly onStart: (choice: Skirmish) => void,
    /** Semilla nueva al pulsar "Otra" (fuera de la simulación: puede ser al azar). */
    private readonly newSeed: () => number = () => Math.floor(Math.random() * 1_000_000),
  ) {
    this.dialog = element('dialog', 'menu-dialog skirmish');
    this.dialog.setAttribute('aria-labelledby', 'skirmish-title');
    const title = element('h2');
    title.id = 'skirmish-title';
    title.textContent = 'Escaramuza';

    this.missions = new Set(maps.filter((m) => m.mission).map((m) => m.id));
    const mapOptions = [
      ...maps.map((m) => ({ id: m.id, name: m.mission ? `${m.name} (misión)` : m.name })),
      { id: RANDOM_MAP, name: 'Aleatorio' },
    ];
    const mapGroup = choices(
      'Mapa',
      'mapa',
      mapOptions.map((m) => [m.id, m.name]),
      initial.map,
    );
    this.randomOnly = element('div', 'skirmish-random');
    const sizeGroup = choices(
      'Tamaño',
      'tamano',
      RANDOM_SIZES.map((size, k) => [String(size), `${SIZE_NAMES[k] ?? size} (${size})`]),
      String(initial.size),
    );
    const seedLabel = element('label', 'skirmish-seed');
    seedLabel.textContent = 'Semilla ';
    this.seed = element('input');
    this.seed.type = 'number';
    this.seed.min = '0';
    this.seed.max = '999999';
    this.seed.inputMode = 'numeric';
    this.seed.value = String(initial.seed);
    const another = button('Otra');
    another.addEventListener('click', () => {
      this.seed.value = String(this.newSeed());
    });
    seedLabel.append(this.seed);
    const seedRow = element('div', 'skirmish-seed-row');
    seedRow.append(seedLabel, another);
    this.randomOnly.append(sizeGroup, seedRow);

    this.rival = choices(
      'Rival',
      'ia',
      [
        ...(Object.keys(DIFFICULTY_NAMES) as Difficulty[]).map((d): [string, string] => [
          d,
          DIFFICULTY_NAMES[d],
        ]),
        ['no', 'Nadie (mapa libre)'],
      ],
      initial.ai ?? 'no',
    );
    this.races = element('div', 'skirmish-races');
    this.raceHelp = element('p', 'skirmish-note skirmish-race-help');
    this.races.append(
      raceChoices('Tu raza', 'raza', initial.race),
      this.raceHelp,
      raceChoices('Raza del rival', 'raza-rival', initial.rivalRace),
    );
    this.missionNote = element('p', 'skirmish-note');
    this.missionNote.textContent =
      'En una misión, el rival, las razas y lo que hay que hacer los pone el mapa.';

    const start = button('Empezar');
    start.addEventListener('click', () => this.start());
    const cancel = button('Cancelar');
    cancel.className = 'menu-secondary';
    cancel.addEventListener('click', () => this.dialog.close());
    // Los botones, siempre a la vista abajo aunque haya que desplazar las opciones.
    const actions = element('div', 'menu-actions skirmish-actions');
    actions.append(start, cancel);

    // En pantallas anchas, en dos columnas: el mapa y el rival, y las razas.
    const body = element('div', 'skirmish-body');
    const left = element('div', 'skirmish-column');
    left.append(mapGroup, this.randomOnly, this.rival, this.missionNote);
    body.append(left, this.races);
    this.dialog.append(title, body, actions);
    this.dialog.addEventListener('change', () => this.update());
    root.append(this.dialog);
    this.update();
  }

  open(): void {
    if (!this.dialog.open) this.dialog.showModal();
  }

  /**
   * El tamaño y la semilla solo cuentan para el mapa aleatorio; el rival y las
   * razas, si no es una misión.
   */
  private update(): void {
    const map = this.value('mapa');
    this.randomOnly.hidden = map !== RANDOM_MAP;
    this.rival.hidden = this.missions.has(map);
    this.races.hidden = this.missions.has(map);
    this.missionNote.hidden = !this.missions.has(map);
    this.raceHelp.textContent = raceTraitsText(this.value('raza'));
  }

  private value(name: string): string {
    return (
      this.dialog.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? ''
    );
  }

  private start(): void {
    const seed = Number.parseInt(this.seed.value, 10);
    const ai = this.value('ia');
    this.dialog.close();
    this.onStart({
      map: this.value('mapa'),
      size: Number(this.value('tamano')),
      seed: Number.isFinite(seed) ? Math.min(Math.max(seed, 0), 999_999) : 1,
      ai: ai === 'no' ? null : (ai as Difficulty),
      race: this.value('raza'),
      rivalRace: this.value('raza-rival'),
    });
  }
}

/**
 * Lo que tiene de especial una raza, para el menú: "Oficio: … Constructores
 * (desde la edad Etapa Serrana): …".
 */
export function raceTraitsText(raceId: string): string {
  const race = CATALOG.races.find((r) => r.id === raceId);
  return (race?.traits ?? [])
    .map((t) => {
      const age = t.age ? CATALOG.ages.find((a) => a.id === t.age)?.name : undefined;
      return `${t.name}${age ? ` (desde la edad ${age})` : ''}: ${t.help}`;
    })
    .join(' ');
}

/**
 * Las razas, como fichas con su retrato (una tropa suya, `art/razas/<raza>.png`),
 * su nombre y lo que son.
 */
function raceChoices(legend: string, name: string, checked: string): HTMLFieldSetElement {
  const group = element('fieldset', 'skirmish-choices skirmish-race-cards');
  const title = element('legend');
  title.textContent = legend;
  group.append(title);
  for (const race of CATALOG.races) {
    const label = element('label', 'skirmish-race-card');
    const input = element('input');
    input.type = 'radio';
    input.name = name;
    input.value = race.id;
    input.checked = race.id === checked;
    input.setAttribute('aria-label', `${race.name} (${race.description.toLowerCase()})`);
    const portrait = element('img', 'skirmish-race-portrait');
    portrait.src = `art/razas/${race.id}.png`;
    portrait.alt = '';
    portrait.addEventListener('error', () => {
      portrait.hidden = true;
    });
    const words = element('span', 'skirmish-race-words');
    const raceName = element('strong');
    raceName.textContent = race.name;
    const what = element('small');
    what.textContent = race.description;
    words.append(raceName, what);
    label.append(input, portrait, words);
    group.append(label);
  }
  return group;
}

/** Grupo de opciones (botones de radio grandes) con su leyenda. */
function choices(
  legend: string,
  name: string,
  options: readonly (readonly [string, string])[],
  checked: string,
): HTMLFieldSetElement {
  const group = element('fieldset', 'skirmish-choices');
  const title = element('legend');
  title.textContent = legend;
  group.append(title);
  for (const [value, text] of options) {
    const label = element('label');
    const input = element('input');
    input.type = 'radio';
    input.name = name;
    input.value = value;
    input.checked = value === checked;
    label.append(input, document.createTextNode(text));
    group.append(label);
  }
  return group;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

function button(text: string): HTMLButtonElement {
  const el = element('button');
  el.type = 'button';
  el.textContent = text;
  return el;
}
