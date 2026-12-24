import { parseMap } from '../data/map-format';
import type { CampaignDraft } from '../editor/campaign-doc';
import type { MapStore } from '../editor/map-store';
import type { MediaStore } from '../game/media-store';
import type { Member } from '../team/team';
import type { VoiceDesk } from '../team/voice-desk';
import {
  isTodo,
  missionLines,
  newVoiceRequest,
  setLineAudio,
  sortRequests,
  VOICE_STATES,
  type VoiceRequest,
  withVoiceNames,
} from '../team/voices';
import { button, el, linesText, message } from './team-dom';

/**
 * Las voces en el panel del equipo, lo del autor (docs/TEAM_DESIGN.md, fase 2):
 * pide las de una misión y revisa las que llegan. Dar un personaje entero a
 * alguien está en `team-cast.ts`, y lo que ve quien graba, en `member-voices.ts`.
 */

/** Un reproductor para unos bytes de audio. */
function player(bytes: Uint8Array, type: string, label: string): HTMLAudioElement {
  const audio = el('audio');
  audio.controls = true;
  audio.preload = 'auto';
  audio.setAttribute('aria-label', label);
  audio.src = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  return audio;
}

function seconds(value: number): string {
  return `${value.toLocaleString('es-ES', { maximumFractionDigits: 1 })} s`;
}

export interface OwnerVoicesOptions {
  desk: VoiceDesk;
  /** El equipo, para elegir quién pone cada voz. */
  members: () => readonly Member[];
  /** Las misiones del editor del autor. */
  maps: () => Promise<MapStore | null>;
  /** Donde se guardan las voces aceptadas (el navegador del autor). */
  media: () => Promise<MediaStore | null>;
  /** Las campañas del editor, para saber de cuál es cada misión. */
  drafts: () => readonly CampaignDraft[];
  say: (text: string, problem?: boolean) => void;
  now: () => number;
}

/** Lo que ve el autor: pedir voces por personaje, revisar las que llegan y el resumen. */
export class OwnerVoices {
  readonly root: HTMLElement;
  private mapId = '';
  private turn = 0;
  /** «Quitar voces de la nube» está abierto (para que siga así al quitar una). */
  private removing = false;

  constructor(private readonly options: OwnerVoicesOptions) {
    this.root = el('section', 'team-section');
    this.root.setAttribute('aria-label', 'Voces');
    options.desk.onChange(() => void this.render());
    void this.render();
  }

  private get requests(): VoiceRequest[] {
    return sortRequests(this.options.desk.requests);
  }

  async render(): Promise<void> {
    const turn = ++this.turn;
    const title = el('h3', undefined, 'Voces');
    const ask = await this.askBox();
    // Mientras se leía la misión ha cambiado algo: ya la pinta quien va detrás.
    if (turn !== this.turn) return;
    this.root.replaceChildren(title, ask, this.reviewBox(), this.summaryBox());
  }

  /** Elegir misión y pedir sus líneas por personaje. */
  private async askBox(): Promise<HTMLElement> {
    const box = el('div', 'team-subsection');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Pedir voces');
    box.append(el('h4', undefined, 'Pedir voces'));
    const store = await this.options.maps();
    const maps = store ? await store.list() : [];
    if (maps.length === 0) {
      box.append(el('p', 'team-help', 'Guarda una misión en el editor para pedir sus voces.'));
      return box;
    }
    const pick = el('select');
    pick.setAttribute('aria-label', 'Misión');
    pick.append(new Option('Elige una misión…', ''));
    for (const m of maps) pick.append(new Option(m.name, m.id, false, m.id === this.mapId));
    pick.addEventListener('change', () => {
      this.mapId = pick.value;
      void this.render();
    });
    box.append(pick);
    if (!this.mapId || !store) return box;

    let map;
    try {
      map = parseMap(await store.get(this.mapId));
    } catch (error) {
      box.append(el('p', 'team-problem', `Esa misión no se puede leer: ${message(error)}.`));
      return box;
    }
    const lines = missionLines(map);
    if (lines.length === 0) {
      box.append(
        el('p', 'team-help', 'Esta misión aún no tiene diálogos ni líneas en cinemáticas.'),
      );
      return box;
    }
    const asked = this.options.desk.byAudio();
    const speakers = this.options.members().filter((m) => m.voces);
    if (speakers.length === 0) {
      box.append(el('p', 'team-help', 'Invita a alguien con permiso de voces para pedírselas.'));
    }
    const byCharacter = new Map<string, typeof lines>();
    for (const line of lines) {
      byCharacter.set(line.character, [...(byCharacter.get(line.character) ?? []), line]);
    }
    for (const [character, own] of byCharacter) {
      const name = own[0]!.characterName;
      const card = el('div', 'team-character');
      const head = el('div', 'team-character-head');
      head.append(el('b', undefined, name), el('small', undefined, linesText(own.length)));
      const who = el('select');
      who.setAttribute('aria-label', `Quién pone voz a ${name}`);
      for (const m of speakers) who.append(new Option(m.name, m.email));
      const notes = el('input');
      notes.type = 'text';
      notes.maxLength = 300;
      notes.placeholder = 'Cómo decirlas (opcional)';
      notes.setAttribute('aria-label', `Notas para ${name}`);
      const send = button(
        `Pedir ${own.length === 1 ? 'la línea' : `las ${own.length}`}`,
        `Pedir las voces de ${name}`,
      );
      send.disabled = speakers.length === 0;
      send.addEventListener('click', () => {
        void this.ask(this.mapId, character, who.value, notes.value);
      });
      const controls = el('div', 'team-row');
      controls.append(who, notes, send);
      const list = el('ul', 'team-lines');
      for (const line of own) {
        const li = el('li');
        li.append(el('span', undefined, `«${line.text}»`));
        const prior = line.audio ? asked.get(line.audio) : undefined;
        if (prior) {
          const person = this.options.members().find((m) => m.email === prior.para);
          li.append(
            el(
              'small',
              `team-state team-state-${prior.estado}`,
              `${VOICE_STATES[prior.estado]} · ${person?.name ?? prior.para}`,
            ),
          );
        }
        list.append(li);
      }
      card.append(head, controls, list);
      box.append(card);
    }
    return box;
  }

