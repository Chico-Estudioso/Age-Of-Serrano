import { parseCampaign } from '../data/campaign-format';
import { MapError, type MapFile } from '../data/map-format';
import type { CampaignTest } from '../game/editor-test';
import type { MediaStore } from '../game/media-store';
import {
  addDraft,
  addMission,
  assembleCampaign,
  type CampaignDraft,
  loadDrafts,
  moveMission,
  removeDraft,
  removeMission,
  setScene,
  setVillage,
  saveDrafts,
  setMissions,
  updateDraft,
} from './campaign-doc';
import { buildCampaignPackage, readCampaignPackage } from './campaign-package';
import { saveCampaignPackage } from './campaign-import';
import { missionMediaPaths } from './mission-package';
import { button, download, element } from './dom';
import { fileSlug, type MapInfo, type MapStore } from './map-store';
import type { Safekeeping } from './safekeeping';

/** Lo que el diálogo de campañas necesita del editor. */
export interface CampaignDeps {
  /** Donde se guardan las campañas (localStorage), o null si el navegador no deja. */
  storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** Los mapas guardados del editor (las misiones salen de ahí). */
  maps: Promise<MapStore | null>;
  /** Las voces y retratos subidos o importados. */
  media: Promise<MediaStore | null>;
  /** La papelera: ahí va la campaña que se borra. */
  safe: Promise<Safekeeping | null>;
  /** Jugar la campaña en la partida, desde la misión `index` (y volver al editor). */
  play(test: CampaignTest, index: number): void;
  /** Una voz o un retrato, del navegador o del juego, para el paquete. */
  find(path: string): Promise<Uint8Array | null>;
  /** Se ha cerrado el diálogo (la campaña elegida puede ser otra). */
  closed?(): void;
  /** El nombre del mapa abierto en el editor. */
  currentName(): string;
  /** Guarda el mapa abierto (si hace falta) y da su id, o null si no se ha podido guardar. */
  saveCurrent(): Promise<string | null>;
  /** Abre una misión (un mapa guardado) en el editor para cambiarla; false si no se abre. */
  edit(mapId: string): Promise<boolean>;
  /** Hace una misión nueva (un mapa en blanco con ese nombre), la guarda y la abre; su id o null. */
  create(name: string): Promise<string | null>;
}

/** Dónde se recuerda la campaña con la que se trabaja. */
const SELECTED_KEY = 'age-of-serrano/editor-campana-elegida';

/** Lo que se enseña de cada misión: su tamaño, sus objetivos, sus cinemáticas y el principio de su texto. */
interface MissionDetail {
  size: string;
  objectives: number;
  /** El nombre de su primera cinemática (la que enseña si es una escena), o null. */
  cinematic: string | null;
  description: string;
}

/** Lo que se lee de un mapa guardado para enseñarlo en la lista (sin validarlo entero). */
function detailOf(info: MapInfo, raw: unknown): MissionDetail {
  const map = (typeof raw === 'object' && raw !== null ? raw : {}) as {
    objectives?: unknown;
    cinematics?: unknown;
    description?: unknown;
  };
  const first: unknown = Array.isArray(map.cinematics) ? map.cinematics[0] : undefined;
  const firstName =
    typeof first === 'object' && first !== null ? (first as { name?: unknown }).name : undefined;
  return {
    size: `${info.width} x ${info.height}`,
    objectives: Array.isArray(map.objectives) ? map.objectives.length : 0,
    cinematic:
      first === undefined ? null : typeof firstName === 'string' ? firstName : 'sin nombre',
    description: typeof map.description === 'string' ? map.description.trim() : '',
  };
}

const MAX_DESCRIPTION = 110;

/** Un apartado numerado del diálogo: "1. Elige la campaña". */
function step(number: number, title: string): HTMLElement {
  const heading = element('h3', 'editor-campaign-step');
  const badge = element('span', 'editor-campaign-number');
  badge.textContent = String(number);
  heading.append(badge, document.createTextNode(title));
  return heading;
}

/**
 * Campañas del editor: cada una con su nombre, autor y descripción, y sus
 * misiones en orden (mapas guardados). Va por pasos: elegir la campaña, sus
 * datos, sus misiones (añadir la abierta, una nueva o una guardada, y abrir
 * cualquiera para cambiarla) y jugarla o exportarla en paquete (ZIP).
 */
