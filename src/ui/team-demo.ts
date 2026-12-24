import { type CastRole, listText } from '../team/cast';
import { chosenMissions, type DemoMission, missionsOf } from '../team/demo';
import { demoText, type Member } from '../team/team';
import { button, el } from './team-dom';

/**
 * Las demos en el panel del equipo (docs/TEAM_DESIGN.md, fase 8): el autor marca
 * qué misiones le deja preparadas a cada persona, y ella las juega desde su
 * enlace y le cuenta qué le han parecido.
 */

const missionsText = (n: number): string => (n === 1 ? '1 misión' : `${n} misiones`);

export interface OwnerDemoOptions {
  missions: () => readonly DemoMission[];
  /** Los personajes que hace alguien, para proponer sus misiones. */
  rolesOf: (email: string) => readonly CastRole[];
  save: (member: Member, demo: string[]) => Promise<boolean>;
  say: (text: string, problem?: boolean) => void;
}

/** Lo del autor: en la fila de cada persona, qué misiones le deja preparadas. */
export class OwnerDemo {
  /** Quién lo tiene abierto y lo que lleva marcado: sigue así al volver a pintar la lista. */
  private readonly open = new Map<string, Set<string>>();

  constructor(private readonly options: OwnerDemoOptions) {}

  memberBox(member: Member): HTMLElement {
    const missions = this.options.missions();
    const root = el('div', 'cast-member');
    const box = el('details', 'cast-invitation');
    root.append(box);
    box.append(
      el(
        'summary',
        undefined,
        member.demo.length === 0
          ? 'Dejarle misiones para jugar'
          : `Misiones para jugar (${chosenMissions(missions, member.demo).length})`,
      ),
    );
    let filled = false;
    const fill = () => {
      if (filled) return;
      filled = true;
      const chosen = this.open.get(member.email) ?? new Set(member.demo);
      this.open.set(member.email, chosen);
      box.append(this.picker(member, missions, chosen));
    };
    if (this.open.has(member.email)) {
      box.open = true;
      fill();
    }
    box.addEventListener('toggle', () => {
      if (box.open) fill();
      else this.open.delete(member.email);
    });
    return root;
  }

  private picker(
    member: Member,
    missions: readonly DemoMission[],
    chosen: Set<string>,
  ): HTMLElement {
    const root = el('div', 'demo-picker');
    const boxes = new Map<string, HTMLInputElement>();
    const list = el('div', 'demo-list');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', `Misiones para ${member.name}`);
    for (const m of missions) {
      const label = el('label');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = chosen.has(m.id);
      box.addEventListener('change', () => {
        if (box.checked) chosen.add(m.id);
        else chosen.delete(m.id);
      });
      boxes.set(m.id, box);
      label.append(box, el('span', undefined, `${m.number}. ${m.name}`));
      list.append(label);
    }
    const quick = el('div', 'team-row');
    for (const role of this.options.rolesOf(member.email)) {
      const own = missionsOf(missions, role);
      if (own.length === 0) continue;
      const mark = button(`Marcar las de ${role.name} (${own.length})`);
      mark.addEventListener('click', () => {
        for (const m of own) {
          chosen.add(m.id);
          boxes.get(m.id)!.checked = true;
        }
      });
      quick.append(mark);
    }
    const none = button('Desmarcar todas');
    none.addEventListener('click', () => {
      chosen.clear();
      for (const box of boxes.values()) box.checked = false;
    });
    quick.append(none);
    const save = button('Guardar', `Guardar las misiones de ${member.name}`);
    save.addEventListener('click', () => void this.save(member, missions, chosen, save));
    root.append(
      el(
        'p',
        'team-help',
        `Le salen en su enlace, en este orden, y las juega aunque no haya pasado las anteriores. Al terminar vuelve al equipo, y ahí te puede contar qué le ha parecido.`,
      ),
      quick,
      list,
      save,
    );
    return root;
  }

  private async save(
    member: Member,
    missions: readonly DemoMission[],
    chosen: ReadonlySet<string>,
    trigger: HTMLButtonElement,
  ): Promise<void> {
    const picked = chosenMissions(missions, [...chosen]);
    const ids = picked.map((m) => m.id);
    if (demoText(ids) === null) {
      this.options.say('Son demasiadas misiones: quita alguna.', true);
      return;
    }
    trigger.disabled = true;
    this.open.delete(member.email);
    if (!(await this.options.save(member, ids))) {
      this.open.set(member.email, new Set(ids));
      trigger.disabled = false;
      return;
    }
    this.options.say(
      ids.length === 0
        ? `${member.name} ya no tiene misiones para jugar.`
        : `${member.name} puede jugar ${missionsText(ids.length)} desde su enlace.`,
    );
  }
}

export interface MemberDemoOptions {
  /** Las que le ha dejado el autor, en orden. */
  missions: readonly DemoMission[];
  play: (index: number) => void;
  /** Contarle al autor qué le ha parecido (null si aquí no se puede). */
  opinion: ((mission: string) => void) | null;
}

/** Lo de quien colabora: sus misiones, para jugarlas. */
export function memberDemo(options: MemberDemoOptions): HTMLElement {
  const root = el('section', 'team-section');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Para jugar');
  const n = options.missions.length;
  root.append(
    el('h3', undefined, 'Para jugar'),
    el(
      'p',
      'team-help',
      `El autor te ha dejado ${missionsText(n)} ${n === 1 ? 'preparada' : 'preparadas'}. No hace falta haber jugado lo anterior.`,
    ),
    ...options.missions.map((m, k) => {
      const card = el('article', 'team-voice');
      card.setAttribute('aria-label', m.name);
      const row = el('div', 'team-row');
      const play = button('▶ Jugar', `Jugar «${m.name}»`);
      play.addEventListener('click', () => options.play(k));
      row.append(play);
      const { opinion } = options;
      if (opinion) {
        const tell = button('Dar mi opinión', `Dar tu opinión de «${m.name}»`);
        tell.addEventListener('click', () => opinion(m.name));
        row.append(tell);
      }
      card.append(el('b', undefined, m.name), el('p', 'team-help', m.description), row);
      return card;
    }),
  );
  return root;
}

/** Las misiones, para la invitación: por su nombre si son pocas. */
export function demoSummary(missions: readonly DemoMission[]): string {
  if (missions.length === 0) return '';
  if (missions.length > 4) return missionsText(missions.length);
  return listText(missions.map((m) => `«${m.name}»`));
}
