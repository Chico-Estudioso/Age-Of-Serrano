import { CATALOG } from '../data/catalog';
import type { MapFile } from '../data/map-format';
import { MAX_MUSIC_FADE } from '../sim/music';
import { MAX_SPAWN } from '../sim/triggers';
import { button, element, select } from './dom';
import type { PanelForm } from './mission-panel';
import { musicFields } from './music-panel';
import {
  type ActionType,
  addTrigger,
  addVariable,
  type ConditionType,
  type EventType,
  type MapAction,
  type MapCondition,
  type MapEvent,
  type MapTrigger,
  moveTrigger,
  newAction,
  newCondition,
  newEvent,
  removeTrigger,
  removeVariable,
  setVariableValue,
  triggerSummary,
  updateTrigger,
} from './trigger-doc';

type Options = [string, string][];

const EVENT_TYPES: readonly [EventType, string][] = [
  ['start', 'Al empezar'],
  ['time', 'Al llegar a un tiempo'],
  ['enterRegion', 'Al entrar en una región'],
  ['unitDies', 'Al morir una unidad'],
  ['buildingBuilt', 'Al acabar un edificio'],
  ['resource', 'Al llegar a un recurso'],
  ['variable', 'Al cumplirse una variable'],
  ['missionEnd', 'Al acabar la partida'],
];
const CONDITION_TYPES: readonly [ConditionType, string][] = [
  ['variable', 'Una variable'],
  ['count', 'Cuántas unidades hay'],
  ['resource', 'Cuánto tiene de un recurso'],
];
const ACTION_TYPES: readonly [ActionType, string][] = [
  ['spawn', 'Crear unidades'],
  ['order', 'Mandar unidades'],
  ['showObjective', 'Enseñar un objetivo'],
  ['message', 'Mensaje'],
  ['setVariable', 'Cambiar una variable'],
  ['enableTrigger', 'Activar o desactivar un trigger'],
  ['dialog', 'Diálogo'],
  ['cinematic', 'Cinemática'],
  ['music', 'Cambiar la música'],
  ['changeOwner', 'Cambiar de bando'],
  ['transform', 'Transformar unidades'],
  ['terrain', 'Cambiar el terreno'],
  ['building', 'Poner un edificio'],
  ['burn', 'Quemar el bosque'],
  ['resources', 'Dar o quitar recursos'],
  ['victory', 'Gana quien juega'],
  ['defeat', 'Pierde quien juega'],
];
export const OPS: Options = [
  ['<', 'menor que'],
  ['<=', 'menor o igual que'],
  ['=', 'igual a'],
  ['>=', 'mayor o igual que'],
  ['>', 'mayor que'],
];
/** Lo más que puede valer una variable o una comparación en el panel. */
export const LIMIT = 1_000_000;

/** Listas para elegir, con lo que hay en el mapa. */
function lists(doc: MapFile) {
  const units = Object.values(CATALOG.units).map((u): [string, string] => [u.id, u.name]);
  const buildings = Object.values(CATALOG.buildings).map((b): [string, string] => [b.id, b.name]);
  const players = doc.players.map((p): [string, string] => [String(p.id), p.name]);
  return {
    players,
    playersAndNature: [...players, ['0', 'Naturaleza']] as Options,
    regions: doc.regions.map((r): [string, string] => [r.id, r.name]),
    units,
    buildings,
    terrains: Object.values(CATALOG.terrains).map((t): [string, string] => [t.char, t.name]),
    resources: CATALOG.resources.map((r): [string, string] => [r.id, r.name]),
    variables: Object.keys(doc.variables).map((v): [string, string] => [v, v]),
    objectives: doc.objectives.map((o): [string, string] => [o.id, o.text]),
    triggers: doc.triggers.map((t): [string, string] => [t.id, t.name || t.id]),
    dialogs: doc.dialogs.map((d): [string, string] => [d.id, d.name || d.id]),
    cinematics: doc.cinematics.map((c): [string, string] => [c.id, c.name || c.id]),
  };
}

/** "" en una lista es "cualquiera" o "todo el mapa": null en el mapa. */
const orNull = (v: string): string | null => (v === '' ? null : v);

