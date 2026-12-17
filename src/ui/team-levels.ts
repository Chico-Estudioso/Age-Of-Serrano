import { parseMap } from '../data/map-format';
import { mergeMaps, planMerge, resolvedChoices } from '../editor/map-merge';
import { newMapId, type MapStore } from '../editor/map-store';
import { campaignMission } from '../editor/prefabs';
import type { Member } from '../team/team';
import {
  LEVEL_STATES,
  type LevelRequest,
  type LevelStore,
  localLevelMapId,
  newLevelId,
  newLevelRequest,
  sortLevels,
} from '../team/levels';
import { chooseChanges } from './merge-dialog';

/**
 * Los niveles en el panel del equipo (docs/TEAM_DESIGN.md, fase 3): el autor
 * encarga misiones y revisa las que llegan; cada colaborador abre la suya en el
 * editor, la guarda en la nube y la envía.
 */

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text: string, label?: string): HTMLButtonElement {
  const b = el('button', undefined, text);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  return b;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function when(ms: number): string {
  return new Date(ms).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
}

/** Lo común: las misiones del editor y cómo abrir un mapa en él. */
export interface LevelsDeps {
  levels: LevelStore;
  maps: () => Promise<MapStore | null>;
  /** Abre ese mapa en el editor (guardado con ese id, o como copia sin guardar con null). */
  openInEditor: (map: unknown, mapId: string | null) => void;
  /** ¿Hay ratón? El editor es solo de escritorio. */
  desktop: boolean;
  say: (text: string, problem?: boolean) => void;
  now: () => number;
}

export interface OwnerLevelsOptions extends LevelsDeps {
  members: () => readonly Member[];
}

/** Lo que ve el autor: encargar una misión, revisar las que llegan y quitarlas. */
export class OwnerLevels {
  readonly root: HTMLElement;
  private levels: LevelRequest[] = [];

  constructor(private readonly options: OwnerLevelsOptions) {
    this.root = el('section', 'team-section');
    this.root.setAttribute('aria-label', 'Niveles');
    void this.reload();
  }

  async reload(): Promise<void> {
    try {
      this.levels = sortLevels(await this.options.levels.all());
    } catch (error) {
      this.options.say(`No se pueden leer los niveles: ${message(error)}.`, true);
    }
    await this.render();
  }

  private async render(): Promise<void> {
    this.root.replaceChildren(el('h3', undefined, 'Niveles'), await this.assignBox(), this.list());
  }

  private async assignBox(): Promise<HTMLElement> {
    const form = el('form', 'team-subsection');
    form.setAttribute('aria-label', 'Encargar un nivel');
    form.append(el('h4', undefined, 'Encargar un nivel'));
    const makers = this.options.members().filter((m) => m.niveles);
    if (makers.length === 0) {
      form.append(
        el('p', 'team-help', 'Invita a alguien con permiso de niveles para encargárselos.'),
      );
      return form;
    }
    const who = el('select');
    who.setAttribute('aria-label', 'Para quién');
    for (const m of makers) who.append(new Option(m.name, m.email));
    const name = el('input');
    name.type = 'text';
    name.maxLength = 80;
    name.placeholder = 'Nombre de la misión';
    name.setAttribute('aria-label', 'Nombre de la misión');
    const base = el('select');
    base.setAttribute('aria-label', 'Partir de');
    base.append(new Option('Una misión nueva', ''));
    const store = await this.options.maps();
    for (const m of store ? await store.list() : [])
      base.append(new Option(`Mi mapa: ${m.name}`, m.id));
    const notes = el('textarea');
    notes.rows = 3;
    notes.maxLength = 500;
    notes.placeholder = 'Qué tiene que pasar en la misión, qué mapa, qué enemigos…';
    notes.setAttribute('aria-label', 'Notas del nivel');
    const row = el('div', 'team-row');
    row.append(who, name, base);
    const send = button('Encargar');
    send.type = 'submit';
    form.append(row, notes, send);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.assign(who.value, name.value, base.value, notes.value);
    });
    return form;
  }

  private async assign(
    para: string,
    nameText: string,
    origin: string,
    notes: string,
  ): Promise<void> {
    const name = nameText.trim();
    if (!name) {
      this.options.say('Ponle nombre a la misión.', true);
      return;
    }
    try {
      let json: string;
      if (origin) {
        const store = await this.options.maps();
        const raw = store ? await store.get(origin) : null;
        if (!raw) throw new Error('ese mapa ya no está en el editor');
        json = JSON.stringify({ ...parseMap(raw), name });
      } else {
        json = JSON.stringify(campaignMission(name));
      }
      const level = newLevelRequest({
        id: newLevelId(this.options.now(), Math.random()),
        para,
        name,
        notes,
        origin,
        now: this.options.now(),
      });
      await this.options.levels.assign(level, json);
      const person = this.options.members().find((m) => m.email === para);
      this.options.say(`Encargada «${name}» a ${person?.name ?? para}.`);
      await this.reload();
    } catch (error) {
      this.options.say(`No se ha podido encargar: ${message(error)}.`, true);
    }
  }

  private list(): HTMLElement {
    const box = el('div', 'team-subsection');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Niveles encargados');
    box.append(el('h4', undefined, `Encargados (${this.levels.length})`));
    if (this.levels.length === 0) box.append(el('p', 'team-help', 'Aún no has encargado ninguno.'));
    for (const level of this.levels) {
      const person = this.options.members().find((m) => m.email === level.para);
      const card = el('article', 'team-voice');
      card.setAttribute('aria-label', level.nombre);
      const head = el('div', 'team-character-head');
      head.append(
        el('b', undefined, level.nombre),
        el('small', `team-state team-state-${stateClass(level)}`, LEVEL_STATES[level.estado]),
      );
      card.append(
        head,
        el('small', undefined, `Para ${person?.name ?? level.para} · ${when(level.actualizada)}`),
      );
      if (level.notas) card.append(el('p', 'team-help', level.notas));
      if (level.respuesta) card.append(el('p', 'team-line', `«${level.respuesta}»`));
      const row = el('div', 'team-row');
      if (this.options.desktop) {
        const open = button('Abrir en el editor', `Abrir «${level.nombre}» en el editor`);
        open.addEventListener('click', () => void this.open(level));
        row.append(open);
      }
      if (level.estado === 'enviado') {
        const accept = button('Aceptar', `Aceptar «${level.nombre}»`);
        accept.addEventListener('click', () => void this.accept(level));
        const changes = button('Pedir cambios…', `Pedir cambios en «${level.nombre}»`);
        changes.addEventListener('click', () => {
          const comment = prompt('¿Qué hay que cambiar? (se lo dirá el panel)', '');
          if (comment !== null) void this.changes(level, comment);
        });
        row.append(accept, changes);
      }
      const remove = button('Quitar', `Quitar «${level.nombre}»`);
      remove.addEventListener('click', () => {
        if (!confirm(`¿Quitar «${level.nombre}» de la nube? Lo aceptado ya está en tu editor.`))
          return;
        void this.options.levels
          .remove(level)
          .then(() => this.reload())
          .catch((error: unknown) =>
            this.options.say(`No se ha podido quitar: ${message(error)}.`, true),
          );
      });
      row.append(remove);
      card.append(row);
      box.append(card);
    }
    return box;
  }

  /** La abre en el editor como copia sin guardar: para probarla antes de aceptarla. */
  private async open(level: LevelRequest): Promise<void> {
    try {
      this.options.openInEditor(JSON.parse(await this.options.levels.map(level)), null);
    } catch (error) {
      this.options.say(`No se puede abrir: ${message(error)}.`, true);
    }
  }

  /** La acepta: va a su editor (sobre el mapa del que partió, si lo había). */
  private async accept(level: LevelRequest): Promise<void> {
    try {
      const store = await this.options.maps();
      if (!store) throw new Error('este navegador no deja guardar mapas');
      let map = parseMap(JSON.parse(await this.options.levels.map(level)));
      // Si partió de un mapa suyo, se juntan: en lo que es distinto (puede que lo
      // hayas tocado después), eliges con qué te quedas, como en una pull request.
      const raw = level.origen ? await store.get(level.origen) : null;
      if (raw) {
        const before = parseMap(raw);
        const plan = planMerge(before, map);
        if (plan.conflicts.length > 0) {
          const person = this.options.members().find((m) => m.email === level.para);
          const who = person?.name ?? level.para;
          const chosen = await chooseChanges(
            [{ id: level.origen, name: before.name, conflicts: plan.conflicts }],
            {
              title: `Aceptar «${level.nombre}»`,
              intro: `Partió de tu mapa «${before.name}». Estas son las partes en que la de ${who} es distinta de la tuya: elige con cuál te quedas en cada una.`,
              mine: 'Lo tuyo',
              theirs: `Lo de ${who}`,
              confirm: 'Aceptar',
            },
          );
          if (!chosen) return;
          map = parseMap(mergeMaps(before, map, resolvedChoices(plan, chosen[level.origen] ?? {})));
        }
      }
      const id = raw ? level.origen : newMapId(this.options.now(), Math.random());
      await store.put(id, map, this.options.now());
      await this.options.levels.accept(level.id, this.options.now());
      this.options.say(`Aceptada «${level.nombre}»: ya está en tu editor.`);
      await this.reload();
    } catch (error) {
      this.options.say(`No se ha podido aceptar: ${message(error)}.`, true);
    }
  }

  private async changes(level: LevelRequest, comment: string): Promise<void> {
    try {
      await this.options.levels.changes(level.id, comment, this.options.now());
      this.options.say(`Pedidos cambios en «${level.nombre}».`);
      await this.reload();
    } catch (error) {
      this.options.say(`No se ha podido pedir: ${message(error)}.`, true);
    }
  }
}

