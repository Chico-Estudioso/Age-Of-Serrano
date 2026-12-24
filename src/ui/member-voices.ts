import { voiceForStore } from '../editor/voice-file';
import { editButton, recordButton } from '../editor/voice-recorder';
import { listText } from '../team/cast';
import { missingRules } from '../team/team';
import type { VoiceDesk } from '../team/voice-desk';
import {
  hasProposal,
  inOrder,
  isTodo,
  MAX_NOTE,
  MAX_TEXT,
  MEMBER_STATES,
  nextVoice,
  proposal,
  type VoiceRequest,
  voiceProblem,
  wavSeconds,
} from '../team/voices';
import { button, el, linesText, message } from './team-dom';
import type { Tour } from './tour';
import { startVoiceTour, tourSeen } from './voice-tour';

/**
 * Lo que ve quien pone voces (docs/TEAM_DESIGN.md, fase 5): cuántas líneas le
 * quedan, la que toca (grabar, escuchar, enviar y sale la siguiente, y proponer
 * otro texto) y la lista de todas por misiones. La primera vez, una guía con
 * flechas (`voice-tour.ts`).
 */
export interface MemberVoicesOptions {
  desk: VoiceDesk;
  storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** La línea a la que lleva el enlace que le han mandado, o null. */
  wanted: string | null;
  say: (text: string, problem?: boolean) => void;
  now: () => number;
}

/** Lo que propone y lo que le dice al autor de una línea, mientras lo escribe. */
type Proposal = Pick<VoiceRequest, 'propuesta' | 'nota'>;

/** Con las reglas de antes, la voz llega pero las propuestas no. */
const NO_PROPOSALS =
  'el autor aún tiene que activar las propuestas en Firebase (avísale). Lo que has escrito sigue aquí';

/** Lo que dura un audio (s): por la cabecera si es WAV, si no, descodificándolo. */
async function audioSeconds(bytes: Uint8Array): Promise<number> {
  const wav = wavSeconds(bytes);
  if (wav > 0) return wav;
  try {
    const copy = bytes.slice().buffer;
    return (await new OfflineAudioContext(1, 1, 22_050).decodeAudioData(copy)).duration;
  } catch {
    return 0;
  }
}

/** Con más personajes que estos, se dice cuántos son. */
const NAMED_ROLES = 4;

export class MemberVoices {
  readonly root: HTMLElement;
  /** Las suyas, en el orden de la campaña. */
  private voices: VoiceRequest[] = [];
  private loaded = false;
  /** La línea que se está haciendo. */
  private current: string | null = null;
  /** Tomas que aún no se han enviado (subidas de un archivo, o si falló el envío). */
  private readonly takes = new Map<string, Blob>();
  /** Lo que está proponiendo y aún no ha enviado. */
  private readonly drafts = new Map<string, Proposal>();
  /** Las líneas con «Proponer un cambio» abierto. */
  private readonly proposing = new Set<string>();
  private sending: string | null = null;
  /** Misiones desplegadas en la lista. */
  private readonly open = new Set<string>();
  private tour: Tour | null = null;