/** Las variables: su nombre, su valor al empezar y quitarlas; y añadir otra. */
export function variableItems(doc: MapFile, form: PanelForm): HTMLElement[] {
  const items = Object.entries(doc.variables).map(([name, value]) => {
    const line = element('div', 'editor-line');
    const label = element('strong');
    label.textContent = name;
    line.append(label);
    form.number(line, 'empieza en', value, -LIMIT, LIMIT, `variable-${name}`, (n) =>
      form.update((d) => setVariableValue(d, name, n)),
    );
    const remove = button('Quitar');
    remove.dataset.key = `variable-${name}-quitar`;
    remove.addEventListener('click', () => form.update((d) => removeVariable(d, name)));
    line.append(remove);
    return line;
  });
  const note = element('p', 'editor-note');
  note.textContent =
    'Números que los triggers miran y cambian (oleadas, aldeanos rescatados…). Nombre en minúsculas.';
  const add = element('div', 'editor-line');
  const name = form.text('', 40, 'variable-nueva');
  name.setAttribute('aria-label', 'Nombre de la variable nueva');
  name.placeholder = 'oleadas';
  const addButton = button('Añadir variable');
  addButton.dataset.key = 'variable-anadir';
  addButton.addEventListener('click', () => form.update((d) => addVariable(d, name.value)));
  add.append(name, addButton);
  return [note, ...items, add];
}

/** Los triggers, cada uno con su "Cuando", "Si" y "Haz", y añadir otro. */
export function triggerItems(doc: MapFile, form: PanelForm): HTMLElement[] {
  const items = doc.triggers.map((t, index) => triggerBox(doc, form, t, index));
  if (items.length === 0) {
    const empty = element('p', 'editor-note');
    empty.textContent =
      'Cuando pasa algo, si se cumple lo que digas, hace lo que digas: emboscadas, avisos, refuerzos…';
    items.push(empty);
  }
  const add = button('Añadir trigger');
  add.dataset.key = 'trigger-anadir';
  add.addEventListener('click', () => form.update(addTrigger));
  return [...items, add];
}

function triggerBox(doc: MapFile, form: PanelForm, t: MapTrigger, index: number): HTMLElement {
  const box = element('div', 'editor-item-box editor-trigger');
  const key = `trigger-${index}`;
  const set = (next: MapTrigger) => form.update((d) => updateTrigger(d, index, next));
  const l = lists(doc);

  const head = element('div', 'editor-line');
  const name = form.text(t.name, 80, `${key}-nombre`);
  name.setAttribute('aria-label', `Nombre del trigger ${index + 1}`);
  name.addEventListener('input', () =>
    form.edit((d) => {
      const current = d.triggers[index];
      return current ? updateTrigger(d, index, { ...current, name: name.value }) : d;
    }),
  );
  const up = button('↑');
  up.setAttribute('aria-label', `Subir el trigger ${index + 1}`);
  up.disabled = index === 0;
  up.addEventListener('click', () => form.update((d) => moveTrigger(d, index, -1)));
  const down = button('↓');
  down.setAttribute('aria-label', `Bajar el trigger ${index + 1}`);
  down.disabled = index === doc.triggers.length - 1;
  down.addEventListener('click', () => form.update((d) => moveTrigger(d, index, 1)));
  const remove = button('Quitar');
  remove.dataset.key = `${key}-quitar`;
  remove.addEventListener('click', () => form.update((d) => removeTrigger(d, index)));
  head.append(name, up, down, remove);

  const flags = element('div', 'editor-line');
  form.check(flags, 'Activo al empezar', t.enabled, `${key}-activo`, (enabled) =>
    set({ ...t, enabled }),
  );
  form.check(flags, 'Solo una vez', t.once, `${key}-una-vez`, (once) => set({ ...t, once }));

  const summary = element('p', 'editor-note editor-summary');
  summary.dataset.summary = String(index);
  summary.textContent = triggerSummary(doc, t);

  // Cuando: el evento.
  const when = element('div', 'editor-params');
  const whenTitle = element('h4');
  whenTitle.textContent = 'Cuando';
  const eventType = typeSelect(EVENT_TYPES, t.event.type, (type) => newEvent(doc, type) !== null);
  eventType.dataset.key = `${key}-evento`;
  eventType.setAttribute('aria-label', `Evento del trigger ${index + 1}`);
  eventType.addEventListener('change', () => {
    const event = newEvent(doc, eventType.value as EventType);
    if (event) set({ ...t, event });
  });
  when.append(eventType);
  eventParams(when, form, l, t.event, `${key}-evento`, (event) => set({ ...t, event }));

  // Si: las condiciones.
  const ifTitle = element('h4');
  ifTitle.textContent = 'Si';
  const conditions = t.conditions.map((c, k) => {
    const row = element('div', 'editor-params editor-row-box');
    const ckey = `${key}-condicion-${k}`;
    const title = element('strong');
    title.textContent = CONDITION_TYPES.find(([type]) => type === c.type)?.[1] ?? c.type;
    row.append(title);
    conditionParams(row, form, l, c, ckey, (next) =>
      set({ ...t, conditions: t.conditions.map((x, j) => (j === k ? next : x)) }),
    );
    row.append(
      removeButton(`${ckey}-quitar`, () =>
        set({ ...t, conditions: t.conditions.filter((_, j) => j !== k) }),
      ),
    );
    return row;
  });
  const addCondition = adder(
    CONDITION_TYPES,
    (type) => newCondition(doc, type) !== null,
    `${key}-condicion`,
    'Añadir condición',
    (type) => {
      const c = newCondition(doc, type);
      if (c) set({ ...t, conditions: [...t.conditions, c] });
    },
  );

  // Haz: las acciones, en orden.
  const doTitle = element('h4');
  doTitle.textContent = 'Haz';
  const actions = t.actions.map((a, k) => {
    const row = element('div', 'editor-params editor-row-box');
    const akey = `${key}-accion-${k}`;
    const title = element('strong');
    title.textContent = ACTION_TYPES.find(([type]) => type === a.type)?.[1] ?? a.type;
    row.append(title);
    actionParams(row, form, l, a, akey, [index, k], (next) =>
      set({ ...t, actions: t.actions.map((x, j) => (j === k ? next : x)) }),
    );
    row.append(
      removeButton(`${akey}-quitar`, () =>
        set({ ...t, actions: t.actions.filter((_, j) => j !== k) }),
      ),
    );
    return row;
  });
  const addAction = adder(
    ACTION_TYPES,
    (type) => newAction(doc, type) !== null,
    `${key}-accion`,
    'Añadir acción',
    (type) => {
      const a = newAction(doc, type);
      if (a) set({ ...t, actions: [...t.actions, a] });
    },
  );

  box.append(
    head,
    flags,
    summary,
    whenTitle,
    when,
    ifTitle,
    ...conditions,
    addCondition,
    doTitle,
    ...actions,
    addAction,
  );
  return box;
}

