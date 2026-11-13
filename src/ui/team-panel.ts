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
import { MemberVoices, OwnerVoices } from './team-voices';
import type { LevelStore } from '../team/levels';
import { MemberLevels, OwnerLevels } from './team-levels';
import type { CampaignStore } from '../team/campaigns';
import type { CampaignTest } from '../game/editor-test';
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
    media: () => Promise<MediaStore | null>;
    drafts: () => readonly CampaignDraft[];
  };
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
  rules?: { text: string; consoleUrl: string | null };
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
    const exit = button('Volver a la portada', 'team-exit');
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
    const box = el('div', 'team-rules');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Faltan las reglas del equipo');
    box.append(
      el('h3', undefined, 'Falta un paso en Firebase'),
      el(
        'p',
        'team-intro',
        'Tu cuenta es la del autor, pero Firebase todavía tiene las reglas de antes (solo la aldea) y no deja leer ni guardar el equipo. Se arregla una vez, en dos minutos:',
      ),
    );
    const steps = el('ol', 'team-steps');
    const copy = button('Copiar las reglas');
    const rules = this.options.rules?.text ?? '';
    copy.addEventListener('click', () => {
      void navigator.clipboard
        .writeText(rules)
        .then(() => this.say('Reglas copiadas: pégalas en la consola de Firebase.'))
        .catch(() => {
          // Sin portapapeles: el texto, seleccionado, para copiarlo a mano.
          text.hidden = false;
          text.select();
          this.say('Cópialas a mano: están seleccionadas abajo.');
        });
    });
    const text = el('textarea', 'team-rules-text');
    text.readOnly = true;
    text.rows = 8;
    text.value = rules;
    text.hidden = true;
    text.setAttribute('aria-label', 'Reglas de Firestore');
    const first = el('li');
    first.append(copy);
    const second = el('li');
    const url = this.options.rules?.consoleUrl;
    if (url) {
      const link = el('a', undefined, 'Abre las reglas de Firestore en la consola de Firebase');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      second.append(link, document.createTextNode(' (Firestore Database → Reglas).'));
    } else {
      second.textContent = 'Abre la consola de Firebase: Firestore Database → Reglas.';
    }
    steps.append(
      first,
      second,
      el('li', undefined, 'Borra lo que haya, pega las reglas y pulsa Publicar.'),
      el('li', undefined, 'Espera un minuto y pulsa Probar otra vez.'),
    );
    box.append(steps, text, retry);
    this.body.replaceChildren(box);
    this.say('Firebase no deja leer el equipo: faltan las reglas nuevas.', true);
  }

  /** Lo que ve el autor: invitar y la lista del equipo. */
  private renderOwner(): void {
    const intro = el(
      'p',
      'team-intro',
      'Invita a quien te ayude con la campaña. Entra con su cuenta de Google y solo puede ' +
        'hacer lo que le permitas aquí. Puedes cambiarlo o sacarlo cuando quieras.',
    );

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
    const permissions = el('div', 'team-permissions');
    permissions.append(...PERMISSIONS.map((p) => permissionBox(p.id, p.id === 'voces', 'nuevo')));
    const invite = button('Invitar');
    invite.type = 'submit';
    form.append(el('h3', undefined, 'Invitar'), fields, permissions, invite);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.invite(email.value, name.value, readPermissions(permissions));
    });

    const how = el(
      'p',
      'team-help',
      'Cómo entran: pásales la dirección del juego. Al iniciar sesión con Google con el ' +
        'correo que pongas aquí, les sale «Equipo» en la portada con lo que pueden hacer.',
    );

    const list = el('section', 'team-list');
    list.setAttribute('aria-label', 'En el equipo');
    list.append(el('h3', undefined, `En el equipo (${this.members.length})`));
    if (this.members.length === 0) {
      list.append(el('p', 'team-empty', 'Aún no hay nadie en el equipo.'));
    }
    const ul = el('ul');
    for (const member of this.members) ul.append(this.memberRow(member));
    list.append(ul);

    this.body.replaceChildren(intro, form, how, list);
    const voices = this.options.voices;
    if (voices) {
      this.ownerVoices ??= new OwnerVoices({
        voices: voices.store,
        members: () => this.members,
        maps: voices.maps,
        media: voices.media,
        drafts: voices.drafts,
        say: (text, problem) => this.say(text, problem),
        now: () => (this.options.now ?? Date.now)(),
      });
      this.body.append(this.ownerVoices.root);
    }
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
    const remove = button('Quitar', 'team-remove');
    remove.setAttribute('aria-label', `Quitar a ${member.name}`);
    remove.addEventListener('click', () => void this.remove(member));
    li.append(who, permissions, remove);
    return li;
  }

  private async invite(
    emailText: string,
    nameText: string,
    permissions: Record<Permission, boolean>,
  ): Promise<void> {
    const input = { email: emailText, name: nameText, ...permissions };
    const problem = memberProblem(input, this.members);
    if (problem) {
      this.say(problem, true);
      return;
    }
    const member: Member = {
      email: normalizeEmail(emailText)!,
      name: nameText.trim(),
      ...permissions,
      joined: (this.options.now ?? Date.now)(),
    };
    try {
      await this.options.store.save(member);
      this.members = sortMembers([...this.members, member]);
      this.renderOwner();
      this.say(`${member.name} ya está en el equipo: ${permissionsText(member).toLowerCase()}.`);
      void this.ownerVoices?.reload();
      void this.ownerLevels?.reload();
    } catch (error) {
      this.say(`No se ha podido invitar: ${message(error)}.`, true);
    }
  }

  private async update(member: Member, permissions: Record<Permission, boolean>): Promise<void> {
    const problem = memberProblem({ ...member, ...permissions }, this.members, member.email);
    if (problem) {
      this.say(problem, true);
      this.renderOwner();
      return;
    }
    const changed: Member = { ...member, ...permissions };
    try {
      await this.options.store.save(changed);
      this.members = this.members.map((m) => (m.email === member.email ? changed : m));
      this.renderOwner();
      this.say(`Guardado: ${changed.name}, ${permissionsText(changed).toLowerCase()}.`);
      void this.ownerVoices?.reload();
      void this.ownerLevels?.reload();
    } catch (error) {
      this.renderOwner();
      this.say(`No se ha podido guardar: ${message(error)}.`, true);
    }
  }

  private async remove(member: Member): Promise<void> {
    if (!confirm(`¿Quitar a ${member.name} (${member.email}) del equipo?`)) return;
    try {
      await this.options.store.remove(member.email);
      this.members = this.members.filter((m) => m.email !== member.email);
      this.renderOwner();
      this.say(`${member.name} ya no está en el equipo.`);
      void this.ownerVoices?.reload();
      void this.ownerLevels?.reload();
    } catch (error) {
      this.say(`No se ha podido quitar: ${message(error)}.`, true);
    }
  }

  /** Lo que ve un colaborador: con qué ayuda. */
  private renderMember(member: Member | null): void {
    if (!member) {
      const email = this.options.email ?? 'sin sesión';
      this.body.replaceChildren(
        el(
          'p',
          'team-intro',
          `Tu cuenta (${email}) no está en el equipo. Pide al autor que te invite con este correo.`,
        ),
      );
      return;
    }
    const intro = el(
      'p',
      'team-intro',
      `Hola, ${member.name}. Ayudas con: ${permissionsText(member).toLowerCase()}.`,
    );
    const list = el('ul', 'team-can');
    list.setAttribute('aria-label', 'Lo que puedes hacer');
    for (const p of PERMISSIONS.filter((x) => member[x.id])) {
      const li = el('li');
      li.append(el('b', undefined, p.name), el('span', undefined, ` · ${memberHelp(p.id)}`));
      list.append(li);
    }
    const soon = el(
      'p',
      'team-help',
      'Lo que te asigne el autor aparecerá aquí, en esta misma pantalla.',
    );
    this.body.replaceChildren(intro, list, soon);
    const voices = this.options.voices;
    if (member.voces && voices) {
      const section = new MemberVoices({
        voices: voices.store,
        email: member.email,
        say: (text, problem) => this.say(text, problem),
        now: () => (this.options.now ?? Date.now)(),
      });
      this.body.append(section.root);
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

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
