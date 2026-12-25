import { commandPicture, statIcon } from '../game/hud-icons';
import {
  type CommandView,
  type HudModel,
  iconUrl,
  type PlacementHint,
  type QueueItemView,
  type ResourceView,
  type SelectionView,
} from '../game/hud-model';
import { HelpCard } from './help-card';

export interface HudCallbacks {
  /** Se ha pulsado un botón de la botonera. */
  onCommand(commandId: string): void;
  /** Se ha tocado un tipo del panel de grupo: dejar solo ese tipo o, con `remove`, quitarlo. */
  onSelectKind(kind: string, remove: boolean): void;
  /** Se ha tocado una unidad de la cola del edificio: quitarla (se devuelve lo que costó). */
  onCancelTrain(index: number): void;
}

/** Retrato de un tipo de unidad con el color de su dueño (URL de imagen), o null. */
export type PortraitSource = (kind: string, owner: number, look?: string) => string | null;

/**
 * HUD en HTML sobre el lienzo: barra de recursos arriba, panel de selección
 * abajo en el centro y botonera de 4 x 3 abajo a la derecha. Los botones y los
 * datos son dibujos; su nombre y lo que hacen, en la tarjeta de `help`. Solo toca
 * el DOM cuando cambia lo que muestra.
 */
export class Hud {
  /** La tarjeta que explica cada icono (también la usan los botones rápidos). */
  readonly help = new HelpCard();
  private readonly resources: HTMLElement;
  private readonly selection: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly grid: HTMLElement;
  private readonly buttons: HTMLButtonElement[] = [];
  private shown = { resources: '', selection: '', commands: '', hint: '' };
  private commands: (CommandView | null)[] = [];

  constructor(
    private readonly root: HTMLElement,
    private readonly callbacks: HudCallbacks,
    private readonly portrait: PortraitSource,
    /** De quién son los botones: los retratos salen con su color. */
    private readonly viewer: number,
  ) {
    root.replaceChildren();
    this.resources = element('div', 'hud-resources');
    this.resources.setAttribute('role', 'status');
    this.resources.setAttribute('aria-label', 'Recursos');
    this.selection = element('section', 'hud-selection');
    this.selection.setAttribute('aria-label', 'Selección');
    this.hint = element('div', 'hud-hint');
    this.hint.setAttribute('role', 'status');
    this.hint.hidden = true;
    const grid = element('div', 'hud-commands');
    this.grid = grid;
    grid.setAttribute('role', 'toolbar');
    grid.setAttribute('aria-label', 'Órdenes');
    for (let slot = 0; slot < 12; slot++) {
      const button = element('button', 'hud-command');
      button.type = 'button';
      button.disabled = true;
      // Que el botón no se quede con el foco: si no, Espacio o Intro lo volverían a pulsar.
      button.addEventListener('mousedown', (e) => e.preventDefault());
      button.addEventListener('click', () => {
        const command = this.commands[slot];
        if (command?.enabled) this.callbacks.onCommand(command.id);
      });
      this.buttons.push(button);
      grid.append(button);
    }
    // Sin nada elegido, en lugar de doce huecos vacíos: un escudo y qué hacer.
    const idle = element('p', 'hud-idle');
    idle.setAttribute('aria-hidden', 'true');
    idle.textContent = 'Elige una unidad o un edificio para darle órdenes';
    grid.append(idle);
    root.append(this.resources, this.selection, this.hint, grid);
    this.help.watch(this.resources);
    this.help.watch(this.selection);
    this.help.watch(grid);
  }

  /** Lleva las instrucciones al colocar un edificio a otro sitio (con los avisos de arriba). */
  placeHint(host: HTMLElement): void {
    host.append(this.hint);
  }

  set visible(value: boolean) {
    this.root.hidden = !value;
  }

