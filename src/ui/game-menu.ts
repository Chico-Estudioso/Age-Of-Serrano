import type { Volumes } from '../audio/volume';
import type { ObjectiveLine } from '../game/mission-text';
import { saveDetail, saveErrorText, type SaveInfo } from '../game/saves';
import { fullscreenButton } from './fullscreen';
import { objectiveList } from './objectives';

export interface GameMenuCallbacks {
  /** Se ha abierto o cerrado el menú: mientras está abierto, la partida va en pausa. */
  onToggle(open: boolean): void;
  /** Guarda la partida tal y como está; si falla, lanza el motivo. */
  save(): Promise<void>;
  /** Las partidas guardadas, la más reciente primero. */
  list(): Promise<SaveInfo[]>;
  /** Carga la partida `id` (deja la de ahora). */
  load(id: string): void;
  remove(id: string): Promise<void>;
  /** Descarga la partida `id` en un archivo (copia fuera del navegador). */
  exportSave?(id: string): Promise<void>;
  /** Guarda en el navegador la partida de un archivo; devuelve su nombre o lanza el motivo. */
  importSave?(file: File): Promise<string>;
  /** Han cambiado los volúmenes del sonido. */
  setVolumes(volumes: Volumes): void;
  /** Ha cambiado el esquema táctil: con `true`, un dedo mueve la cámara. */
  setOneFingerPan?(on: boolean): void;
  /** Los objetivos de la misión con su estado; vacío si es una partida libre. */
  objectives?(): ObjectiveLine[];
  /** Un botón más para dejar la partida (al probar un mapa: "Volver al editor"). */
  leave?: { label: string; run(): void };
  /** Abre la guía: edificios, tropas, héroes y recursos con sus fichas. */
  openGuide?(): void;
  /**
   * En el ordenador, la tecla del navegador para la pantalla completa (F11 o
   * ⌃⌘F): el menú lleva un botón para ponerla o quitarla.
   */
  fullscreenKeys?: string;
}

const VOLUME_NAMES: Record<keyof Volumes, string> = {
  general: 'General',
  effects: 'Efectos',
  music: 'Música',
};

/**
 * Menú de la partida: un botón arriba a la derecha (o F10) que la pone en pausa y
 * abre un diálogo para volver, guardar y cargar o borrar las partidas guardadas, y
 * con los volúmenes del sonido.
 */
export class GameMenu {
  private readonly dialog: HTMLDialogElement;
  private readonly status: HTMLElement;
  private readonly saveButton: HTMLButtonElement;
  private readonly saves: HTMLUListElement;
  private readonly empty: HTMLElement;
  private readonly goals: HTMLElement;
  private shown: SaveInfo[] = [];
  /** Partida a la que se le ha pulsado "Borrar" una vez: la segunda la borra. */
  private confirming: string | null = null;

