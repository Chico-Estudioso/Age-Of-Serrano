import { parseCampaign } from '../data/campaign-format';
import { MapError, type MapFile, readMap } from '../data/map-format';
import type { CampaignTest } from '../game/editor-test';
import { type MediaStore, mediaKey, mediaType } from '../game/media-store';
import {
  addDraft,
  addMission,
  buildCampaign,
  type CampaignDraft,
  type DraftMap,
  loadDrafts,
  moveMission,
  removeDraft,
  removeMission,
  saveDrafts,
  setMissions,
  updateDraft,
} from './campaign-doc';
import { buildCampaignPackage, readCampaignPackage } from './campaign-package';
import { missionMediaPaths } from './mission-package';
import { button, download, element } from './dom';
import { fileSlug, type MapInfo, type MapStore, newMapId } from './map-store';

/** Lo que el diálogo de campañas necesita del editor. */
export interface CampaignDeps {
  /** Donde se guardan las campañas (localStorage), o null si el navegador no deja. */
  storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** Los mapas guardados del editor (las misiones salen de ahí). */
  maps: Promise<MapStore | null>;
  /** Las voces y retratos subidos o importados. */
  media: Promise<MediaStore | null>;
  /** Jugar la campaña en la partida, desde la misión `index` (y volver al editor). */
  play(test: CampaignTest, index: number): void;
  /** Una voz o un retrato, del navegador o del juego, para el paquete. */
  find(path: string): Promise<Uint8Array | null>;
}

/**
 * Campañas del editor: cada una con su nombre, autor y descripción, y sus
 * misiones en orden (mapas guardados). Se juegan en la partida para probarlas
 * y se exportan e importan en paquete (ZIP) con sus voces y retratos.
 */
export class CampaignDialog {
  private readonly dialog: HTMLDialogElement;
  private readonly body: HTMLElement;
  private readonly status: HTMLElement;
  private readonly importInput: HTMLInputElement;
  private drafts: CampaignDraft[] = [];
  private saved: MapInfo[] = [];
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
    close.addEventListener('click', () => this.dialog.close());
    const actions = element('div', 'menu-actions');
    actions.append(close);
    this.dialog.append(title, this.body, this.status, this.importInput, actions);
    root.append(this.dialog);
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  async open(): Promise<void> {
    this.drafts = loadDrafts(this.deps.storage);
    this.saved = (await (await this.deps.maps)?.list()) ?? [];
    if (!this.drafts.some((d) => d.id === this.selected))
      this.selected = this.drafts[0]?.id ?? null;
    this.say('');
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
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

  private render(): void {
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
      this.selected = choose.value;
      this.say('');
      this.render();
    });
    label.append(span, choose);
    const create = button('Nueva');
    create.addEventListener('click', () => {
      const { drafts, draft } = addDraft(this.drafts, 'Campaña nueva');
      this.selected = draft.id;
      this.change(drafts);
    });
    const importButton = button('Importar paquete…');
    importButton.title = 'Una campaña exportada (ZIP): sus mapas se guardan como tuyos';
    importButton.addEventListener('click', () => this.importInput.click());
    top.append(label, create, importButton);
    const parts: HTMLElement[] = [top];

    const draft = this.draft;
    if (!draft) {
      const empty = element('p', 'editor-campaign-empty');
      empty.textContent = 'No hay ninguna campaña. "Nueva" empieza una.';
      parts.push(empty);
      this.body.replaceChildren(...parts);
      return;
    }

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
    descriptionCaption.textContent = 'Descripción';
    const description = element('textarea');
    description.maxLength = 600;
    description.rows = 3;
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

