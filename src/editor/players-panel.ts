import { CATALOG, kindName } from '../data/catalog';
import type { MapFile } from '../data/map-format';
import { TEAMS } from '../data/teams';
import { DIFFICULTIES, type Difficulty } from '../sim/ai';
import { button, element, field, select } from './dom';
import type { PanelForm } from './mission-panel';
import {
  addPlayer,
  forcesOf,
  freeSide,
  MAX_PLAYERS,
  ownedBy,
  removeForce,
  removePlayer,
  setStartingResource,
  updatePlayer,
} from './mission-doc';

/** Lo que el apartado de jugadores necesita del editor para las tropas. */
export interface ForcesTools {
  /** Pone la herramienta de poner, con ese jugador de dueño (y ese tipo, si se da). */
  place(owner: number, kind?: string): void;
  /** Lleva la cámara a un punto del mapa. */
  show(x: number, y: number): void;
}

const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  facil: 'IA fácil',
  normal: 'IA normal',
  dificil: 'IA difícil',
};

type MapPlayer = MapFile['players'][number];

/**
 * El apartado "Bandos y jugadores": cada bando con sus jugadores, y de cada uno
 * quién lo lleva (quien juega o la IA y su dificultad), su raza, su bando, sus
 * recursos y sus tropas de inicio agrupadas por tipo.
 */
export function playerItems(doc: MapFile, form: PanelForm, tools: ForcesTools): HTMLElement[] {
  const intro = element('p', 'editor-note');
  intro.textContent =
    'Los del mismo bando son aliados: no se atacan, ven lo mismo y ganan juntos. El primer jugador es quien juega la misión.';
  const sides = [...new Set(doc.players.map((p) => p.side))].sort((a, b) => a - b);
  const full = doc.players.length >= MAX_PLAYERS;
  const mine = doc.players[0]?.side;
  const boxes = sides.map((side) => {
    const box = element('div', 'editor-side');
    const title = element('h4', 'editor-side-title');
    title.textContent = side === mine ? `Bando ${side} (el tuyo)` : `Bando ${side}`;
    box.append(title);
    for (const p of doc.players.filter((q) => q.side === side)) {
      box.append(playerCard(doc, p, form, tools));
    }
    const add = button(`+ Jugador en el bando ${side}`);
    add.dataset.key = `bando-${side}-anadir`;
    add.disabled = full;
    add.addEventListener('click', () => form.update((d) => addPlayer(d, side)));
    box.append(add);
    return box;
  });
  const add = button('Añadir jugador');
  add.title = 'Un jugador en un bando nuevo (enemigo de todos los demás)';
  add.dataset.key = 'jugador-anadir';
  add.disabled = full;
  add.addEventListener('click', () => form.update((d) => addPlayer(d, freeSide(d))));
  return [intro, ...boxes, add];
}