function typeSelect<T extends string>(
  types: readonly [T, string][],
  value: T,
  possible: (type: T) => boolean,
): HTMLSelectElement {
  const el = select(types, value);
  for (const option of el.options) option.disabled = !possible(option.value as T);
  return el;
}

/** Un desplegable de tipos y su botón de añadir. */
function adder<T extends string>(
  types: readonly [T, string][],
  possible: (type: T) => boolean,
  key: string,
  label: string,
  add: (type: T) => void,
): HTMLElement {
  const line = element('div', 'editor-line');
  const first = types.find(([type]) => possible(type))?.[0] ?? types[0]![0];
  const type = typeSelect(types, first, possible);
  type.dataset.key = `${key}-tipo`;
  type.setAttribute('aria-label', label);
  const b = button(label);
  b.dataset.key = `${key}-anadir`;
  b.addEventListener('click', () => add(type.value as T));
  line.append(type, b);
  return line;
}

function removeButton(key: string, run: () => void): HTMLButtonElement {
  const b = button('Quitar');
  b.dataset.key = key;
  b.addEventListener('click', run);
  return b;
}

type Lists = ReturnType<typeof lists>;

function eventParams(
  parent: HTMLElement,
  form: PanelForm,
  l: Lists,
  e: MapEvent,
  key: string,
  set: (e: MapEvent) => void,
): void {
  switch (e.type) {
    case 'start':
      return;
    case 'time':
      form.number(parent, 'Segundos', e.seconds, 1, 36_000, `${key}-segundos`, (n) =>
        set({ ...e, seconds: n }),
      );
      form.check(parent, 'Repetir cada tantos segundos', e.repeat, `${key}-repetir`, (repeat) =>
        set({ ...e, repeat }),
      );
      return;
    case 'enterRegion':
      form.choice(parent, 'Región', l.regions, e.region, `${key}-region`, (v) =>
        set({ ...e, region: v }),
      );
      form.choice(parent, 'De', l.playersAndNature, String(e.player), `${key}-jugador`, (v) =>
        set({ ...e, player: Number(v) }),
      );
      form.choice(
        parent,
        'Tipo',
        [['', 'Cualquiera'], ...l.units],
        e.kind ?? '',
        `${key}-tipo`,
        (v) => set({ ...e, kind: orNull(v) }),
      );
      return;
    case 'unitDies':
      form.choice(parent, 'De', l.playersAndNature, String(e.player), `${key}-jugador`, (v) =>
        set({ ...e, player: Number(v) }),
      );
      form.choice(
        parent,
        'Tipo',
        [['', 'Cualquiera'], ...l.units],
        e.kind ?? '',
        `${key}-tipo`,
        (v) => set({ ...e, kind: orNull(v) }),
      );
      return;
    case 'buildingBuilt':
      form.choice(parent, 'De', l.players, String(e.player), `${key}-jugador`, (v) =>
        set({ ...e, player: Number(v) }),
      );
      form.choice(
        parent,
        'Edificio',
        [['', 'Cualquiera'], ...l.buildings],
        e.kind ?? '',
        `${key}-tipo`,
        (v) => set({ ...e, kind: orNull(v) }),
      );
      return;
    case 'resource':
      form.choice(parent, 'De', l.players, String(e.player), `${key}-jugador`, (v) =>
        set({ ...e, player: Number(v) }),
      );
      form.choice(parent, 'Recurso', l.resources, e.resource, `${key}-recurso`, (v) =>
        set({ ...e, resource: v }),
      );
      form.number(parent, 'Cantidad', e.amount, 1, LIMIT, `${key}-cantidad`, (n) =>
        set({ ...e, amount: n }),
      );
      return;
    case 'variable':
      form.choice(parent, 'Variable', l.variables, e.name, `${key}-variable`, (v) =>
        set({ ...e, name: v }),
      );
      form.choice(parent, 'Es', OPS, e.op, `${key}-op`, (v) =>
        set({ ...e, op: v as Extract<MapEvent, { type: 'variable' }>['op'] }),
      );
      form.number(parent, 'Valor', e.value, -LIMIT, LIMIT, `${key}-valor`, (n) =>
        set({ ...e, value: n }),
      );
      return;
    case 'missionEnd':
      form.choice(
        parent,
        'Con',
        [
          ['victoria', 'Victoria'],
          ['derrota', 'Derrota'],
        ],
        e.result,
        `${key}-final`,
        (v) => set({ ...e, result: v === 'derrota' ? 'derrota' : 'victoria' }),
      );
      return;
  }
}