/** Para los estilos: el color de cada estado. */
function stateClass(level: LevelRequest): string {
  return { asignado: 'pendiente', enviado: 'enviada', aceptado: 'aceptada', cambios: 'repetir' }[
    level.estado
  ];
}

export interface MemberLevelsOptions extends LevelsDeps {
  email: string;
}

/** Lo que ve un colaborador con permiso de niveles: sus misiones, para hacerlas y enviarlas. */
export class MemberLevels {
  readonly root: HTMLElement;
  private levels: LevelRequest[] = [];
  /** Cuándo guardó su copia en el editor cada una (o nada si no la tiene). */
  private copies = new Map<string, number>();

  constructor(private readonly options: MemberLevelsOptions) {
    this.root = el('section', 'team-section');
    this.root.setAttribute('aria-label', 'Tus niveles');
    void this.reload();
  }

  private async reload(): Promise<void> {
    try {
      this.levels = sortLevels(await this.options.levels.mine(this.options.email));
      const store = await this.options.maps();
      const saved = store ? await store.list() : [];
      this.copies = new Map(saved.map((m) => [m.id, m.savedAt]));
    } catch (error) {
      this.options.say(`No se pueden leer tus niveles: ${message(error)}.`, true);
    }
    this.render();
  }

  private render(): void {
    const intro =
      this.levels.length === 0
        ? 'Aún no te han encargado ningún nivel.'
        : this.options.desktop
          ? 'Ábrelo en el editor, hazlo y guárdalo (Ctrl+S). Luego, aquí, guárdalo en la nube o envíaselo al autor.'
          : 'El editor es de escritorio: abre el juego en un ordenador para hacer tus niveles.';
    this.root.replaceChildren(el('h3', undefined, 'Tus niveles'), el('p', 'team-help', intro));
    for (const level of this.levels) this.root.append(this.card(level));
  }

