import type { CampaignDraft, DraftMap } from '../editor/campaign-doc';
import type { MapStore } from '../editor/map-store';
import type { CampaignTest } from '../game/editor-test';
import { mediaKey, mediaType, type MediaStore } from '../game/media-store';
import {
  type CampaignStore,
  campaignPackage,
  campaignProblem,
  campaignSummary,
  openCampaignPackage,
  type PublishedCampaign,
} from '../team/campaigns';

/**
 * La campaña en desarrollo en el panel del equipo (docs/TEAM_DESIGN.md, fase 4):
 * el autor publica una campaña de su editor y quien puede verla la juega.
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

/** Lo común: dónde están las campañas publicadas y cómo se juega una. */
export interface CampaignDeps {
  campaigns: CampaignStore;
  media: () => Promise<MediaStore | null>;
  /** Juega esa campaña desde la misión `index` (la deja en la sesión y abre la misión). */
  play: (test: CampaignTest, id: string, index: number) => void;
  say: (text: string, problem?: boolean) => void;
  now: () => number;
}

export interface OwnerCampaignOptions extends CampaignDeps {
  maps: () => Promise<MapStore | null>;
  drafts: () => readonly CampaignDraft[];
  /** Una voz o un retrato para el paquete: el del navegador o, si no, el del juego. */
  find: (path: string) => Promise<Uint8Array | null>;
}

/** Una campaña publicada con lo que lleva y el botón de jugarla desde la misión que se elija. */
function campaignCard(
  campaign: PublishedCampaign,
  deps: CampaignDeps,
  extra: HTMLElement[] = [],
): HTMLElement {
  const card = el('article', 'team-voice');
  card.setAttribute('aria-label', campaign.nombre);
  const head = el('div', 'team-character-head');
  head.append(el('b', undefined, campaign.nombre));
  card.append(
    head,
    el(
      'small',
      undefined,
      `${campaignSummary(campaign)} · publicada el ${when(campaign.publicada)}`,
    ),
  );
  if (campaign.descripcion) card.append(el('p', 'team-help', campaign.descripcion));
  const row = el('div', 'team-row');
  const from = el('select');
  from.setAttribute('aria-label', `Desde qué misión jugar «${campaign.nombre}»`);
  campaign.misiones.forEach((name, k) => from.append(new Option(`${k + 1}. ${name}`, String(k))));
  const play = button('Jugar', `Jugar «${campaign.nombre}»`);
  play.addEventListener('click', () => void playCampaign(campaign, Number(from.value), deps, play));
  row.append(from, play, ...extra);
  card.append(row);
  return card;
}

/** La descarga, guarda sus voces y retratos en el navegador y la juega. */
async function playCampaign(
  campaign: PublishedCampaign,
  index: number,
  deps: CampaignDeps,
  trigger: HTMLButtonElement,
): Promise<void> {
  trigger.disabled = true;
  deps.say(`Descargando «${campaign.nombre}»…`);
  try {
    const opened = await openCampaignPackage(await deps.campaigns.download(campaign));
    const media = await deps.media();
    for (const entry of opened.media) {
      await media?.put(
        mediaKey(entry.name),
        new Blob([entry.data as BlobPart], { type: mediaType(entry.name) }),
      );
    }
    deps.play(opened.test, opened.id, index);
  } catch (error) {
    deps.say(`No se puede jugar: ${message(error)}.`, true);
  } finally {
    trigger.disabled = false;
  }
}

/** Lo que ve el autor: publicar una campaña de su editor y las ya publicadas. */
export class OwnerCampaign {
  readonly root: HTMLElement;
  private published: PublishedCampaign[] = [];

  constructor(private readonly options: OwnerCampaignOptions) {
    this.root = el('section', 'team-section');
    this.root.setAttribute('aria-label', 'Campaña en desarrollo');
    void this.reload();
  }

  async reload(): Promise<void> {
    try {
      this.published = await this.options.campaigns.all();
    } catch (error) {
      this.options.say(`No se pueden leer las campañas publicadas: ${message(error)}.`, true);
    }
    this.render();
  }

  private render(): void {
    this.root.replaceChildren(
      el('h3', undefined, 'Campaña en desarrollo'),
      this.publishBox(),
      this.list(),
    );
  }