export class CampaignDialog {
  private readonly dialog: HTMLDialogElement;
  private readonly body: HTMLElement;
  private readonly status: HTMLElement;
  private readonly importInput: HTMLInputElement;
  private drafts: CampaignDraft[] = [];
  private saved: MapInfo[] = [];
  private details = new Map<string, MissionDetail>();
  private selected: string | null = null;

  constructor(
    root: HTMLElement,
    private readonly deps: CampaignDeps,
  ) {
    this.dialog = element('dialog', 'menu-dialog editor-campaigns');
    this.dialog.setAttribute('aria-labelledby', 'editor-campaigns-title');
    const title = element('h2');
    title.id = 'editor-campaigns-title';
    title.textContent = 'Campañas';
    this.body = element('div');
    this.status = element('div', 'editor-campaign-status');
    this.status.setAttribute('role', 'status');
    this.importInput = element('input');
    this.importInput.type = 'file';
    this.importInput.accept = '.zip,application/zip';
    this.importInput.hidden = true;
    this.importInput.setAttribute('aria-label', 'Paquete de campaña');
    this.importInput.addEventListener('change', () => {
      const file = this.importInput.files?.[0];
      this.importInput.value = '';
      if (file) void this.importPackage(file);
    });
    const close = button('Cerrar');
    close.classList.add('menu-secondary');
    close.addEventListener('click', () => this.dialog.close());
    const actions = element('div', 'menu-actions');
    actions.append(close);
    this.dialog.append(title, this.body, this.status, this.importInput, actions);
    root.append(this.dialog);
    this.dialog.addEventListener('close', () => this.deps.closed?.());
    try {
      this.selected = this.deps.storage?.getItem(SELECTED_KEY) ?? null;
    } catch {
      this.selected = null;
    }
  }

  /** La campaña con la que se trabaja (la última elegida), o null si no hay ninguna. */
  active(): CampaignDraft | null {
    const drafts = loadDrafts(this.deps.storage);
    return drafts.find((d) => d.id === this.selected) ?? drafts[0] ?? null;
  }