function playerCard(doc: MapFile, p: MapPlayer, form: PanelForm, tools: ForcesTools): HTMLElement {
  const first = doc.players[0]?.id === p.id;
  const item = element('div', 'editor-item-box editor-player');
  const team = TEAMS.find((t) => t.id === p.team);
  item.style.borderLeftColor = team?.color ?? '#fff';

  const head = element('div', 'editor-line');
  const color = select(
    TEAMS.map((t) => [t.id, t.name]),
    p.team,
  );
  color.dataset.key = `jugador-${p.id}-color`;
  color.setAttribute('aria-label', `Color del jugador ${p.id}`);
  color.style.borderLeft = `10px solid ${team?.color ?? '#fff'}`;
  color.addEventListener('change', () =>
    form.update((d) => updatePlayer(d, p.id, { team: color.value })),
  );
  const name = form.text(p.name, 40, `jugador-${p.id}-nombre`);
  name.setAttribute('aria-label', `Nombre del jugador ${p.id}`);
  name.addEventListener('input', () =>
    form.edit((d) => updatePlayer(d, p.id, { name: name.value.trim() || `Jugador ${p.id}` })),
  );
  head.append(color, name);

  // Quién lo lleva: el primero, quien juega; los demás, la IA (con su dificultad) o nadie.
  const who = element('div', 'editor-line');
  if (first) {
    const note = element('strong', 'editor-player-you');
    note.textContent = 'Lo llevas tú (juega la misión)';
    who.append(note);
  } else {
    const ai = select(
      [
        ['', 'Nadie (se queda quieto)'],
        ...DIFFICULTIES.map((d): [string, string] => [d, DIFFICULTY_NAMES[d]]),
      ],
      p.ai ?? '',
    );
    ai.dataset.key = `jugador-${p.id}-ia`;
    ai.addEventListener('change', () =>
      form.update((d) => updatePlayer(d, p.id, { ai: (ai.value || null) as Difficulty | null })),
    );
    field(who, 'Lo lleva', ai);
    // Con IA ya las usa: solo se pregunta si no lo lleva nadie.
    if (p.ai === null) {
      const casts = element('input');
      casts.type = 'checkbox';
      casts.checked = p.casts ?? false;
      casts.dataset.key = `jugador-${p.id}-habilidades`;
      casts.addEventListener('change', () =>
        form.update((d) => updatePlayer(d, p.id, { casts: casts.checked || undefined })),
      );
      field(who, 'Usa sus habilidades', casts);
    }
  }

  const details = element('div', 'editor-line');
  const race = select(
    CATALOG.races.map((r) => [r.id, `${r.name} (${r.description.toLowerCase()})`]),
    p.race,
  );
  race.dataset.key = `jugador-${p.id}-raza`;
  race.setAttribute('aria-label', `Raza del jugador ${p.id}`);
  race.addEventListener('change', () =>
    form.update((d) => updatePlayer(d, p.id, { race: race.value })),
  );
  field(details, 'Raza', race);
  const side = select(
    Array.from({ length: MAX_PLAYERS }, (_, n): [string, string] => [
      String(n + 1),
      `Bando ${n + 1}`,
    ]),
    String(p.side),
  );
  side.dataset.key = `jugador-${p.id}-bando`;
  side.setAttribute('aria-label', `Bando del jugador ${p.id}`);
  side.addEventListener('change', () =>
    form.update((d) => updatePlayer(d, p.id, { side: Number(side.value) })),
  );
  details.append(side);

  // La edad en la que empieza (con las de antes ya pasadas): la primera es lo de siempre.
  const ageLine = element('div', 'editor-line');
  const firstAge = CATALOG.ages[0]?.id ?? '';
  const age = select(
    CATALOG.ages.map((a) => [a.id, a.name]),
    p.age ?? firstAge,
  );
  age.dataset.key = `jugador-${p.id}-edad`;
  age.setAttribute('aria-label', `Edad en la que empieza el jugador ${p.id}`);
  age.title = 'Con las edades de antes ya pasadas: sus tropas y edificios, desde el principio';
  age.addEventListener('change', () =>
    form.update((d) => updatePlayer(d, p.id, { age: age.value === firstAge ? null : age.value })),
  );
  field(ageLine, 'Empieza en', age);

  // Recursos al empezar: vacío es lo de siempre (src/data/economy.json).
  const defaults = CATALOG.economy.startingResources;
  const resources = element('div', 'editor-line editor-resources');
  for (const r of CATALOG.resources) {
    const input = element('input');
    input.type = 'number';
    input.min = '0';
    input.step = '50';
    input.dataset.key = `jugador-${p.id}-${r.id}`;
    input.placeholder = String(defaults[r.id] ?? 0);
    input.title = 'Vacío: lo normal';
    input.value = p.resources?.[r.id] === undefined ? '' : String(p.resources[r.id]);
    input.addEventListener('change', () => {
      const amount = input.value === '' ? null : Number(input.value);
      form.update((d) =>
        setStartingResource(
          d,
          p.id,
          r.id,
          amount !== null && Number.isFinite(amount) ? amount : null,
        ),
      );
    });
    field(resources, r.name, input);
  }

  item.append(head, who, details, ageLine, resources, forcesBox(doc, p, form, tools));

  if (!first) {
    const remove = button('Quitar jugador');
    remove.dataset.key = `jugador-${p.id}-quitar`;
    remove.addEventListener('click', () => {
      const owned = ownedBy(form.current(), p.id);
      const count = owned.units + owned.buildings;
      if (count > 0 && !confirm(`Se quitará ${p.name} con sus ${count} unidades y edificios.`)) {
        return;
      }
      form.update((d) => removePlayer(d, p.id));
    });
    item.append(remove);
  }
  return item;
}

/** Las tropas y edificios con los que empieza, agrupados por tipo, y el botón de poner más. */
function forcesBox(doc: MapFile, p: MapPlayer, form: PanelForm, tools: ForcesTools): HTMLElement {
  const box = element('div', 'editor-forces');
  const title = element('h5');
  title.textContent = 'Empieza con';
  box.append(title);
  const forces = forcesOf(doc, p.id);
  if (forces.length === 0) {
    const none = element('p', 'editor-note');
    none.textContent = 'Nada todavía: sin unidades ni edificios pierde nada más empezar.';
    box.append(none);
  }
  const list = element('ul', 'editor-force-list');
  list.setAttribute('aria-label', `Con qué empieza ${p.name}`);
  for (const f of forces) {
    const li = element('li');
    const label = button(`${kindName(CATALOG, f.kind)} × ${f.count}`);
    label.className = 'editor-force';
    label.title = 'Ver en el mapa';
    label.setAttribute('aria-label', `Ver: ${kindName(CATALOG, f.kind)} × ${f.count}`);
    label.addEventListener('click', () => tools.show(f.x, f.y));
    const more = button('+');
    more.setAttribute('aria-label', `Poner más: ${kindName(CATALOG, f.kind)}`);
    more.title = 'Poner más de estas en el mapa';
    more.addEventListener('click', () => tools.place(p.id, f.kind));
    const remove = button('✕');
    remove.setAttribute('aria-label', `Quitar todas: ${kindName(CATALOG, f.kind)}`);
    remove.title = 'Quitar todas las de este tipo';
    remove.addEventListener('click', () =>
      form.update((d) => removeForce(d, p.id, f.list, f.kind)),
    );
    li.append(label, more, remove);
    list.append(li);
  }
  if (forces.length > 0) box.append(list);
  const place = button('+ Poner tropas o edificios');
  place.dataset.key = `jugador-${p.id}-poner`;
  place.title = 'Elige qué y cuántas a la izquierda y toca el mapa';
  place.addEventListener('click', () => tools.place(p.id));
  box.append(place);
  return box;
}
