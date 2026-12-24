import {
  type Member,
  memberProblem,
  missingRules,
  normalizeEmail,
  type Permission,
  PERMISSIONS,
  permissionsText,
  sortMembers,
} from '../team/team';
import type { TeamStore } from '../team/team-store';
import type { VoiceStore } from '../team/voice-store';
import type { CampaignDraft } from '../editor/campaign-doc';
import type { MapStore } from '../editor/map-store';
import type { MediaStore } from '../game/media-store';
import { VoiceDesk } from '../team/voice-desk';
import type { Approvals } from '../team/voice-approval';
import { type CastRole, listText } from '../team/cast';
import { CastBoard } from './team-cast';
import { button, el, message } from './team-dom';
import { MemberVoices } from './member-voices';
import { OwnerVoices } from './team-voices';
import { VoiceReview } from './voice-review';
import type { LevelStore } from '../team/levels';
import { MemberLevels, OwnerLevels } from './team-levels';
import type { CampaignStore } from '../team/campaigns';
import type { IdeaStore } from '../team/ideas';
import { MemberIdeas, OwnerIdeas } from './team-ideas';
import { chosenMissions, type DemoMission } from '../team/demo';
import { demoSummary, memberDemo, OwnerDemo } from './team-demo';
import type { CampaignTest } from '../game/editor-test';
import { type RulesHelp, rulesSteps } from './rules-help';
import { MemberCampaign, OwnerCampaign } from './team-campaign';

/**
 * Panel del equipo (`?equipo`, docs/TEAM_DESIGN.md). El autor ve a todo el
 * equipo: invita por correo de Google, cambia permisos y saca a quien quiera.
 * Un colaborador ve lo suyo: con qué ayuda, lo que tiene asignado (voces y
 * niveles) y, si puede verla, la campaña en desarrollo.
 */
export interface TeamPanelOptions {
  store: TeamStore;
  /** El autor gestiona el equipo; los demás ven su ficha. */
  owner: boolean;
  /** Correo de la cuenta con la que se ha entrado (null en el propio ordenador sin sesión). */
  email: string | null;
  onExit: () => void;
  /** La hora, para la fecha de alta (ms desde 1970). */
  now?: () => number;
  /** Las voces (fase 2): dónde están en la nube y, para el autor, sus misiones y su navegador. */
  voices?: {
    store: VoiceStore;
    maps: () => Promise<MapStore | null>;
    /** Lo aprobado: a qué misión va y qué falta por publicar (fase 6). */
    approvals: Approvals;
    /** Abre el panel de administrador donde se publica. */
    openPublish: () => void;
    /** La línea a la que lleva el enlace (`&voz=<id>`), o null. */
    wanted: string | null;
    drafts: () => readonly CampaignDraft[];
    /** Los personajes de las campañas con sus líneas, para repartirlos. */
    roles: () => Promise<CastRole[]>;
    voiced: () => Promise<ReadonlySet<string>>;
    keepNames: (mapIds: ReadonlySet<string>) => Promise<void>;
    /** La dirección que se manda en la invitación. */
    url: string;
    /** Dónde recordar el micrófono y que ya se ha visto la guía. */
    storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  };
  /** Entrar con otra cuenta de Google (null si aquí no se puede). */
  switchAccount?: (() => void) | null;
  /** Los niveles (fase 3): dónde están en la nube y cómo abrir un mapa en el editor. */
  levels?: {
    store: LevelStore;
    maps: () => Promise<MapStore | null>;
    openInEditor: (map: unknown, mapId: string | null) => void;
    desktop: boolean;
  };
  /**
   * Las reglas de Firestore (el texto de firestore.rules) y dónde se pegan, para
   * explicar qué hacer si Firebase aún tiene las de antes.
   */
  rules?: RulesHelp;
  /** Falla con un 403 si a Firebase le faltan las reglas de lo último (se mira al entrar el autor). */
  checkRules?: () => Promise<void>;
  /** Las misiones que se le pueden dejar a alguien para jugar (fase 8). */
  demos?: {
    missions: () => readonly DemoMission[];
    play: (missions: readonly DemoMission[], index: number) => void;
  };
  /** Las ideas que le mandan al autor (fase 7). */
  ideas?: IdeaStore;
  /** La campaña en desarrollo (fase 4): dónde se publica y cómo se juega. */
  campaigns?: {
    store: CampaignStore;
    maps: () => Promise<MapStore | null>;
    media: () => Promise<MediaStore | null>;
    drafts: () => readonly CampaignDraft[];
    find: (path: string) => Promise<Uint8Array | null>;
    play: (test: CampaignTest, id: string, index: number) => void;
  };
}