function conditionParams(
  parent: HTMLElement,
  form: PanelForm,
  l: Lists,
  c: MapCondition,
  key: string,
  set: (c: MapCondition) => void,
): void {
  const op = (value: string) => value as Extract<MapCondition, { type: 'variable' }>['op'];
  switch (c.type) {
    case 'variable':
      form.choice(parent, 'Variable', l.variables, c.name, `${key}-variable`, (v) =>
        set({ ...c, name: v }),
      );
      form.choice(parent, 'Es', OPS, c.op, `${key}-op`, (v) => set({ ...c, op: op(v) }));
      form.number(parent, 'Valor', c.value, -LIMIT, LIMIT, `${key}-valor`, (n) =>
        set({ ...c, value: n }),
      );
      return;
    case 'count':
      form.choice(parent, 'De', l.playersAndNature, String(c.player), `${key}-jugador`, (v) =>
        set({ ...c, player: Number(v) }),
      );
      form.choice(
        parent,
        'Tipo',
        [['', 'Unidades (cualquiera)'], ...l.units, ...l.buildings],
        c.kind ?? '',
        `${key}-tipo`,
        (v) => set({ ...c, kind: orNull(v) }),
      );
      form.choice(
        parent,
        'Dónde',
        [['', 'Todo el mapa'], ...l.regions],
        c.region ?? '',
        `${key}-region`,
        (v) => set({ ...c, region: orNull(v) }),
      );
      form.choice(parent, 'Hay', OPS, c.op, `${key}-op`, (v) => set({ ...c, op: op(v) }));
      form.number(parent, 'Cuántas', c.value, 0, LIMIT, `${key}-valor`, (n) =>
        set({ ...c, value: n }),
      );
      return;
    case 'resource':
      form.choice(parent, 'De', l.players, String(c.player), `${key}-jugador`, (v) =>
        set({ ...c, player: Number(v) }),
      );
      form.choice(parent, 'Recurso', l.resources, c.resource, `${key}-recurso`, (v) =>
        set({ ...c, resource: v }),
      );
      form.choice(parent, 'Tiene', OPS, c.op, `${key}-op`, (v) => set({ ...c, op: op(v) }));
      form.number(parent, 'Cantidad', c.value, 0, LIMIT, `${key}-valor`, (n) =>
        set({ ...c, value: n }),
      );
      return;
  }
}