  private publishBox(): HTMLElement {
    const box = el('div', 'team-subsection');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Publicar una campaña');
    box.append(el('h4', undefined, 'Publicar'));
    const drafts = this.options.drafts();
    if (drafts.length === 0) {
      box.append(
        el('p', 'team-help', 'Haz una campaña en el editor de campaña para publicarla aquí.'),
      );
      return box;
    }
    box.append(
      el(
        'p',
        'team-help',
        'Quien puede ver la campaña la juega tal como está en tu editor, con las voces que tengas (también las aceptadas del equipo). Publicarla otra vez la sustituye.',
      ),
    );
    const row = el('div', 'team-row');
    const which = el('select');
    which.setAttribute('aria-label', 'Campaña para publicar');
    for (const d of drafts) which.append(new Option(d.name, d.id));
    const publish = button('Publicar');
    publish.addEventListener('click', () => void this.publish(which.value, publish));
    row.append(which, publish);
    box.append(row);
    return box;
  }

  private async publish(draftId: string, trigger: HTMLButtonElement): Promise<void> {
    const draft = this.options.drafts().find((d) => d.id === draftId);
    const problem = campaignProblem(draft);
    if (problem || !draft) {
      this.options.say(problem ?? 'Elige una campaña.', true);
      return;
    }
    trigger.disabled = true;
    this.options.say(`Publicando «${draft.name}»…`);
    try {
      const store = await this.options.maps();
      if (!store) throw new Error('este navegador no deja leer los mapas del editor');
      const saved = await store.list();
      const maps: DraftMap[] = [];
      for (const id of draft.missions) {
        const raw = await store.get(id);
        const info = saved.find((m) => m.id === id);
        if (raw === null || !info) throw new Error('una de sus misiones ya no está en el editor');
        maps.push({ name: info.name, map: raw, aldea: draft.village.includes(id) });
      }
      const { info, zip, missing } = await campaignPackage(
        draft,
        maps,
        this.options.find,
        this.options.now(),
      );
      await this.options.campaigns.publish(info, zip);
      this.options.say(
        missing.length > 0
          ? `Publicada «${info.nombre}», sin ${missing.length === 1 ? 'este archivo' : 'estos archivos'} (no están ni en el navegador ni en el juego): ${missing.join(', ')}.`
          : `Publicada «${info.nombre}»: ${campaignSummary(info)}.`,
        missing.length > 0,
      );
      await this.reload();
    } catch (error) {
      this.options.say(`No se ha podido publicar: ${message(error)}.`, true);
    } finally {
      trigger.disabled = false;
    }
  }

  private list(): HTMLElement {
    const box = el('div', 'team-subsection');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Campañas publicadas');
    box.append(el('h4', undefined, `Publicadas (${this.published.length})`));
    if (this.published.length === 0) {
      box.append(el('p', 'team-help', 'Aún no has publicado ninguna.'));
    }
    for (const campaign of this.published) {
      const remove = button('Quitar', `Quitar «${campaign.nombre}»`);
      remove.addEventListener('click', () => {
        if (!confirm(`¿Quitar «${campaign.nombre}» de la nube? En tu editor sigue igual.`)) return;
        void this.options.campaigns
          .remove(campaign)
          .then(() => this.reload())
          .catch((error: unknown) =>
            this.options.say(`No se ha podido quitar: ${message(error)}.`, true),
          );
      });
      box.append(campaignCard(campaign, this.options, [remove]));
    }
    return box;
  }
}

/** Lo que ve quien puede ver la campaña: las publicadas, para jugarlas. */
export class MemberCampaign {
  readonly root: HTMLElement;

  constructor(private readonly options: CampaignDeps) {
    this.root = el('section', 'team-section');
    this.root.setAttribute('aria-label', 'La campaña');
    void this.reload();
  }

  private async reload(): Promise<void> {
    let published: PublishedCampaign[] = [];
    try {
      published = await this.options.campaigns.all();
    } catch (error) {
      this.options.say(`No se puede leer la campaña: ${message(error)}.`, true);
    }
    this.root.replaceChildren(
      el('h3', undefined, 'La campaña'),
      el(
        'p',
        'team-help',
        published.length === 0
          ? 'El autor aún no ha publicado ninguna campaña.'
          : 'Juégala como está ahora y cuéntale al autor qué te parece. Al terminar una misión sigue con la siguiente.',
      ),
    );
    for (const campaign of published) this.root.append(campaignCard(campaign, this.options));
  }
}