  /** Orden activa en la tecla de la botonera (Q…V), o null. */
  commandForKey(key: string): string | null {
    const command = this.commands.find((c) => c?.key === key.toUpperCase());
    return command?.enabled ? command.id : null;
  }

  render(model: HudModel): void {
    const resources = JSON.stringify([model.resources, model.population, model.age]);
    if (resources !== this.shown.resources) {
      this.shown.resources = resources;
      this.renderResources(model);
      this.help.refresh();
    }
    // Con los retratos que faltan por cargar: al llegar su dibujo, se pone.
    const selection = JSON.stringify([
      model.selection,
      portraitKinds(model.selection).map((of) => this.portrait(...of) !== null),
    ]);
    if (selection !== this.shown.selection) {
      this.shown.selection = selection;
      this.renderSelection(model.selection, model.resources);
      this.help.refresh();
    }
    const hint = JSON.stringify(model.placement);
    if (hint !== this.shown.hint) {
      this.shown.hint = hint;
      this.renderHint(model.placement);
    }
    const commands = JSON.stringify([
      model.commands,
      model.commands.map((c) => {
        const picture = c && commandPicture(c.id);
        return (
          !picture || 'icon' in picture || this.portrait(picture.portrait, this.viewer) !== null
        );
      }),
    ]);
    if (commands !== this.shown.commands) {
      this.shown.commands = commands;
      this.commands = model.commands;
      this.renderCommands(model.commands);
      this.help.refresh();
    }
    this.grid.classList.toggle(
      'hud-commands-idle',
      model.selection.type === 'none' && model.commands.every((c) => !c),
    );
  }

  /** Instrucciones de arriba mientras se coloca un edificio, con el motivo si no se puede ahí. */
  private renderHint(hint: PlacementHint | null): void {
    this.hint.hidden = hint === null;
    if (!hint) {
      this.hint.replaceChildren();
      return;
    }
    const text = element('span');
    text.textContent = hint.text;
    this.hint.replaceChildren(text);
    this.hint.classList.toggle('hud-hint-problem', hint.problem !== null);
    if (hint.problem) {
      const problem = element('strong', 'hud-hint-reason');
      problem.textContent = `Aquí no: ${hint.problem}`;
      this.hint.append(problem);
    }
  }

  private renderResources(model: HudModel): void {
    const items = model.resources.map((r) => {
      const item = element('span', 'hud-resource');
      item.dataset.resource = r.id;
      this.help.set(item, { title: r.name });
      item.setAttribute('aria-label', `${r.name}: ${r.amount}`);
      const amount = element('b');
      amount.textContent = String(r.amount);
      item.append(icon(r.icon, 'hud-resource-icon'), amount);
      return item;
    });
    const { used, cap } = model.population;
    const limited = Number.isFinite(cap);
    const population = element('span', 'hud-resource hud-population');
    this.help.set(population, {
      title: 'Población',
      lines: limited ? ['ocupada / máxima', 'más casas, más sitio'] : [],
    });
    population.classList.toggle('hud-population-full', limited && used >= cap);
    population.setAttribute(
      'aria-label',
      limited ? `Población: ${used} de ${cap}` : `Población: ${used}`,
    );
    population.dataset.resource = 'poblacion';
    const amount = element('b');
    amount.textContent = limited ? `${used}/${cap}` : String(used);
    population.append(icon(iconUrl('poblacion'), 'hud-resource-icon'), amount);
    if (model.age === null) {
      this.resources.replaceChildren(...items, population);
      return;
    }
    const age = element('span', 'hud-age');
    this.help.set(age, { title: model.age, lines: ['la edad en la que estás'] });
    age.setAttribute('aria-label', `Edad: ${model.age}`);
    if (model.ageId) age.append(icon(iconUrl(model.ageId), 'hud-age-icon'));
    age.append(model.age);
    this.resources.replaceChildren(...items, population, age);
  }

