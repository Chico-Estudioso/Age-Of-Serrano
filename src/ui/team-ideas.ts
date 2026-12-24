import {
  type Idea,
  IDEA_STATES,
  type IdeaAnswer,
  type IdeaStore,
  MAX_IDEA,
  MAX_REPLY,
  newIdea,
} from '../team/ideas';
import { type Member, missingRules } from '../team/team';
import { button, el, message } from './team-dom';

/**
 * Las ideas del equipo en el panel (docs/TEAM_DESIGN.md, fase 7): quien colabora
 * las escribe y ve qué le contesta el autor; el autor las lee, las contesta y
 * marca las que ya están en el juego.
 */

function dateText(ms: number): string {
  return new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
}

function area(rows: number, max: number, value = ''): HTMLTextAreaElement {
  const box = el('textarea');
  box.rows = rows;
  box.maxLength = max;
  box.value = value;
  return box;
}

export interface MemberIdeasOptions {
  store: IdeaStore;
  email: string;
  say: (text: string, problem?: boolean) => void;
  now: () => number;
}

/** Lo que ve quien colabora: escribir una idea y las que ya ha mandado. */
export class MemberIdeas {
  readonly root = el('section', 'team-section');
  private readonly list = el('ul', 'team-lines');
  private readonly text = area(3, MAX_IDEA);
  private readonly about = el('p', 'idea-about');
  /** De qué va la que está escribiendo (una misión), si viene de ahí. */
  private subject = '';
  private ideas: Idea[] = [];

  constructor(private readonly options: MemberIdeasOptions) {
    this.root.setAttribute('role', 'group');
    this.root.setAttribute('aria-label', 'Ideas y sugerencias');
    this.root.append(
      el('h3', undefined, 'Ideas y sugerencias'),
      el(
        'p',
        'team-help',
        '¿Se te ocurre algo para el juego, o hay algo que no te cuadra? Escríbeselo al autor: lo que sea y las veces que quieras.',
      ),
      this.form(),
      this.list,
    );
    this.list.setAttribute('aria-label', 'Lo que has mandado');
    void this.load();
  }

  private form(): HTMLElement {
    const form = el('form', 'review-reply');
    form.setAttribute('aria-label', 'Mandar una idea');
    const { text } = this;
    text.setAttribute('aria-label', 'Tu idea');
    this.about.hidden = true;
    const send = button('Enviar al autor', 'Enviar la idea al autor');
    send.type = 'submit';
    const row = el('div', 'team-row');
    row.append(send);
    form.append(this.about, text, row);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void (async () => {
        const { email, now, say, store } = this.options;
        const idea = newIdea(
          { de: email, texto: text.value, sobre: this.subject },
          now(),
          Math.random(),
        );
        if (typeof idea === 'string') {
          say(idea, true);
          text.focus();
          return;
        }
        send.disabled = true;
        try {
          await store.send(idea);
          text.value = '';
          this.setSubject('');
          this.ideas = [idea, ...this.ideas];
          this.renderList();
          say('Idea enviada. Cuando el autor la lea o te conteste, lo verás aquí.');
        } catch (error) {
          // Lo escrito se queda en la caja.
          say(
            missingRules(error)
              ? 'Las ideas aún no están listas en la nube: avisa al autor de que le falta publicar las reglas nuevas del equipo en Firebase.'
              : `No se ha podido enviar: ${message(error)}. Prueba otra vez.`,
            true,
          );
        } finally {
          send.disabled = false;
        }
      })();
    });
    return form;
  }

  /** Escribir sobre una misión en concreto: lo pone encima y lleva a la caja. */
  writeAbout(subject: string): void {
    this.setSubject(subject);
    this.text.scrollIntoView({ block: 'center' });
    this.text.focus();
  }

  private setSubject(subject: string): void {
    this.subject = subject;
    this.about.hidden = subject === '';
    if (!subject) return;
    const drop = button('✕', `Que no sea sobre «${subject}»`);
    drop.addEventListener('click', () => this.setSubject(''));
    this.about.replaceChildren(el('span', undefined, `Sobre «${subject}»`), drop);
  }

  private async load(): Promise<void> {
    try {
      this.ideas = await this.options.store.mine(this.options.email);
      this.renderList();
    } catch {
      // Sin conexión o con las reglas de antes: se puede escribir, y al enviar lo dice.
    }
  }

  private renderList(): void {
    this.list.replaceChildren(
      ...this.ideas.map((idea) => {
        const li = el('li', 'team-voice idea');
        const head = el('div', 'idea-head');
        head.append(
          el('small', undefined, [idea.sobre, dateText(idea.fecha)].filter(Boolean).join(' · ')),
          el('small', 'team-state', IDEA_STATES[idea.estado]),
        );
        li.append(head, el('p', 'idea-text', idea.texto));
        if (idea.respuesta) {
          const reply = el('p', 'review-said');
          reply.append(el('b', undefined, 'El autor te contesta:'), ` ${idea.respuesta}`);
          li.append(reply);
        }
        if (idea.estado === 'nueva') {
          const remove = button('Borrar', `Borrar la idea «${idea.texto.slice(0, 40)}»`);
          remove.addEventListener('click', () => void this.remove(idea));
          li.append(remove);
        }
        return li;
      }),
    );
  }

  private async remove(idea: Idea): Promise<void> {
    if (!confirm('¿Borrar esta idea? El autor ya no la verá.')) return;
    try {
      await this.options.store.remove(idea.id);
      this.ideas = this.ideas.filter((i) => i.id !== idea.id);
      this.renderList();
      this.options.say('Idea borrada.');
    } catch (error) {
      this.options.say(
        missingRules(error)
          ? 'El autor ya la ha leído: no se puede borrar.'
          : `No se ha podido borrar: ${message(error)}.`,
        true,
      );
    }
  }
}

