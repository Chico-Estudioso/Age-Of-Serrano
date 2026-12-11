import { CATALOG } from '../data/catalog';
import type { MapFile } from '../data/map-format';
import type { MediaStore } from '../game/media-store';
import { button, element, field, select } from './dom';
import { cinematicItems, type CinematicTools } from './cinematic-panel';
import { characterItems, dialogItems } from './dialog-panel';
import { type ForcesTools, playerItems } from './players-panel';
import { triggerSummary } from './trigger-doc';
import { applyTemplate, MISSION_TEMPLATES, type TemplateId } from './mission-templates';
import { LIMIT, OPS, triggerItems, variableItems } from './trigger-panel';
import {
  addDefeat,
  addObjective,
  type DefeatType,
  type MapDefeat,
  type MapObjective,
  newObjective,
  objectiveText,
  type ObjectiveType,
  removeDefeat,
  removeObjective,
  removeRegion,
  renameRegion,
  updateDefeat,
  updateInfo,
  updateObjective,
} from './mission-doc';
import { libraryTracks } from './music-library';
import { musicItems } from './music-panel';

/** Lo que se lee de cada tipo de objetivo y de derrota en el panel. */
export const OBJECTIVE_TYPES: readonly [ObjectiveType, string][] = [
  ['conquer', 'Derrotar a un jugador'],
  ['destroy', 'Destruir un tipo'],
  ['build', 'Construir'],
  ['units', 'Tener tropas'],
  ['gather', 'Reunir un recurso'],
  ['reach', 'Llegar a una región'],
  ['survive', 'Resistir'],
  ['variable', 'Que una variable llegue a un valor'],
];
const DEFEAT_TYPES: readonly [DefeatType, string][] = [
  ['timeLimit', 'Límite de tiempo'],
  ['lose', 'Perder un tipo'],
];

/** Piezas del formulario del panel, para las partes que van en otro archivo (triggers y diálogos). */
export interface PanelForm {
  /** El mapa tal como está ahora (con lo escrito, que no rehace el panel). */
  current(): MapFile;
  /** Las voces y retratos guardados en el navegador (null si no deja). */
  media(): Promise<MediaStore | null>;
  /** Las pistas de música subidas al navegador (las del juego van aparte). */
  tracks(): readonly string[];
  /** Vuelve a mirar las pistas del navegador (tras subir una). */
  refreshTracks(): Promise<void>;
  /** Un cambio que rehace el panel (listas, casillas, añadir y quitar). */
  update(change: (doc: MapFile) => MapFile): void;
  /** Un cambio al escribir: no rehace el panel. */
  edit(change: (doc: MapFile) => MapFile): void;
  choice(
    parent: HTMLElement,
    label: string,
    options: readonly (readonly [string, string])[],
    value: string,
    key: string,
    onChange: (value: string) => void,
  ): void;
  number(
    parent: HTMLElement,
    label: string,
    value: number,
    min: number,
    max: number,
    key: string,
    onChange: (value: number) => void,
  ): void;
  check(
    parent: HTMLElement,
    label: string,
    checked: boolean,
    key: string,
    onChange: (checked: boolean) => void,
  ): void;
  text(value: string, maxLength: number, key: string): HTMLInputElement;
}

interface PanelCallbacks {
  /** Lo del editor para las cinemáticas: su línea de tiempo, verlas y elegir puntos. */
  cinematics: CinematicTools;
  /** Lo del editor para las tropas de inicio: ponerlas y verlas en el mapa. */
  forces: ForcesTools;
  /** El mapa tal como está ahora (lo pueden haber cambiado otras herramientas). */
  current(): MapFile;
  /** Las voces y retratos guardados en el navegador (null si no deja). */
  media(): Promise<MediaStore | null>;
  /**
   * El mapa ha cambiado desde el panel. `key`, al escribir: los cambios seguidos
   * en el mismo campo son un solo paso de deshacer.
   */
  change(next: MapFile, key?: string): void;
}

/**
 * Panel de la derecha: datos del mapa, jugadores, regiones, objetivos,
 * derrota, personajes, diálogos, variables y triggers. Se rehace al añadir o
 * quitar algo y al cambiar una lista; al escribir, solo cambia el mapa (para
 * no perder lo que se escribe).
 */