/** Una casilla con su nombre y, debajo (salvo en la lista del equipo), lo que permite. */
function permissionBox(
  id: Permission,
  checked: boolean,
  owner: string,
  compact = false,
): HTMLLabelElement {
  const info = PERMISSIONS.find((p) => p.id === id)!;
  const label = el('label', 'team-permission');
  const box = el('input');
  box.type = 'checkbox';
  box.checked = checked;
  box.dataset.permission = id;
  box.setAttribute('aria-label', `${info.name} (${owner})`);
  const text = el('span', 'team-permission-text');
  text.append(el('b', undefined, info.name));
  if (!compact) text.append(el('small', undefined, info.help));
  label.append(box, text);
  return label;
}

function readPermissions(root: HTMLElement): Record<Permission, boolean> {
  const out = { voces: false, niveles: false, ver: false };
  for (const box of root.querySelectorAll<HTMLInputElement>('input[data-permission]')) {
    out[box.dataset.permission as Permission] = box.checked;
  }
  return out;
}

export class TeamPanel {
  private readonly box: HTMLElement;
  private readonly status: HTMLElement;
  private readonly body: HTMLElement;
  private members: Member[] = [];
  private ownerVoices: OwnerVoices | null = null;
  private review: VoiceReview | null = null;
  private ownerIdeas: OwnerIdeas | null = null;
  private ownerDemo: OwnerDemo | null = null;
  private readonly notices = el('div', 'team-notices');
  private cast: CastBoard | null = null;
  private readonly list = el('section', 'team-list');
  private ownerLevels: OwnerLevels | null = null;
  private ownerCampaign: OwnerCampaign | null = null;

  constructor(
    root: HTMLElement,
    private readonly options: TeamPanelOptions,
  ) {
    root.hidden = false;
    root.replaceChildren();
    this.box = el('section', 'team-box');
    this.box.setAttribute('aria-labelledby', 'team-title');
    const title = el('h2', undefined, 'Equipo');
    title.id = 'team-title';
    this.status = el('p', 'team-status');
    this.status.setAttribute('role', 'status');
    this.body = el('div', 'team-body');
    const exit = button('Volver a la portada');
    exit.classList.add('team-exit');
    exit.addEventListener('click', () => options.onExit());
    this.box.append(title, this.body, this.status, exit);
    root.append(this.box);
    void this.load();
  }

  private say(text: string, problem = false): void {
    this.status.textContent = text;
    this.status.classList.toggle('team-problem', problem);
  }

  private async load(): Promise<void> {
    this.body.replaceChildren(el('p', undefined, 'Cargando el equipo…'));
    try {
      if (this.options.owner) {
        this.members = sortMembers(await this.options.store.members());
        this.renderOwner();
      } else {
        const email = this.options.email;
        const member = email ? await this.options.store.member(email) : null;
        this.renderMember(member);
      }
    } catch (error) {
      if (missingRules(error)) {
        this.renderMissingRules();
        return;
      }
      this.body.replaceChildren();
      this.say(`No se puede leer el equipo: ${message(error)}.`, true);
    }
  }