  /** Pide las líneas de un personaje (las ya enviadas o aceptadas, no: se perdería el audio). */
  private async ask(mapId: string, character: string, para: string, notes: string): Promise<void> {
    const store = await this.options.maps();
    if (!store || !para) return;
    try {
      const { map, changed } = withVoiceNames(parseMap(await store.get(mapId)));
      // Cada línea con su nombre de audio: es el que tendrá la voz al aceptarla.
      if (changed) await store.put(mapId, map, this.options.now());
      const draft = this.options.drafts().find((d) => d.missions.includes(mapId));
      const asked = this.options.desk.byAudio();
      const wanted: VoiceRequest[] = [];
      for (const line of missionLines(map).filter((l) => l.character === character)) {
        const prior = asked.get(line.audio!);
        if (prior && !isTodo(prior)) continue;
        const request = newVoiceRequest({
          mapId,
          campaign: draft?.name ?? '',
          mission: map.name,
          line: { ...line, audio: line.audio! },
          para,
          notes,
          now: this.options.now(),
        });
        // De quien ya hace el personaje, sigue siendo de su reparto y en su sitio.
        const cast =
          prior?.reparto === para
            ? { reparto: para, antes: prior.antes, orden: prior.orden }
            : { reparto: '' };
        wanted.push({ ...request, ...cast, id: prior?.id ?? request.id });
      }
      await this.options.desk.apply({ ask: wanted, mark: [], drop: [] });
      const count = wanted.length;
      const person = this.options.members().find((m) => m.email === para);
      this.options.say(
        count === 0
          ? 'Esas líneas ya están enviadas o aceptadas.'
          : `Pedidas ${linesText(count)} a ${person?.name ?? para}.`,
      );
    } catch (error) {
      this.options.say(`No se han podido pedir: ${message(error)}.`, true);
    }
  }

  /** Las que han llegado: escuchar, aceptar o pedir repetir. */
  private reviewBox(): HTMLElement {
    const box = el('div', 'team-subsection');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Para revisar');
    const sent = this.requests.filter((r) => r.estado === 'enviada');
    box.append(el('h4', undefined, `Para revisar (${sent.length})`));
    if (sent.length === 0) box.append(el('p', 'team-help', 'No ha llegado nada nuevo.'));
    for (const voice of sent) {
      const person = this.options.members().find((m) => m.email === voice.para);
      const card = el('article', 'team-voice');
      card.setAttribute('aria-label', `${voice.personaje}: ${voice.texto}`);
      card.append(
        el('b', undefined, voice.personaje),
        el('p', 'team-line', `«${voice.texto}»`),
        el(
          'small',
          undefined,
          `${voice.mision} · de ${person?.name ?? voice.para} · ${seconds(voice.segundos)}`,
        ),
      );
      const row = el('div', 'team-row');
      const listen = button('▶ Escuchar', `Escuchar a ${voice.personaje}`);
      listen.addEventListener('click', () => {
        listen.disabled = true;
        void this.options.desk.store
          .audio(voice)
          .then((bytes) => listen.replaceWith(player(bytes, voice.tipo, 'Voz enviada')))
          .catch((error: unknown) => {
            listen.disabled = false;
            this.options.say(`No se puede oír: ${message(error)}.`, true);
          });
      });
      const accept = button('Aceptar', `Aceptar la voz de ${voice.personaje}`);
      accept.addEventListener('click', () => void this.accept(voice));
      const redo = button('Repetir…', `Pedir que repita la voz de ${voice.personaje}`);
      redo.addEventListener('click', () => {
        const comment = prompt('¿Qué hay que cambiar? (se lo dirá el panel)', '');
        if (comment !== null) void this.redo(voice, comment);
      });
      row.append(listen, accept, redo);
      card.append(row);
      box.append(card);
    }
    return box;
  }

