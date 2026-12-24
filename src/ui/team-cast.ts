import {
  type CastRole,
  emptyPlan,
  invitationText,
  listText,
  planCast,
  planRelease,
  planUpdate,
  roleProgress,
} from '../team/cast';
import type { Member } from '../team/team';
import type { VoiceDesk } from '../team/voice-desk';
import { button, el, linesText, message } from './team-dom';

/**
 * El reparto en el panel del autor (docs/TEAM_DESIGN.md, fase 5): darle a cada
 * persona uno o varios personajes de la campaña con todas sus líneas, y el
 * mensaje para invitarla.
 */
export interface CastOptions {
  desk: VoiceDesk;
  members: () => readonly Member[];
  /** Los personajes con sus líneas (de sus campañas y de la del juego). */
  roles: () => Promise<CastRole[]>;
  /** Las voces que ya tiene la campaña (nombres de audio). */
  voiced: () => Promise<ReadonlySet<string>>;
  /** Deja puestos los nombres de audio de esas misiones en el editor del autor. */
  keepNames: (mapIds: ReadonlySet<string>) => Promise<void>;
  /** Le da permiso de voces si no lo tiene. */
  allow: (member: Member) => Promise<void>;
  /** La dirección que se manda para entrar en el equipo. */
  url: string;
  say: (text: string, problem?: boolean) => void;
  now: () => number;
  /** Algo ha cambiado: hay que volver a pintar la lista del equipo. */
  changed: () => void;
}

/** Lo elegido para alguien: personajes, cómo decirlos y si también lo que ya tiene voz. */
export interface CastChoice {
  roles: CastRole[];
  notes: string;
  all: boolean;
}

export class CastBoard {
  /** Null mientras se leen las misiones. */
  private roles: CastRole[] | null = null;
  private voiced: ReadonlySet<string> = new Set();
  private busy = false;
  /** Quién tiene abierto «Darle un personaje» y su invitación: siguen así al volver a pintar. */
  private readonly giving = new Set<string>();
  readonly inviting = new Set<string>();
  private readonly waiting: (() => void)[] = [];

