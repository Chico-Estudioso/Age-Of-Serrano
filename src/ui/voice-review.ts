import { redoText } from '../team/cast';
import type { Member } from '../team/team';
import type { Approvals } from '../team/voice-approval';
import type { VoiceDesk } from '../team/voice-desk';
import {
  answer,
  approval,
  MAX_TEXT,
  redo,
  sortRequests,
  toReview,
  type VoiceReply,
  type VoiceRequest,
} from '../team/voices';
import { messageBox } from './message-box';
import { button, el, linesText, message } from './team-dom';

/**
 * Lo que llega del equipo, para que el autor lo revise (docs/TEAM_DESIGN.md,
 * fase 6): escuchar cada voz, ver el texto o la nota que trae, retocar el texto
 * y aprobarla o pedir que la repita. Debajo, el mensaje para avisar a quien
 * tiene algo que repetir y, arriba, el paso a publicar lo aprobado.
 */
export interface VoiceReviewOptions {
  desk: VoiceDesk;
  approvals: Approvals;
  members: () => readonly Member[];
  /** La dirección del equipo, para los mensajes. */
  url: string;
  /** Abre el panel de administrador en Campañas, donde se publica. */
  openPublish: () => void;
  say: (text: string, problem?: boolean) => void;
  now: () => number;
}

function seconds(value: number): string {
  return `${value.toLocaleString('es-ES', { maximumFractionDigits: 1 })} s`;
}

export class VoiceReview {
  readonly root: HTMLElement;
  /** El texto retocado de cada una, mientras no se decide. */
  private readonly texts = new Map<string, string>();
  /** Lo que se le está contestando, si se ha abierto. */
  private readonly replies = new Map<string, string>();
  /** Las que ya se han descargado para escucharlas. */
  private readonly heard = new Map<string, string>();
  /** A quién se le acaba de pedir algo: su mensaje sale abierto. */
  private readonly notify = new Set<string>();
  /** Una decisión a medias: los botones esperan. */
  private busy = false;
  /** Hay aprobadas de misiones que la copia del autor aún no tiene. */
  private behind = false;

  constructor(private readonly options: VoiceReviewOptions) {
    this.root = el('section', 'team-section');
    this.root.setAttribute('role', 'group');
    this.root.setAttribute('aria-label', 'Para revisar');
    options.desk.onChange(() => this.render());
    this.render();
  }

  private nameOf(email: string): string {
    return this.options.members().find((m) => m.email === email)?.name ?? email;
  }

  render(): void {
    const all = sortRequests(this.options.desk.requests);
    const waiting = all.filter(toReview);
    const publish = this.publishBox();
    this.root.replaceChildren(
      el('h3', undefined, `Para revisar (${waiting.length})`),
      ...(publish ? [publish] : []),
      ...(waiting.length === 0 ? [el('p', 'team-help', 'No ha llegado nada nuevo.')] : []),
      ...waiting.map((voice) => this.card(voice)),
      ...this.noticeBoxes(all.filter((r) => r.estado === 'repetir')),
    );
  }

  private card(voice: VoiceRequest): HTMLElement {
    const recorded = voice.estado === 'enviada';
    const card = el('article', 'team-voice review-card');
    card.setAttribute('aria-label', `${voice.personaje}: ${voice.texto}`);
    const from = [
      voice.mision,
      `de ${this.nameOf(voice.para)}`,
      recorded ? seconds(voice.segundos) : 'sin grabar todavía',
    ];
    card.append(
      el('b', undefined, voice.personaje),
      el('p', 'team-line', `«${voice.texto}»`),
      el('small', undefined, from.join(' · ')),
    );
    const said = (label: string, text: string) => {
      const p = el('p', 'review-said');
      p.append(el('b', undefined, label), ` ${text}`);
      card.append(p);
    };
    if (voice.propuesta) said('Propone decir:', `«${voice.propuesta}»`);
    if (voice.nota) said('Te dice:', voice.nota);
    if (recorded) card.append(this.listen(voice));
    // Con solo una nota no hay nada que aprobar: se contesta.
    const decides = recorded || voice.propuesta !== '';
    if (decides) card.append(this.textBox(voice));

    const row = el('div', 'team-row');
    if (decides) {
      const yes = button(
        recorded ? 'Aprobar' : 'Aprobar el texto',
        `Aprobar ${recorded ? 'la voz' : 'el texto'} de ${voice.personaje}`,
      );
      yes.classList.add('review-yes');
      yes.disabled = this.busy;
      yes.addEventListener('click', () => void this.approve(voice));
      row.append(yes);
    }
    const no = button(
      recorded ? 'Pedir que la repita…' : decides ? 'No cambiarlo…' : 'Contestar…',
      recorded
        ? `Pedir que repita la voz de ${voice.personaje}`
        : `${decides ? 'No cambiar el texto' : 'Contestar a la nota'} de ${voice.personaje}`,
    );
    no.disabled = this.busy || this.replies.has(voice.id);
    no.addEventListener('click', () => {
      this.replies.set(voice.id, '');
      this.render();
      this.root.querySelector<HTMLElement>('.review-reply textarea')?.focus();
    });
    row.append(no);
    card.append(row);
    if (this.replies.has(voice.id)) card.append(this.replyBox(voice));
    return card;
  }

