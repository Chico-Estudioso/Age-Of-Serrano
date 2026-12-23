import { parseCampaign } from '../data/campaign-format';
import type { CampaignData } from '../data/campaigns';
import { voiceUrl } from '../data/characters';
import { type MapFile, MapError, readMap } from '../data/map-format';
import { type MenuMusic, SOUNDTRACK, trackName } from '../data/soundtrack';
import type { Published } from '../data/published';
import type { AdminSection } from '../game/admin-link';
import type { CampaignTest } from '../game/editor-test';
import { type MediaStore, mediaKey, mediaType } from '../game/media-store';
import {
  BACKUP_FILE,
  type BackupContent,
  backupSummary,
  buildBackup,
  mergeDrafts,
  readBackup,
} from '../editor/backup';
import {
  addDraft,
  addMission,
  assembleCampaign,
  type CampaignDraft,
  campaignVersion,
  moveMission,
  rememberText,
  removeDraft,
  setMissions,
  setScene,
  setVillage,
  uniqueId,
  updateDraft,
} from '../editor/campaign-doc';
import { refreshCampaignPackage, saveCampaignPackage } from '../editor/campaign-import';
import {
  addableMaps,
  audioText,
  type CampaignStep,
  campaignSteps,
  removeStep,
  stepsReady,
  stepsText,
} from '../editor/campaign-steps';
import {
  buildCampaignPackage,
  CAMPAIGN_FILE,
  readCampaignPackage,
} from '../editor/campaign-package';
import {
  cinematicRows,
  clock,
  applyTexts,
  copyName,
  type LibraryMap,
  MAX_LINE_TEXT,
  mapStats,
  mediaUsage,
  readLibraryMap,
  rejoinVoices,
  sameWords,
  setLineAudio,
  setLineText,
  sizeText,
  statsText,
  type VoiceLine,
  voiceLines,
} from '../editor/library';
import {
  fileSlug,
  mapDetail,
  mapFileName,
  type MapStore,
  newMapId,
  packageFileName,
} from '../editor/map-store';
import {
  buildPackage,
  missionMediaPaths,
  PACKAGE_MAP,
  readPackage,
} from '../editor/mission-package';
import { type MissingMap, missingMaps, missingQuestion } from '../editor/missing-maps';
import { MUSIC_FOLDER, saveTrack, trackIdFrom, trackOfPath } from '../editor/music-library';
import { type KeptInfo, recoverableFiles, type Safekeeping } from '../editor/safekeeping';
import { editButton, recordButton } from '../editor/voice-recorder';
import { lineTextBox } from '../editor/voice-studio';
import {
  loadVoice,
  type MediaAccess,
  saveEdited,
  saveVoice,
  uploadButton,
} from '../editor/voice-tools';
import { isZip, readZip } from '../editor/zip';
import type { PieceHashes } from '../editor/map-merge';
import {
  planEmpty,
  planPublication,
  planSummary,
  type PublicationState,
  type PublishPlan,
  REPO,
  settlePublished,
} from '../editor/publish';
import { fillAudioNames } from '../editor/dialog-doc';
import { missingRules } from '../team/team';
import { keptBlocks, keptDate } from './kept-block';
import { type RulesHelp, rulesSteps } from './rules-help';
import { chooseChanges } from './merge-dialog';

/**
 * El panel de administrador (`?admin`, docs/PANEL_ADMIN.md): un sitio para
 * todo lo que el autor hace para el juego. Niveles (abrir en el editor,
 * probar, duplicar, exportar, importar y borrar), campañas, cinemáticas,
 * audio (las voces de cada línea y los archivos guardados), el equipo y la
 * copia de seguridad de todo. Lo de este navegador; la nube es cosa del equipo.
 */
export interface AdminPanelOptions {
  section: AdminSection;
  maps: () => Promise<MapStore | null>;
  media: () => Promise<MediaStore | null>;
  /** La papelera y las copias automáticas (null si el navegador no las deja). */
  safe: () => Promise<Safekeeping | null>;
  /** ¿Va a respetar el navegador lo guardado aunque le falte sitio? null si no lo dice. */
  persisted: () => Promise<boolean | null>;
  /** Las campañas del editor (en localStorage). */
  drafts: { load(): CampaignDraft[]; save(drafts: CampaignDraft[]): void };
  /** Los mapas que trae el juego (se copian para hacer uno a partir de ellos). */
  gameMaps: Readonly<Record<string, unknown>>;
  /** Las campañas que trae el juego (se copian a las tuyas para cambiarlas). */
  gameCampaigns: Readonly<Record<string, CampaignData>>;
  /** ¿Hay editor? (en el ordenador, con ratón; en el iPad no). */
  desktop: boolean;
  /** Ha cambiado de apartado (para la dirección). */
  onSection(section: AdminSection): void;
  /** Abre el editor (con ese mapa, o como estaba). */
  openEditor(
    kind: 'libre' | 'campana',
    target: { map: MapFile; mapId: string | null } | null,
  ): void;
  /** Juega el mapa (y, con `preview`, empieza viendo esa cinemática). */
  test(map: MapFile, mapId: string | null, preview: string | null): void;
  /** Juega una campaña desde el paso `index` (y vuelve al panel). */
  playCampaign(test: CampaignTest, index: number): void;
  openTeam(): void;
  onExit(): void;
  download(blob: Blob, fileName: string): void;
  /** Una voz o un retrato para un paquete: el del navegador o, si no, el del juego. */
  find(path: string): Promise<Uint8Array | null>;
  /**
   * La música de la portada elegida en este navegador: `undefined`, la del
   * juego; `null`, sin música (src/audio/menu-music.ts).
   */
  menuMusic: {
    load(): MenuMusic | null | undefined;
    save(music: MenuMusic | null | undefined): void;
  };
  /** Lo que ha llegado al juego desde el panel (src/data/published.ts). */
  published: Published;
  /** «Publicar en el juego» (docs/PUBLICAR.md). */
  publishing: {
    upload(plan: PublishPlan, progress: (done: number, total: number) => void): Promise<void>;
    /** Cómo va una publicación, por su id. */
    state(id: string): Promise<PublicationState>;
    rules: RulesHelp;
  };
  now?: () => number;
  random?: () => number;
}

/** Una publicación que lleva más que esto en la cola se ha quedado parada. */
const STUCK_MS = 2 * 60 * 60 * 1000;

const SECTIONS: readonly { id: AdminSection; name: string; icon: string }[] = [
  { id: 'inicio', name: 'Inicio', icon: '<path d="M3 10 10 4l7 6v7h-4.5v-4.5h-5V17H3z"/>' },
  {
    id: 'niveles',
    name: 'Niveles',
    icon: '<path d="M2 5l5-2 6 2 5-2v12l-5 2-6-2-5 2zM7 3v12M13 5v12"/>',
  },
  { id: 'campanas', name: 'Campañas', icon: '<path d="M5 18V2M5 3h10l-2.5 3.5L15 10H5"/>' },
  {
    id: 'cinematicas',
    name: 'Cinemáticas',
    icon: '<rect x="2" y="6" width="16" height="11" rx="1"/><path d="M2 6l3-3h3L5 6M8 6l3-3h3l-3 3"/>',
  },
  {
    id: 'audio',
    name: 'Audio',
    icon: '<rect x="7" y="2" width="6" height="10" rx="3"/><path d="M4 9a6 6 0 0 0 12 0M10 15v3M7 18h6"/>',
  },
  {
    id: 'equipo',
    name: 'Equipo',
    icon: '<circle cx="7" cy="7" r="3"/><circle cx="14" cy="8" r="2.5"/><path d="M1.5 17c.5-3.5 3-5 5.5-5s5 1.5 5.5 5M12 12.5c2.5 0 5 1 5.5 4.5"/>',
  },
];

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

function button(text: string, className?: string): HTMLButtonElement {
  const b = el('button', className, text);
  b.type = 'button';
  return b;
}