    const missionsTitle = element('h3');
    missionsTitle.textContent = 'Misiones, en orden';
    const list = element('ol', 'editor-campaign-missions');
    list.setAttribute('aria-label', 'Misiones de la campaña');
    draft.missions.forEach((mapId, index) => {
      const name = this.saved.find((m) => m.id === mapId)?.name ?? '(mapa borrado)';
      const item = element('li');
      const label = element('span');
      label.textContent = name;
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
      const remove = button('✕');
      remove.setAttribute('aria-label', `Quitar: ${name}`);
      remove.addEventListener('click', () => missions((m) => removeMission(m, index)));
      const from = button('▶ Desde aquí');
      from.setAttribute('aria-label', `Jugar desde: ${name}`);
      from.addEventListener('click', () => void this.play(index));
      item.append(label, up, down, remove, from);
      list.append(item);
    });
    if (draft.missions.length === 0) {
      const none = element('p', 'editor-campaign-empty');
      none.textContent = 'Aún no tiene misiones.';
      parts.push(fields, missionsTitle, none);
    } else {
      parts.push(fields, missionsTitle, list);
    }

    const add = element('div', 'editor-campaign-add');
    const pick = element('select');
    pick.setAttribute('aria-label', 'Mapa guardado');
    const free = this.saved.filter((m) => !draft.missions.includes(m.id));
    for (const m of free) {
      const option = element('option');
      option.value = m.id;
      option.textContent = m.name;
      pick.append(option);
    }
    const addButton = button('Añadir misión');
    addButton.disabled = free.length === 0;
    addButton.addEventListener('click', () => {
      if (pick.value)
        this.change(setMissions(this.drafts, draft.id, (m) => addMission(m, pick.value)));
    });
    const hint = element('small');
    hint.textContent = 'Las misiones son tus mapas guardados (Archivo → Guardar).';
    add.append(pick, addButton, hint);

    const actions = element('div', 'editor-campaign-actions');
    const play = button('▶ Jugar la campaña');
    play.disabled = draft.missions.length === 0;
    play.addEventListener('click', () => void this.play(0));
    const exportButton = button('Exportar paquete (ZIP)');
    exportButton.disabled = draft.missions.length === 0;
    exportButton.addEventListener('click', () => void this.exportPackage());
    const remove = button('Borrar campaña');
    remove.className = 'menu-remove';
    remove.addEventListener('click', () => {
      if (!confirm(`¿Borrar la campaña "${draft.name}"? Sus mapas no se borran.`)) return;
      const next = removeDraft(this.drafts, draft.id);
      this.selected = next[0]?.id ?? null;
      this.change(next);
    });
    actions.append(play, exportButton, remove);
    parts.push(add, actions);
    this.body.replaceChildren(...parts);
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
    const maps: DraftMap[] = [];
    for (const id of draft.missions) {
      const raw = await store.get(id);
      const info = this.saved.find((m) => m.id === id);
      if (raw === null || !info) {
        this.say('Una de sus misiones es un mapa que ya no está: quítala de la lista.');
        return null;
      }
      maps.push({ name: info.name, map: raw });
    }
    const built = buildCampaign(draft, maps);
    try {
      const loaded = parseCampaign(built.campaign, built.maps);
      return { ...built, parsed: loaded.maps };
    } catch (error) {
      const problems = error instanceof MapError ? error.problems : [String(error)];
      this.say('Antes hay que arreglar:', problems);
      return null;
    }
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
    const campaign = pack.campaign as Partial<CampaignDraft> & { nodes: { map: string }[] };
    const missions: string[] = [];
    for (const node of campaign.nodes) {
      const id = newMapId(Date.now(), Math.random());
      await store.put(id, readMap(pack.maps[node.map]), Date.now());
      missions.push(id);
    }
    const media = await this.deps.media;
    for (const entry of pack.media) {
      await media?.put(
        mediaKey(entry.name),
        new Blob([entry.data as BlobPart], { type: mediaType(entry.name) }),
      );
    }
    const name = String(campaign.name ?? 'Campaña');
    const { drafts, draft } = addDraft(this.drafts, name);
    const next = updateDraft(drafts, draft.id, {
      description: String(campaign.description ?? ''),
      author: String(campaign.author ?? ''),
    }).map((d) => (d.id === draft.id ? { ...d, missions } : d));
    this.saved = (await store.list()) ?? [];
    this.selected = draft.id;
    this.change(next);
    this.say(
      `Campaña importada: ${name} (${missions.length} ${missions.length === 1 ? 'misión' : 'misiones'}).`,
      pack.media.length > 0 && !media
        ? ['Sin sus voces y retratos: este navegador no deja guardarlos.']
        : [],
    );
  }
}