  /** Acepta una voz: va al navegador con el nombre de su línea, que la misión ya usa. */
  private async accept(voice: VoiceRequest): Promise<void> {
    try {
      const media = await this.options.media();
      if (!media) throw new Error('este navegador no deja guardar archivos');
      const bytes = await this.options.desk.store.audio(voice);
      await media.put(
        `voces/${voice.ruta}.m4a`,
        new Blob([bytes as BlobPart], { type: voice.tipo || 'audio/wav' }),
        voice.texto,
      );
      // Por si la línea perdió su nombre de audio en el editor mientras tanto.
      const store = await this.options.maps();
      const raw = store ? await store.get(voice.mapa) : null;
      let note = '';
      if (store && raw) {
        const map = parseMap(raw);
        const line = missionLines(map).find((l) => l.where === voice.donde);
        if (!line)
          note = ' (la línea ya no está en la misión: ponle a mano el audio ' + voice.ruta + ')';
        else if (line.audio !== voice.ruta) {
          const fixed = setLineAudio(map, voice.donde, voice.ruta);
          if (fixed) await store.put(voice.mapa, fixed, this.options.now());
        }
      }
      await this.options.desk.store.accept(voice.id, this.options.now());
      this.options.desk.patch(voice.id, { estado: 'aceptada', comentario: '' });
      this.options.say(`Aceptada: ${voice.personaje}, «${voice.texto}»${note}.`);
    } catch (error) {
      this.options.say(`No se ha podido aceptar: ${message(error)}.`, true);
    }
  }

  private async redo(voice: VoiceRequest, comment: string): Promise<void> {
    try {
      await this.options.desk.store.redo(voice.id, comment, this.options.now());
      this.options.desk.patch(voice.id, { estado: 'repetir', comentario: comment.trim() });
      this.options.say(`Pedido que repita: ${voice.personaje}, «${voice.texto}».`);
    } catch (error) {
      this.options.say(`No se ha podido pedir: ${message(error)}.`, true);
    }
  }

  /** Cuántas lleva cada colaborador, y quitar las que ya no hagan falta. */
  private summaryBox(): HTMLElement {
    const box = el('div', 'team-subsection');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Todas las voces');
    box.append(el('h4', undefined, `Todas las voces (${this.requests.length})`));
    const byPerson = new Map<string, VoiceRequest[]>();
    for (const r of this.requests) byPerson.set(r.para, [...(byPerson.get(r.para) ?? []), r]);
    const ul = el('ul', 'team-lines');
    for (const [email, own] of byPerson) {
      const person = this.options.members().find((m) => m.email === email);
      const counts = (['pendiente', 'repetir', 'enviada', 'aceptada'] as const)
        .map((s) => [s, own.filter((r) => r.estado === s).length] as const)
        .filter(([, n]) => n > 0)
        .map(([s, n]) => `${n} ${VOICE_STATES[s].toLowerCase()}`);
      ul.append(el('li', undefined, `${person?.name ?? email}: ${counts.join(', ')}`));
    }
    box.append(ul);
    if (this.requests.length > 0) {
      const details = el('details');
      details.append(el('summary', undefined, 'Quitar voces de la nube'));
      const list = el('ul', 'team-lines');
      // Pueden ser cientos: se montan al abrirlo.
      const fill = () => {
        for (const voice of this.requests) {
          const li = el('li');
          li.append(
            el(
              'span',
              undefined,
              `${voice.personaje}: «${voice.texto}» (${VOICE_STATES[voice.estado]})`,
            ),
          );
          const remove = button('Quitar', `Quitar la voz «${voice.texto}»`);
          remove.addEventListener('click', () => {
            if (
              !confirm(
                '¿Quitarla de la nube con su audio? Si ya la aceptaste, la tienes en tu navegador.',
              )
            )
              return;
            void this.options.desk
              .apply({ ask: [], mark: [], drop: [voice] })
              .catch((error: unknown) =>
                this.options.say(`No se ha podido quitar: ${message(error)}.`, true),
              );
          });
          li.append(remove);
          list.append(li);
        }
      };
      details.addEventListener('toggle', () => {
        this.removing = details.open;
        if (details.open && list.childElementCount === 0) fill();
      });
      if (this.removing) {
        fill();
        details.open = true;
      }
      details.append(list);
      box.append(details);
    }
    return box;
  }
}