  /**
   * Firebase dice que no: aún tiene las reglas de antes (solo la aldea). Al autor,
   * cómo publicarlas (una vez); a un colaborador, que avise al autor.
   */
  private renderMissingRules(): void {
    const retry = button('Probar otra vez');
    retry.addEventListener('click', () => void this.load());
    if (!this.options.owner) {
      this.body.replaceChildren(
        el(
          'p',
          'team-intro',
          'El equipo aún no está listo en la nube: avisa al autor de que le falta publicar las reglas del equipo en Firebase.',
        ),
        retry,
      );
      this.say('Firebase no deja leer el equipo todavía.', true);
      return;
    }
    this.body.replaceChildren(
      this.rulesBox(
        'Tu cuenta es la del autor, pero Firebase todavía tiene las reglas de antes (solo la aldea) y no deja leer ni guardar el equipo. Se arregla una vez, en dos minutos:',
        retry,
      ),
    );
    this.say('Firebase no deja leer el equipo: faltan las reglas nuevas.', true);
  }

  /** Cómo publicar las reglas en Firebase, con el botón para volver a probar. */
  private rulesBox(why: string, retry: HTMLButtonElement): HTMLElement {
    const box = el('div', 'team-rules');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Faltan las reglas del equipo');
    const rules = this.options.rules ?? { text: '', consoleUrl: null };
    box.append(
      el('h3', undefined, 'Falta un paso en Firebase'),
      el('p', 'team-intro', why),
      ...rulesSteps(rules, retry.textContent, (text) => this.say(text)),
      retry,
    );
    return box;
  }

  /** Si a Firebase le faltan las reglas de lo último, cómo ponerlas; lo demás sigue funcionando. */
  private async checkRules(): Promise<void> {
    try {
      await this.options.checkRules?.();
      this.notices.replaceChildren();
    } catch (error) {
      // Sin conexión u otro fallo: ya lo dice quien lea el equipo.
      if (!missingRules(error)) return;
      const retry = button('Probar otra vez');
      retry.addEventListener('click', () => void this.checkRules());
      this.notices.replaceChildren(
        this.rulesBox(
          'El equipo funciona, pero con las reglas de antes nadie puede proponerte otro texto, dejarte una nota en sus líneas ni mandarte ideas. Se arregla en dos minutos:',
          retry,
        ),
      );
    }
  }

  /** Lo que ve el autor: invitar y la lista del equipo. */
  private renderOwner(): void {
    const intro = el(
      'p',
      'team-intro',
      'Invita a quien te ayude con la campaña y mándale el mensaje que sale al invitarlo. Entra ' +
        'con su cuenta de Google y solo puede hacer lo que le permitas aquí. Puedes cambiarlo ' +
        'o sacarlo cuando quieras.',
    );

    const voices = this.options.voices;
    if (voices && !this.cast) {
      const desk = new VoiceDesk(voices.store, () => voices.store.all());
      const say = (text: string, problem?: boolean) => this.say(text, problem);
      const now = () => (this.options.now ?? Date.now)();
      this.cast = new CastBoard({
        desk,
        members: () => this.members,
        roles: voices.roles,
        voiced: voices.voiced,
        keepNames: voices.keepNames,
        allow: async (member) => {
          if (!member.voces) await this.save({ ...member, voces: true });
        },
        demo: (member) => demoSummary(this.demoOf(member)),
        url: voices.url,
        say,
        now,
        waiting: (voice) => voices.approvals.waiting(voice),
        changed: () => this.renderList(),
      });
      this.review = new VoiceReview({
        desk,
        approvals: voices.approvals,
        members: () => this.members,
        url: voices.url,
        openPublish: voices.openPublish,
        say,
        now,
      });
      this.ownerVoices = new OwnerVoices({
        desk,
        members: () => this.members,
        maps: voices.maps,
        drafts: voices.drafts,
        say,
        now,
      });
      desk.onChange(() => this.renderList());
      void desk
        .reload()
        .catch((error: unknown) => say(`No se pueden leer las voces: ${message(error)}.`, true));
    }
    const demos = this.options.demos;
    if (demos) {
      this.ownerDemo ??= new OwnerDemo({
        missions: demos.missions,
        rolesOf: (email) => this.cast?.rolesOf(email) ?? [],
        save: (member, demo) => this.saveDemo(member, demo),
        say: (text, problem) => this.say(text, problem),
      });
    }
    if (this.options.ideas) {
      this.ownerIdeas ??= new OwnerIdeas({
        store: this.options.ideas,
        members: () => this.members,
        say: (text, problem) => this.say(text, problem),
      });
    }
    this.list.setAttribute('aria-label', 'En el equipo');
    this.renderList();
    // Lo que espera respuesta, lo primero.
    this.body.replaceChildren(
      this.notices,
      ...(this.review ? [this.review.root] : []),
      ...(this.ownerIdeas ? [this.ownerIdeas.root] : []),
      intro,
      this.inviteForm(),
      this.list,
    );
    void this.checkRules();
    if (this.ownerVoices) this.body.append(this.ownerVoices.root);
    const levels = this.options.levels;
    if (levels) {
      this.ownerLevels ??= new OwnerLevels({
        levels: levels.store,
        maps: levels.maps,
        openInEditor: levels.openInEditor,
        desktop: levels.desktop,
        members: () => this.members,
        say: (text, problem) => this.say(text, problem),
        now: () => (this.options.now ?? Date.now)(),
      });
      this.body.append(this.ownerLevels.root);
    }
    const campaigns = this.options.campaigns;
    if (campaigns) {
      this.ownerCampaign ??= new OwnerCampaign({
        campaigns: campaigns.store,
        maps: campaigns.maps,
        media: campaigns.media,
        drafts: campaigns.drafts,
        find: campaigns.find,
        play: campaigns.play,
        say: (text, problem) => this.say(text, problem),
        now: () => (this.options.now ?? Date.now)(),
      });
      this.body.append(this.ownerCampaign.root);
    }
  }

