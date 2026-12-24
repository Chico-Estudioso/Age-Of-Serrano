import { voiceForStore } from '../editor/voice-file';
import { editButton, recordButton } from '../editor/voice-recorder';
import { listText } from '../team/cast';
import type { VoiceDesk } from '../team/voice-desk';
import {
  inOrder,
  isTodo,
  nextVoice,
  VOICE_STATES,
  type VoiceRequest,
  voiceProblem,
  wavSeconds,
} from '../team/voices';
import { button, el, linesText, message } from './team-dom';
import type { Tour } from './tour';
import { startVoiceTour, tourSeen } from './voice-tour';

/**
 * Lo que ve quien pone voces (docs/TEAM_DESIGN.md, fase 5): cuántas líneas le
 * quedan, la que toca (grabar, escuchar, enviar y sale la siguiente) y la lista
 * de todas por misiones. La primera vez, una guía con flechas (`voice-tour.ts`).
 */
export interface MemberVoicesOptions {
  desk: VoiceDesk;
  storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  say: (text: string, problem?: boolean) => void;
  now: () => number;
}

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
    this.current = nextVoice(this.voices, null)?.id ?? null;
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
      el('small', `team-state team-state-${voice.estado}`, VOICE_STATES[voice.estado]),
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
    }
    if (voice.estado !== 'aceptada') card.append(this.controls(voice));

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
      text: voice.texto,
      saveLabel: 'Enviar',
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
      const send = button('Enviar', `Enviar «${voice.texto}»`);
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
          el('small', `team-state team-state-${voice.estado}`, VOICE_STATES[voice.estado]),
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
      await this.options.desk.store.submit(
        voice.id,
        bytes,
        stored.type,
        length,
        this.options.now(),
      );
      this.takes.delete(voice.id);
      this.current = nextVoice(this.voices, voice)?.id ?? null;
      this.options.desk.patch(voice.id, { estado: 'enviada', segundos: length });
      const left = this.voices.filter(isTodo).length;
      this.options.say(
        left === 0
          ? '¡Enviada, y era la última! El autor las escuchará; si hay que repetir alguna, te saldrá aquí.'
          : `Enviada. Te ${left === 1 ? 'queda 1' : `quedan ${left}`}.`,
      );
    } catch (error) {
      this.options.say(`No se ha podido enviar: ${message(error)}. Prueba otra vez.`, true);
    } finally {
      this.sending = null;
      this.render();
    }
  }
}