export class MissionPanel {
  readonly root = element('aside', 'editor-mission');
  /** Qué secciones están abiertas (se mantienen al rehacer el panel). */
  private readonly open = new Set(['jugadores', 'objetivos']);
  /** La plantilla elegida y lo que dijo la última puesta (se mantienen al rehacer el panel). */
  private template: TemplateId = MISSION_TEMPLATES[0]!.id;
  private templateNote = '';
  /** Las pistas de música del navegador (se miran al abrir y al subir una). */
  private library: string[] = [];
  private readonly form: PanelForm = {
    current: () => this.callbacks.current(),
    media: () => this.callbacks.media(),
    tracks: () => this.library,
    refreshTracks: () => this.refreshTracks(),
    update: (change) => this.update(change),
    edit: (change) => this.edit(change),
    choice: (...args) => this.choice(...args),
    number: (...args) => this.number(...args),
    check: (parent, label, checked, key, onChange) => {
      const box = element('input');
      box.type = 'checkbox';
      box.checked = checked;
      box.dataset.key = key;
      box.addEventListener('change', () => onChange(box.checked));
      const wrap = element('label', 'editor-check');
      wrap.append(box, document.createTextNode(label));
      parent.append(wrap);
    },
    text,
  };

  constructor(private readonly callbacks: PanelCallbacks) {
    this.root.setAttribute('aria-label', 'Jugadores y misión');
    this.root.hidden = true;
    void this.refreshTracks();
  }