  /** `unavailable`: por qué no se puede guardar en este navegador, o null si se puede. */
  constructor(
    root: HTMLElement,
    private readonly callbacks: GameMenuCallbacks,
    private readonly unavailable: string | null,
    volumes: Volumes,
    oneFingerPan = false,
  ) {
    root.replaceChildren();
    const opener = button('Menú', 'menu-open');
    opener.title = 'Pausa, guardar y cargar (F10)';
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.setAttribute('aria-keyshortcuts', 'F10');
    // Sin foco: si no, Espacio lo volvería a pulsar al volver a la partida.
    opener.addEventListener('mousedown', (e) => e.preventDefault());
    opener.addEventListener('click', () => this.open());

    this.dialog = element('dialog', 'menu-dialog');
    this.dialog.setAttribute('aria-labelledby', 'menu-title');
    const title = element('h2');
    title.id = 'menu-title';
    title.textContent = 'Partida en pausa';
    const back = button('Volver a la partida');
    back.addEventListener('click', () => this.close());
    this.saveButton = button('Guardar partida');
    this.saveButton.addEventListener('click', () => void this.save());
    const actions = element('div', 'menu-actions');
    actions.append(back, this.saveButton);
    const openGuide = callbacks.openGuide;
    if (openGuide) {
      const guideButton = button('Guía');
      guideButton.title = 'Qué acepta cada edificio, qué entrena y qué hace cada tropa';
      guideButton.addEventListener('click', () => openGuide());
      actions.append(guideButton);
    }
    if (callbacks.fullscreenKeys) {
      const fullscreen = fullscreenButton(callbacks.fullscreenKeys, '');
      fullscreen.title = 'Con el ratón en el borde de la pantalla, la cámara se mueve';
      actions.append(fullscreen);
    }
    const leave = callbacks.leave;
    if (leave) {
      const leaveButton = button(leave.label);
      leaveButton.addEventListener('click', () => leave.run());
      actions.append(leaveButton);
    }
    this.status = element('p', 'menu-status');
    this.status.setAttribute('role', 'status');
    const heading = element('h3');
    heading.id = 'menu-saves-title';
    heading.textContent = 'Partidas guardadas';
    this.saves = element('ul', 'menu-saves');
    this.saves.setAttribute('aria-labelledby', heading.id);
    this.empty = element('p', 'menu-empty');
    this.empty.textContent = 'No hay partidas guardadas.';
    // Importar una partida de un archivo (la copia de "Exportar").
    const importInput = element('input');
    importInput.type = 'file';
    importInput.accept = '.json,application/json';
    importInput.hidden = true;
    importInput.setAttribute('aria-label', 'Archivo de partida');
    importInput.addEventListener('change', () => {
      const file = importInput.files?.[0];
      importInput.value = '';
      if (file) void this.importFile(file);
    });
    const importButton = button('Importar partida…', 'menu-secondary');
    importButton.title = 'Una partida exportada (archivo .json)';
    importButton.addEventListener('click', () => importInput.click());
    const backup = element('div', 'menu-actions menu-backup');
    backup.append(importButton, importInput);
    backup.hidden = !callbacks.importSave;
    // Objetivos de la misión (se rellenan al abrir el menú).
    this.goals = element('section', 'menu-objectives');
    this.goals.hidden = true;
    const sound = element('h3');
    sound.id = 'menu-sound-title';
    sound.textContent = 'Sonido';
    const sliders = element('div', 'menu-volumes');
    sliders.setAttribute('role', 'group');
    sliders.setAttribute('aria-labelledby', sound.id);
    const current = { ...volumes };
    for (const key of Object.keys(VOLUME_NAMES) as (keyof Volumes)[]) {
      const label = element('label');
      const name = element('span');
      name.textContent = VOLUME_NAMES[key];
      const slider = element('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.step = '5';
      slider.value = String(Math.round(current[key] * 100));
      slider.addEventListener('input', () => {
        current[key] = Number(slider.value) / 100;
        this.callbacks.setVolumes({ ...current });
      });
      label.append(name, slider);
      sliders.append(label);
    }
    // Controles táctiles: el esquema alternativo, para quien prefiera mover la cámara con un dedo.
    const controls = element('h3');
    controls.id = 'menu-controls-title';
    controls.textContent = 'Controles';
    const scheme = element('label', 'menu-check');
    const check = element('input');
    check.type = 'checkbox';
    check.checked = oneFingerPan;
    check.addEventListener('change', () => this.callbacks.setOneFingerPan?.(check.checked));
    const words = element('span');
    words.textContent =
      'Un dedo mueve la cámara (la caja de selección: mantener pulsado y arrastrar)';
    scheme.append(check, words);
    // En pantallas anchas, en dos columnas: la partida (seguir, guardar, objetivos y
    // partidas guardadas) y los ajustes (sonido y controles).
    const game = element('div', 'menu-column');
    game.append(actions, this.status, this.goals, heading, this.saves, this.empty, backup);
    const settings = element('div', 'menu-column');
    settings.append(sound, sliders, controls, scheme);
    const columns = element('div', 'menu-columns');
    columns.append(game, settings);
    this.dialog.classList.add('game-menu');
    this.dialog.append(title, columns);
    // Esc cierra el diálogo por su cuenta; venga de donde venga, la partida sigue.
    this.dialog.addEventListener('close', () => {
      this.confirming = null;
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      this.callbacks.onToggle(false);
    });

    root.append(opener, this.dialog);
    root.hidden = false;
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  open(): void {
    if (this.dialog.open) return;
    this.say(this.unavailable ? `No se pueden guardar partidas: ${this.unavailable}.` : '');
    this.saveButton.disabled = this.unavailable !== null;
    this.renderObjectives();
    this.dialog.showModal();
    this.callbacks.onToggle(true);
    void this.refresh();
  }

  close(): void {
    if (this.dialog.open) this.dialog.close();
  }

  toggle(): void {
    if (this.dialog.open) this.close();
    else this.open();
  }

  private async save(): Promise<void> {
    this.saveButton.disabled = true;
    this.say('Guardando…');
    try {
      await this.callbacks.save();
      this.say('Partida guardada.');
    } catch (error) {
      this.say(`No se ha podido guardar: ${saveErrorText(error)}.`);
    }
    this.saveButton.disabled = false;
    await this.refresh();
  }

  private async remove(id: string): Promise<void> {
    if (this.confirming !== id) {
      this.confirming = id;
      this.renderSaves();
      return;
    }
    this.confirming = null;
    try {
      await this.callbacks.remove(id);
      this.say('Partida borrada.');
    } catch (error) {
      this.say(`No se ha podido borrar: ${saveErrorText(error)}.`);
    }
    await this.refresh();
  }

  private async importFile(file: File): Promise<void> {
    try {
      const name = await this.callbacks.importSave!(file);
      this.say(`Partida importada: ${name}.`);
    } catch (error) {
      this.say(`No se ha podido importar: ${error instanceof Error ? error.message : error}.`);
    }
    await this.refresh();
  }

  private async refresh(): Promise<void> {
    if (this.unavailable) {
      this.shown = [];
    } else {
      try {
        this.shown = await this.callbacks.list();
      } catch (error) {
        this.shown = [];
        this.say(`No se pueden leer las partidas guardadas: ${saveErrorText(error)}.`);
      }
    }
    this.renderSaves();
  }

  private renderSaves(): void {
    const items = this.shown.map((info) => {
      const item = element('li', 'menu-save');
      const text = element('div', 'menu-save-text');
      const name = element('strong');
      name.textContent = info.name;
      const detail = element('span');
      detail.textContent = saveDetail(info);
      text.append(name, detail);
      const load = button('Cargar');
      load.addEventListener('click', () => {
        this.say('Cargando…');
        this.callbacks.load(info.id);
      });
      const confirming = this.confirming === info.id;
      const remove = button(confirming ? 'Sí, borrar' : 'Borrar', 'menu-remove');
      remove.classList.toggle('menu-remove-confirm', confirming);
      remove.addEventListener('click', () => void this.remove(info.id));
      item.append(text, load);
      const exportSave = this.callbacks.exportSave;
      if (exportSave) {
        const copy = button('Exportar', 'menu-secondary');
        copy.title = 'Descargar la partida en un archivo (copia por si el navegador la borra)';
        copy.addEventListener('click', () => {
          exportSave(info.id).catch((error: unknown) =>
            this.say(`No se ha podido exportar: ${saveErrorText(error)}.`),
          );
        });
        item.append(copy);
      }
      item.append(remove);
      return item;
    });
    this.saves.replaceChildren(...items);
    this.empty.hidden = items.length > 0;
  }

  private renderObjectives(): void {
    const lines = this.callbacks.objectives?.() ?? [];
    this.goals.hidden = lines.length === 0;
    if (lines.length === 0) return;
    const heading = element('h3');
    heading.textContent = 'Objetivos';
    this.goals.replaceChildren(heading, objectiveList(lines, 'Objetivos de la misión'));
  }

  private say(text: string): void {
    this.status.textContent = text;
  }
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

function button(text: string, className?: string): HTMLButtonElement {
  const el = element('button', className);
  el.type = 'button';
  el.textContent = text;
  return el;
}