  /** Elige con qué campaña se trabaja (y lo recuerda para la próxima vez). */
  private select(id: string | null): void {
    this.selected = id;
    try {
      if (id) this.deps.storage?.setItem(SELECTED_KEY, id);
    } catch {
      // Sin almacenamiento, se elige cada vez.
    }
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  async open(): Promise<void> {
    this.drafts = loadDrafts(this.deps.storage);
    await this.reload();
    if (!this.drafts.some((d) => d.id === this.selected)) this.select(this.drafts[0]?.id ?? null);
    this.say('');
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
  }

  /** Vuelve a leer los mapas guardados y lo que se enseña de las misiones de las campañas. */
  private async reload(): Promise<void> {
    const store = await this.deps.maps;
    this.saved = (await store?.list()) ?? [];
    const used = new Set(this.drafts.flatMap((d) => d.missions));
    this.details = new Map();
    for (const info of this.saved) {
      if (used.has(info.id)) this.details.set(info.id, detailOf(info, await store?.get(info.id)));
    }
  }

  private get draft(): CampaignDraft | null {
    return this.drafts.find((d) => d.id === this.selected) ?? null;
  }

  private change(next: CampaignDraft[], render = true): void {
    try {
      saveDrafts(this.deps.storage, next);
    } catch (error) {
      this.say(`No se ha podido guardar: ${error instanceof Error ? error.message : error}.`);
      return;
    }
    this.drafts = next;
    if (render) this.render();
  }

  /** Añade un mapa guardado al final de la campaña elegida. */
  private async addToCampaign(draft: CampaignDraft, mapId: string): Promise<void> {
    const next = setMissions(this.drafts, draft.id, (m) => addMission(m, mapId));
    this.drafts = next;
    await this.reload();
    this.change(next);
  }

  private say(text: string, problems: readonly string[] = []): void {
    this.status.replaceChildren();
    if (text) {
      const p = element('p');
      p.textContent = text;
      this.status.append(p);
    }
    if (problems.length > 0) {
      const list = element('ul');
      for (const problem of problems) {
        const item = element('li');
        item.textContent = problem;
        list.append(item);
      }
      this.status.append(list);
    }
  }

  /** Cómo se hace una campaña, en cuatro pasos (abierto mientras no hay ninguna). */
  private guide(): HTMLElement {
    const box = element('details', 'editor-campaign-guide');
    box.open = this.drafts.length === 0;
    const summary = element('summary');
    summary.textContent = '¿Cómo se hace una campaña?';
    const steps = element('ol');
    for (const text of [
      'Cada misión es un mapa del editor: su terreno, sus jugadores y, en "Jugadores y misión", sus objetivos (sin objetivos no es una misión), su texto de presentación y, si quieres, triggers, diálogos y cinemáticas.',
      'Aquí, crea la campaña y ponle nombre. Después mete las misiones en orden: la que tienes abierta, una nueva en blanco o cualquier mapa guardado.',
      'Entre misiones, si quieres, escenas: pasos que no se juegan, solo se ve la primera cinemática de su mapa (ilustraciones con narrador o el mapa decorado). "+ Escena nueva" o la casilla "Escena".',
      'Ábrelas con "Editar" para cambiarlas (guarda con Ctrl+S) y vuelve aquí con Archivo → Campañas….',
      'Pruébala con "▶ Jugar la campaña". Cuando esté, "Exportar paquete (ZIP)" la lleva a otro navegador o al juego (docs/EDITOR.md, "Meter una campaña en el juego").',
    ]) {
      const li = element('li');
      li.textContent = text;
      steps.append(li);
    }
    box.append(summary, steps);
    return box;
  }

  private render(): void {
    const parts: HTMLElement[] = [this.guide(), step(1, 'Elige la campaña')];
    const top = element('div', 'editor-campaign-top');
    const label = element('label');
    const span = element('span');
    span.textContent = 'Campaña ';
    const choose = element('select');
    choose.setAttribute('aria-label', 'Campaña');
    for (const d of this.drafts) {
      const option = element('option');
      option.value = d.id;
      option.textContent = d.name;
      choose.append(option);
    }
    choose.disabled = this.drafts.length === 0;
    choose.value = this.selected ?? '';
    choose.addEventListener('change', () => {
      this.select(choose.value);
      this.say('');
      this.render();
    });
    label.append(span, choose);
    const create = button('Nueva campaña');
    create.addEventListener('click', () => {
      const { drafts, draft } = addDraft(this.drafts, 'Campaña nueva');
      this.select(draft.id);
      this.change(drafts);
    });
    const importButton = button('Importar paquete…');
    importButton.title = 'Una campaña exportada (ZIP): sus mapas se guardan como tuyos';
    importButton.addEventListener('click', () => this.importInput.click());
    top.append(label, create, importButton);
    parts.push(top);

    const draft = this.draft;
    if (!draft) {
      const empty = element('p', 'editor-campaign-empty');
      empty.textContent = 'No hay ninguna campaña. "Nueva campaña" empieza una.';
      parts.push(empty);
      this.body.replaceChildren(...parts);
      return;
    }

    parts.push(step(2, 'Sus datos'), this.fields(draft));
    parts.push(step(3, 'Sus misiones, en orden'), ...this.missions(draft));
    parts.push(step(4, 'Pruébala y compártela'), this.actions(draft));
    this.body.replaceChildren(...parts);
  }

  /** Nombre, autor y descripción: lo que enseña el menú de campaña del juego. */
  private fields(draft: CampaignDraft): HTMLElement {
    const fields = element('div', 'editor-campaign-fields');
    const text = (name: string, value: string, key: 'name' | 'author', max: number) => {
      const wrap = element('label');
      const caption = element('span');
      caption.textContent = name;
      const input = element('input');
      input.type = 'text';
      input.maxLength = max;
      input.value = value;
      input.addEventListener('change', () => {
        const value = input.value.trim() || (key === 'name' ? 'Sin nombre' : '');
        this.change(updateDraft(this.drafts, draft.id, { [key]: value }));
      });
      wrap.append(caption, input);
      return wrap;
    };
    const descriptionLabel = element('label');
    const descriptionCaption = element('span');
    descriptionCaption.textContent = 'Descripción (sale en el menú de campaña)';
    const description = element('textarea');
    description.maxLength = 600;
    description.rows = 2;
    description.value = draft.description;
    description.addEventListener('change', () =>
      this.change(updateDraft(this.drafts, draft.id, { description: description.value.trim() })),
    );
    descriptionLabel.append(descriptionCaption, description);
    fields.append(
      text('Nombre', draft.name, 'name', 60),
      text('Autor', draft.author, 'author', 60),
      descriptionLabel,
    );
    return fields;
  }

  /** La lista de misiones, cada una con lo que tiene y sus botones, y las formas de añadir. */
  private missions(draft: CampaignDraft): HTMLElement[] {
    const parts: HTMLElement[] = [];
    const list = element('ol', 'editor-campaign-missions');
    list.setAttribute('aria-label', 'Misiones de la campaña');
    draft.missions.forEach((mapId, index) => {
      const info = this.saved.find((m) => m.id === mapId);
      const name = info?.name ?? '(mapa borrado)';
      const detail = this.details.get(mapId);
      const isScene = draft.scenes.includes(mapId);
      const item = element('li', 'editor-campaign-mission');
      if (isScene) item.classList.add('editor-campaign-scene');
      const number = element('span', 'editor-campaign-number');
      number.textContent = String(index + 1);
      const text = element('div', 'editor-campaign-mission-text');
      const strong = element('strong');
      strong.textContent = name;
      const small = element('small');
      if (!info) {
        small.textContent = 'Ya no está guardado: quítalo de la lista.';
        small.classList.add('editor-campaign-bad');
      } else if (detail && isScene) {
        // Una escena no se juega: enseña su primera cinemática y sigue la campaña.
        small.textContent = detail.cinematic
          ? `Escena: se ve «${detail.cinematic}» y sigue la campaña`
          : 'Escena sin cinemáticas: hazle una en "Jugadores y misión"';
        small.classList.toggle('editor-campaign-bad', !detail.cinematic);
      } else if (detail) {
        const goals =
          detail.objectives === 0
            ? 'sin objetivos: ponle alguno en "Jugadores y misión"'
            : `${detail.objectives} objetivo${detail.objectives === 1 ? '' : 's'}`;
        small.textContent = `${detail.size} · ${goals}`;
        small.classList.toggle('editor-campaign-bad', detail.objectives === 0);
      }
      text.append(strong, small);
      // Una escena: entre misiones, solo su cinemática (un libro de ilustraciones o el mapa decorado).
      const sceneBox = element('label', 'editor-campaign-village');
      const sceneCheck = document.createElement('input');
      sceneCheck.type = 'checkbox';
      sceneCheck.checked = isScene;
      sceneCheck.addEventListener('change', () =>
        this.change(setScene(this.drafts, draft.id, mapId, sceneCheck.checked)),
      );
      sceneBox.append(sceneCheck, ' Escena');
      sceneBox.title =
        'No se juega: se ve su primera cinemática (ilustraciones con narrador o el mapa decorado) y sigue la campaña';
      // Al ganarla, a la aldea (con la sesión iniciada) antes de la siguiente.
      const villageBox = element('label', 'editor-campaign-village');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = draft.village.includes(mapId);
      check.addEventListener('change', () =>
        this.change(setVillage(this.drafts, draft.id, mapId, check.checked)),
      );
      villageBox.append(check, ' Aldea al ganarla');
      villageBox.title = 'Al ganarla, quien tenga la sesión iniciada pasa por su aldea';
      if (detail?.description && !isScene) {
        const brief = element('em');
        brief.textContent =
          detail.description.length > MAX_DESCRIPTION
            ? `${detail.description.slice(0, MAX_DESCRIPTION - 1)}…`
            : detail.description;
        text.append(brief);
      }
      villageBox.hidden = isScene;
      const flags = element('div', 'editor-campaign-flags');
      flags.append(sceneBox, villageBox);
      text.append(flags);
      const missions = (change: (m: string[]) => string[]) =>
        this.change(setMissions(this.drafts, draft.id, change));
      const up = button('↑');
      up.setAttribute('aria-label', `Subir: ${name}`);
      up.disabled = index === 0;
      up.addEventListener('click', () => missions((m) => moveMission(m, index, -1)));
      const down = button('↓');
      down.setAttribute('aria-label', `Bajar: ${name}`);
      down.disabled = index === draft.missions.length - 1;
      down.addEventListener('click', () => missions((m) => moveMission(m, index, 1)));
      const edit = button('Editar');
      edit.setAttribute('aria-label', `Editar: ${name}`);
      edit.title = 'Abrirla en el editor para cambiarla';
      edit.disabled = !info;
      edit.addEventListener('click', () => void this.edit(mapId));
      const from = button('▶ Desde aquí');
      from.setAttribute('aria-label', `Jugar desde: ${name}`);
      from.addEventListener('click', () => void this.play(index));
      const remove = button('✕');
      remove.setAttribute('aria-label', `Quitar: ${name}`);
      remove.title = 'Quitarla de la campaña (el mapa no se borra)';
      remove.addEventListener('click', () => missions((m) => removeMission(m, index)));
      const buttons = element('div', 'editor-campaign-mission-buttons');
      buttons.append(up, down, edit, from, remove);
      item.append(number, text, buttons);
      list.append(item);
    });
    if (draft.missions.length === 0) {
      const none = element('p', 'editor-campaign-empty');
      none.textContent = 'Aún no tiene misiones: añade la primera con uno de estos botones.';
      parts.push(none);
    } else {
      parts.push(list);
    }

    // Tres formas de añadir: la abierta, una nueva o una guardada.
    const add = element('div', 'editor-campaign-add');
    const current = button(`+ Añadir la abierta: ${this.deps.currentName()}`);
    current.title = 'El mapa que tienes abierto en el editor (se guarda si hace falta)';
    current.addEventListener('click', () => void this.addCurrent(draft));
    const fresh = button('+ Misión nueva');
    fresh.title = 'Una misión nueva que se añade al final y se abre para hacerla';
    fresh.addEventListener('click', () => void this.createMission(draft));
    const freshScene = button('+ Escena nueva');
    freshScene.title =
      'Una escena nueva (una cinemática entre misiones) que se añade al final y se abre para hacerla';
    freshScene.addEventListener('click', () => void this.createMission(draft, true));
    const saved = element('div', 'editor-campaign-add-saved');
    const pick = element('select');
    pick.setAttribute('aria-label', 'Mapa guardado');
    const free = this.saved.filter((m) => !draft.missions.includes(m.id));
    for (const m of free) {
      const option = element('option');
      option.value = m.id;
      option.textContent = m.name;
      pick.append(option);
    }
    pick.disabled = free.length === 0;
    const addButton = button('+ Añadir el guardado');
    addButton.disabled = free.length === 0;
    addButton.addEventListener('click', () => {
      if (pick.value) void this.addToCampaign(draft, pick.value);
    });
    saved.append(pick, addButton);
    add.append(current, fresh, freshScene, saved);
    parts.push(add);
    return parts;
  }

  /** Jugarla, exportarla o borrarla. */
  private actions(draft: CampaignDraft): HTMLElement {
    const actions = element('div', 'editor-campaign-actions');
    const play = button('▶ Jugar la campaña');
    play.disabled = draft.missions.length === 0;
    play.addEventListener('click', () => void this.play(0));
    const exportButton = button('Exportar paquete (ZIP)');
    exportButton.disabled = draft.missions.length === 0;
    exportButton.addEventListener('click', () => void this.exportPackage());
    const remove = button('Borrar campaña');
    remove.className = 'menu-remove';
    remove.addEventListener('click', () => void this.removeCampaign(draft));
    actions.append(play, exportButton, remove);
    return actions;
  }

  private async removeCampaign(draft: CampaignDraft): Promise<void> {
    if (!confirm(`¿Borrar la campaña "${draft.name}"? Sus mapas no se borran.`)) return;
    try {
      await (await this.deps.safe)?.keepDraft(draft);
    } catch (error) {
      this.say(`No se ha borrado: ${error instanceof Error ? error.message : String(error)}.`);
      return;
    }
    const next = removeDraft(this.drafts, draft.id);
    this.select(next[0]?.id ?? null);
    this.change(next);
  }

  /** Añade el mapa abierto (guardándolo antes si hace falta). */
  private async addCurrent(draft: CampaignDraft): Promise<void> {
    const id = await this.deps.saveCurrent();
    if (!id) {
      this.say('No se ha podido guardar el mapa abierto: sin guardar no se puede añadir.');
      return;
    }
    const already = draft.missions.includes(id);
    await this.addToCampaign(draft, id);
    this.say(
      already
        ? `"${this.deps.currentName()}" ya estaba en la campaña.`
        : `Añadida: ${this.deps.currentName()} (misión ${draft.missions.length + 1}).`,
    );
  }

  /**
   * Una misión (o una escena) nueva en blanco: se guarda, se añade al final y
   * se abre para hacerla.
   */
  private async createMission(draft: CampaignDraft, scene = false): Promise<void> {
    const n = draft.missions.length + 1;
    const id = await this.deps.create(scene ? `Escena ${n}` : `Misión ${n}`);
    if (!id) return;
    this.dialog.close();
    this.drafts = loadDrafts(this.deps.storage);
    const added = setMissions(this.drafts, draft.id, (m) => addMission(m, id));
    const next = scene ? setScene(added, draft.id, id, true) : added;
    try {
      saveDrafts(this.deps.storage, next);
    } catch {
      // Sin poder guardar campañas, el mapa sigue guardado: se añade a mano.
    }
    this.drafts = next;
  }

  /** Abre una misión en el editor para cambiarla. */
  private async edit(mapId: string): Promise<void> {
    if (await this.deps.edit(mapId)) this.dialog.close();
  }

  /** La campaña montada con sus mapas guardados y comprobada, o null (y el porqué, en el diálogo). */
  private async build(): Promise<{
    campaign: Record<string, unknown>;
    maps: Record<string, unknown>;
    parsed: MapFile[];
  } | null> {
    const draft = this.draft;
    const store = await this.deps.maps;
    if (!draft || !store) return null;
    const built = await assembleCampaign(draft, async (id) => {
      const raw = await store.get(id);
      const info = this.saved.find((m) => m.id === id);
      return raw === null || !info ? null : { name: info.name, map: raw };
    });
    if (built.kind === 'missing') {
      this.say('Una de sus misiones es un mapa que ya no está: quítala de la lista.');
      return null;
    }
    if (built.kind === 'problems') {
      this.say('Antes hay que arreglar:', built.problems);
      return null;
    }
    return built;
  }

  private async play(index: number): Promise<void> {
    const built = await this.build();
    if (!built) return;
    this.dialog.close();
    this.deps.play({ campaign: built.campaign, maps: built.maps }, index);
  }

  private async exportPackage(): Promise<void> {
    const built = await this.build();
    if (!built) return;
    const ids = Object.keys(built.maps);
    const maps = Object.fromEntries(ids.map((id, k) => [id, built.parsed[k]!]));
    const { zip, missing } = await buildCampaignPackage(
      built.campaign,
      maps,
      this.deps.find,
      missionMediaPaths,
    );
    download(
      new Blob([zip as BlobPart], { type: 'application/zip' }),
      `${fileSlug(String(built.campaign.name), 'campana')}.zip`,
    );
    this.say(
      missing.length > 0
        ? 'Paquete descargado, sin estos archivos (no están ni en el navegador ni en el juego):'
        : 'Paquete descargado.',
      missing,
    );
  }

  /** Importa un paquete: sus mapas se guardan como mapas nuevos y sus voces y retratos en el navegador. */
  private async importPackage(file: File): Promise<void> {
    const store = await this.deps.maps;
    if (!store) {
      this.say('Este navegador no deja guardar mapas: no se puede importar.');
      return;
    }
    let pack: Awaited<ReturnType<typeof readCampaignPackage>>;
    try {
      pack = await readCampaignPackage(new Uint8Array(await file.arrayBuffer()));
      parseCampaign(pack.campaign, pack.maps);
    } catch (error) {
      const problems = error instanceof MapError ? error.problems : [];
      this.say(
        `No se puede importar "${file.name}": ${error instanceof Error ? error.message.split(':')[0] : error}.`,
        problems,
      );
      return;
    }
    const saved = await saveCampaignPackage(pack, {
      maps: store,
      media: await this.deps.media,
      drafts: this.drafts,
      now: () => Date.now(),
      random: () => Math.random(),
    });
    const { draft } = saved;
    const missions = draft.missions.length;
    this.drafts = saved.drafts;
    await this.reload();
    this.select(draft.id);
    this.change(saved.drafts);
    this.say(
      `Campaña importada: ${draft.name} (${missions} ${missions === 1 ? 'misión' : 'misiones'}).`,
      saved.withoutMedia ? ['Sin sus voces y retratos: este navegador no deja guardarlos.'] : [],
    );
  }
}