  private card(level: LevelRequest): HTMLElement {
    const card = el('article', 'team-voice');
    card.setAttribute('aria-label', level.nombre);
    const head = el('div', 'team-character-head');
    head.append(
      el('b', undefined, level.nombre),
      el('small', `team-state team-state-${stateClass(level)}`, LEVEL_STATES[level.estado]),
    );
    card.append(head);
    if (level.notas) card.append(el('p', 'team-help', `Lo que pide el autor: ${level.notas}`));
    if (level.estado === 'cambios' && level.comentario) {
      card.append(el('p', 'team-problem', `El autor dice: ${level.comentario}`));
    }
    const copy = this.copies.get(localLevelMapId(level.id));
    if (copy)
      card.append(el('small', undefined, `Tu copia en el editor: guardada el ${when(copy)}`));
    const editable = level.estado === 'asignado' || level.estado === 'cambios';
    if (!editable || !this.options.desktop) return card;
    const row = el('div', 'team-row');
    const open = button('Abrir en el editor', `Abrir «${level.nombre}» en el editor`);
    open.addEventListener('click', () => void this.open(level));
    row.append(open);
    if (copy) {
      const save = button('Guardar en la nube', `Guardar «${level.nombre}» en la nube`);
      save.addEventListener('click', () => void this.upload(level, null));
      const send = button('Enviar al autor', `Enviar «${level.nombre}» al autor`);
      send.addEventListener('click', () => {
        const note = prompt('¿Algo que decirle al autor? (puedes dejarlo en blanco)', '');
        if (note !== null) void this.upload(level, note);
      });
      row.append(save, send);
    }
    card.append(row);
    return card;
  }

  /** La abre en el editor: su copia si ya la tiene, si no, la de la nube. */
  private async open(level: LevelRequest): Promise<void> {
    try {
      const id = localLevelMapId(level.id);
      const store = await this.options.maps();
      const local = store ? await store.get(id) : null;
      if (local) {
        this.options.openInEditor(local, id);
        return;
      }
      const map = parseMap(JSON.parse(await this.options.levels.map(level)));
      if (store) await store.put(id, map, this.options.now());
      this.options.openInEditor(map, store ? id : null);
    } catch (error) {
      this.options.say(`No se puede abrir: ${message(error)}.`, true);
    }
  }

  /** Sube su copia a la nube; con `note` (aunque esté vacía), además la envía. */
  private async upload(level: LevelRequest, note: string | null): Promise<void> {
    try {
      const store = await this.options.maps();
      const raw = store ? await store.get(localLevelMapId(level.id)) : null;
      if (!raw) throw new Error('ábrela en el editor y guárdala primero');
      const json = JSON.stringify(parseMap(raw));
      if (note === null) {
        await this.options.levels.save(level, json, this.options.now());
        this.options.say(`Guardada en la nube: «${level.nombre}».`);
      } else {
        await this.options.levels.send(level, json, note, this.options.now());
        this.options.say(`Enviada al autor: «${level.nombre}».`);
      }
      await this.reload();
    } catch (error) {
      this.options.say(`No se ha podido subir: ${message(error)}.`, true);
    }
  }
}