  /** Invitar: correo, nombre, el personaje que hará (con todas sus líneas) y los permisos. */
  private inviteForm(): HTMLFormElement {
    const form = el('form', 'team-invite');
    form.setAttribute('aria-label', 'Invitar');
    const email = el('input');
    email.type = 'email';
    email.autocomplete = 'off';
    email.placeholder = 'nombre@gmail.com';
    email.setAttribute('aria-label', 'Correo de Google');
    const name = el('input');
    name.type = 'text';
    name.maxLength = 60;
    name.placeholder = 'Nombre';
    name.setAttribute('aria-label', 'Nombre');
    const fields = el('div', 'team-fields');
    fields.append(email, name);
    form.append(el('h3', undefined, 'Invitar'), fields);
    const picker = this.cast?.picker(null);
    if (picker) {
      form.append(
        el(
          'p',
          'team-help',
          '¿A quién pone voz? Elige uno o varios personajes: le salen todas sus líneas, de todas las misiones. También se lo puedes dar después.',
        ),
        picker.root,
      );
    }
    const permissions = el('div', 'team-permissions');
    permissions.append(...PERMISSIONS.map((p) => permissionBox(p.id, p.id === 'voces', 'nuevo')));
    const invite = button('Invitar');
    invite.type = 'submit';
    form.append(
      permissions,
      el('p', 'team-help', 'Todos pueden mandarte ideas desde su enlace, aunque no marques nada.'),
      invite,
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const choice = picker?.choice() ?? null;
      const allowed = readPermissions(permissions);
      if (choice && choice.roles.length > 0) allowed.voces = true;
      void (async () => {
        invite.disabled = true;
        const member = await this.invite(email.value, name.value, allowed);
        invite.disabled = false;
        if (!member) return;
        form.replaceWith(this.inviteForm());
        if (choice) await this.cast?.give(member, choice);
      })();
    });
    return form;
  }

  /** La lista del equipo, con lo que hace cada uno. */
  private renderList(): void {
    this.list.replaceChildren(el('h3', undefined, `En el equipo (${this.members.length})`));
    const update = this.cast?.updateBox();
    if (update) this.list.append(update);
    if (this.members.length === 0) {
      this.list.append(el('p', 'team-empty', 'Aún no hay nadie en el equipo.'));
    }
    const ul = el('ul');
    for (const member of this.members) ul.append(this.memberRow(member));
    this.list.append(ul);
  }

  /** Guarda la ficha de alguien (nueva o cambiada) y la deja en la lista. */
  private async save(member: Member): Promise<void> {
    await this.options.store.save(member);
    this.members = sortMembers([...this.members.filter((m) => m.email !== member.email), member]);
    this.renderList();
    this.review?.render();
    if (this.ownerIdeas && !this.ownerIdeas.root.hidden) this.ownerIdeas.render();
    void this.ownerVoices?.render();
    void this.ownerLevels?.reload();
  }

  /** Las misiones que tiene alguien para jugar, de las que siguen en el juego. */
  private demoOf(member: Member): DemoMission[] {
    return chosenMissions(this.options.demos?.missions() ?? [], member.demo);
  }

  /** Le deja esas misiones. Devuelve si se ha podido. */
  private async saveDemo(member: Member, demo: string[]): Promise<boolean> {
    try {
      await this.save({ ...member, demo });
      return true;
    } catch (error) {
      this.say(
        missingRules(error)
          ? 'Para esto a Firebase le faltan las reglas nuevas: arriba del todo tienes cómo ponerlas.'
          : `No se ha podido guardar: ${message(error)}.`,
        true,
      );
      if (missingRules(error)) void this.checkRules();
      return false;
    }
  }

  private memberRow(member: Member): HTMLLIElement {
    const li = el('li', 'team-member');
    li.dataset.email = member.email;
    const who = el('div', 'team-who');
    who.append(el('b', undefined, member.name), el('small', undefined, member.email));
    const permissions = el('div', 'team-permissions');
    permissions.append(
      ...PERMISSIONS.map((p) => permissionBox(p.id, member[p.id], member.name, true)),
    );
    permissions.addEventListener('change', () => {
      void this.update(member, readPermissions(permissions));
    });
    const remove = button('Quitar', `Quitar a ${member.name}`);
    remove.classList.add('team-remove');
    remove.addEventListener('click', () => void this.remove(member));
    li.append(who, permissions, remove);
    if (this.cast) li.append(this.cast.memberBox(member));
    if (this.ownerDemo) li.append(this.ownerDemo.memberBox(member));
    return li;
  }

  private async invite(
    emailText: string,
    nameText: string,
    permissions: Record<Permission, boolean>,
  ): Promise<Member | null> {
    const input = { email: emailText, name: nameText, ...permissions };
    const problem = memberProblem(input, this.members);
    if (problem) {
      this.say(problem, true);
      return null;
    }
    const member: Member = {
      email: normalizeEmail(emailText)!,
      name: nameText.trim(),
      ...permissions,
      joined: (this.options.now ?? Date.now)(),
      demo: [],
    };
    try {
      // Su invitación sale ya abierta, para mandársela.
      this.cast?.inviting.add(member.email);
      await this.save(member);
      this.say(`${member.name} ya está en el equipo: ${permissionsText(member).toLowerCase()}.`);
      return member;
    } catch (error) {
      this.say(`No se ha podido invitar: ${message(error)}.`, true);
      return null;
    }
  }

  private async update(member: Member, permissions: Record<Permission, boolean>): Promise<void> {
    const problem = memberProblem({ ...member, ...permissions }, this.members, member.email);
    if (problem) {
      this.say(problem, true);
      this.renderList();
      return;
    }
    const changed: Member = { ...member, ...permissions };
    try {
      await this.save(changed);
      this.say(`Guardado: ${changed.name}, ${permissionsText(changed).toLowerCase()}.`);
    } catch (error) {
      this.renderList();
      this.say(`No se ha podido guardar: ${message(error)}.`, true);
    }
  }

  private async remove(member: Member): Promise<void> {
    const roles = (this.cast?.rolesOf(member.email) ?? []).map((r) => r.name);
    const frees =
      roles.length > 0
        ? ` ${listText(roles)} ${roles.length === 1 ? 'queda' : 'quedan'} sin nadie; lo que ya haya enviado se conserva.`
        : '';
    if (!confirm(`¿Quitar a ${member.name} (${member.email}) del equipo?${frees}`)) return;
    try {
      if (this.cast && !(await this.cast.releaseAll(member.email))) return;
      await this.options.store.remove(member.email);
      this.members = this.members.filter((m) => m.email !== member.email);
      this.renderList();
      this.say(`${member.name} ya no está en el equipo.`);
      void this.ownerVoices?.render();
      void this.ownerLevels?.reload();
    } catch (error) {
      this.say(`No se ha podido quitar: ${message(error)}.`, true);
    }
  }

  /** Lo que ve un colaborador: sus voces, con qué más ayuda y lo que le toca. */
  private renderMember(member: Member | null): void {
    if (!member) {
      const email = this.options.email ?? 'sin sesión';
      this.body.replaceChildren(
        el(
          'p',
          'team-intro',
          `Tu cuenta (${email}) no está en el equipo. Si te han invitado, entra con el correo que pone en la invitación; si no, pide al autor que te invite con este.`,
        ),
      );
      const { switchAccount } = this.options;
      if (switchAccount) {
        const other = button('Entrar con otra cuenta');
        other.addEventListener('click', () => switchAccount());
        this.body.append(other);
      }
      return;
    }
    this.body.replaceChildren(el('p', 'team-intro', `Hola, ${member.name}.`));
    const voices = this.options.voices;
    if (member.voces && voices) {
      const section = new MemberVoices({
        desk: new VoiceDesk(voices.store, () => voices.store.mine(member.email)),
        storage: voices.storage,
        wanted: voices.wanted,
        say: (text, problem) => this.say(text, problem),
        now: () => (this.options.now ?? Date.now)(),
      });
      this.body.append(section.root);
    }
    const other = PERMISSIONS.filter((x) => member[x.id] && x.id !== 'voces');
    if (other.length > 0) {
      const list = el('ul', 'team-can');
      list.setAttribute('aria-label', 'Lo que puedes hacer');
      for (const p of other) {
        const li = el('li');
        li.append(el('b', undefined, p.name), el('span', undefined, ` · ${memberHelp(p.id)}`));
        list.append(li);
      }
      this.body.append(list);
    }
    const levels = this.options.levels;
    if (member.niveles && levels) {
      const section = new MemberLevels({
        levels: levels.store,
        maps: levels.maps,
        openInEditor: levels.openInEditor,
        desktop: levels.desktop,
        email: member.email,
        say: (text, problem) => this.say(text, problem),
        now: () => (this.options.now ?? Date.now)(),
      });
      this.body.append(section.root);
    }
    const campaigns = this.options.campaigns;
    if (member.ver && campaigns) {
      const section = new MemberCampaign({
        campaigns: campaigns.store,
        media: campaigns.media,
        play: campaigns.play,
        say: (text, problem) => this.say(text, problem),
        now: () => (this.options.now ?? Date.now)(),
      });
      this.body.append(section.root);
    }
    const ideas = this.options.ideas
      ? new MemberIdeas({
          store: this.options.ideas,
          email: member.email,
          say: (text, problem) => this.say(text, problem),
          now: () => (this.options.now ?? Date.now)(),
        })
      : null;
    const demos = this.options.demos;
    const missions = this.demoOf(member);
    if (demos && missions.length > 0) {
      this.body.append(
        memberDemo({
          missions,
          play: (index) => demos.play(missions, index),
          opinion: ideas ? (mission) => ideas.writeAbout(mission) : null,
        }),
      );
    }
    if (ideas) this.body.append(ideas.root);
  }
}

/** Lo que puede hacer un colaborador con cada permiso, dicho para él. */
function memberHelp(id: Permission): string {
  switch (id) {
    case 'voces':
      return 'grabar o subir las líneas que te asigne el autor';
    case 'niveles':
      return 'hacer en el editor las misiones que te asigne y enviárselas';
    case 'ver':
      return 'jugar la campaña en desarrollo';
  }
}