export interface OwnerIdeasOptions {
  store: IdeaStore;
  members: () => readonly Member[];
  say: (text: string, problem?: boolean) => void;
}

/** Lo que ve el autor: las que no ha leído, y las demás plegadas. */
export class OwnerIdeas {
  readonly root = el('section', 'team-section');
  private ideas: Idea[] = [];
  /** Las respuestas a medio escribir, por idea. */
  private readonly replies = new Map<string, string>();
  private open = false;
  private busy = false;

  constructor(private readonly options: OwnerIdeasOptions) {
    this.root.setAttribute('role', 'group');
    this.root.setAttribute('aria-label', 'Ideas del equipo');
    this.root.hidden = true;
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.ideas = await this.options.store.all();
      this.render();
    } catch (error) {
      // Con las reglas de antes no hay ideas: el panel ya dice cómo ponerlas.
      if (missingRules(error)) return;
      this.options.say(`No se pueden leer las ideas: ${message(error)}.`, true);
    }
  }

  render(): void {
    const fresh = this.ideas.filter((i) => i.estado === 'nueva');
    const seen = this.ideas.filter((i) => i.estado !== 'nueva');
    this.root.hidden = false;
    this.root.replaceChildren(
      el('h3', undefined, `Ideas del equipo (${fresh.length})`),
      ...(fresh.length === 0
        ? [
            el(
              'p',
              'team-help',
              seen.length === 0
                ? 'Aún no ha llegado ninguna. Cada persona del equipo puede escribirte las suyas desde su enlace.'
                : 'No hay ninguna sin leer.',
            ),
          ]
        : []),
      ...fresh.map((idea) => this.card(idea)),
    );
    if (seen.length === 0) return;
    const box = el('details', 'cast-invitation review-notice');
    box.open = this.open;
    box.addEventListener('toggle', () => (this.open = box.open));
    box.append(
      el('summary', undefined, `Ya leídas (${seen.length})`),
      ...seen.map((idea) => this.card(idea)),
    );
    this.root.append(box);
  }

  private card(idea: Idea): HTMLElement {
    const name = this.options.members().find((m) => m.email === idea.de)?.name ?? idea.de;
    const card = el('article', 'team-voice review-card');
    card.setAttribute('aria-label', `Idea de ${name}`);
    const head = el('div', 'idea-head');
    head.append(el('b', undefined, name));
    if (idea.estado === 'hecha') head.append(el('small', 'team-state', IDEA_STATES.hecha));
    card.append(
      head,
      el('p', 'idea-text', idea.texto),
      el('small', undefined, [idea.sobre, dateText(idea.fecha)].filter(Boolean).join(' · ')),
    );
    if (idea.respuesta) {
      const reply = el('p', 'review-said');
      reply.append(el('b', undefined, 'Le has contestado:'), ` ${idea.respuesta}`);
      card.append(reply);
    }
    if (this.replies.has(idea.id)) {
      card.append(this.replyBox(idea, name));
      return card;
    }
    const row = el('div', 'team-row');
    const action = (text: string, label: string, run: () => void) => {
      const b = button(text, label);
      b.disabled = this.busy;
      b.addEventListener('click', run);
      row.append(b);
    };
    action(
      idea.respuesta ? 'Cambiar la respuesta…' : 'Contestar…',
      `Contestar a la idea de ${name}`,
      () => {
        this.replies.set(idea.id, idea.respuesta);
        this.render();
        this.root.querySelector<HTMLElement>('.review-reply textarea')?.focus();
      },
    );
    const { respuesta } = idea;
    if (idea.estado === 'nueva') {
      action('Leída', `Marcar como leída la idea de ${name}`, () => {
        void this.answer(idea, { estado: 'vista', respuesta }, `Leída la idea de ${name}.`);
      });
    }
    if (idea.estado !== 'hecha') {
      action('Hecha', `Marcar como hecha la idea de ${name}`, () => {
        void this.answer(
          idea,
          { estado: 'hecha', respuesta },
          `Hecha: ${name} lo verá en su enlace.`,
        );
      });
    } else {
      action('Borrar', `Borrar la idea de ${name}`, () => void this.remove(idea, name));
    }
    card.append(row);
    return card;
  }

  private replyBox(idea: Idea, name: string): HTMLElement {
    const box = el('div', 'review-reply');
    const label = el('label');
    const text = area(2, MAX_REPLY, this.replies.get(idea.id));
    text.addEventListener('input', () => this.replies.set(idea.id, text.value));
    label.append(el('span', 'team-help', `Qué le contestas a ${name}:`), text);
    const row = el('div', 'team-row');
    const send = button('Contestar');
    send.disabled = this.busy;
    send.addEventListener('click', () => {
      const respuesta = text.value.trim();
      if (!respuesta) {
        this.options.say('Escribe primero la respuesta.', true);
        return;
      }
      const estado = idea.estado === 'hecha' ? 'hecha' : 'vista';
      void this.answer(idea, { estado, respuesta }, `Contestado a ${name}: lo verá en su enlace.`);
    });
    const cancel = button('Cancelar');
    cancel.addEventListener('click', () => {
      this.replies.delete(idea.id);
      this.render();
    });
    row.append(send, cancel);
    box.append(label, row);
    return box;
  }

  private async answer(idea: Idea, answer: IdeaAnswer, done: string): Promise<void> {
    await this.change(async () => {
      await this.options.store.answer(idea.id, answer);
      this.replies.delete(idea.id);
      this.ideas = this.ideas.map((i) => (i.id === idea.id ? { ...i, ...answer } : i));
    }, done);
  }

  private async remove(idea: Idea, name: string): Promise<void> {
    if (!confirm(`¿Borrar la idea de ${name}? A esa persona también se le quita.`)) return;
    await this.change(async () => {
      await this.options.store.remove(idea.id);
      this.ideas = this.ideas.filter((i) => i.id !== idea.id);
    }, 'Idea borrada.');
  }

  private async change(run: () => Promise<void>, done: string): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.render();
    try {
      await run();
      this.options.say(done);
    } catch (error) {
      this.options.say(`No se ha podido guardar: ${message(error)}. Prueba otra vez.`, true);
    } finally {
      this.busy = false;
      this.render();
    }
  }
}