  private renderSelection(view: SelectionView, resources: readonly ResourceView[]): void {
    this.selection.hidden = view.type === 'none';
    if (view.type === 'none') {
      this.selection.replaceChildren();
      return;
    }
    if (view.type === 'single') {
      const header = element('div', 'hud-single');
      header.append(this.portraitImage(view.kind, view.owner, view.name, view.look));
      const info = element('div', 'hud-single-info');
      // El nombre y, en la misma línea, qué es (de su ficha): una fila menos.
      const title = element('div', 'hud-title');
      const name = element('h2', 'hud-name');
      name.textContent = view.name;
      title.append(name);
      if (view.role) {
        const role = element('span', 'hud-role');
        role.textContent = view.role;
        title.append(role);
      }
      info.append(title);
      if (view.summary) {
        const summary = element('p', 'hud-summary');
        summary.textContent = view.summary;
        info.append(summary);
      }
      const stats = element('dl', 'hud-stats');
      for (const stat of view.stats) {
        const url = statIcon(stat.label, resources);
        const item = element('div', 'hud-stat');
        // Con icono, el nombre se queda para la tarjeta y los lectores de pantalla.
        const dt = element('dt', url ? 'hud-hidden' : undefined);
        dt.textContent = stat.label;
        const dd = element('dd');
        dd.textContent = stat.value;
        if (url) item.append(icon(url, 'hud-stat-icon'));
        item.append(dt, dd);
        this.help.set(item, { title: stat.label, lines: [stat.value] });
        stats.append(item);
      }
      info.append(stats);
      header.append(info);
      if (view.queue) this.selection.replaceChildren(header, this.queueRow(view.owner, view.queue));
      else this.selection.replaceChildren(header);
      return;
    }
    const title = element('h2', 'hud-name');
    title.textContent = `${view.total} ${view.onlyUnits ? 'unidades' : 'seleccionados'}`;
    const groups = element('div', 'hud-groups');
    for (const group of view.groups) {
      const button = element('button', 'hud-group');
      button.type = 'button';
      this.help.set(button, {
        title: `${group.name} ×${group.count}`,
        lines: ['tocar para dejar solo estas (con mayúsculas, quitarlas)'],
      });
      button.setAttribute('aria-label', `${group.name}, ${group.count}`);
      button.addEventListener('mousedown', (e) => e.preventDefault());
      button.addEventListener('click', (e) => this.callbacks.onSelectKind(group.kind, e.shiftKey));
      const count = element('span', 'hud-group-count');
      count.textContent = `×${group.count}`;
      button.append(this.portraitImage(group.kind, group.owner, group.name, group.look), count);
      groups.append(button);
    }
    this.selection.replaceChildren(title, groups);
  }

  private renderCommands(commands: (CommandView | null)[]): void {
    commands.forEach((command, slot) => {
      const button = this.buttons[slot]!;
      button.replaceChildren();
      // La que no se puede usar no lleva `disabled`: así recibe el dedo y enseña por qué.
      button.disabled = !command;
      button.classList.toggle('hud-command-empty', !command);
      if (!command) {
        this.help.set(button, null);
        for (const name of ['aria-label', 'aria-description', 'aria-keyshortcuts']) {
          button.removeAttribute(name);
        }
        button.removeAttribute('aria-disabled');
        button.classList.remove('hud-command-waiting');
        button.setAttribute('aria-hidden', 'true');
        return;
      }
      button.setAttribute('aria-disabled', String(!command.enabled));
      button.classList.toggle('hud-command-waiting', command.waiting === true);
      button.removeAttribute('aria-hidden');
      button.setAttribute('aria-keyshortcuts', command.key);
      // El dibujo no se lee: el nombre y lo que hace, para los lectores de pantalla.
      const lines = command.help.split('; ');
      button.setAttribute(
        'aria-label',
        command.detail ? `${command.name} (${command.detail})` : command.name,
      );
      button.setAttribute('aria-description', [...lines, ...(command.needs ?? [])].join('. '));
      this.help.set(button, {
        title: command.name,
        key: command.key,
        costs: command.costs,
        time: command.time,
        lines,
        needs: command.needs,
      });
      const picture = commandPicture(command.id);
      const key = element('kbd');
      key.textContent = command.key;
      button.append(
        'icon' in picture
          ? icon(picture.icon, 'hud-command-icon')
          : this.portraitImage(picture.portrait, this.viewer, command.name),
        key,
      );
      if (command.costs && command.costs.length > 0) {
        // Lo que cuesta, con el icono de cada recurso y en rojo lo que no se tiene.
        const detail = element('small', 'hud-command-detail');
        for (const cost of command.costs) {
          const part = element('span', cost.short ? 'hud-cost hud-cost-short' : 'hud-cost');
          const amount = element('span');
          amount.textContent = String(cost.amount);
          part.append(icon(cost.icon, 'hud-cost-icon'), amount);
          detail.append(part);
        }
        button.append(detail);
      } else if (command.detail) {
        const detail = element('small', 'hud-command-detail hud-command-wait');
        detail.textContent = command.detail;
        button.append(detail);
      }
    });
  }