  /** «▶ Escuchar», o el reproductor si ya se ha descargado. */
  private listen(voice: VoiceRequest): HTMLElement {
    const row = el('div', 'team-row');
    const player = (src: string) => {
      const audio = el('audio');
      audio.controls = true;
      audio.preload = 'auto';
      audio.src = src;
      audio.setAttribute('aria-label', 'Voz enviada');
      return audio;
    };
    const key = `${voice.id} ${voice.actualizada}`;
    const known = this.heard.get(key);
    if (known) {
      row.append(player(known));
      return row;
    }
    const listen = button('▶ Escuchar', `Escuchar a ${voice.personaje}`);
    listen.addEventListener('click', () => {
      listen.disabled = true;
      void this.options.desk.store
        .audio(voice)
        .then((bytes) => {
          const type = voice.tipo || 'audio/wav';
          const src = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
          this.heard.set(key, src);
          const audio = player(src);
          listen.replaceWith(audio);
          // Si el navegador no deja que suene solo, está el reproductor.
          audio.play().catch(() => {});
        })
        .catch((error: unknown) => {
          listen.disabled = false;
          this.options.say(`No se puede oír: ${message(error)}.`, true);
        });
    });
    row.append(listen);
    return row;
  }

  /** El texto con el que se queda: el suyo, el que proponen o el que escriba el autor. */
  private textOf(voice: VoiceRequest): string {
    return this.texts.get(voice.id) ?? (voice.propuesta || voice.texto);
  }

  private textBox(voice: VoiceRequest): HTMLElement {
    const box = el('details', 'review-text');
    box.open = voice.propuesta !== '' || this.texts.has(voice.id);
    const label = el('label');
    const area = el('textarea');
    area.rows = 2;
    area.maxLength = MAX_TEXT;
    area.value = this.textOf(voice);
    area.addEventListener('input', () => this.texts.set(voice.id, area.value));
    label.append(el('span', 'team-help', 'Así quedará escrita en el juego:'), area);
    box.append(el('summary', undefined, 'Cambiar el texto'), label);
    if (voice.propuesta) {
      const back = button('Dejar el texto de antes');
      back.addEventListener('click', () => {
        area.value = voice.texto;
        this.texts.set(voice.id, voice.texto);
      });
      box.append(back);
    }
    return box;
  }

  private replyBox(voice: VoiceRequest): HTMLElement {
    const recorded = voice.estado === 'enviada';
    const box = el('div', 'review-reply');
    const label = el('label');
    const area = el('textarea');
    area.rows = 2;
    area.maxLength = 300;
    area.value = this.replies.get(voice.id) ?? '';
    area.addEventListener('input', () => this.replies.set(voice.id, area.value));
    label.append(
      el(
        'span',
        'team-help',
        recorded ? '¿Qué hay que cambiar? Le saldrá al lado de la línea.' : 'Qué le contestas:',
      ),
      area,
    );
    const row = el('div', 'team-row');
    const send = button(recorded ? 'Pedir que la repita' : 'Contestar');
    send.disabled = this.busy;
    send.addEventListener('click', () => void this.reply(voice, area.value));
    const cancel = button('Cancelar');
    cancel.addEventListener('click', () => {
      this.replies.delete(voice.id);
      this.render();
    });
    row.append(send, cancel);
    box.append(label, row);
    return box;
  }

  private async approve(voice: VoiceRequest): Promise<void> {
    const texto = this.textOf(voice).trim();
    if (!texto) {
      this.options.say('El texto de una línea no puede quedar vacío.', true);
      return;
    }
    const now = this.options.now();
    const recorded = voice.estado === 'enviada';
    await this.decide(
      voice,
      recorded
        ? approval(voice, texto, now)
        : answer(voice, { texto, comentario: '' } satisfies VoiceReply, now),
      (note) => {
        if (recorded) return `Aprobada: ${voice.personaje}, «${texto}»${note}.`;
        return texto === voice.texto
          ? `Se queda como estaba: ${voice.personaje}, «${texto}».`
          : `Texto cambiado: ${voice.personaje}, «${texto}»${note}.`;
      },
    );
  }