  constructor(private readonly options: CastOptions) {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [roles, voiced] = await Promise.all([this.options.roles(), this.options.voiced()]);
      this.voiced = voiced;
      this.roles = roles;
    } catch (error) {
      this.roles = [];
      this.options.say(`No se pueden leer los personajes: ${message(error)}.`, true);
    }
    for (const ready of this.waiting.splice(0)) ready();
    this.options.changed();
  }

  /** Los personajes que hace alguien. */
  rolesOf(email: string): CastRole[] {
    const asked = this.options.desk.byAudio();
    return (this.roles ?? []).filter((r) => roleProgress(r, asked).who === email);
  }

  /**
   * Para elegir personajes: una lista (con quién hace ya cada uno) y los elegidos
   * con su ✕. `who` es para quién son, para no ofrecerle los que ya hace.
   */
  picker(who: string | null): { root: HTMLElement; choice: () => CastChoice } {
    const root = el('div', 'cast-picker');
    const chosen: CastRole[] = [];
    const select = el('select');
    select.setAttribute('aria-label', 'Personaje');
    const chips = el('div', 'cast-chips');
    const extra = el('div', 'cast-extra');
    const notes = el('input');
    notes.type = 'text';
    notes.maxLength = 300;
    notes.placeholder = 'Cómo es su voz (opcional)';
    notes.setAttribute('aria-label', 'Cómo es su voz');
    const all = el('input');
    all.type = 'checkbox';
    all.checked = true;
    const allText = el('span');
    const allLabel = el('label', 'team-permission');
    allLabel.append(all, allText);
    extra.append(allLabel, notes);

    const fill = () => {
      if (!this.roles) {
        select.replaceChildren(new Option('Cargando los personajes…', ''));
        select.disabled = true;
        this.waiting.push(fill);
        return;
      }
      const asked = this.options.desk.byAudio();
      const first = new Option(
        chosen.length === 0 ? 'Elige un personaje…' : 'Añadir otro personaje…',
        '',
      );
      const free: HTMLOptionElement[] = [];
      const taken: HTMLOptionElement[] = [];
      for (const role of this.roles) {
        const { who: by } = roleProgress(role, asked);
        if (chosen.includes(role) || (who !== null && by === who)) continue;
        const text = `${role.name} · ${linesText(role.lines.length)}`;
        if (by) taken.push(new Option(`${text} (lo hace ${this.nameOf(by)})`, role.name));
        else free.push(new Option(text, role.name));
      }
      const group = (label: string, options: HTMLOptionElement[]) => {
        const g = el('optgroup');
        g.label = label;
        g.append(...options);
        return options.length > 0 ? [g] : [];
      };
      select.disabled = false;
      select.replaceChildren(first, ...group('Sin nadie', free), ...group('Ya repartidos', taken));
      chips.replaceChildren(
        ...chosen.map((role) =>
          chip(`${role.name} · ${linesText(role.lines.length)}`, `Quitar ${role.name}`, () => {
            chosen.splice(chosen.indexOf(role), 1);
            fill();
          }),
        ),
      );
      const done = chosen.flatMap((r) => r.lines).filter((l) => this.voiced.has(l.audio)).length;
      extra.hidden = chosen.length === 0;
      allLabel.hidden = done === 0;
      allText.textContent = `Pedir también ${done === 1 ? 'la que ya tiene voz' : `las ${done} que ya tienen voz`}`;
    };
    select.addEventListener('change', () => {
      const role = this.roles?.find((r) => r.name === select.value);
      if (role) chosen.push(role);
      fill();
    });
    fill();
    root.append(select, chips, extra);
    return {
      root,
      choice: () => ({ roles: [...chosen], notes: notes.value, all: all.checked }),
    };
  }

  /** Lo de alguien en la lista del equipo: sus personajes, darle otro y su invitación. */
  memberBox(member: Member): HTMLElement {
    const box = el('div', 'cast-member');
    const asked = this.options.desk.byAudio();
    const own = this.rolesOf(member.email);
    const chips = el('div', 'cast-chips');
    for (const role of own) {
      const { sent, asked: total } = roleProgress(role, asked);
      chips.append(
        chip(
          `${role.name} · ${sent} de ${total} enviadas`,
          `Quitar ${role.name} a ${member.name}`,
          () => void this.release(member, role),
        ),
      );
    }
    const give = el('details', 'cast-give');
    give.append(
      el('summary', undefined, own.length === 0 ? 'Darle un personaje' : 'Darle otro personaje'),
    );
    remember(give, this.giving, member.email, () => {
      const { root, choice } = this.picker(member.email);
      const ok = button('Dárselo', `Dárselo a ${member.name}`);
      ok.addEventListener('click', () => {
        if (choice().roles.length === 0) {
          this.options.say('Elige un personaje de la lista.', true);
          return;
        }
        void this.give(member, choice());
      });
      give.append(root, ok);
    });
    const invitation = el('details', 'cast-invitation');
    remember(invitation, this.inviting, member.email);
    invitation.append(
      el('summary', undefined, 'Invitación para mandarle'),
      this.invitation(member, own),
    );
    box.append(chips, give, invitation);
    return box;
  }

  /** El mensaje con el enlace, para copiarlo o compartirlo. */
  private invitation(member: Member, roles: readonly CastRole[]): HTMLElement {
    const box = el('div', 'cast-message');
    const text = el('textarea');
    text.readOnly = true;
    text.rows = 6;
    text.setAttribute('aria-label', `Invitación para ${member.name}`);
    const asked = this.options.desk.byAudio();
    text.value = invitationText({
      name: member.name,
      email: member.email,
      roles: roles.map((r) => ({ name: r.name, lines: roleProgress(r, asked).asked })),
      url: this.options.url,
    });
    const row = el('div', 'team-row');
    const copy = button('Copiar', `Copiar la invitación de ${member.name}`);
    copy.addEventListener('click', () => {
      const chosen = () => {
        text.focus();
        text.select();
        this.options.say('Seleccionada: cópiala con Ctrl+C (⌘C en Mac).');
      };
      if (!navigator.clipboard) return chosen();
      navigator.clipboard
        .writeText(text.value)
        .then(() =>
          this.options.say(`Copiada: pégasela a ${member.name} por WhatsApp, por correo…`),
        )
        .catch(chosen);
    });
    row.append(copy);
    if (typeof navigator.share === 'function') {
      const share = button('Compartir…', `Compartir la invitación de ${member.name}`);
      share.addEventListener('click', () => {
        // Si lo cierra sin compartir, no pasa nada.
        navigator.share({ text: text.value }).catch(() => {});
      });
      row.append(share);
    }
    box.append(text, row);
    return box;
  }

  /** Le da esos personajes a alguien, con todas sus líneas. Devuelve si se ha podido. */
  async give(member: Member, choice: CastChoice): Promise<boolean> {
    if (choice.roles.length === 0) return true;
    if (this.busy) {
      this.options.say('Espera a que acabe lo de antes.', true);
      return false;
    }
    const { desk } = this.options;
    const others = choice.roles.flatMap((role) => {
      const { who } = roleProgress(role, desk.byAudio());
      return who && who !== member.email ? [{ role, who }] : [];
    });
    if (others.length > 0) {
      const list = others.map((o) => `${o.role.name} (${this.nameOf(o.who)})`);
      const text = `Ya hay quien hace ${listText(list)}. ¿Pasárselo a ${member.name}? Lo que ya se haya enviado se queda.`;
      if (!confirm(text)) return false;
    }
    this.busy = true;
    const names = listText(choice.roles.map((r) => r.name));
    try {
      await this.options.allow(member);
      await this.options.keepNames(
        new Set(choice.roles.flatMap((r) => r.lines.map((l) => l.mapId))),
      );
      for (const role of choice.roles) {
        const plan = planCast(role, member.email, desk.byAudio(), {
          now: this.options.now(),
          notes: choice.notes,
          skip: (audio) => !choice.all && this.voiced.has(audio),
        });
        await desk.apply(plan, (done, total) =>
          this.options.say(`Dándole ${role.name} a ${member.name}: ${done} de ${total} líneas…`),
        );
      }
      const lines = this.rolesOf(member.email)
        .filter((r) => choice.roles.includes(r))
        .reduce((n, r) => n + roleProgress(r, desk.byAudio()).asked, 0);
      this.giving.delete(member.email);
      this.inviting.add(member.email);
      this.options.say(
        lines === 0
          ? `Todas las líneas de ${names} ya tienen voz: marca «Pedir también las que ya tienen voz» si quieres que las grabe ${member.name}.`
          : `${member.name} pone la voz de ${names}: ${linesText(lines)}. Mándale la invitación.`,
      );
      return true;
    } catch (error) {
      this.options.say(
        `No se ha podido dar ${names} a ${member.name}: ${message(error)}. Prueba a dárselo otra vez.`,
        true,
      );
      return false;
    } finally {
      this.busy = false;
      this.options.changed();
    }
  }

  private async release(member: Member, role: CastRole): Promise<void> {
    const text = `¿Quitarle ${role.name} a ${member.name}? Lo que ya haya enviado se queda; lo demás deja de salirle.`;
    if (this.busy || !confirm(text)) return;
    if (await this.drop(member.email, [role])) {
      this.options.say(`${member.name} ya no hace ${role.name}.`);
    }
    this.options.changed();
  }

  /** Al sacar a alguien del equipo, sus personajes quedan libres. */
  async releaseAll(email: string): Promise<boolean> {
    return this.drop(email, this.rolesOf(email));
  }

  private async drop(email: string, roles: readonly CastRole[]): Promise<boolean> {
    const { desk } = this.options;
    this.busy = true;
    try {
      for (const role of roles) await desk.apply(planRelease(role, email, desk.byAudio()));
      return true;
    } catch (error) {
      this.options.say(`No se ha podido quitar del todo: ${message(error)}.`, true);
      return false;
    } finally {
      this.busy = false;
    }
  }

  /** Lo que ha cambiado en la campaña desde que se repartió, con un botón para pedirlo. */
  updateBox(): HTMLElement | null {
    if (!this.roles) return null;
    const plan = planUpdate(this.roles, this.options.desk.byAudio(), {
      now: this.options.now(),
      voiced: (audio) => this.voiced.has(audio),
    });
    if (emptyPlan(plan)) return null;
    const box = el('div', 'cast-update');
    const n = plan.ask.length;
    box.append(
      el(
        'p',
        undefined,
        `Hay ${linesText(n)} ${n === 1 ? 'nueva o cambiada' : 'nuevas o cambiadas'} de personajes que ya hace alguien.`,
      ),
    );
    const ask = button(n === 1 ? 'Pedírsela' : 'Pedírselas');
    ask.addEventListener('click', () => {
      ask.disabled = true;
      void this.options
        .keepNames(new Set(plan.ask.map((r) => r.mapa)))
        .then(() => this.options.desk.apply(plan))
        .then(() => this.options.say(`${n === 1 ? 'Pedida' : 'Pedidas'}: ${linesText(n)}.`))
        .catch((error: unknown) =>
          this.options.say(`No se han podido pedir: ${message(error)}.`, true),
        )
        .finally(() => this.options.changed());
    });
    box.append(ask);
    return box;
  }

  private nameOf(email: string): string {
    return this.options.members().find((m) => m.email === email)?.name ?? email;
  }
}

/** Un desplegable que sigue como estaba al volver a pintarlo; `fill` lo llena la primera vez que se abre. */
function remember(
  details: HTMLDetailsElement,
  open: Set<string>,
  key: string,
  fill?: () => void,
): void {
  let filled = false;
  const show = () => {
    if (filled) return;
    filled = true;
    fill?.();
  };
  if (open.has(key)) {
    details.open = true;
    show();
  }
  details.addEventListener('toggle', () => {
    if (!details.open) {
      open.delete(key);
      return;
    }
    open.add(key);
    show();
  });
}

/** Un personaje elegido, con su ✕. */
function chip(text: string, removeLabel: string, remove: () => void): HTMLElement {
  const node = el('span', 'cast-chip');
  const x = button('✕', removeLabel);
  x.addEventListener('click', remove);
  node.append(el('span', undefined, text), x);
  return node;
}