function actionParams(
  parent: HTMLElement,
  form: PanelForm,
  l: Lists,
  a: MapAction,
  key: string,
  /** Qué trigger y qué acción es (para escribir el mensaje sin rehacer el panel). */
  [triggerIndex, actionIndex]: [number, number],
  set: (a: MapAction) => void,
): void {
  switch (a.type) {
    case 'spawn':
      form.choice(parent, 'De', l.playersAndNature, String(a.player), `${key}-jugador`, (v) =>
        set({ ...a, player: Number(v) }),
      );
      form.choice(parent, 'Tipo', l.units, a.kind, `${key}-tipo`, (v) => set({ ...a, kind: v }));
      form.number(parent, 'Cuántas', a.count, 1, MAX_SPAWN, `${key}-cuantas`, (n) =>
        set({ ...a, count: n }),
      );
      form.choice(parent, 'En', l.regions, a.region, `${key}-region`, (v) =>
        set({ ...a, region: v }),
      );
      return;
    case 'order':
      form.choice(parent, 'De', l.playersAndNature, String(a.player), `${key}-jugador`, (v) =>
        set({ ...a, player: Number(v) }),
      );
      form.choice(
        parent,
        'Tipo',
        [['', 'Cualquiera'], ...l.units],
        a.kind ?? '',
        `${key}-tipo`,
        (v) => set({ ...a, kind: orNull(v) }),
      );
      form.choice(
        parent,
        'Desde',
        [['', 'Cualquier sitio'], ...l.regions],
        a.from ?? '',
        `${key}-desde`,
        (v) => set({ ...a, from: orNull(v) }),
      );
      form.choice(parent, 'Hasta', l.regions, a.to, `${key}-hasta`, (v) => set({ ...a, to: v }));
      form.check(parent, 'Atacando por el camino', a.attack, `${key}-atacando`, (attack) =>
        set({ ...a, attack }),
      );
      return;
    case 'showObjective':
      form.choice(parent, 'Objetivo', l.objectives, a.objective, `${key}-objetivo`, (v) =>
        set({ ...a, objective: v }),
      );
      return;
    case 'message': {
      const words = form.text(a.text, 300, `${key}-texto`);
      words.setAttribute(
        'aria-label',
        `Mensaje de la acción ${actionIndex + 1} del trigger ${triggerIndex + 1}`,
      );
      words.addEventListener('input', () =>
        form.edit((d) => {
          const t = d.triggers[triggerIndex];
          if (!t) return d;
          const actions = t.actions.map((x, j) =>
            j === actionIndex && x.type === 'message'
              ? { ...x, text: words.value.trim() || x.text }
              : x,
          );
          return updateTrigger(d, triggerIndex, { ...t, actions });
        }),
      );
      parent.append(words);
      return;
    }
    case 'setVariable':
      form.choice(parent, 'Variable', l.variables, a.name, `${key}-variable`, (v) =>
        set({ ...a, name: v }),
      );
      form.choice(
        parent,
        'Cómo',
        [
          ['add', 'Sumar'],
          ['set', 'Poner a'],
        ],
        a.op,
        `${key}-op`,
        (v) => set({ ...a, op: v === 'set' ? 'set' : 'add' }),
      );
      form.number(parent, 'Valor', a.value, -LIMIT, LIMIT, `${key}-valor`, (n) =>
        set({ ...a, value: n }),
      );
      return;
    case 'enableTrigger':
      form.choice(parent, 'Trigger', l.triggers, a.trigger, `${key}-trigger`, (v) =>
        set({ ...a, trigger: v }),
      );
      form.choice(
        parent,
        'Qué',
        [
          ['si', 'Activarlo'],
          ['no', 'Desactivarlo'],
        ],
        a.enabled ? 'si' : 'no',
        `${key}-activar`,
        (v) => set({ ...a, enabled: v === 'si' }),
      );
      return;
    case 'dialog':
      form.choice(parent, 'Diálogo', l.dialogs, a.dialog, `${key}-dialogo`, (v) =>
        set({ ...a, dialog: v }),
      );
      return;
    case 'cinematic':
      form.choice(parent, 'Cinemática', l.cinematics, a.cinematic, `${key}-cinematica`, (v) =>
        set({ ...a, cinematic: v }),
      );
      return;
    case 'changeOwner':
      form.choice(parent, 'De', l.playersAndNature, String(a.player), `${key}-jugador`, (v) =>
        set({ ...a, player: Number(v) }),
      );
      form.choice(
        parent,
        'Tipo',
        [['', 'Cualquiera'], ...l.units, ...l.buildings],
        a.kind ?? '',
        `${key}-tipo`,
        (v) => set({ ...a, kind: orNull(v) }),
      );
      form.choice(
        parent,
        'Dónde',
        [['', 'Todo el mapa'], ...l.regions],
        a.region ?? '',
        `${key}-region`,
        (v) => set({ ...a, region: orNull(v) }),
      );
      form.choice(parent, 'Pasan a', l.players, String(a.to), `${key}-a`, (v) =>
        set({ ...a, to: Number(v) }),
      );
      form.check(parent, 'También los edificios', a.buildings, `${key}-edificios`, (buildings) =>
        set({ ...a, buildings }),
      );
      return;
    case 'transform':
      form.choice(parent, 'De', l.playersAndNature, String(a.player), `${key}-jugador`, (v) =>
        set({ ...a, player: Number(v) }),
      );
      form.choice(parent, 'Tipo', l.units, a.kind, `${key}-tipo`, (v) => set({ ...a, kind: v }));
      form.choice(
        parent,
        'Dónde',
        [['', 'Todo el mapa'], ...l.regions],
        a.region ?? '',
        `${key}-region`,
        (v) => set({ ...a, region: orNull(v) }),
      );
      form.choice(parent, 'Se convierte en', l.units, a.to, `${key}-en`, (v) =>
        set({ ...a, to: v }),
      );
      return;
    case 'terrain':
      form.choice(parent, 'En', l.regions, a.region, `${key}-region`, (v) =>
        set({ ...a, region: v }),
      );
      form.choice(
        parent,
        'Lo que sea',
        [['', 'Cualquier terreno'], ...l.terrains],
        a.from ?? '',
        `${key}-desde`,
        (v) => set({ ...a, from: orNull(v) }),
      );
      form.choice(parent, 'Pasa a', l.terrains, a.terrain, `${key}-terreno`, (v) =>
        set({ ...a, terrain: v }),
      );
      return;
    case 'building':
      form.choice(parent, 'De', l.players, String(a.player), `${key}-jugador`, (v) =>
        set({ ...a, player: Number(v) }),
      );
      form.choice(parent, 'Edificio', l.buildings, a.kind, `${key}-tipo`, (v) =>
        set({ ...a, kind: v }),
      );
      form.choice(parent, 'En', l.regions, a.region, `${key}-region`, (v) =>
        set({ ...a, region: v }),
      );
      return;
    case 'burn':
      form.choice(parent, 'En', l.regions, a.region, `${key}-region`, (v) =>
        set({ ...a, region: v }),
      );
      return;
    case 'resources':
      form.choice(parent, 'A', l.players, String(a.player), `${key}-jugador`, (v) =>
        set({ ...a, player: Number(v) }),
      );
      form.choice(parent, 'Recurso', l.resources, a.resource, `${key}-recurso`, (v) =>
        set({ ...a, resource: v }),
      );
      // Negativo: se lo quita (sin bajar de 0).
      form.number(
        parent,
        'Cantidad (− quita)',
        a.amount,
        -100_000,
        100_000,
        `${key}-cantidad`,
        (n) => set({ ...a, amount: n }),
      );
      return;
    case 'music':
      musicFields(parent, form, a.music, key, (music) => set({ ...a, music }));
      form.number(parent, 'Fundido (s)', a.fade, 0, MAX_MUSIC_FADE, `${key}-fundido`, (fade) =>
        set({ ...a, fade }),
      );
      return;
    case 'victory':
    case 'defeat':
      return;
  }
}