  private async reply(voice: VoiceRequest, comentario: string): Promise<void> {
    const now = this.options.now();
    if (voice.estado !== 'enviada') {
      await this.decide(voice, answer(voice, { texto: voice.texto, comentario }, now), () =>
        comentario.trim()
          ? `Contestado a ${this.nameOf(voice.para)}: lo verá al lado de la línea.`
          : `Se queda como estaba: ${voice.personaje}, «${voice.texto}».`,
      );
      return;
    }
    // Con el texto que se ve en la caja: así repite ya con el bueno.
    const texto = this.textOf(voice);
    this.notify.add(voice.para);
    await this.decide(
      voice,
      redo(voice, { texto, comentario }, now),
      () =>
        `Pedido que la repita: ${voice.personaje}, «${texto}». Abajo tienes el mensaje para avisar a ${this.nameOf(voice.para)}.`,
    );
  }

  /** Lleva lo decidido a la misión (si está en este navegador) y a la nube. */
  private async decide(
    voice: VoiceRequest,
    fields: Partial<VoiceRequest>,
    done: (note: string) => string,
  ): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.render();
    const { desk, approvals, say } = this.options;
    try {
      let note = '';
      if (fields.aprobada) {
        const result = await approvals.bring({ ...voice, ...fields }, () =>
          desk.store.audio(voice),
        );
        if (result === 'sin-linea') {
          note = ` (la línea ya no está en la misión: ponle a mano el audio ${voice.ruta})`;
        }
      }
      await desk.store.change(voice.id, fields);
      this.texts.delete(voice.id);
      this.replies.delete(voice.id);
      this.busy = false;
      desk.patch(voice.id, fields);
      say(done(note));
    } catch (error) {
      say(`No se ha podido guardar: ${message(error)}. Prueba otra vez.`, true);
    } finally {
      this.busy = false;
      this.render();
    }
  }

  /** A quien tiene algo que repetir, el mensaje para avisarle. */
  private noticeBoxes(redos: readonly VoiceRequest[]): HTMLElement[] {
    const byPerson = new Map<string, VoiceRequest[]>();
    for (const r of redos) byPerson.set(r.para, [...(byPerson.get(r.para) ?? []), r]);
    return [...byPerson].map(([email, voices]) => {
      const name = this.nameOf(email);
      const box = el('details', 'cast-invitation review-notice');
      box.open = this.notify.has(email);
      box.addEventListener('toggle', () => {
        if (box.open) this.notify.add(email);
        else this.notify.delete(email);
      });
      box.append(
        el('summary', undefined, `Avisar a ${name}: ${linesText(voices.length)} por repetir`),
        messageBox({
          text: redoText({ name, voices, url: this.options.url }),
          label: `Mensaje para ${name}`,
          what: `el mensaje para ${name}`,
          name,
          say: this.options.say,
        }),
      );
      return box;
    });
  }

  /** Lo aprobado que aún no ha llegado al juego, con el paso a publicarlo. */
  private publishBox(): HTMLElement | null {
    const { approvals, desk } = this.options;
    const ready = approvals.unpublished(desk.requests);
    if (ready.length === 0) return null;
    const one = ready.length === 1;
    const box = el('div', 'cast-update');
    box.append(
      el(
        'p',
        undefined,
        `${linesText(ready.length)} ${one ? 'aprobada que aún no está' : 'aprobadas que aún no están'} en el juego de todos.`,
      ),
    );
    const go = button(one ? 'Llevarla al juego' : 'Llevarlas al juego');
    go.disabled = this.busy;
    go.addEventListener('click', () => void this.publish(ready));
    box.append(go);
    if (this.behind) {
      const campaigns = button('Ir a Campañas');
      campaigns.addEventListener('click', () => this.options.openPublish());
      box.append(campaigns);
    }
    return box;
  }

  /** Trae a este navegador lo que falte y abre el panel donde se publica. */
  private async publish(ready: readonly VoiceRequest[]): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.render();
    const { approvals, desk, say } = this.options;
    try {
      const { missing } = await approvals.bringAll(
        ready.filter((r) => approvals.waiting(r)),
        (voice) => desk.store.audio(voice),
        (n, total) => say(`Preparando lo aprobado: ${n} de ${total}…`),
      );
      if (missing.length === 0) {
        say('Listo: ahora, «Publicar en el juego».');
        this.options.openPublish();
        return;
      }
      this.behind = true;
      const names = [...new Set(missing.map((r) => `«${r.mision}»`))];
      say(
        `Tu copia de la campaña aún no tiene ${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''}: en Campañas, pulsa «Poner al día mi copia» y vuelve aquí.`,
        true,
      );
    } catch (error) {
      say(`No se ha podido preparar: ${message(error)}. Prueba otra vez.`, true);
    } finally {
      this.busy = false;
      this.render();
    }
  }
}