  constructor(private readonly options: MemberVoicesOptions) {
    this.root = el('section', 'team-section');
    this.root.setAttribute('aria-label', 'Tus voces');
    options.desk.onChange(() => {
      this.voices = inOrder(options.desk.requests);
      this.render();
    });
    this.render();
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      await this.options.desk.reload();
    } catch (error) {
      this.options.say(`No se pueden leer tus voces: ${message(error)}.`, true);
      return;
    }
    this.loaded = true;
    const wanted = this.voices.find((r) => r.id === this.options.wanted);
    this.current = (wanted ?? nextVoice(this.voices, null))?.id ?? null;
    this.render();
    if (this.current && !tourSeen(this.options.storage)) this.startTour();
  }

  private startTour(): void {
    this.tour?.stop();
    this.tour = startVoiceTour(this.options.storage);
  }

  private render(): void {
    const title = el('h3', undefined, 'Tus voces');
    if (!this.loaded) {
      this.root.replaceChildren(title, el('p', 'team-help', 'Buscando tus líneas…'));
      return;
    }
    if (this.voices.length === 0) {
      this.root.replaceChildren(
        title,
        el(
          'p',
          'team-help',
          'Aún no tienes ningún personaje. Cuando el autor te dé uno, sus líneas saldrán aquí.',
        ),
      );
      return;
    }
    const voice = this.voices.find((r) => r.id === this.current);
    this.root.replaceChildren(
      title,
      this.summary(),
      ...(voice ? [this.card(voice)] : []),
      this.list(),
    );
  }

  /** Cuántas le quedan, de quién y cuántas lleva. */
  private summary(): HTMLElement {
    const box = el('div', 'voices-summary');
    box.dataset.guia = 'voces-cuenta';
    const todo = this.voices.filter(isTodo).length;
    const redo = this.voices.filter((r) => r.estado === 'repetir').length;
    const done = this.voices.length - todo;
    const names = [...new Set(this.voices.map((r) => r.personaje))];
    const who =
      names.length <= NAMED_ROLES ? `la voz de ${listText(names)}` : `${names.length} personajes`;
    const count = el(
      'p',
      'voices-count',
      todo === 0 ? '¡Las tienes todas grabadas!' : `Tienes ${linesText(todo)} de voz sin grabar`,
    );
    const bar = el('progress', 'voices-progress');
    bar.max = this.voices.length;
    bar.value = done;
    bar.setAttribute('aria-label', 'Líneas enviadas');
    const detail = [
      `Pones ${who}.`,
      `Enviadas: ${done} de ${this.voices.length}.`,
      ...(redo > 0
        ? [
            `El autor te pide repetir ${redo === 1 ? 'una' : redo}: ${redo === 1 ? 'va' : 'van'} primero.`,
          ]
        : []),
    ].join(' ');
    box.append(count, bar, el('p', 'team-help', detail));
    if (todo > 0) {
      const help = button('Ver la guía');
      help.classList.add('voices-guide');
      help.addEventListener('click', () => this.startTour());
      box.append(help);
    }
    return box;
  }

  /** La línea que toca, para grabarla o subirla. */
  private card(voice: VoiceRequest): HTMLElement {
    const at = this.voices.indexOf(voice);
    const card = el('article', 'team-voice voices-current');
    card.setAttribute('aria-label', `${voice.personaje}: ${voice.texto}`);
    const head = el('div', 'team-character-head');
    head.append(
      el('b', undefined, voice.personaje),
      el('small', `team-state team-state-${voice.estado}`, MEMBER_STATES[voice.estado]),
    );
    const line = el('div', 'voices-line');
    line.dataset.guia = 'voces-linea';
    if (voice.antes) {
      const before = el('p', 'voices-before');
      before.append(el('small', undefined, 'Justo antes: '), voice.antes);
      line.append(before);
    }
    line.append(el('p', 'team-line', `«${voice.texto}»`));
    card.append(head, line);
    if (voice.notas) card.append(el('p', 'team-help', `Cómo decirla: ${voice.notas}`));
    if (voice.estado === 'repetir') {
      card.append(
        el(
          'p',
          'team-problem',
          `El autor te pide repetirla${voice.comentario ? `: ${voice.comentario}` : '.'}`,
        ),
      );
    } else if (voice.comentario) {
      card.append(el('p', 'team-help', `El autor te contesta: ${voice.comentario}`));
    }
    if (voice.cambiado && isTodo(voice)) {
      card.append(el('p', 'team-help', 'El autor ha dejado el texto así: dilo como está arriba.'));
    }
    if (voice.estado === 'enviada') {
      card.append(
        el(
          'p',
          'team-help',
          'La tiene el autor para revisarla. Si quieres mejorarla, puedes enviarla otra vez.',
        ),
      );
    }
    if (voice.estado !== 'aceptada') card.append(this.controls(voice), this.proposalBox(voice));

    const nav = el('div', 'team-row voices-nav');
    const go = (step: number, text: string, label: string) => {
      const b = button(text, label);
      const to = this.voices[at + step];
      b.disabled = !to || this.sending !== null;
      b.addEventListener('click', () => {
        if (to) this.choose(to);
      });
      return b;
    };
    nav.append(
      go(-1, '‹ Anterior', 'Línea anterior'),
      el('small', undefined, `Línea ${at + 1} de ${this.voices.length} · ${voice.mision}`),
      go(1, 'Siguiente ›', 'Línea siguiente'),
    );
    card.append(nav);
    return card;
  }

  private controls(voice: VoiceRequest): HTMLElement {
    const row = el('div', 'team-row');
    const busy = this.sending === voice.id;
    const studio = {
      download: false,
      who: voice.personaje,
      // Si propone otro texto, es el que tiene que leer.
      text: () => this.draftOf(voice).propuesta || voice.texto,
      saveLabel: 'Enviar al autor',
      simple: true,
      hints: [
        ...(voice.antes ? [`Justo antes: ${voice.antes}`] : []),
        ...(voice.notas ? [`Cómo decirla: ${voice.notas}`] : []),
        ...(voice.estado === 'repetir' && voice.comentario
          ? [`El autor te pide: ${voice.comentario}`]
          : []),
      ],
      storage: this.options.storage,
    };
    const record = recordButton(voice.id, (blob) => void this.send(voice, blob), studio);
    record.classList.add('voices-record');
    record.dataset.guia = 'voces-grabar';
    if (voice.estado === 'enviada') record.textContent = '● Grabar otra vez';
    const file = el('input');
    file.type = 'file';
    file.hidden = true;
    file.accept = 'audio/*,.m4a,.mp3,.wav,.webm,.ogg,.opus,.flac,.aac';
    file.setAttribute('aria-label', `Archivo de «${voice.texto}»`);
    file.addEventListener('change', () => {
      const chosen = file.files?.[0];
      if (!chosen) return;
      this.takes.set(voice.id, chosen);
      this.render();
    });
    const upload = button('Subir un audio', `Subir el audio de «${voice.texto}»`);
    upload.dataset.guia = 'voces-subir';
    upload.addEventListener('click', () => file.click());
    row.append(record, upload, file);
    const take = this.takes.get(voice.id);
    if (take && !busy) {
      const audio = el('audio');
      audio.controls = true;
      audio.src = URL.createObjectURL(take);
      audio.setAttribute('aria-label', 'Tu toma');
      const send = button('Enviar al autor', `Enviar «${voice.texto}» al autor`);
      send.addEventListener('click', () => void this.send(voice, take));
      const edit = editButton(
        voice.id,
        () => Promise.resolve(take),
        (blob) => void this.send(voice, blob),
        studio,
      );
      row.append(audio, edit, send);
    }
    if (busy) {
      for (const b of row.querySelectorAll('button')) b.disabled = true;
      row.append(el('span', 'team-help', 'Enviando…'));
    }
    return row;
  }

  /** Lo que está proponiendo de una línea o, si no ha tocado nada, lo que ya mandó. */
  private draftOf(voice: VoiceRequest): Proposal {
    return this.drafts.get(voice.id) ?? { propuesta: voice.propuesta, nota: voice.nota };
  }

  /** Proponer otro texto o decirle algo al autor de esa línea, con la voz o sin ella. */
  private proposalBox(voice: VoiceRequest): HTMLElement {
    const box = el('details', 'cast-give voices-proposal');
    box.dataset.guia = 'voces-proponer';
    box.open = this.proposing.has(voice.id);
    box.addEventListener('toggle', () => {
      if (box.open) this.proposing.add(voice.id);
      else this.proposing.delete(voice.id);
    });
    const draft = this.draftOf(voice);
    const area = (label: string, value: string, max: number, key: keyof Proposal) => {
      const wrap = el('label');
      const text = el('textarea');
      text.rows = 2;
      text.maxLength = max;
      text.value = value;
      text.addEventListener('input', () =>
        this.drafts.set(voice.id, { ...this.draftOf(voice), [key]: text.value }),
      );
      wrap.append(el('span', undefined, label), text);
      return wrap;
    };
    const send = button('Enviar solo la propuesta');
    send.disabled = this.sending !== null;
    send.addEventListener('click', () => void this.propose(voice));
    box.append(
      el(
        'summary',
        undefined,
        hasProposal(voice) ? 'Tu propuesta (el autor aún no ha contestado)' : 'Proponer un cambio',
      ),
      area('Cómo lo dirías tú:', draft.propuesta || voice.texto, MAX_TEXT, 'propuesta'),
      area('Algo que decirle al autor (opcional):', draft.nota, MAX_NOTE, 'nota'),
      el(
        'p',
        'team-help',
        'Si la grabas ya con tu texto, le llega todo junto al enviar la voz. El autor decide si se queda.',
      ),
      send,
    );
    return box;
  }

  /** Lo que ha cambiado de su propuesta desde lo último que mandó (vacío si nada). */
  private changedProposal(voice: VoiceRequest): Partial<Proposal> {
    const next = proposal(voice, this.draftOf(voice));
    return {
      ...(next.propuesta === voice.propuesta ? {} : { propuesta: next.propuesta }),
      ...(next.nota === voice.nota ? {} : { nota: next.nota }),
    };
  }

  private async propose(voice: VoiceRequest): Promise<void> {
    if (this.sending) return;
    const changed = this.changedProposal(voice);
    if (Object.keys(changed).length === 0) {
      this.options.say('Cambia el texto o escribe una nota, y envíala.', true);
      return;
    }
    this.sending = voice.id;
    this.render();
    const fields = { ...changed, actualizada: this.options.now() };
    try {
      await this.options.desk.store.change(voice.id, fields);
      this.drafts.delete(voice.id);
      this.sending = null;
      this.options.desk.patch(voice.id, fields);
      const open = this.voices.find((r) => r.id === voice.id);
      this.options.say(
        open && hasProposal(open)
          ? 'Propuesta enviada al autor. Cuando te conteste, lo verás en esta línea.'
          : 'Propuesta retirada.',
      );
    } catch (error) {
      const why = missingRules(error) ? NO_PROPOSALS : `${message(error)}. Prueba otra vez`;
      this.options.say(`No se ha podido enviar: ${why}.`, true);
    } finally {
      this.sending = null;
      this.render();
    }
  }

  /** Todas, por misiones, con cómo va cada una; tocar una la pone arriba. */
  private list(): HTMLElement {
    const box = el('div', 'team-subsection');
    const title = el('h4', undefined, 'Todas tus líneas');
    title.dataset.guia = 'voces-lista';
    box.append(title);
    const byMission = new Map<string, VoiceRequest[]>();
    for (const r of this.voices) byMission.set(r.mision, [...(byMission.get(r.mision) ?? []), r]);
    for (const [mission, own] of byMission) {
      const details = el('details', 'voices-mission');
      details.open = this.open.has(mission);
      details.addEventListener('toggle', () => {
        if (details.open) this.open.add(mission);
        else this.open.delete(mission);
      });
      const left = own.filter(isTodo).length;
      const summary = el('summary');
      summary.append(
        el('span', undefined, mission),
        el('small', undefined, left === 0 ? 'hecha' : `${left} de ${own.length} sin grabar`),
      );
      const ul = el('ul', 'team-lines');
      for (const voice of own) {
        const li = el('li');
        const pick = button(`«${voice.texto}»`);
        pick.classList.add('voices-pick');
        if (voice.id === this.current) pick.setAttribute('aria-current', 'true');
        pick.disabled = this.sending !== null;
        pick.addEventListener('click', () => {
          this.choose(voice);
          this.root.querySelector('article')?.scrollIntoView({ block: 'center' });
        });
        li.append(
          pick,
          el('small', `team-state team-state-${voice.estado}`, MEMBER_STATES[voice.estado]),
        );
        ul.append(li);
      }
      details.append(summary, ul);
      box.append(details);
    }
    return box;
  }

  private choose(voice: VoiceRequest): void {
    this.current = voice.id;
    this.render();
  }

  /** La envía y pone la siguiente. Si falla, la toma se queda para volver a intentarlo. */
  private async send(voice: VoiceRequest, take: Blob): Promise<void> {
    if (this.sending) return;
    this.sending = voice.id;
    this.takes.set(voice.id, take);
    this.render();
    try {
      const stored = await voiceForStore(take);
      const bytes = new Uint8Array(await stored.arrayBuffer());
      const length = await audioSeconds(bytes);
      const problem = voiceProblem(bytes, length);
      if (problem) {
        this.options.say(problem, true);
        return;
      }
      const { store } = this.options.desk;
      let extra = this.changedProposal(voice);
      const submit = () =>
        store.submit(voice.id, bytes, stored.type, length, this.options.now(), extra);
      let refused = false;
      try {
        await submit();
      } catch (error) {
        if (!missingRules(error) || Object.keys(extra).length === 0) throw error;
        // Con las reglas de antes no se puede proponer: que al menos llegue la voz.
        refused = true;
        extra = {};
        await submit();
      }
      this.takes.delete(voice.id);
      if (!refused) this.drafts.delete(voice.id);
      this.current = refused ? voice.id : (nextVoice(this.voices, voice)?.id ?? null);
      this.options.desk.patch(voice.id, { estado: 'enviada', segundos: length, ...extra });
      const left = this.voices.filter(isTodo).length;
      if (refused) {
        this.options.say(`La voz sí le ha llegado, pero tu texto no: ${NO_PROPOSALS}.`, true);
        return;
      }
      this.options.say(
        left === 0
          ? '¡Enviada al autor, y era la última! Las revisará; si hay que repetir alguna, te saldrá aquí.'
          : `Enviada al autor para que la revise. Te ${left === 1 ? 'queda 1' : `quedan ${left}`}.`,
      );
    } catch (error) {
      this.options.say(`No se ha podido enviar: ${message(error)}. Prueba otra vez.`, true);
    } finally {
      this.sending = null;
      this.render();
    }
  }
}