function icon(svg: string): HTMLElement {
  const span = el('span', 'admin-icon');
  span.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg}</svg>`;
  return span;
}

function chip(text: string, tone: 'ok' | 'warn' | 'dim' = 'dim'): HTMLElement {
  return el('span', `admin-chip admin-chip-${tone}`, text);
}

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function message(error: unknown): string {
  if (error instanceof MapError) return error.message.split(':')[0] ?? error.message;
  return error instanceof Error ? error.message : String(error);
}

/** El formato de un audio guardado, por su tipo. */
function formatName(type: string): string {
  return type === 'audio/wav' ? 'WAV' : type === 'audio/mpeg' ? 'MP3' : 'AAC';
}

/** Un archivo guardado en el navegador, para la lista de audio. */
interface StoredFile {
  path: string;
  size: number;
  type: string;
  /** Lo que decía la línea al grabar esa voz (null si no se sabe). */
  said: string | null;
}

export class AdminPanel {
  private section: AdminSection;
  private readonly nav = new Map<AdminSection, HTMLButtonElement>();
  private readonly main: HTMLElement;
  private readonly status: HTMLElement;
  private store: MapStore | null = null;
  private mediaStore: MediaStore | null = null;
  private library: LibraryMap[] = [];
  private files: StoredFile[] = [];
  private drafts: CampaignDraft[] = [];
  private safe: Safekeeping | null = null;
  private kept: KeptInfo[] = [];
  private persisted: boolean | null = null;
  private readonly keptOpen = { copies: false, trash: false };
  private loaded = false;
  private search = '';
  private lineFilter: 'todas' | 'sin-voz' | 'con-voz' | 'otro-texto' = 'todas';
  private lineMap = '';
  private gamesOpen = false;
  private gameCampaignsOpen = false;
  /** Cómo va cada publicación enviada, por su id. */
  private readonly publications = new Map<string, PublicationState>();
  /** Se está preparando o subiendo una. */
  private publishing = false;
  /** Firebase no deja publicar: faltan las reglas nuevas. */
  private rulesMissing = false;
  private gameFiles: Map<string, string[]> | null = null;
  private readonly player = new Audio();
  private playing: string | null = null;
  private readonly form: MediaAccess;

  constructor(
    root: HTMLElement,
    private readonly options: AdminPanelOptions,
  ) {
    this.section = options.section;
    this.form = { media: () => options.media() };
    root.hidden = false;
    root.replaceChildren();

    const bar = el('header', 'admin-bar');
    const brand = el('div', 'admin-brand');
    const title = el('h1', undefined, 'Panel de administrador');
    title.id = 'admin-title';
    brand.append(
      title,
      el('p', 'admin-tagline', 'Tus niveles, campañas, cinemáticas y audios de este navegador'),
    );
    const exit = button('Volver a la portada', 'admin-exit');
    exit.addEventListener('click', () => options.onExit());
    bar.append(brand, exit);

    const nav = el('nav', 'admin-nav');
    nav.setAttribute('aria-label', 'Apartados del panel');
    for (const s of SECTIONS) {
      const b = button('', 'admin-nav-item');
      b.dataset.section = s.id;
      b.append(icon(s.icon), el('span', 'admin-nav-name', s.name), el('span', 'admin-badge'));
      b.addEventListener('click', () => this.go(s.id));
      this.nav.set(s.id, b);
      nav.append(b);
    }

    this.main = el('main', 'admin-main');
    this.main.setAttribute('aria-labelledby', 'admin-section-title');
    this.status = el('p', 'admin-status');
    this.status.setAttribute('role', 'status');
    root.append(bar, nav, this.main, this.status);
    this.player.addEventListener('ended', () => this.stopPlaying());
    void this.refresh();
    void options.persisted().then((persisted) => {
      this.persisted = persisted;
      if (this.loaded && this.section === 'inicio') this.render();
    });
  }

  /** Cambia de apartado. */
  go(section: AdminSection): void {
    this.section = section;
    this.options.onSection(section);
    this.say('');
    this.render();
    this.main.scrollTop = 0;
  }

  private say(text: string, problem = false): void {
    this.status.textContent = text;
    this.status.classList.toggle('admin-problem', problem);
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  private newId(): string {
    return newMapId(this.now(), (this.options.random ?? Math.random)());
  }

  /** Vuelve a leer todo lo del navegador y redibuja el apartado. */
  private async refresh(): Promise<void> {
    this.store = await this.options.maps();
    this.mediaStore = await this.options.media();
    this.safe = await this.options.safe();
    this.kept = (await this.safe?.store.list()) ?? [];
    const library: LibraryMap[] = [];
    if (this.store) {
      for (const info of await this.store.list()) {
        library.push(readLibraryMap(info, await this.store.get(info.id)));
      }
    }
    this.library = library;
    const media = this.mediaStore;
    const files = await Promise.all(
      ((await media?.list()) ?? []).map(async (path): Promise<StoredFile[]> => {
        const [blob, said] = await Promise.all([media!.get(path), media!.said(path)]);
        return blob ? [{ path, size: blob.size, type: blob.type || mediaType(path), said }] : [];
      }),
    );
    this.files = files.flat();
    this.settleDrafts();
    this.loaded = true;
    this.render();
    void this.checkPublications();
  }

  /** Lee las campañas y, si ya ha llegado lo que publicaste, lo apunta (`settlePublished`). */
  private settleDrafts(): void {
    const before = this.options.drafts.load();
    const drafts = before.map((d) =>
      settlePublished(d, this.options.published, this.options.gameCampaigns),
    );
    if (drafts.some((d, k) => d !== before[k])) this.options.drafts.save(drafts);
    this.drafts = drafts;
  }

  private stored(path: string | null): boolean {
    return path !== null && this.files.some((f) => f.path === path);
  }

  /** ¿Se oye (o se ve) en la partida? Está en este navegador o va con el juego. */
  private available(path: string | null): boolean {
    return this.stored(path) || (path !== null && path in this.options.published.media);
  }

  private render(): void {
    for (const [id, b] of this.nav) {
      if (id === this.section) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    this.renderBadges();
    if (!this.loaded) {
      this.main.replaceChildren(el('p', 'admin-intro', 'Cargando lo que hay en este navegador…'));
      return;
    }
    const parts: Record<AdminSection, () => HTMLElement[]> = {
      inicio: () => this.renderHome(),
      niveles: () => this.renderLevels(),
      campanas: () => this.renderCampaigns(),
      cinematicas: () => this.renderCinematics(),
      audio: () => this.renderAudio(),
      equipo: () => this.renderTeam(),
    };
    // Si estabas escribiendo en un cuadro de texto de línea, sigues en él.
    const active = document.activeElement;
    const keep =
      active instanceof HTMLTextAreaElement && this.main.contains(active) && active.dataset.line
        ? {
            key: active.dataset.line,
            value: active.value,
            start: active.selectionStart,
            end: active.selectionEnd,
          }
        : null;
    this.main.replaceChildren(...parts[this.section]());
    if (keep) {
      const box = [...this.main.querySelectorAll<HTMLTextAreaElement>('textarea[data-line]')].find(
        (t) => t.dataset.line === keep.key,
      );
      if (box) {
        box.value = keep.value;
        box.focus();
        box.setSelectionRange(keep.start, keep.end);
      }
    }
  }

  private renderBadges(): void {
    const missing = this.missingVoices().length;
    const badges: Partial<Record<AdminSection, string>> = this.loaded
      ? {
          niveles: String(this.library.length),
          campanas: String(this.drafts.length),
          cinematicas: String(cinematicRows(this.library).length),
          audio: missing > 0 ? String(missing) : '',
        }
      : {};
    for (const [id, b] of this.nav) {
      const badge = b.querySelector('.admin-badge')!;
      badge.textContent = badges[id] ?? '';
      badge.classList.toggle('admin-badge-warn', id === 'audio' && missing > 0);
      b.title = id === 'audio' && missing > 0 ? `${count(missing, 'línea', 'líneas')} sin voz` : '';
    }
  }

  private heading(text: string, intro?: string): HTMLElement[] {
    const h = el('h2', undefined, text);
    h.id = 'admin-section-title';
    return intro ? [h, el('p', 'admin-intro', intro)] : [h];
  }

  /** Lo que dice la voz de esa línea, si se grabó con otro texto que el de ahora; si no, null. */
  private otherText(line: VoiceLine): string | null {
    const path = voiceUrl(line.audio);
    const said = this.files.find((f) => f.path === path)?.said;
    return said && !sameWords(said, line.text) ? said : null;
  }

  private missingVoices(): VoiceLine[] {
    return voiceLines(this.library).filter((l) => !this.available(voiceUrl(l.audio)));
  }

  // --- Inicio ---------------------------------------------------------------

  private renderHome(): HTMLElement[] {
    const missions = this.library.filter((m) => m.map && mapStats(m.map).mission).length;
    const broken = this.library.filter((m) => m.problems.length > 0);
    const cinematics = cinematicRows(this.library);
    const lines = voiceLines(this.library);
    const missing = this.missingVoices();
    const total = cinematics.reduce((n, c) => n + c.seconds, 0);

    const cards = el('div', 'admin-cards');
    const card = (section: AdminSection, big: number, label: string, detail: string) => {
      const box = el('section', 'admin-card');
      const go = button('Ver');
      go.setAttribute('aria-label', `Ver ${SECTIONS.find((s) => s.id === section)!.name}`);
      go.addEventListener('click', () => this.go(section));
      box.append(
        el('span', 'admin-card-label', label),
        el('b', 'admin-big', String(big)),
        el('span', 'admin-card-detail', detail),
        go,
      );
      cards.append(box);
    };
    card(
      'niveles',
      this.library.length,
      'Mapas guardados',
      this.library.length === 0
        ? 'ninguno aún'
        : `${count(missions, 'misión', 'misiones')} · ${broken.length === 0 ? 'todos se pueden jugar' : `${broken.length} con problemas`}`,
    );
    card(
      'campanas',
      this.drafts.length,
      'Campañas',
      this.drafts.length === 0
        ? 'ninguna aún'
        : count(
            this.drafts.reduce((n, d) => n + d.missions.length, 0),
            'misión en total',
            'misiones en total',
          ),
    );
    card(
      'cinematicas',
      cinematics.length,
      'Cinemáticas',
      cinematics.length === 0 ? 'ninguna aún' : `${clock(total)} en total`,
    );
    card(
      'audio',
      lines.length - missing.length,
      'Líneas con voz',
      lines.length === 0
        ? 'tus mapas aún no tienen líneas'
        : missing.length === 0
          ? `de ${lines.length}: no falta ninguna`
          : `${count(missing.length, 'línea', 'líneas')} sin voz`,
    );

    const todo = el('ul', 'admin-list admin-todo');
    const add = (text: string, action: string, run: () => void) => {
      const li = el('li', 'admin-todo-item');
      const b = button(action);
      b.addEventListener('click', run);
      li.append(el('span', undefined, text), b);
      todo.append(li);
    };
    for (const m of broken) {
      add(`«${m.name}» no se puede jugar: ${m.problems[0] ?? ''}`, 'Ver', () => this.go('niveles'));
    }
    for (const draft of this.drafts) {
      const gone = this.missing(draft).filter((m) => m.from);
      if (gone.length === 0) continue;
      const names = gone.map((m) => `«${m.name}»`).join(', ');
      add(
        `A «${draft.name}» ${gone.length === 1 ? 'le falta un mapa' : `le faltan ${gone.length} mapas`}: ${names}`,
        'Recuperar',
        () => void this.recoverMissing(draft, gone),
      );
    }
    const byMap = new Map<string, number>();
    for (const l of missing) byMap.set(l.mapName, (byMap.get(l.mapName) ?? 0) + 1);
    for (const [name, n] of byMap) {
      add(`«${name}»: ${count(n, 'línea', 'líneas')} sin voz`, 'Grabar', () => {
        this.lineFilter = 'sin-voz';
        this.lineMap = this.library.find((m) => m.map?.name === name)?.id ?? '';
        this.go('audio');
      });
    }
    const changed = new Map<string, VoiceLine[]>();
    for (const l of lines) {
      if (this.otherText(l)) changed.set(l.mapId, [...(changed.get(l.mapId) ?? []), l]);
    }
    for (const [id, list] of changed) {
      add(
        `«${list[0]!.mapName}»: ${list.length === 1 ? '1 voz dice otro texto' : `${list.length} voces dicen otro texto`} que el de ahora`,
        'Revisar',
        () => {
          this.lineFilter = 'otro-texto';
          this.lineMap = id;
          this.go('audio');
        },
      );
    }
    for (const c of cinematics.filter((c) => c.launchers.length === 0)) {
      add(`Cinemática «${c.name}» de «${c.mapName}»: ningún trigger la lanza`, 'Ver', () =>
        this.go('cinematicas'),
      );
    }
    if (todo.childElementCount === 0) {
      todo.append(el('li', 'admin-empty', 'No falta nada: todo se puede jugar y tiene su voz.'));
    }

    const backup = el('section', 'admin-block');
    const exportAll = button('Exportar todo (ZIP)');
    exportAll.addEventListener('click', () => void this.exportBackup());
    const importAll = this.importButton('Importar una copia…', '.zip,application/zip', false);
    const row = el('div', 'admin-row');
    row.append(exportAll, importAll);
    backup.append(
      el('h3', undefined, 'Copia de seguridad'),
      el(
        'p',
        'admin-help',
        'Todo lo de este navegador en un solo ZIP: mapas, campañas, voces y retratos. Para no perderlo si se borran los datos del navegador, o para llevarlo a otro ordenador. Al importarla, lo que tenga el mismo id se sustituye (antes se hace una copia automática).',
      ),
      row,
      ...this.safetyNotes(),
    );
    const kept = this.safe
      ? keptBlocks(
          this.kept,
          recoverableFiles(this.kept, (path) => this.stored(path)),
          this.keptOpen,
          {
            back: (info) => void this.backToCopy(info),
            recover: (info) => void this.recover([info]),
            recoverFiles: (files) => void this.recover(files),
            empty: () => void this.emptyTrash(),
          },
        )
      : [];

    return [
      ...this.heading(
        'Inicio',
        'Desde aquí gestionas lo que haces para el juego. Todo vive en este navegador: haz una copia de seguridad de vez en cuando.',
      ),
      cards,
      el('h3', undefined, 'Lo que falta'),
      todo,
      backup,
      ...kept,
    ];
  }

  /** Lo que puede perderse: las voces que solo están aquí y si el navegador guarda bien. */
  private safetyNotes(): HTMLElement[] {
    const notes: HTMLElement[] = [];
    const only = this.files.filter(
      (f) => f.path.startsWith('voces/') && !(f.path in this.options.published.media),
    ).length;
    if (only > 0) {
      notes.push(
        el(
          'p',
          'admin-help admin-safety',
          `${only === 1 ? '1 voz no está' : `${only} voces no están`} todavía en el juego: solo ${only === 1 ? 'existe' : 'existen'} en este navegador y en las copias que hayas exportado. «Publicar en el juego» (en Campañas) las guarda también fuera.`,
        ),
      );
    }
    if (this.persisted === false) {
      notes.push(
        el(
          'p',
          'admin-help admin-safety',
          'Este navegador no asegura que vaya a conservar lo guardado si le falta sitio: exporta una copia o publica a menudo.',
        ),
      );
    }
    return notes;
  }

  // --- Papelera y copias automáticas ------------------------------------------

  /** Los pasos de esa campaña cuyo mapa ya no está, y de dónde pueden volver. */
  private missing(draft: CampaignDraft): MissingMap[] {
    const stored = new Set(this.library.map((m) => m.id));
    return missingMaps(draft, stored, this.kept, this.options.gameCampaigns);
  }

  /** Hace la copia automática; si no se puede, pregunta si seguir sin ella. */
  private async copyBefore(what: string): Promise<boolean> {
    try {
      if (this.safe && this.store) {
        await this.safe.snapshot(what, this.store, this.options.drafts.load());
      }
      return true;
    } catch (error) {
      return confirm(
        `No se ha podido hacer la copia automática (${message(error)}). ¿Seguir sin ella?`,
      );
    }
  }

  /** Vuelve a cómo estaban los mapas y las campañas en esa copia. */
  private async backToCopy(info: KeptInfo): Promise<void> {
    const content = await this.safe?.store.get(info.id);
    if (content?.kind !== 'copia' || !this.store) return;
    const date = keptDate(info);
    const question = `¿Volver a cómo estaba todo el ${date}? Trae ${count(content.maps.length, 'mapa', 'mapas')} y ${count(content.drafts.length, 'campaña', 'campañas')}: lo que hayas cambiado desde entonces en ellos se sustituye (antes se guarda otra copia). Los mapas nuevos y las voces se quedan.`;
    if (!confirm(question)) return;
    if (!(await this.copyBefore(`Antes de volver a la copia del ${date}`))) return;
    try {
      for (const m of content.maps) await this.store.put(m.id, m.map as MapFile, m.savedAt);
      this.options.drafts.save(mergeDrafts(this.options.drafts.load(), content.drafts));
    } catch (error) {
      this.say(`No se ha podido volver a la copia: ${message(error)}`, true);
      return;
    }
    await this.refresh();
    this.say(`Todo vuelve a estar como el ${date}.`);
  }

  /** Saca eso de la papelera y lo deja donde estaba. */
  private async recover(items: readonly KeptInfo[]): Promise<void> {
    if (!this.safe) return;
    const done: string[] = [];
    try {
      for (const info of items) {
        const name = await this.putBack(info);
        if (!name) continue;
        done.push(name);
        await this.safe.store.remove([info.id]);
      }
    } catch (error) {
      await this.refresh();
      this.say(`No se ha podido recuperar todo: ${message(error)}`, true);
      return;
    }
    await this.refresh();
    this.say(
      done.length === 1
        ? `Recuperado: ${done[0]}.`
        : `Recuperados ${count(done.length, 'archivo', 'archivos')}.`,
    );
  }

  /** Deja en su sitio algo de la papelera (sin sacarlo de ella) y dice cómo se llama. */
  private async putBack(info: KeptInfo): Promise<string | null> {
    const content = await this.safe?.store.get(info.id);
    if (content?.kind === 'mapa' && this.store) {
      const { id, map, savedAt } = content.map;
      // Si mientras tanto hay otro con su id (de una copia importada), entra aparte.
      const taken = (await this.store.get(id)) !== null;
      await this.store.put(taken ? this.newId() : id, map as MapFile, savedAt);
      return `«${info.title}»`;
    }
    if (content?.kind === 'archivo' && this.mediaStore) {
      await this.mediaStore.put(content.path, content.blob, info.said);
      return info.title;
    }
    if (content?.kind === 'campana') {
      const drafts = this.options.drafts.load();
      const id = uniqueId(content.draft.id, new Set(drafts.map((d) => d.id)), 'campana');
      this.options.drafts.save([...drafts, { ...content.draft, id }]);
      return `la campaña «${info.title}»`;
    }
    return null;
  }

  /** Devuelve a su campaña los mapas que le faltan: de la papelera o, si no, del juego. */
  private async recoverMissing(
    draft: CampaignDraft,
    missing: readonly MissingMap[],
  ): Promise<void> {
    if (!this.store) return;
    const names: string[] = [];
    try {
      for (const m of missing) {
        if (m.from?.kind === 'papelera') {
          const { keptId } = m.from;
          const info = this.kept.find((k) => k.id === keptId);
          if (!info || !(await this.putBack(info))) continue;
          await this.safe?.store.remove([keptId]);
        } else if (m.from) {
          const recorded = new Map(this.files.map((f) => [f.path, f.said]));
          const voiced = rejoinVoices(m.from.map, recorded);
          await this.store.put(m.mapId, applyTexts(voiced, draft.texts ?? {}), this.now());
        } else continue;
        names.push(`«${m.name}»`);
      }
    } catch (error) {
      await this.refresh();
      this.say(`No se ha podido recuperar todo: ${message(error)}`, true);
      return;
    }
    await this.refresh();
    this.say(`De vuelta en «${draft.name}»: ${names.join(', ')}.`);
  }

  private async emptyTrash(): Promise<void> {
    const trash = this.kept.filter((k) => k.kind !== 'copia');
    if (
      !confirm(
        `¿Vaciar la papelera? ${trash.length === 1 ? 'Se borra 1 cosa' : `Se borran ${trash.length} cosas`} para siempre. Las copias automáticas se quedan.`,
      )
    )
      return;
    await this.safe?.store.remove(trash.map((k) => k.id));
    await this.refresh();
    this.say('Papelera vacía.');
  }

  /** Lo que se dice al borrar: dónde queda. */
  private afterRemoving(): string {
    return this.safe ? 'Se queda 30 días en la papelera (en Inicio).' : 'No se puede deshacer.';
  }

  // --- Niveles --------------------------------------------------------------

  private renderLevels(): HTMLElement[] {
    const tools = el('div', 'admin-toolbar');
    const search = el('input', 'admin-search');
    search.type = 'search';
    search.placeholder = 'Buscar por nombre';
    search.setAttribute('aria-label', 'Buscar mapas por nombre');
    search.value = this.search;
    search.addEventListener('input', () => {
      this.search = search.value;
      list.replaceChildren(...this.levelItems());
    });
    tools.append(
      search,
      this.importButton('Importar…', '.json,.zip,application/json,application/zip', true),
    );
    if (this.options.desktop) {
      const editor = button('Abrir el editor');
      editor.addEventListener('click', () => this.options.openEditor('libre', null));
      tools.append(editor);
    }
    const list = el('ul', 'admin-list');
    list.setAttribute('aria-label', 'Tus mapas');
    list.append(...this.levelItems());

    const games = el('details', 'admin-block');
    games.open = this.gamesOpen;
    games.addEventListener('toggle', () => {
      this.gamesOpen = games.open;
    });
    const entries = Object.entries(this.options.gameMaps);
    games.append(el('summary', undefined, `Mapas del juego (${entries.length})`));
    const gameList = el('ul', 'admin-list');
    for (const [id, raw] of entries) {
      let map: MapFile;
      try {
        map = readMap(raw);
      } catch {
        continue;
      }
      const copy = button('Copiar a mis mapas');
      copy.setAttribute('aria-label', `Copiar «${map.name}» a mis mapas`);
      copy.addEventListener('click', () => void this.copyGameMap(map));
      const json = button('Exportar JSON');
      json.addEventListener('click', () => this.downloadJson(map));
      gameList.append(
        this.item(
          map.name,
          [`${map.width} x ${map.height} · ${id}`, statsText(mapStats(map))],
          [copy, json],
        ),
      );
    }
    games.append(gameList);

    return [
      ...this.heading(
        'Niveles',
        'Tus mapas y misiones guardados en este navegador. «Importar…» acepta mapas (.json), paquetes de misión o de campaña y copias de seguridad (.zip), varios a la vez.',
      ),
      tools,
      el('h3', undefined, `Tus mapas (${this.library.length})`),
      list,
      games,
    ];
  }

  private levelItems(): HTMLElement[] {
    const wanted = this.search.trim().toLowerCase();
    const maps = this.library.filter((m) => m.name.toLowerCase().includes(wanted));
    if (this.library.length === 0) {
      return [
        el(
          'li',
          'admin-empty',
          this.options.desktop
            ? 'Aún no tienes mapas guardados: hazlos en el editor y guárdalos (Ctrl+S), impórtalos o copia uno del juego.'
            : 'Aún no tienes mapas guardados en este aparato: impórtalos o copia uno del juego.',
        ),
      ];
    }
    if (maps.length === 0) return [el('li', 'admin-empty', 'Ningún mapa se llama así.')];
    return maps.map((m) => this.levelItem(m));
  }

  private levelItem(entry: LibraryMap): HTMLElement {
    const map = entry.map;
    const actions: HTMLElement[] = [];
    if (map && this.options.desktop) {
      const edit = button('Editar');
      edit.setAttribute('aria-label', `Editar «${entry.name}»`);
      edit.addEventListener('click', () =>
        this.options.openEditor('libre', { map, mapId: entry.id }),
      );
      actions.push(edit);
    }
    if (map && entry.problems.length === 0) {
      const play = button('Probar');
      play.setAttribute('aria-label', `Probar «${entry.name}»`);
      play.addEventListener('click', () => this.options.test(map, entry.id, null));
      actions.push(play);
    }
    const more: [string, () => void, boolean?][] = [];
    if (map) {
      more.push(
        ['Duplicar', () => void this.duplicate(entry, map)],
        ['Renombrar…', () => void this.rename(entry, map)],
        ['Exportar JSON', () => this.downloadJson(map)],
        ['Exportar paquete (ZIP)', () => void this.exportMission(map)],
      );
      for (const d of this.drafts) {
        if (!d.missions.includes(entry.id)) {
          more.push([`Añadir a la campaña «${d.name}»`, () => this.addToCampaign(d.id, entry.id)]);
        }
      }
    }
    more.push(['Borrar…', () => void this.removeMap(entry), true]);
    actions.push(this.menu(`Más acciones de ${entry.name}`, more));

    const lines = [mapDetail(entry)];
    if (map) lines.push(statsText(mapStats(map)));
    const li = this.item(entry.name, lines, actions);
    const title = li.querySelector('.admin-item-title')!;
    title.append(
      entry.problems.length === 0
        ? chip('Se puede jugar', 'ok')
        : chip(
            map ? count(entry.problems.length, 'problema', 'problemas') : 'No se puede abrir',
            'warn',
          ),
    );
    if (entry.problems.length > 0) {
      const details = el('details', 'admin-problems');
      details.append(el('summary', undefined, 'Ver qué le pasa'));
      const ul = el('ul');
      for (const p of entry.problems.slice(0, 12)) ul.append(el('li', undefined, p));
      if (entry.problems.length > 12)
        ul.append(el('li', undefined, `y ${entry.problems.length - 12} más`));
      details.append(ul);
      li.querySelector('.admin-item-main')!.append(details);
    }
    return li;
  }

  /** Una fila de lista: título, líneas de detalle y botones. */
  private item(
    title: string,
    details: readonly string[],
    actions: readonly HTMLElement[],
  ): HTMLLIElement {
    const li = el('li', 'admin-item');
    const main = el('div', 'admin-item-main');
    const head = el('div', 'admin-item-title');
    head.append(el('b', undefined, title));
    main.append(head, ...details.map((d) => el('span', 'admin-item-detail', d)));
    const side = el('div', 'admin-item-actions');
    side.append(...actions);
    li.append(main, side);
    return li;
  }

  /** "Más ▾": un menú con más acciones. */
  private menu(label: string, items: readonly [string, () => void, boolean?][]): HTMLElement {
    const details = el('details', 'admin-menu');
    const summary = el('summary', undefined, 'Más ▾');
    summary.setAttribute('aria-label', label);
    const box = el('div', 'admin-menu-items');
    for (const [text, run, danger] of items) {
      const b = button(text, danger ? 'admin-danger' : undefined);
      b.addEventListener('click', () => {
        details.open = false;
        run();
      });
      box.append(b);
    }
    details.append(summary, box);
    return details;
  }

  private downloadJson(map: MapFile): void {
    const blob = new Blob([`${JSON.stringify(map, null, 2)}\n`], { type: 'application/json' });
    this.options.download(blob, mapFileName(map.name));
  }

  private async exportMission(map: MapFile): Promise<void> {
    const { zip, missing } = await buildPackage(map, this.options.find);
    this.options.download(
      new Blob([zip as BlobPart], { type: 'application/zip' }),
      packageFileName(map.name),
    );
    this.say(
      missing.length > 0
        ? `Paquete descargado, sin ${count(missing.length, 'archivo', 'archivos')} que no están: ${missing.join(', ')}.`
        : `Paquete de «${map.name}» descargado.`,
      missing.length > 0,
    );
  }

  private async duplicate(entry: LibraryMap, map: MapFile): Promise<void> {
    if (!this.store) return;
    const name = copyName(
      map.name,
      this.library.map((m) => m.name),
    );
    await this.store.put(this.newId(), { ...map, name }, this.now());
    await this.refresh();
    this.say(`«${entry.name}» duplicado como «${name}».`);
  }

  private async rename(entry: LibraryMap, map: MapFile): Promise<void> {
    if (!this.store) return;
    const name = prompt('Nuevo nombre del mapa:', map.name)?.trim();
    if (!name || name === map.name) return;
    await this.store.put(entry.id, { ...map, name: name.slice(0, 80) }, this.now());
    await this.refresh();
    this.say(`Ahora se llama «${name.slice(0, 80)}».`);
  }

  private async removeMap(entry: LibraryMap): Promise<void> {
    if (!this.store) return;
    const campaigns = this.drafts.filter((d) => d.missions.includes(entry.id)).map((d) => d.name);
    const warning = campaigns.length > 0 ? ` Es una misión de: ${campaigns.join(', ')}.` : '';
    if (!confirm(`¿Borrar «${entry.name}»? ${this.afterRemoving()}${warning}`)) return;
    try {
      await this.store.remove(entry.id);
    } catch (error) {
      this.say(`No se ha borrado «${entry.name}»: ${message(error)}`, true);
      return;
    }
    await this.refresh();
    this.say(`«${entry.name}» borrado.`);
  }

  private async copyGameMap(map: MapFile): Promise<void> {
    if (!this.store) {
      this.say('Este navegador no deja guardar mapas.', true);
      return;
    }
    const name = copyName(
      map.name,
      this.library.map((m) => m.name),
    );
    await this.store.put(this.newId(), { ...map, name }, this.now());
    await this.refresh();
    this.say(`Copiado a tus mapas como «${name}».`);
  }

  // --- Importar ---------------------------------------------------------------

  /** Botón que abre archivos y los importa, sean lo que sean (mapa, paquete o copia). */
  private importButton(text: string, accept: string, multiple: boolean): HTMLElement {
    const wrap = el('span', 'admin-file');
    const input = el('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.hidden = true;
    input.setAttribute('aria-label', text);
    const b = button(text);
    b.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const files = [...(input.files ?? [])];
      input.value = '';
      if (files.length > 0) void this.importFiles(files);
    });
    wrap.append(b, input);
    return wrap;
  }

  private async importFiles(files: readonly File[]): Promise<void> {
    if (!this.store) {
      this.say('Este navegador no deja guardar mapas: no se puede importar.', true);
      return;
    }
    const notes: string[] = [];
    let problem = false;
    for (const file of files) {
      try {
        notes.push(await this.importOne(this.store, file));
      } catch (error) {
        problem = true;
        notes.push(`No se puede importar «${file.name}»: ${message(error)}.`);
      }
    }
    await this.refresh();
    this.say(notes.join(' '), problem);
  }

  /** Importa un archivo y dice qué ha hecho. */
  private async importOne(store: MapStore, file: File): Promise<string> {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isZip(bytes)) {
      let raw: unknown;
      try {
        raw = JSON.parse(new TextDecoder().decode(bytes));
      } catch {
        throw new Error('no es un mapa (JSON) ni un paquete (ZIP)');
      }
      const map = readMap(raw);
      await store.put(this.newId(), map, this.now());
      return `Mapa importado: «${map.name}».`;
    }
    const names = (await readZip(bytes)).map((e) => e.name);
    const has = (name: string) => names.some((n) => n === name || n.endsWith(`/${name}`));
    if (has(BACKUP_FILE)) return this.importBackup(store, bytes);
    if (has(CAMPAIGN_FILE)) return this.importCampaign(store, bytes);
    if (has(PACKAGE_MAP)) return this.importMission(store, bytes);
    throw new Error('no es un paquete del juego (ni de misión, ni de campaña, ni una copia)');
  }

  private async importMission(store: MapStore, bytes: Uint8Array): Promise<string> {
    const pack = await readPackage(bytes);
    const map = readMap(pack.map);
    await store.put(this.newId(), map, this.now());
    const saved = await this.saveMedia(pack.media.map((e) => ({ path: e.name, data: e.data })));
    return `Misión importada: «${map.name}»${saved > 0 ? ` con ${count(saved, 'archivo', 'archivos')}` : ''}.`;
  }

  private async importCampaign(store: MapStore, bytes: Uint8Array): Promise<string> {
    const pack = await readCampaignPackage(bytes);
    parseCampaign(pack.campaign, pack.maps);
    const saved = await saveCampaignPackage(pack, {
      maps: store,
      media: this.mediaStore,
      drafts: this.options.drafts.load(),
      now: () => this.now(),
      random: this.options.random ?? Math.random,
    });
    this.options.drafts.save(saved.drafts);
    const n = saved.draft.missions.length;
    return `Campaña importada: «${saved.draft.name}» (${count(n, 'misión', 'misiones')}).${saved.withoutMedia ? ' Sin sus voces y retratos: este navegador no deja guardarlos.' : ''}`;
  }

  private async importBackup(store: MapStore, bytes: Uint8Array): Promise<string> {
    const backup = await readBackup(bytes);
    if (
      !confirm(
        `La copia trae ${backupSummary(backup)}. Lo que tenga el mismo id se sustituye. ¿Seguir?`,
      )
    ) {
      return 'Copia sin importar.';
    }
    if (!(await this.copyBefore('Antes de importar una copia de seguridad'))) {
      return 'Copia sin importar.';
    }
    const skipped: string[] = [];
    for (const m of backup.maps) {
      try {
        await store.put(m.id, readMap(m.map), m.savedAt);
      } catch {
        skipped.push(m.id);
      }
    }
    await this.saveMedia(backup.media);
    if (backup.drafts.length > 0) {
      this.options.drafts.save(mergeDrafts(this.options.drafts.load(), backup.drafts));
    }
    return `Copia importada: ${backupSummary(backup)}.${skipped.length > 0 ? ` No se han podido leer: ${skipped.join(', ')}.` : ''}`;
  }

  /** Guarda voces y retratos en el navegador; devuelve cuántos. */
  private async saveMedia(files: readonly BackupContent['media'][number][]): Promise<number> {
    if (!this.mediaStore) return 0;
    for (const f of files) {
      const blob = new Blob([f.data as BlobPart], { type: mediaType(f.path) });
      await this.mediaStore.put(mediaKey(f.path), blob, f.said);
    }
    return files.length;
  }

  private async exportBackup(): Promise<void> {
    if (!this.store) {
      this.say('Este navegador no deja guardar mapas: no hay nada que copiar.', true);
      return;
    }
    const maps = [];
    for (const m of this.library)
      maps.push({ id: m.id, savedAt: m.savedAt, map: await this.store.get(m.id) });
    const media = [];
    for (const f of this.files) {
      const blob = await this.mediaStore?.get(f.path);
      if (!blob) continue;
      media.push({
        path: f.path,
        data: new Uint8Array(await blob.arrayBuffer()),
        said: f.said,
      });
    }
    const now = this.now();
    const content = { maps, drafts: this.drafts, media };
    const { zip, skipped } = buildBackup(content, now);
    const day = new Date(now).toISOString().slice(0, 10);
    this.options.download(
      new Blob([zip as BlobPart], { type: 'application/zip' }),
      `age-of-serrano-copia-${day}.zip`,
    );
    this.say(
      `Copia descargada: ${backupSummary(content)}.${skipped.length > 0 ? ` Sin ${skipped.join(', ')} (no se leen bien).` : ''}`,
      skipped.length > 0,
    );
  }

  // --- Campañas -------------------------------------------------------------

  private renderCampaigns(): HTMLElement[] {
    const tools = el('div', 'admin-toolbar');
    const create = button('Nueva campaña');
    create.addEventListener('click', () => this.createCampaign());
    tools.append(create, this.importButton('Importar paquete…', '.zip,application/zip', true));
    if (this.options.desktop) {
      const editor = button('Abrir el editor de campaña');
      editor.addEventListener('click', () => this.options.openEditor('campana', null));
      tools.append(editor);
    }
    const list = el('ul', 'admin-list');
    list.setAttribute('aria-label', 'Tus campañas');
    if (this.drafts.length === 0) {
      list.append(
        el(
          'li',
          'admin-empty',
          'No hay campañas: crea una con «Nueva campaña», copia una del juego o importa un paquete.',
        ),
      );
    }
    for (const draft of this.drafts) list.append(this.campaignItem(draft));
    return [
      ...this.heading(
        'Campañas',
        'Tus campañas con sus pasos en orden: misiones y escenas (solo su cinemática, entre misiones). Añade tus mapas guardados, súbelos o bájalos y pruébala desde el paso que quieras. «Publicar en el juego» lleva a todo el mundo lo que hayas cambiado y las voces que hayas grabado. Su paquete (ZIP) lleva los mapas, las voces, los retratos, la música y las ilustraciones.',
      ),
      tools,
      ...this.rulesBox(),
      list,
      this.gameCampaignsBlock(),
    ];
  }

  private campaignItem(draft: CampaignDraft): HTMLElement {
    const steps = campaignSteps(draft, this.library, (path) => this.available(path));
    const ready = stepsReady(steps);
    const play = button('▶ Jugar');
    play.setAttribute('aria-label', `Jugar «${draft.name}»`);
    play.disabled = !ready;
    play.addEventListener('click', () => void this.playCampaign(draft, 0));
    const exportButton = button('Exportar paquete (ZIP)');
    exportButton.setAttribute('aria-label', `Exportar el paquete de «${draft.name}»`);
    exportButton.disabled = draft.missions.length === 0;
    exportButton.addEventListener('click', () => void this.exportCampaign(draft));
    const more = this.menu(`Más acciones de ${draft.name}`, [
      ['Renombrar…', () => this.editCampaign(draft, 'name')],
      ['Cambiar la descripción…', () => this.editCampaign(draft, 'description')],
      ['Cambiar el autor…', () => this.editCampaign(draft, 'author')],
      ['Borrar…', () => void this.removeCampaign(draft), true],
    ]);
    const publish = button('Publicar en el juego');
    publish.setAttribute('aria-label', `Publicar «${draft.name}» en el juego`);
    publish.dataset.focus = `publicar:${draft.id}`;
    publish.disabled = !ready || this.publishing;
    publish.addEventListener('click', () => void this.publishCampaign(draft));
    const details = [stepsText(steps)];
    if (draft.author) details.push(`De ${draft.author}`);
    if (draft.description) details.push(draft.description);
    if (steps.length > 0) details.push(audioText(steps));
    const li = this.item(draft.name, details, [play, publish, exportButton, more]);
    li.classList.add('admin-campaign');
    const sent = this.publicationNote(draft);
    if (sent) li.querySelector('.admin-item-main')!.append(sent);
    li.querySelector('.admin-item-title')!.append(
      steps.length === 0
        ? chip('Vacía')
        : ready
          ? chip('Se puede jugar', 'ok')
          : chip('Falta arreglar', 'warn'),
    );
    const ol = el('ol', 'admin-steps');
    ol.setAttribute('aria-label', `Pasos de «${draft.name}»`);
    const gone = this.missing(draft);
    steps.forEach((step, k) =>
      ol.append(
        this.stepItem(
          draft,
          step,
          k,
          steps.length,
          gone.find((m) => m.mapId === step.mapId),
        ),
      ),
    );
    li.append(ol, this.addStepRow(draft));
    return li;
  }

  // --- Publicar en el juego (docs/PUBLICAR.md) -------------------------------

  /** Cómo va lo último que se ha publicado de esa campaña, o null si no hay nada en camino. */
  private publicationNote(draft: CampaignDraft): HTMLElement | null {
    if (!draft.published) return null;
    const state = this.publications.get(draft.published.id) ?? { kind: 'cola' };
    const note = el('p', `admin-publication${state.kind === 'fallo' ? ' admin-problem' : ''}`);
    const link = (text: string, href: string) => {
      const a = el('a', undefined, text);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      return a;
    };
    if (state.kind === 'cola' && this.now() - draft.published.date > STUCK_MS) {
      note.classList.add('admin-problem');
      note.append(
        'Enviada hace más de dos horas y sigue sin publicarse. ',
        link('Mira el robot', `https://github.com/${REPO}/actions/workflows/publicar.yml`),
        ': si no ha pasado desde entonces, pulsa allí «Run workflow» dos veces. Si su última pasada está en rojo, dentro dice por qué: arréglalo y vuelve a pulsar «Publicar en el juego».',
      );
    } else if (state.kind === 'cola') {
      note.append(
        'Enviada al juego. Falta que el robot la recoja: pulsa ',
        link('Que la recoja ya', `https://github.com/${REPO}/actions/workflows/publicar.yml`),
        ' y, en GitHub, «Run workflow» dos veces. Así sale en unos 15 minutos. Si no, saldrá sola cuando GitHub ponga en marcha al robot, y eso puede tardar horas.',
      );
    } else if (state.kind === 'probando') {
      note.append('El robot la está probando: en unos minutos estará. ', link('Verla', state.url));
    } else if (state.kind === 'publicada') {
      note.append(
        'Publicada. Sale en unos minutos: recarga el juego para verla. ',
        link('Ver los cambios', state.url),
      );
    } else {
      note.append(`No se ha publicado: ${state.reason}. `, link('Ver por qué', state.url));
    }
    const again = button('Mirar cómo va');
    again.setAttribute('aria-label', `Mirar cómo va la publicación de «${draft.name}»`);
    again.addEventListener('click', () => void this.checkPublications());
    note.append(' ', again);
    return note;
  }

  /** Pregunta cómo van las publicaciones enviadas y, si algo ha cambiado, redibuja. */
  private async checkPublications(): Promise<void> {
    const { publishing } = this.options;
    let changed = false;
    for (const id of this.drafts.flatMap((d) => d.published?.id ?? [])) {
      const state = await publishing.state(id).catch((): PublicationState => ({ kind: 'cola' }));
      if (JSON.stringify(this.publications.get(id)) !== JSON.stringify(state)) changed = true;
      this.publications.set(id, state);
    }
    // Sin quitar de las manos lo que se esté escribiendo.
    if (changed && this.section === 'campanas') this.render();
  }

  private async publishCampaign(draft: CampaignDraft): Promise<void> {
    const { publishing, published, gameCampaigns } = this.options;
    if (this.publishing) return;
    const busy = (on: boolean) => {
      this.publishing = on;
      for (const b of this.main.querySelectorAll<HTMLButtonElement>('[data-focus^="publicar:"]')) {
        b.disabled = on;
      }
    };
    busy(true);
    this.rulesMissing = false;
    try {
      this.say('Mirando qué ha cambiado…');
      const built = await this.assemble(draft);
      if (!built) return;
      const result = await planPublication(draft, built, {
        games: gameCampaigns,
        published,
        stored: async (path) => {
          const blob = await this.mediaStore?.get(path);
          return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
        },
        said: (path) => this.files.find((f) => f.path === path)?.said ?? null,
        now: this.now(),
        random: (this.options.random ?? Math.random)(),
      });
      if (result.kind === 'problem') {
        this.say(`No se puede publicar todavía: ${result.problem}.`, true);
        return;
      }
      const { plan } = result;
      if (planEmpty(plan)) {
        this.say(`No hay nada que publicar: el juego ya está igual que «${draft.name}».`);
        return;
      }
      const size = plan.media.reduce((n, m) => n + m.data.length, 0);
      const otherText = voiceLines(this.library).filter(
        (l) => draft.missions.includes(l.mapId) && this.otherText(l) !== null,
      ).length;
      const question = [
        `¿Publicar «${draft.name}» en el juego, para todo el mundo?`,
        '',
        ...planSummary(plan).map((line) => `• ${line}`),
        ...(plan.silent > 0
          ? [`• Sin voz todavía (salen con subtítulo): ${count(plan.silent, 'línea', 'líneas')}`]
          : []),
        ...(otherText > 0
          ? [
              `• Con una voz que dice otro texto (míralas en Audio): ${count(otherText, 'línea', 'líneas')}`,
            ]
          : []),
        '',
        `Se suben ${sizeText(size + plan.zip.length)}. Lo publicado es público: cualquiera puede descargarlo.`,
        ...(plan.media.some((m) => !m.path.startsWith('voces/'))
          ? ['La música y las imágenes que no sean tuyas necesitan una licencia que lo permita.']
          : []),
      ];
      if (!confirm(question.join('\n'))) {
        this.say('No se ha publicado nada.');
        return;
      }
      this.say('Subiendo los mapas…');
      await publishing.upload(plan, (done, total) => {
        if (total > 0) this.say(`Subiendo: ${done} de ${count(total, 'archivo', 'archivos')}…`);
      });
      this.options.drafts.save(
        this.options.drafts
          .load()
          .map((d) => (d.id === draft.id ? { ...d, published: plan.record } : d)),
      );
      this.say(
        `Enviada: «${draft.name}». Pulsa «Que la recoja ya», en la campaña, para que salga en unos 15 minutos.`,
      );
    } catch (error) {
      this.rulesMissing = missingRules(error);
      this.say(
        this.rulesMissing
          ? 'Firebase no deja publicar: faltan las reglas nuevas (arriba dice cómo ponerlas).'
          : `No se ha podido publicar: ${message(error)}. Pulsa otra vez: lo que ya se ha subido no se repite.`,
        true,
      );
    } finally {
      busy(false);
      this.drafts = this.options.drafts.load();
      this.render();
    }
  }

  /** Cómo poner las reglas nuevas en Firebase, si al publicar ha dicho que no. */
  private rulesBox(): HTMLElement[] {
    if (!this.rulesMissing) return [];
    const box = el('div', 'team-rules admin-rules');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Faltan las reglas nuevas');
    box.append(
      el('h3', undefined, 'Falta un paso en Firebase'),
      el(
        'p',
        'admin-help',
        'Firebase todavía tiene las reglas de antes de este botón. Se arregla una vez, en dos minutos:',
      ),
      ...rulesSteps(this.options.publishing.rules, 'Publicar en el juego', (text) =>
        this.say(text),
      ),
    );
    return [box];
  }

  /** Un paso de la campaña: qué es, cómo va su audio y sus botones (subir, bajar, escena, aldea…). */
  private stepItem(
    draft: CampaignDraft,
    step: CampaignStep,
    index: number,
    total: number,
    gone: MissingMap | undefined,
  ): HTMLElement {
    const name = step.name ?? gone?.name ?? 'Un mapa que ya no está';
    const li = el('li', `admin-step${step.scene ? ' admin-step-scene' : ''}`);
    const main = el('div', 'admin-step-main');
    const head = el('div', 'admin-item-title');
    head.append(
      el('b', step.name ? undefined : 'admin-problem', name),
      el('span', `admin-chip admin-step-kind${step.scene ? ' admin-chip-scene' : ''}`, step.label),
    );
    if (step.name && step.problems.length > 0) head.append(chip('con problemas', 'warn'));
    if (gone?.name) head.append(chip('ya no está en Niveles', 'warn'));
    if (step.sceneWithoutCinematic) head.append(chip('sin cinemática', 'warn'));
    if (step.village) head.append(chip('lleva a la aldea', 'ok'));
    main.append(head);
    const audio: string[] = [];
    if (step.lines > 0) {
      audio.push(
        step.linesWithoutVoice === 0
          ? `Voces: las ${step.lines} líneas`
          : `Voces: ${step.lines - step.linesWithoutVoice} de ${count(step.lines, 'línea', 'líneas')}`,
      );
    }
    if (step.music.length > 0) audio.push(count(step.music.length, 'música', 'músicas'));
    if (step.illustrations.length > 0) {
      audio.push(count(step.illustrations.length, 'ilustración', 'ilustraciones'));
    }
    if (audio.length > 0) main.append(el('span', 'admin-item-detail', audio.join(' · ')));

    const key = (what: string) => `${what}:${draft.id}:${step.mapId}`;
    const side = el('div', 'admin-step-actions');
    const up = button('↑');
    up.setAttribute('aria-label', `Subir «${name}»`);
    up.dataset.focus = key('subir');
    up.disabled = index === 0;
    up.addEventListener('click', () =>
      this.changeDrafts(
        setMissions(this.options.drafts.load(), draft.id, (m) => moveMission(m, index, -1)),
        [key('subir'), key('bajar')],
      ),
    );
    const down = button('↓');
    down.setAttribute('aria-label', `Bajar «${name}»`);
    down.dataset.focus = key('bajar');
    down.disabled = index === total - 1;
    down.addEventListener('click', () =>
      this.changeDrafts(
        setMissions(this.options.drafts.load(), draft.id, (m) => moveMission(m, index, 1)),
        [key('bajar'), key('subir')],
      ),
    );
    side.append(up, down);
    if (gone?.from) {
      const back = button('Recuperar');
      back.setAttribute('aria-label', `Recuperar «${name}»`);
      back.title =
        gone.from.kind === 'papelera'
          ? 'Vuelve de la papelera, tal como lo tenías'
          : 'Vuelve como está en el juego, con los textos que cambiaste';
      back.addEventListener('click', () => void this.recoverMissing(draft, [gone]));
      side.append(back);
    }
    if (step.name) {
      side.append(
        this.check('Escena', `«${name}» es una escena`, step.scene, key('escena'), (on) =>
          this.changeDrafts(setScene(this.options.drafts.load(), draft.id, step.mapId, on), [
            key('escena'),
          ]),
        ),
      );
      if (!step.scene) {
        side.append(
          this.check(
            'Aldea al ganarla',
            `«${name}» lleva a la aldea al ganarla`,
            step.village,
            key('aldea'),
            (on) =>
              this.changeDrafts(setVillage(this.options.drafts.load(), draft.id, step.mapId, on), [
                key('aldea'),
              ]),
          ),
        );
      }
    }
    const entry = this.library.find((m) => m.id === step.mapId);
    const map = entry?.map ?? null;
    const more: [string, () => void, boolean?][] = [];
    if (map) more.push(['Jugar desde aquí', () => void this.playCampaign(draft, index)]);
    if (map && entry && this.options.desktop) {
      more.push([
        'Editar en el editor',
        () => this.options.openEditor('libre', { map, mapId: entry.id }),
      ]);
    }
    if (step.lines > 0) more.push(['Grabar sus voces', () => this.recordVoices(step)]);
    more.push(['Quitar de la campaña', () => this.removeFromCampaign(draft, index, name), true]);
    side.append(this.menu(`Más acciones de ${name}`, more));
    li.append(main, side);
    return li;
  }

  /** Una casilla con su texto (y un nombre más claro para quien no ve la fila). */
  private check(
    text: string,
    label: string,
    checked: boolean,
    focus: string,
    change: (on: boolean) => void,
  ): HTMLElement {
    const wrap = el('label', 'admin-check');
    const input = el('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.dataset.focus = focus;
    input.setAttribute('aria-label', label);
    input.addEventListener('change', () => change(input.checked));
    wrap.append(input, text);
    return wrap;
  }

  /** "Añadir": los mapas guardados que no están en la campaña. */
  private addStepRow(draft: CampaignDraft): HTMLElement {
    const row = el('div', 'admin-row admin-add-step');
    const free = addableMaps(draft, this.library);
    if (free.length === 0) {
      row.append(
        el(
          'span',
          'admin-item-detail',
          this.library.length === 0
            ? 'Para añadir pasos, guarda mapas en el editor, impórtalos o cópialos del juego (en Niveles).'
            : 'Todos tus mapas están ya en esta campaña.',
        ),
      );
      return row;
    }
    const pick = el('select');
    pick.setAttribute('aria-label', `Mapa para añadir a «${draft.name}»`);
    pick.dataset.focus = `anadir:${draft.id}`;
    const none = el('option', undefined, 'Elige un mapa guardado…');
    none.value = '';
    pick.append(none);
    for (const m of free) {
      const option = el(
        'option',
        undefined,
        m.problems.length > 0 ? `${m.name} (con problemas)` : m.name,
      );
      option.value = m.id;
      pick.append(option);
    }
    const add = button('Añadir');
    add.setAttribute('aria-label', `Añadir a «${draft.name}»`);
    add.addEventListener('click', () => {
      if (pick.value) this.addToCampaign(draft.id, pick.value, [`anadir:${draft.id}`]);
      else pick.focus();
    });
    row.append(pick, add);
    return row;
  }

  /** Las campañas que trae el juego, para copiarlas a las tuyas y cambiarlas. */
  private gameCampaignsBlock(): HTMLElement {
    const block = el('details', 'admin-block');
    block.open = this.gameCampaignsOpen;
    block.addEventListener('toggle', () => {
      this.gameCampaignsOpen = block.open;
    });
    const entries = Object.entries(this.options.gameCampaigns);
    block.append(el('summary', undefined, `Campañas del juego (${entries.length})`));
    block.append(
      el(
        'p',
        'admin-help',
        'Cópiala a tus campañas para cambiarla: sus mapas se guardan en Niveles y la campaña sale arriba, para añadirle mapas o cambiar el orden. Cuando el juego la amplíe, «Poner al día mi copia» trae lo nuevo sin perder las voces que hayas grabado. Para que tus cambios lleguen al juego, «Publicar en el juego», en tu copia.',
      ),
    );
    const list = el('ul', 'admin-list');
    for (const [id, data] of entries) {
      let name: string;
      let detail: string;
      try {
        const loaded = parseCampaign(data.campaign, data.maps);
        name = loaded.campaign.name;
        const scenes = loaded.campaign.nodes.filter((n) => n.type === 'escena').length;
        const missions = loaded.campaign.nodes.length - scenes;
        detail = `${count(missions, 'misión', 'misiones')}${scenes > 0 ? ` y ${count(scenes, 'escena', 'escenas')}` : ''} · ${id}`;
      } catch {
        continue;
      }
      const mine = this.copyOf(id, name);
      const version = campaignVersion(data);
      if (mine?.source?.campaign === id && mine.source.version === version) {
        // Al día: nada que traer. Si se quiere, desde «Más» se vuelve a traer tal cual.
        const done = el('span', 'admin-up-to-date', '✓ Al día');
        done.setAttribute('aria-label', `Tu copia de «${name}» está al día`);
        const more = this.menu(`Más acciones de «${name}» del juego`, [
          ['Volver a traerla del juego', () => void this.copyGameCampaign(id, name, data, true)],
        ]);
        list.append(
          this.item(name, [detail, 'Tu copia está al día con la del juego.'], [done, more]),
        );
        continue;
      }
      const copy = button(mine ? 'Poner al día mi copia' : 'Copiar a mis campañas');
      copy.setAttribute(
        'aria-label',
        mine ? `Poner al día mi copia de «${name}»` : `Copiar «${name}» a mis campañas`,
      );
      copy.addEventListener('click', () => void this.copyGameCampaign(id, name, data));
      const details = [detail];
      if (mine?.source?.campaign === id)
        details.push('El juego trae cambios desde tu última puesta al día.');
      list.append(this.item(name, details, [copy]));
    }
    block.append(list);
    return block;
  }

  /** Guarda las campañas, redibuja y deja el foco en el primero de `focus` que esté. */
  private changeDrafts(next: CampaignDraft[], focus: readonly string[] = []): void {
    this.options.drafts.save(next);
    this.drafts = this.options.drafts.load();
    this.render();
    const targets = [...this.main.querySelectorAll<HTMLElement>('[data-focus]')];
    for (const key of focus) {
      const target = targets.find(
        (t) => t.dataset.focus === key && !(t as HTMLButtonElement).disabled,
      );
      if (target) {
        target.focus();
        break;
      }
    }
  }

  private createCampaign(): void {
    const name = prompt('Nombre de la campaña:', 'Campaña nueva')?.trim().slice(0, 60);
    if (!name) return;
    const added = addDraft(this.options.drafts.load(), name);
    this.changeDrafts(added.drafts, [`anadir:${added.draft.id}`]);
    this.say(`Campaña «${name}» creada: añádele tus mapas guardados.`);
  }

  private editCampaign(draft: CampaignDraft, field: 'name' | 'description' | 'author'): void {
    const ask = {
      name: 'Nombre de la campaña:',
      description: 'De qué va (sale en el menú de campaña):',
      author: 'Quién la ha hecho:',
    }[field];
    const max = { name: 60, description: 600, author: 60 }[field];
    const value = prompt(ask, draft[field])?.trim().slice(0, max);
    if (value === undefined || value === draft[field] || (field === 'name' && !value)) return;
    this.changeDrafts(updateDraft(this.options.drafts.load(), draft.id, { [field]: value }));
    this.say(
      field === 'name'
        ? `Ahora se llama «${value}». Ojo: en el juego, el progreso de una campaña va con su nombre.`
        : 'Cambiado.',
    );
  }

  private addToCampaign(draftId: string, mapId: string, focus: readonly string[] = []): void {
    const entry = this.library.find((m) => m.id === mapId);
    const next = setMissions(this.options.drafts.load(), draftId, (m) => addMission(m, mapId));
    const draft = next.find((d) => d.id === draftId);
    this.changeDrafts(next, focus);
    if (entry && draft) {
      this.say(`«${entry.name}» añadido a «${draft.name}» (paso ${draft.missions.length}).`);
    }
  }

  private removeFromCampaign(draft: CampaignDraft, index: number, name: string): void {
    const next = this.options.drafts
      .load()
      .map((d) => (d.id === draft.id ? removeStep(d, index) : d));
    this.changeDrafts(next, [`anadir:${draft.id}`]);
    this.say(`«${name}» quitado de «${draft.name}». El mapa sigue en Niveles.`);
  }

  /** Va a Audio con las líneas sin voz de ese mapa. */
  private recordVoices(step: CampaignStep): void {
    this.lineMap = step.mapId;
    this.lineFilter = step.linesWithoutVoice > 0 ? 'sin-voz' : 'todas';
    this.go('audio');
  }

  /** Tu copia de una campaña del juego: la que lo apunta y, si no, la que se llama igual. */
  private copyOf(id: string, name: string): CampaignDraft | undefined {
    return (
      this.drafts.find((d) => d.source?.campaign === id) ?? this.drafts.find((d) => d.name === name)
    );
  }

  /**
   * Apunta en tu copia de qué campaña del juego es, con qué versión (está al día
   * con ella) y las huellas de cada mapa, para juntar bien la próxima vez.
   */
  private markSource(
    drafts: CampaignDraft[],
    draftId: string,
    id: string,
    data: CampaignData,
    game: Record<string, PieceHashes>,
  ) {
    const source = { campaign: id, version: campaignVersion(data), game };
    return drafts.map((d) => (d.id === draftId ? { ...d, source } : d));
  }

  /**
   * Copia una campaña del juego a las tuyas o, si ya la tienes, la pone al día.
   * Con `everything`, compara todo con la del juego (sin las huellas de la
   * última vez): así se puede volver a lo del juego en lo que quieras.
   */
  private async copyGameCampaign(
    id: string,
    name: string,
    data: CampaignData,
    everything = false,
  ): Promise<void> {
    if (!this.store) {
      this.say('Este navegador no deja guardar mapas: no se puede copiar.', true);
      return;
    }
    // Si ya la tienes, se pone al día en su sitio: el juego la va ampliando.
    const mine = this.copyOf(id, name);
    if (mine) {
      // Se junta parte por parte: lo que solo cambió uno, solo; lo que cambiasteis
      // los dos, se elige (como los conflictos de una pull request).
      const bases = !everything && mine.source?.campaign === id ? mine.source.game : undefined;
      // Si le faltan mapas, se dice; los de la papelera vuelven antes de juntar nada.
      const missing = this.missing(mine);
      if (missing.length > 0) {
        if (!confirm(missingQuestion(name, missing))) {
          this.say(`«${name}» sigue como estaba: no se ha puesto al día.`);
          return;
        }
        const trashed = missing.filter((m) => m.from?.kind === 'papelera');
        if (trashed.length > 0) await this.recoverMissing(mine, trashed);
      }
      let fresh;
      try {
        fresh = await refreshCampaignPackage(
          { campaign: data.campaign, maps: data.maps, media: [] },
          mine.id,
          {
            maps: this.store,
            media: this.mediaStore,
            drafts: this.options.drafts.load(),
            now: () => this.now(),
            random: this.options.random ?? Math.random,
            ...(bases ? { bases } : {}),
            beforeSave: () => this.copyBefore(`Antes de poner al día «${name}»`),
            resolve: (maps) =>
              chooseChanges(
                maps.map((m) => ({ id: m.mapId, name: m.name, conflicts: m.conflicts })),
                {
                  title: `Poner al día «${name}»`,
                  intro: bases
                    ? 'Estas partes las habéis cambiado los dos, tú y el juego. Elige con cuál te quedas en cada una; lo demás se junta solo.'
                    : everything
                      ? 'Estas son las partes en que tu copia es distinta de la del juego. Elige con cuál te quedas en cada una.'
                      : 'Esta vez no se sabe qué cambiaste tú y qué el juego, porque tu copia es de una versión anterior del panel: estas son las partes distintas. Elige con cuál te quedas en cada una. Las próximas veces solo se pregunta lo que hayáis cambiado los dos.',
                  mine: 'Lo tuyo',
                  theirs: 'Lo del juego',
                  confirm: 'Poner al día',
                },
              ),
          },
        );
      } catch (error) {
        this.say(`No se ha podido poner al día: ${message(error)}`, true);
        return;
      }
      if (!fresh) {
        this.say(`«${name}» sigue como estaba: no se ha puesto al día.`);
        return;
      }
      this.options.drafts.save(this.markSource(fresh.drafts, mine.id, id, data, fresh.bases));
      await this.refresh();
      const kept =
        fresh.kept > 0 ? `; se quedan ${count(fresh.kept, 'cambio tuyo', 'cambios tuyos')}` : '';
      this.say(
        `Puesta al día: «${name}» (${count(fresh.updated, 'mapa cambiado', 'mapas cambiados')} y ${count(fresh.added, 'nuevo', 'nuevos')}${kept}). Ya está al día con la del juego; las voces y tus textos siguen ahí.${this.safe ? ' En Inicio hay una copia de cómo estaba.' : ''}`,
      );
      return;
    }
    const saved = await saveCampaignPackage(
      { campaign: data.campaign, maps: data.maps, media: [] },
      {
        maps: this.store,
        media: this.mediaStore,
        drafts: this.options.drafts.load(),
        now: () => this.now(),
        random: this.options.random ?? Math.random,
      },
    );
    this.options.drafts.save(this.markSource(saved.drafts, saved.draft.id, id, data, saved.bases));
    await this.refresh();
    this.say(
      `Copiada a tus campañas: «${saved.draft.name}» (${count(saved.draft.missions.length, 'paso', 'pasos')}). Sus mapas están en Niveles.`,
    );
  }

  /** La campaña montada con sus mapas guardados y comprobada, o null (y por qué, abajo). */
  private async assemble(draft: CampaignDraft) {
    const built = await assembleCampaign(draft, async (id) => {
      const entry = this.library.find((m) => m.id === id);
      const raw = entry ? await this.store?.get(id) : null;
      return entry && raw ? { name: entry.name, map: raw } : null;
    });
    if (built.kind === 'missing') {
      this.say('Uno de sus pasos es un mapa que ya no está: quítalo de la campaña.', true);
      return null;
    }
    if (built.kind === 'problems') {
      this.say(`Antes hay que arreglar: ${built.problems.slice(0, 3).join('; ')}.`, true);
      return null;
    }
    return built;
  }

  private async playCampaign(draft: CampaignDraft, index: number): Promise<void> {
    const built = await this.assemble(draft);
    if (built) this.options.playCampaign({ campaign: built.campaign, maps: built.maps }, index);
  }

  private async exportCampaign(draft: CampaignDraft): Promise<void> {
    const built = await this.assemble(draft);
    if (!built) return;
    const ids = Object.keys(built.maps);
    const maps = Object.fromEntries(ids.map((id, k) => [id, built.parsed[k]!]));
    const { zip, missing } = await buildCampaignPackage(
      built.campaign,
      maps,
      this.options.find,
      missionMediaPaths,
    );
    this.options.download(
      new Blob([zip as BlobPart], { type: 'application/zip' }),
      `${fileSlug(draft.name, 'campana')}.zip`,
    );
    this.say(
      missing.length > 0
        ? `Paquete descargado, sin ${count(missing.length, 'archivo', 'archivos')} que no están: ${missing.join(', ')}.`
        : `Paquete de «${draft.name}» descargado.`,
      missing.length > 0,
    );
  }

  private async removeCampaign(draft: CampaignDraft): Promise<void> {
    if (
      !confirm(`¿Borrar la campaña «${draft.name}»? Sus mapas se quedan. ${this.afterRemoving()}`)
    )
      return;
    try {
      await this.safe?.keepDraft(draft);
    } catch (error) {
      this.say(`No se ha borrado «${draft.name}»: ${message(error)}`, true);
      return;
    }
    this.options.drafts.save(removeDraft(this.options.drafts.load(), draft.id));
    await this.refresh();
    this.say(`Campaña «${draft.name}» borrada.`);
  }

  // --- Cinemáticas ----------------------------------------------------------

  private renderCinematics(): HTMLElement[] {
    const rows = cinematicRows(this.library);
    const parts = this.heading(
      'Cinemáticas',
      'Las cinemáticas de tus mapas: cuánto duran, sus líneas con voz y qué trigger las lanza. Cada una va dentro de su mapa y se edita en su línea de tiempo del editor.',
    );
    if (rows.length === 0) {
      parts.push(el('p', 'admin-empty', 'Ningún mapa tuyo tiene cinemáticas todavía.'));
      return parts;
    }
    const byMap = new Map<string, typeof rows>();
    for (const r of rows) byMap.set(r.mapId, [...(byMap.get(r.mapId) ?? []), r]);
    for (const [mapId, list] of byMap) {
      const entry = this.library.find((m) => m.id === mapId)!;
      const map = entry.map!;
      const ul = el('ul', 'admin-list');
      ul.setAttribute('aria-label', `Cinemáticas de ${map.name}`);
      for (const r of list) {
        const voiced = r.voices.filter((p) => this.available(p)).length;
        const actions: HTMLElement[] = [];
        if (entry.problems.length === 0) {
          const see = button('Ver');
          see.setAttribute('aria-label', `Ver la cinemática ${r.name}`);
          see.addEventListener('click', () => this.options.test(map, mapId, r.id));
          actions.push(see);
        }
        if (this.options.desktop) {
          const edit = button('Editar');
          edit.setAttribute('aria-label', `Editar «${map.name}» (la cinemática ${r.name})`);
          edit.addEventListener('click', () => this.options.openEditor('libre', { map, mapId }));
          actions.push(edit);
        }
        const li = this.item(
          r.name,
          [
            `${count(r.actors, 'actor', 'actores')} · ${count(r.lines, 'línea', 'líneas')}${r.lines > 0 ? ` (${voiced} con voz)` : ''}`,
            r.launchers.length > 0 ? `La lanza: ${r.launchers.join(', ')}` : '',
          ].filter(Boolean),
          actions,
        );
        const title = li.querySelector('.admin-item-title')!;
        title.append(chip(clock(r.seconds)));
        if (r.launchers.length === 0) title.append(chip('Ningún trigger la lanza', 'warn'));
        ul.append(li);
      }
      parts.push(el('h3', undefined, map.name), ul);
    }
    return parts;
  }

  // --- Audio ----------------------------------------------------------------

  private renderAudio(): HTMLElement[] {
    const all = voiceLines(this.library);
    const filters = el('div', 'admin-toolbar');
    const which = el('select');
    which.setAttribute('aria-label', 'Qué líneas');
    for (const [value, text] of [
      ['todas', 'Todas las líneas'],
      ['sin-voz', 'Las que no tienen voz'],
      ['con-voz', 'Las que tienen voz'],
      ['otro-texto', 'Las que dicen otro texto'],
    ] as const) {
      const option = el('option', undefined, text);
      option.value = value;
      which.append(option);
    }
    which.value = this.lineFilter;
    which.addEventListener('change', () => {
      this.lineFilter = which.value as typeof this.lineFilter;
      this.render();
    });
    const mapPick = el('select');
    mapPick.setAttribute('aria-label', 'De qué mapa');
    const any = el('option', undefined, 'De todos los mapas');
    any.value = '';
    mapPick.append(any);
    for (const m of this.library.filter((m) => m.map)) {
      const option = el('option', undefined, m.name);
      option.value = m.id;
      mapPick.append(option);
    }
    // Si el mapa elegido ya no está, todas: no una lista vacía que parece que se ha perdido todo.
    if (!this.library.some((m) => m.id === this.lineMap)) this.lineMap = '';
    mapPick.value = this.lineMap;
    mapPick.addEventListener('change', () => {
      this.lineMap = mapPick.value;
      this.render();
    });
    filters.append(which, mapPick);
    const changed = this.drafts.reduce((n, d) => n + Object.keys(d.texts ?? {}).length, 0);
    if (changed > 0) {
      const copy = button(`Copiar los textos cambiados (${changed})`);
      copy.title =
        'Copia la lista de los textos que has cambiado, para pasarla y que salgan así en el juego';
      copy.addEventListener('click', () => {
        void navigator.clipboard
          ?.writeText(this.changedTexts())
          .then(() => this.say('Copiados: pégalos donde quieras mandarlos.'))
          .catch(() => this.say('Este navegador no deja copiar.', true));
      });
      filters.append(copy);
    }

    const shown = all.filter((l) => {
      if (this.lineMap && l.mapId !== this.lineMap) return false;
      if (this.lineFilter === 'todas') return true;
      if (this.lineFilter === 'otro-texto') return this.otherText(l) !== null;
      return (this.lineFilter === 'con-voz') === this.available(voiceUrl(l.audio));
    });
    const lines = el('ul', 'admin-list');
    lines.setAttribute('aria-label', 'Líneas');
    if (all.length === 0) {
      lines.append(
        el('li', 'admin-empty', 'Tus mapas no tienen líneas de diálogo ni de cinemáticas.'),
      );
    } else if (shown.length === 0) {
      lines.append(el('li', 'admin-empty', 'Ninguna línea es así.'));
    }
    for (const line of shown) lines.append(this.lineItem(line));

    const files = el('ul', 'admin-list');
    files.setAttribute('aria-label', 'Archivos en este navegador');
    const usage = mediaUsage(this.library);
    const others = this.files.filter((f) => !f.path.startsWith(MUSIC_FOLDER));
    if (others.length === 0) {
      files.append(
        el(
          'li',
          'admin-empty',
          'No hay voces, retratos ni ilustraciones guardados en este navegador.',
        ),
      );
    }
    const inGame = this.gameUsage();
    for (const f of others) {
      files.append(this.fileItem(f, usage.get(f.path) ?? [], inGame.get(f.path) ?? []));
    }
    const total = others.reduce((n, f) => n + f.size, 0);

    return [
      ...this.heading(
        'Audio',
        'Las voces de las líneas de diálogo y de las cinemáticas, y la música. Cambia el texto de cada línea en su cuadro (o en el estudio) y graba o sube su voz (las que no son .m4a se guardan en WAV para que suenen en el iPad); todo va en los paquetes y en la copia de seguridad.',
      ),
      filters,
      el('h3', undefined, `Líneas (${shown.length} de ${all.length})`),
      lines,
      ...this.renderMusic(usage),
      el(
        'h3',
        undefined,
        `Voces, retratos e ilustraciones en este navegador (${others.length}${total > 0 ? ` · ${sizeText(total)}` : ''})`,
      ),
      files,
    ];
  }

  // --- Música (en Audio) ----------------------------------------------------

  /** Las pistas de música subidas, con quién las usa, y la de la portada. */
  private renderMusic(usage: ReadonlyMap<string, readonly string[]>): HTMLElement[] {
    const tracks = this.files.filter((f) => trackOfPath(f.path) !== null);
    const menu = this.options.menuMusic.load();
    const list = el('ul', 'admin-list');
    list.setAttribute('aria-label', 'Música');
    if (tracks.length === 0) {
      list.append(el('li', 'admin-empty', 'No hay música subida a este navegador.'));
    }
    for (const f of tracks) {
      const inMenu = (menu === undefined ? SOUNDTRACK.menu : menu)?.track === trackOfPath(f.path);
      list.append(this.trackItem(f, usage.get(f.path) ?? [], inMenu));
    }
    const total = tracks.reduce((n, f) => n + f.size, 0);
    const tools = el('div', 'admin-toolbar');
    tools.append(this.musicUploadButton(), ...this.menuMusicFields(menu, tracks));
    return [
      el('h3', undefined, `Música (${tracks.length}${total > 0 ? ` · ${sizeText(total)}` : ''})`),
      el(
        'p',
        'admin-help',
        'Para las misiones (en el editor, Mapa → Música, o un trigger «Cambiar la música»), las cinemáticas y la portada. Suena en bucle. Mejor en MP3 o M4A: en otro formato se guarda en WAV, que ocupa mucho más.',
      ),
      tools,
      list,
    ];
  }

  /** Qué suena en la portada (y a qué volumen, si es una pista). */
  private menuMusicFields(
    menu: MenuMusic | null | undefined,
    tracks: readonly StoredFile[],
  ): HTMLElement[] {
    const pick = el('select');
    pick.setAttribute('aria-label', 'Música de la portada');
    const game = SOUNDTRACK.menu ? trackName(SOUNDTRACK.menu.track) : 'ninguna';
    const ids = new Set([
      ...SOUNDTRACK.tracks.map((t) => t.id),
      ...tracks.map((f) => trackOfPath(f.path)!),
      ...(menu ? [menu.track] : []),
    ]);
    const options: [string, string][] = [
      ['juego', `Portada: la del juego (${game})`],
      ['nada', 'Portada: sin música'],
      ...[...ids].map((id): [string, string] => [`pista:${id}`, `Portada: ${trackName(id)}`]),
    ];
    for (const [value, text] of options) {
      const option = el('option', undefined, text);
      option.value = value;
      pick.append(option);
    }
    pick.value = menu === undefined ? 'juego' : menu === null ? 'nada' : `pista:${menu.track}`;
    pick.addEventListener('change', () => {
      const value = pick.value;
      const next = value.startsWith('pista:')
        ? { track: value.slice('pista:'.length), volume: menu?.volume ?? 0.8 }
        : value === 'nada'
          ? null
          : undefined;
      this.options.menuMusic.save(next);
      this.render();
      this.say(
        next
          ? `En la portada sonará «${trackName(next.track)}».`
          : next === null
            ? 'La portada, sin música.'
            : 'En la portada, la del juego.',
      );
    });
    if (!menu) return [pick];
    const volume = el('input');
    volume.type = 'range';
    volume.min = '0';
    volume.max = '100';
    volume.value = String(Math.round(menu.volume * 100));
    volume.setAttribute('aria-label', 'Volumen de la música de la portada');
    volume.setAttribute('aria-valuetext', `${volume.value} %`);
    volume.addEventListener('change', () => {
      this.options.menuMusic.save({ ...menu, volume: Number(volume.value) / 100 });
      volume.setAttribute('aria-valuetext', `${volume.value} %`);
      this.say(`Volumen de la portada: ${volume.value} %.`);
    });
    return [pick, volume];
  }

  private musicUploadButton(): HTMLElement {
    const input = el('input');
    input.type = 'file';
    input.multiple = true;
    input.hidden = true;
    input.accept = 'audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac';
    input.setAttribute('aria-label', 'Subir música');
    const b = button('Subir música…');
    b.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const files = [...(input.files ?? [])];
      input.value = '';
      if (files.length > 0) void this.uploadMusic(files);
    });
    const wrap = el('span');
    wrap.append(b, input);
    return wrap;
  }

  private async uploadMusic(files: readonly File[]): Promise<void> {
    if (!this.mediaStore) {
      this.say('Este navegador no deja guardar archivos.', true);
      return;
    }
    const saved: string[] = [];
    const problems: string[] = [];
    let converted = false;
    for (const file of files) {
      const id = trackIdFrom(file.name);
      if (!id) {
        problems.push(`${file.name}: ese nombre no vale`);
        continue;
      }
      this.say(`Guardando ${file.name}…`);
      try {
        converted = (await saveTrack(this.mediaStore, id, file)) || converted;
        saved.push(id);
      } catch (error) {
        problems.push(`${file.name}: ${message(error)}`);
      }
    }
    await this.refresh();
    const done =
      saved.length > 0
        ? `Música guardada: ${saved.join(', ')}.${converted ? ' Alguna se ha guardado en WAV (ocupa mucho más): mejor en MP3 o M4A.' : ''}`
        : '';
    this.say(
      [done, ...problems.map((p) => `${p}.`)].filter(Boolean).join(' '),
      problems.length > 0,
    );
  }

  private trackItem(file: StoredFile, usedBy: readonly string[], inMenu: boolean): HTMLElement {
    const track = trackOfPath(file.path)!;
    const save = button('Descargar');
    save.addEventListener('click', () => void this.downloadFile(file));
    const remove = button('Borrar…', 'admin-danger');
    const users = [...usedBy, ...(inMenu ? ['la portada'] : [])];
    remove.addEventListener('click', () => void this.removeFile(file, users));
    const li = this.item(
      track,
      [
        `Música (${formatName(file.type)}) · ${sizeText(file.size)}`,
        users.length > 0 ? `Suena en: ${users.join(', ')}` : '',
      ].filter(Boolean),
      [this.playButton(file.path, `Escuchar ${track}`), save, remove],
    );
    if (users.length === 0) li.querySelector('.admin-item-title')!.append(chip('Sin usar', 'warn'));
    return li;
  }

  private lineItem(line: VoiceLine): HTMLElement {
    const name = line.audio ?? line.suggested;
    const path = voiceUrl(name)!;
    const has = this.available(voiceUrl(line.audio));
    // Lo que dice ahora (cambia si lo editas en el estudio).
    let text = line.text;
    const changeText = async (next: string) => {
      const ok = await this.saveText({ ...line, text }, next);
      if (ok) text = next;
      return ok;
    };
    const actions: HTMLElement[] = [];
    if (has) {
      actions.push(
        this.playButton(path, `Escuchar la línea de ${line.character}`),
        editButton(
          name,
          () => loadVoice(this.form, path),
          (blob) => void this.saveEdit({ ...line, text }, path, blob),
          { download: false, who: line.character, text: () => text, onText: changeText },
        ),
      );
    }
    actions.push(
      recordButton(name, (blob) => void this.saveLine({ ...line, text }, blob), {
        download: false,
        who: line.character,
        text: () => text,
        onText: changeText,
      }),
      uploadButton(
        this.form,
        path,
        `Subir la voz de ${line.character}`,
        () => void this.saveLine({ ...line, text }, null),
        () => text,
      ),
    );
    const said = this.otherText(line);
    if (said) {
      const fine = button('Vale así');
      fine.setAttribute('aria-label', `La voz de ${line.character} vale para el texto de ahora`);
      fine.title = 'La grabación sirve también para el texto de ahora: no avisa más';
      fine.addEventListener('click', () => void this.acceptVoice({ ...line, text }));
      actions.push(fine);
    }
    const li = this.item(
      line.character,
      [`${line.place} · ${line.mapName}`, ...(said ? [`La voz dice: «${said}»`] : [])],
      actions,
    );
    li.classList.add('admin-line');
    const box = lineTextBox(line.text, changeText);
    box.setAttribute('aria-label', `Texto de la línea de ${line.character}`);
    box.title = 'Lo que sale en el subtítulo. Se guarda al salir del cuadro o con Intro.';
    const ref = line.ref;
    box.dataset.line = [
      line.mapId,
      ref.kind,
      ref.index,
      ref.kind === 'dialog' ? ref.line : ref.event,
    ].join('|');
    li.querySelector('.admin-item-title')!.after(box);
    li.querySelector('.admin-item-title')!.append(
      has
        ? chip(this.stored(voiceUrl(line.audio)) ? 'Con voz' : 'Con voz (la del juego)', 'ok')
        : line.audio
          ? chip('Falta la voz', 'warn')
          : chip('Solo subtítulo'),
      ...(said ? [chip('Dice otro texto', 'warn')] : []),
    );
    return li;
  }

  /** La voz vale para el texto de ahora: se apunta que dice eso. */
  private async acceptVoice(line: VoiceLine): Promise<void> {
    const path = voiceUrl(line.audio)!;
    const blob = await this.mediaStore?.get(path);
    if (!blob) return;
    await this.mediaStore!.put(path, blob, line.text);
    await this.refresh();
    this.say(`Vale así: ${line.character}, «${line.text}».`);
  }

  /**
   * Cambia lo que dice una línea en su mapa guardado. Si no tenía nombre de
   * audio se le pone el sugerido, y el texto se apunta en las campañas que
   * llevan ese mapa, para que no se pierda al ponerlas al día con el juego.
   */
  private async saveText(line: VoiceLine, text: string): Promise<boolean> {
    if (text === '') {
      this.say('El texto de una línea no puede quedar vacío.', true);
      return false;
    }
    if (text.length > MAX_LINE_TEXT) {
      this.say(`El texto de una línea puede tener como mucho ${MAX_LINE_TEXT} letras.`, true);
      return false;
    }
    const entry = this.library.find((m) => m.id === line.mapId);
    if (!entry?.map || !this.store) {
      this.say('No se puede guardar: el mapa ya no está en este navegador.', true);
      return false;
    }
    const audio = line.audio ?? line.suggested;
    let map = setLineText(entry.map, line.ref, text);
    if (!line.audio) map = setLineAudio(map, line.ref, audio);
    await this.store.put(entry.id, map, this.now());
    this.options.drafts.save(rememberText(this.options.drafts.load(), entry.id, audio, text));
    await this.refresh();
    const said = this.otherText({ ...line, audio, text });
    this.say(
      `Texto cambiado: ${line.character}, «${text}».${said ? ' Su voz sigue diciendo lo de antes: grábala otra vez o pulsa «Vale así».' : ''}`,
    );
    return true;
  }

  /**
   * Guarda la voz de una línea (con `blob`, la grabada; sin él, ya la ha subido
   * el botón de subir). Si la línea no tenía nombre de audio, se le pone el
   * sugerido y se guarda su mapa.
   */
  private async saveLine(line: VoiceLine, blob: Blob | null): Promise<void> {
    const audio = line.audio ?? line.suggested;
    if (blob && !(await saveVoice(this.form, voiceUrl(audio)!, blob, line.text))) return;
    if (!line.audio) {
      const entry = this.library.find((m) => m.id === line.mapId);
      if (entry?.map && this.store) {
        await this.store.put(entry.id, setLineAudio(entry.map, line.ref, audio), this.now());
      }
    }
    await this.refresh();
    this.say(`Voz guardada: ${line.character}, «${line.text}».`);
  }

  /** Guarda la voz de una línea editada en el estudio (la de antes queda en la papelera). */
  private async saveEdit(line: VoiceLine, path: string, blob: Blob): Promise<void> {
    if (!(await saveEdited(this.form, path, blob))) return;
    await this.refresh();
    this.say(`Voz cambiada: ${line.character}, «${line.text}». La de antes está en la papelera.`);
  }

  /** Los textos que has cambiado (en tus campañas), para pasárselos a quien hace el juego. */
  private changedTexts(): string {
    const lines = voiceLines(this.library);
    const out: string[] = [];
    for (const draft of this.drafts) {
      const texts = Object.entries(draft.texts ?? {});
      if (texts.length === 0) continue;
      out.push(`Campaña «${draft.name}»:`);
      for (const [audio, text] of texts) {
        const line = lines.find((l) => l.audio === audio);
        const where = line ? `${line.mapName} · ${line.place} · ${line.character}` : audio;
        out.push(`- ${where} (${audio}): «${text}»`);
      }
    }
    return out.join('\n');
  }

  /** Para cada archivo, los mapas de las campañas del juego que lo usan (aunque no los tengas). */
  private gameUsage(): Map<string, string[]> {
    this.gameFiles ??= mediaUsage(
      Object.values(this.options.gameCampaigns).flatMap((game) =>
        Object.entries(game.maps).flatMap(([id, raw]) => {
          try {
            // Con el nombre que se les pone al grabarlas, a las líneas que no lo traen.
            const map = fillAudioNames(readMap(raw));
            const { name, width, height } = map;
            return [{ id, name, width, height, savedAt: 0, map, problems: [] }];
          } catch {
            return [];
          }
        }),
      ),
    );
    return this.gameFiles;
  }

  /** `inGame`: los mapas del juego que lo usan, por si ninguno de los tuyos lo hace. */
  private fileItem(
    file: StoredFile,
    usedBy: readonly string[],
    inGame: readonly string[],
  ): HTMLElement {
    const portrait = file.path.endsWith('.png');
    const illustration = file.path.endsWith('.jpg');
    const actions: HTMLElement[] = [];
    if (!portrait && !illustration)
      actions.push(this.playButton(file.path, `Escuchar ${file.path}`));
    const save = button('Descargar');
    save.addEventListener('click', () => void this.downloadFile(file));
    const remove = button('Borrar…', 'admin-danger');
    remove.addEventListener('click', () => void this.removeFile(file, usedBy));
    actions.push(save, remove);
    const kind = portrait
      ? 'Retrato'
      : illustration
        ? 'Ilustración'
        : file.type === 'audio/wav'
          ? 'Voz (WAV)'
          : 'Voz (AAC)';
    const li = this.item(
      file.path,
      [
        `${kind} · ${sizeText(file.size)}`,
        usedBy.length > 0 ? `La usa: ${usedBy.join(', ')}` : '',
        usedBy.length === 0 && file.said ? `Dice: «${file.said}»` : '',
        usedBy.length === 0 && inGame.length > 0
          ? `Es de ${inGame.map((n) => `«${n}»`).join(', ')}, del juego: volverá a sonar cuando ese mapa esté en tus campañas y al día. No la borres.`
          : '',
      ].filter(Boolean),
      actions,
    );
    if (usedBy.length === 0) {
      li.querySelector('.admin-item-title')!.append(
        inGame.length > 0 ? chip('Falta su mapa', 'warn') : chip('Sin usar', 'warn'),
      );
    }
    return li;
  }

  private playButton(path: string, label: string): HTMLButtonElement {
    const b = button(this.playing === path ? '■ Parar' : '▶ Escuchar');
    b.dataset.play = path;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', () => void this.togglePlay(path));
    return b;
  }

  private async togglePlay(path: string): Promise<void> {
    if (this.playing === path) {
      this.stopPlaying();
      return;
    }
    this.stopPlaying();
    const blob = await this.mediaStore?.get(path);
    // La de este navegador o, si no está, la que va con el juego.
    if (!blob && !this.available(path)) return;
    this.player.src = blob ? URL.createObjectURL(blob) : path;
    this.playing = path;
    this.updatePlayButtons();
    await this.player.play().catch(() => {
      this.say('Este navegador no puede reproducir ese archivo.', true);
      this.stopPlaying();
    });
  }

  private stopPlaying(): void {
    this.player.pause();
    if (this.player.src.startsWith('blob:')) URL.revokeObjectURL(this.player.src);
    this.player.removeAttribute('src');
    this.playing = null;
    this.updatePlayButtons();
  }

  private updatePlayButtons(): void {
    for (const b of this.main.querySelectorAll<HTMLButtonElement>('button[data-play]')) {
      b.textContent = b.dataset.play === this.playing ? '■ Parar' : '▶ Escuchar';
    }
  }

  private async downloadFile(file: StoredFile): Promise<void> {
    const blob = await this.mediaStore?.get(file.path);
    if (!blob) return;
    const name = file.path.split('/').pop() ?? file.path;
    const extension = { 'audio/wav': '.wav', 'audio/mpeg': '.mp3' }[file.type];
    this.options.download(blob, extension ? name.replace(/\.m4a$/, extension) : name);
  }

  private async removeFile(file: StoredFile, usedBy: readonly string[]): Promise<void> {
    const warning = usedBy.length > 0 ? ` Lo usa: ${usedBy.join(', ')}.` : '';
    if (!confirm(`¿Borrar ${file.path} de este navegador?${warning} ${this.afterRemoving()}`))
      return;
    if (this.playing === file.path) this.stopPlaying();
    try {
      await this.mediaStore?.remove(file.path);
    } catch (error) {
      this.say(`No se ha borrado ${file.path}: ${message(error)}`, true);
      return;
    }
    await this.refresh();
    this.say(`${file.path} borrado.`);
  }

  // --- Equipo ---------------------------------------------------------------

  private renderTeam(): HTMLElement[] {
    const open = button('Abrir el equipo');
    open.addEventListener('click', () => this.options.openTeam());
    const block = el('section', 'admin-block');
    block.append(
      el(
        'p',
        'admin-help',
        'Invita a quien te ayude con su correo de Google y dale permisos: voces (graba las líneas que le pidas), niveles (hace las misiones que le encargues) y ver la campaña en desarrollo. Revisa lo que te envían y acéptalo: las voces entran en tus misiones y los niveles, en tus mapas.',
      ),
      el(
        'p',
        'admin-help',
        'Va en la nube (Firebase) con tu cuenta de Google; en tu ordenador (npm run dev), en el navegador.',
      ),
      open,
    );
    return [...this.heading('Equipo'), block];
  }
}