  private async refreshTracks(): Promise<void> {
    const tracks = await libraryTracks(await this.callbacks.media());
    if (tracks.join() === this.library.join()) return;
    this.library = tracks;
    if (this.root.childElementCount > 0) this.render(this.callbacks.current());
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  set visible(value: boolean) {
    this.root.hidden = !value;
  }

  /** Rehace el panel con el mapa y devuelve el foco a donde estaba. */
  render(doc: MapFile): void {
    const focused = (document.activeElement as HTMLElement | null)?.dataset?.key;
    const scroll = this.root.scrollTop;
    this.root.replaceChildren(
      this.section('mapa', 'Mapa', this.info(doc)),
      this.section('musica', 'Música', musicItems(doc, this.form)),
      this.section('plantilla', 'Plantilla de misión', this.templates()),
      this.section(
        'jugadores',
        `Bandos y jugadores (${doc.players.length})`,
        playerItems(doc, this.form, this.callbacks.forces),
      ),
      this.section('regiones', `Regiones (${doc.regions.length})`, this.regions(doc)),
      this.section('objetivos', `Objetivos (${doc.objectives.length})`, this.objectives(doc)),
      this.section('derrota', `Derrota (${doc.defeat.length})`, this.defeat(doc)),
      this.section(
        'personajes',
        `Personajes (${doc.characters.length})`,
        characterItems(doc, this.form),
      ),
      this.section('dialogos', `Diálogos (${doc.dialogs.length})`, dialogItems(doc, this.form)),
      this.section(
        'cinematicas',
        `Cinemáticas (${doc.cinematics.length})`,
        cinematicItems(doc, this.form, this.callbacks.cinematics),
      ),
      this.section(
        'variables',
        `Variables (${Object.keys(doc.variables).length})`,
        variableItems(doc, this.form),
      ),
      this.section('triggers', `Triggers (${doc.triggers.length})`, triggerItems(doc, this.form)),
    );
    this.root.scrollTop = scroll;
    if (focused) this.focus(focused);
  }

  /**
   * Pone el foco en un campo (por su `data-key`) y abre su sección. Con
   * `selectAll`, lo que se escriba sustituye a lo que había (un nombre nuevo).
   */
  focus(key: string, selectAll = false): void {
    const el = this.root.querySelector<HTMLElement>(`[data-key="${key}"]`);
    const details = el?.closest('details');
    if (details && !details.open) details.open = true;
    el?.focus();
    if (selectAll && el instanceof HTMLInputElement) el.select();
  }

  /** Deja abiertas estas secciones (por su id) la próxima vez que se dibuje el panel. */
  openSections(...ids: string[]): void {
    for (const id of ids) this.open.add(id);
  }

  /** Abre una sección y la deja a la vista (el panel ya dibujado). */
  reveal(id: string): void {
    this.open.add(id);
    const details = this.root.querySelector<HTMLDetailsElement>(`[data-section="${id}"]`);
    if (!details) return;
    details.open = true;
    details.scrollIntoView({ block: 'start' });
  }

  /**
   * Las plantillas de misión (src/editor/mission-templates.ts): elegir una y
   * ponerla en el mapa. Se deshace con Ctrl+Z, como todo.
   */
  private templates(): HTMLElement[] {
    const intro = element('p', 'editor-note');
    intro.textContent =
      'Pone en el mapa lo de un tipo de misión, ya enlazado: regiones, objetivos, derrota y ' +
      'triggers. Cambia los objetivos y la derrota por los suyos (Ctrl+Z lo deshace). ' +
      'Recetas y más ideas: docs/GUIA_CAMPANA.md.';
    const line = element('div', 'editor-line');
    const pick = select(
      MISSION_TEMPLATES.map((t) => [t.id, t.name]),
      this.template,
    );
    pick.dataset.key = 'plantilla';
    pick.setAttribute('aria-label', 'Plantilla de misión');
    const help = element('p', 'editor-note');
    const describe = () => {
      help.textContent = MISSION_TEMPLATES.find((t) => t.id === pick.value)?.help ?? '';
    };
    describe();
    pick.addEventListener('change', () => {
      this.template = pick.value as TemplateId;
      describe();
    });
    const put = button('Poner la plantilla');
    put.dataset.key = 'plantilla-poner';
    put.addEventListener('click', () => {
      const current = this.form.current();
      if (
        current.objectives.length + current.defeat.length > 0 &&
        !confirm(
          'La plantilla cambia los objetivos y la derrota de este mapa por los suyos. ¿Seguir?',
        )
      ) {
        return;
      }
      const result = applyTemplate(current, this.template);
      if ('problem' in result) {
        this.templateNote = result.problem;
        this.form.update((d) => d);
        return;
      }
      this.templateNote = `Puesta: ${result.summary} Las regiones se ven en el mapa en amarillo: si no están donde quieres, dibuja otras y cámbialas en los objetivos y los triggers.`;
      this.openSections('regiones', 'objetivos', 'triggers');
      this.form.update(() => result.doc);
    });
    line.append(pick, put);
    const out: HTMLElement[] = [intro, line, help];
    if (this.templateNote) {
      const note = element('p', 'editor-note');
      note.textContent = this.templateNote;
      out.push(note);
    }
    return out;
  }

  private section(id: string, title: string, body: HTMLElement[]): HTMLElement {
    const details = element('details', 'editor-section');
    details.dataset.section = id;
    details.open = this.open.has(id);
    details.addEventListener('toggle', () => {
      if (details.open) this.open.add(id);
      else this.open.delete(id);
    });
    const summary = element('summary');
    summary.textContent = title;
    details.append(summary, ...body);
    return details;
  }

  /** Un cambio que no rehace el panel (al escribir): solo pone al día los textos que dependen de él. */
  private edit(change: (doc: MapFile) => MapFile): void {
    const next = change(this.callbacks.current());
    const field = (document.activeElement as HTMLElement | null)?.dataset?.key ?? '';
    this.callbacks.change(next, `escribir:${field}`);
    this.syncLabels(next);
  }

  /**
   * Al escribir el nombre de un jugador, una región, un personaje o un diálogo
   * cambian los objetivos que los nombran y las listas donde se eligen. Se cambian ahí mismo, sin rehacer
   * el panel: rehacerlo a medio clic se comería el clic.
   */
  private syncLabels(doc: MapFile): void {
    // El resumen en palabras de cada trigger también nombra jugadores, regiones y mensajes.
    doc.triggers.forEach((t, k) => {
      const summary = this.root.querySelector<HTMLElement>(`[data-summary="${k}"]`);
      if (summary) summary.textContent = triggerSummary(doc, t);
    });
    doc.objectives.forEach((o, k) => {
      const input = this.root.querySelector<HTMLInputElement>(`[data-key="objetivo-${k}-texto"]`);
      if (input && input !== document.activeElement && input.value !== o.text) input.value = o.text;
    });
    const names = new Map([
      ...doc.players.map((p): [string, string] => [`jugador:${p.id}`, p.name]),
      ...doc.regions.map((r): [string, string] => [`region:${r.id}`, r.name]),
      ...doc.characters.map((c): [string, string] => [`personaje:${c.id}`, c.name]),
      ...doc.dialogs.map((d): [string, string] => [`dialogo:${d.id}`, d.name || d.id]),
    ]);
    const prefixes = ['jugador', 'region', 'personaje', 'dialogo'];
    for (const el of this.root.querySelectorAll<HTMLSelectElement>(
      prefixes.map((p) => `select[data-key$="-${p}"]`).join(', '),
    )) {
      const prefix = prefixes.find((p) => el.dataset.key?.endsWith(`-${p}`));
      for (const option of el.options) {
        const name = names.get(`${prefix}:${option.value}`);
        if (name !== undefined) option.textContent = name;
      }
    }
  }

  /** Un cambio que rehace el panel (listas, casillas, añadir y quitar). */
  private update(change: (doc: MapFile) => MapFile): void {
    const next = change(this.callbacks.current());
    this.callbacks.change(next);
    this.render(next);
  }

  private info(doc: MapFile): HTMLElement[] {
    const box = element('div', 'editor-params');
    const description = field(box, 'Descripción', element('textarea'));
    description.dataset.key = 'descripcion';
    description.maxLength = 500;
    description.rows = 3;
    description.value = doc.description;
    description.addEventListener('input', () =>
      this.edit((d) => updateInfo(d, { description: description.value })),
    );
    const author = field(box, 'Autor', text(doc.author, 60, 'autor'));
    author.addEventListener('input', () =>
      this.edit((d) => updateInfo(d, { author: author.value.trim() })),
    );
    const fog = element('input');
    fog.type = 'checkbox';
    fog.dataset.key = 'niebla';
    fog.checked = doc.fog;
    fog.addEventListener('change', () => this.update((d) => updateInfo(d, { fog: fog.checked })));
    field(box, 'Niebla de guerra', fog).parentElement?.classList.add('editor-check');
    return [box];
  }

  private regions(doc: MapFile): HTMLElement[] {
    if (doc.regions.length === 0) {
      const empty = element('p', 'editor-note');
      empty.textContent = 'Dibuja una con la herramienta Región (R): arrastra sobre el mapa.';
      return [empty];
    }
    return doc.regions.map((r) => {
      const line = element('div', 'editor-line');
      const name = text(r.name, 40, `region-${r.id}`);
      name.setAttribute('aria-label', `Nombre de la región ${r.id}`);
      name.addEventListener('input', () =>
        this.edit((d) => renameRegion(d, r.id, name.value.trim() || r.id)),
      );
      const where = element('span', 'editor-note');
      where.textContent = `(${r.x}, ${r.y}) ${r.width} x ${r.height}`;
      const remove = button('Quitar');
      remove.dataset.key = `region-${r.id}-quitar`;
      remove.addEventListener('click', () => this.update((d) => removeRegion(d, r.id)));
      line.append(name, where, remove);
      return line;
    });
  }

  private objectives(doc: MapFile): HTMLElement[] {
    const items = doc.objectives.map((o, index) => this.objective(doc, o, index));
    if (items.length === 0) {
      const empty = element('p', 'editor-note');
      empty.textContent = 'Sin objetivos es un mapa libre: se gana conquistando.';
      items.push(empty);
    }
    const add = element('div', 'editor-line');
    const type = select(
      OBJECTIVE_TYPES.map(([t, name]) => [t, name]),
      'build',
    );
    type.dataset.key = 'objetivo-tipo';
    type.setAttribute('aria-label', 'Tipo de objetivo');
    for (const option of type.options) {
      option.disabled = newObjective(doc, option.value as ObjectiveType) === null;
    }
    const addButton = button('Añadir objetivo');
    addButton.dataset.key = 'objetivo-anadir';
    addButton.addEventListener('click', () =>
      this.update((d) => addObjective(d, type.value as ObjectiveType)),
    );
    add.append(type, addButton);
    return [...items, add];
  }

  private objective(doc: MapFile, o: MapObjective, index: number): HTMLElement {
    const item = element('div', 'editor-item-box');
    const key = `objetivo-${index}`;
    const set = (next: MapObjective) => this.update((d) => updateObjective(d, index, next));
    const head = element('div', 'editor-line');
    const title = element('strong');
    title.textContent = OBJECTIVE_TYPES.find(([t]) => t === o.type)?.[1] ?? o.type;
    const optional = element('input');
    optional.type = 'checkbox';
    optional.checked = o.optional;
    optional.dataset.key = `${key}-secundario`;
    optional.addEventListener('change', () => set({ ...o, optional: optional.checked }));
    const optionalLabel = element('label', 'editor-check');
    optionalLabel.append(optional, document.createTextNode('Secundario'));
    const remove = button('Quitar');
    remove.dataset.key = `${key}-quitar`;
    remove.addEventListener('click', () => this.update((d) => removeObjective(d, index)));
    head.append(title, optionalLabel);
    // Escondido: no se ve ni cuenta hasta que un trigger lo enseña.
    this.form.check(head, 'Escondido', o.hidden, `${key}-escondido`, (hidden) =>
      set({ ...o, hidden }),
    );
    head.append(remove);

    const words = text(o.text, 120, `${key}-texto`);
    words.setAttribute('aria-label', `Texto del objetivo ${index + 1}`);
    words.addEventListener('input', () =>
      this.edit((d) => {
        const current = d.objectives[index];
        if (!current) return d;
        // Vacío no vale: vuelve el texto que sale solo.
        const value = words.value.trim() === '' ? objectiveText(d, current) : words.value;
        return updateObjective(d, index, { ...current, text: value });
      }),
    );

    const params = element('div', 'editor-params');
    const rivals = doc.players.slice(1).map((p): [string, string] => [String(p.id), p.name]);
    const kinds = kindOptions();
    switch (o.type) {
      case 'conquer':
        this.choice(params, 'Jugador', rivals, String(o.player), `${key}-jugador`, (v) =>
          set({ ...o, player: Number(v) }),
        );
        break;
      case 'destroy':
        this.choice(params, 'Jugador', rivals, String(o.player), `${key}-jugador`, (v) =>
          set({ ...o, player: Number(v) }),
        );
        this.choice(params, 'Tipo', kinds, o.kind, `${key}-tipo`, (v) => set({ ...o, kind: v }));
        break;
      case 'build':
        this.choice(
          params,
          'Edificio',
          Object.values(CATALOG.buildings).map((b) => [b.id, b.name]),
          o.kind,
          `${key}-edificio`,
          (v) => set({ ...o, kind: v }),
        );
        this.number(params, 'Cuántos', o.count, 1, 100, `${key}-cuantos`, (n) =>
          set({ ...o, count: n }),
        );
        break;
      case 'units':
        this.choice(
          params,
          'Tropa',
          Object.values(CATALOG.units)
            .filter((u) => !u.animal)
            .map((u): [string, string] => [u.id, u.name]),
          o.kind,
          `${key}-tropa`,
          (v) => set({ ...o, kind: v }),
        );
        this.number(params, 'Cuántas', o.count, 1, 200, `${key}-cuantas`, (n) =>
          set({ ...o, count: n }),
        );
        break;
      case 'gather':
        this.choice(
          params,
          'Recurso',
          CATALOG.resources.map((r) => [r.id, r.name]),
          o.resource,
          `${key}-recurso`,
          (v) => set({ ...o, resource: v }),
        );
        this.number(params, 'Cantidad', o.amount, 1, 100_000, `${key}-cantidad`, (n) =>
          set({ ...o, amount: n }),
        );
        break;
      case 'reach':
        this.choice(
          params,
          'Región',
          doc.regions.map((r) => [r.id, r.name]),
          o.region,
          `${key}-region`,
          (v) => set({ ...o, region: v }),
        );
        this.choice(
          params,
          'Con',
          [
            ['', 'Cualquier unidad'],
            ...Object.values(CATALOG.units)
              .filter((u) => !u.animal)
              .map((u): [string, string] => [u.id, u.name]),
          ],
          o.kind ?? '',
          `${key}-con`,
          (v) => set({ ...o, kind: v || null }),
        );
        break;
      case 'survive':
        this.number(params, 'Minutos', o.minutes, 1, 600, `${key}-minutos`, (n) =>
          set({ ...o, minutes: n }),
        );
        break;
      case 'variable':
        this.choice(
          params,
          'Variable',
          Object.keys(doc.variables).map((v): [string, string] => [v, v]),
          o.name,
          `${key}-variable`,
          (v) => set({ ...o, name: v }),
        );
        this.choice(params, 'Es', OPS, o.op, `${key}-op`, (v) =>
          set({ ...o, op: v as typeof o.op }),
        );
        this.number(params, 'Valor', o.value, -LIMIT, LIMIT, `${key}-valor`, (n) =>
          set({ ...o, value: n }),
        );
        break;
    }
    item.append(head, words, params);
    return item;
  }

  private defeat(doc: MapFile): HTMLElement[] {
    const items = doc.defeat.map((d, index) => {
      const line = element('div', 'editor-line');
      const key = `derrota-${index}`;
      const set = (next: MapDefeat) => this.update((m) => updateDefeat(m, index, next));
      if (d.type === 'timeLimit') {
        this.number(
          line,
          'Se acaba el tiempo en el minuto',
          d.minutes,
          1,
          600,
          `${key}-minutos`,
          (n) => set({ ...d, minutes: n }),
        );
      } else {
        this.choice(line, 'Si pierde todo lo de', kindOptions(), d.kind, `${key}-tipo`, (v) =>
          set({ ...d, kind: v }),
        );
      }
      const remove = button('Quitar');
      remove.dataset.key = `${key}-quitar`;
      remove.addEventListener('click', () => this.update((m) => removeDefeat(m, index)));
      line.append(remove);
      return line;
    });
    const note = element('p', 'editor-note');
    note.textContent =
      doc.objectives.length === 0
        ? 'Sin objetivos no hay misión: la derrota es quedarse sin nada.'
        : 'Además de quedarse sin nada, quien juega pierde si:';
    const add = element('div', 'editor-line');
    const type = select(
      DEFEAT_TYPES.map(([t, name]) => [t, name]),
      'timeLimit',
    );
    type.setAttribute('aria-label', 'Tipo de derrota');
    type.dataset.key = 'derrota-tipo';
    const addButton = button('Añadir derrota');
    addButton.dataset.key = 'derrota-anadir';
    addButton.addEventListener('click', () =>
      this.update((m) => addDefeat(m, type.value as DefeatType)),
    );
    add.append(type, addButton);
    return [note, ...items, add];
  }

  private choice(
    parent: HTMLElement,
    label: string,
    options: readonly (readonly [string, string])[],
    value: string,
    key: string,
    onChange: (value: string) => void,
  ): void {
    // Si ya no existe (un jugador o una región que se han quitado), se ve que falta.
    const known = options.some(([v]) => v === value);
    const el = select(known ? options : [[value, `${value} (ya no está)`], ...options], value);
    el.dataset.key = key;
    el.addEventListener('change', () => onChange(el.value));
    field(parent, label, el);
  }

  private number(
    parent: HTMLElement,
    label: string,
    value: number,
    min: number,
    max: number,
    key: string,
    onChange: (value: number) => void,
  ): void {
    const el = element('input');
    el.type = 'number';
    el.min = String(min);
    el.max = String(max);
    el.value = String(value);
    el.dataset.key = key;
    el.addEventListener('change', () => {
      const n = Math.round(Number(el.value));
      if (Number.isFinite(n) && el.value !== '') onChange(Math.min(max, Math.max(min, n)));
      else el.value = String(value);
    });
    field(parent, label, el);
  }
}

/** Unidades y edificios, para destruir o para perder. */
function kindOptions(): [string, string][] {
  return [
    ...Object.values(CATALOG.buildings).map((b): [string, string] => [b.id, b.name]),
    ...Object.values(CATALOG.units)
      .filter((u) => !u.animal)
      .map((u): [string, string] => [u.id, u.name]),
  ];
}

function text(value: string, maxLength: number, key: string): HTMLInputElement {
  const input = element('input');
  input.type = 'text';
  input.maxLength = maxLength;
  input.value = value;
  input.dataset.key = key;
  // Intro o Escape: listo, las teclas vuelven a ser atajos.
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === 'Escape') input.blur();
  });
  return input;
}