  /** Cola del edificio: un botón por unidad o tecnología (tocarlo la quita) y la barra de la primera. */
  private queueRow(owner: number, queue: QueueItemView[]): HTMLElement {
    const row = element('div', 'hud-queue');
    row.setAttribute('aria-label', 'Cola del edificio');
    if (queue.length === 0) {
      const empty = element('span', 'hud-queue-empty');
      empty.textContent = 'Nada en la cola';
      row.append(empty);
      return row;
    }
    queue.forEach((item, index) => {
      const button = element('button', 'hud-queue-item');
      button.type = 'button';
      const state =
        index > 0
          ? 'en espera'
          : item.waiting
            ? 'falta población'
            : `${Math.round(item.progress * 100)} %`;
      this.help.set(button, { title: item.name, lines: [state, 'tocar para quitarlo de la cola'] });
      button.setAttribute('aria-label', `${item.name}, ${state}`);
      button.addEventListener('mousedown', (e) => e.preventDefault());
      button.addEventListener('click', () => this.callbacks.onCancelTrain(index));
      button.append(
        item.icon
          ? icon(item.icon, 'hud-portrait hud-portrait-icon')
          : this.portraitImage(item.kind, owner, item.name),
      );
      if (index === 0) {
        const bar = element('span', 'hud-queue-bar');
        bar.classList.toggle('hud-queue-waiting', item.waiting);
        bar.style.setProperty('--progress', String(item.progress));
        button.append(bar);
      }
      row.append(button);
    });
    return row;
  }

  private portraitImage(kind: string, owner: number, name: string, look?: string): HTMLElement {
    const url = this.portrait(kind, owner, look);
    if (!url) {
      const placeholder = element('span', 'hud-portrait');
      placeholder.textContent = name.slice(0, 1);
      return placeholder;
    }
    const img = element('img', 'hud-portrait');
    img.src = url;
    img.alt = '';
    img.draggable = false;
    return img;
  }
}

/** Los retratos que lleva el panel de selección: tipo, dueño y raza de cuyo estilo es. */
function portraitKinds(view: SelectionView): [string, number, string?][] {
  if (view.type === 'group') return view.groups.map((g) => [g.kind, g.owner, g.look]);
  if (view.type !== 'single') return [];
  const queue = (view.queue ?? []).filter((item) => !item.icon);
  return [
    [view.kind, view.owner, view.look],
    ...queue.map((q): [string, number] => [q.kind, view.owner]),
  ];
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

/** Icono de recurso (PNG de píxeles): decorativo, el nombre ya va en el texto o la etiqueta. */
function icon(url: string, className: string): HTMLImageElement {
  const img = element('img', className);
  img.src = url;
  img.alt = '';
  img.draggable = false;
  return img;
}
