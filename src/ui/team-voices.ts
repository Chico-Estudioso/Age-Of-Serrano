import { parseMap } from '../data/map-format';
import type { CampaignDraft } from '../editor/campaign-doc';
import type { MapStore } from '../editor/map-store';
import type { Member } from '../team/team';
import type { VoiceDesk } from '../team/voice-desk';
import {
  isTodo,
  missionLines,
  newVoiceRequest,
  sortRequests,
  VOICE_STATES,
  type VoiceRequest,
  withVoiceNames,
} from '../team/voices';
import { button, el, linesText, message } from './team-dom';

/**
 * Las voces en el panel del equipo, lo del autor (docs/TEAM_DESIGN.md, fase 2):
 * pide las de una misión y ve cómo van. Dar un personaje entero a alguien está
 * en `team-cast.ts`; revisar lo que llega, en `voice-review.ts`, y lo que ve
 * quien graba, en `member-voices.ts`.
 */

export interface OwnerVoicesOptions {
  desk: VoiceDesk;
  /** El equipo, para elegir quién pone cada voz. */
  members: () => readonly Member[];
  /** Las misiones del editor del autor. */
  maps: () => Promise<MapStore | null>;
  /** Las campañas del editor, para saber de cuál es cada misión. */
  drafts: () => readonly CampaignDraft[];
  say: (text: string, problem?: boolean) => void;
  now: () => number;
}

/** Lo que ve el autor: pedir voces por personaje y el resumen. */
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
    this.root.replaceChildren(title, ask, this.summaryBox());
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

  /** Pide las líneas de un personaje (las ya enviadas o aprobadas, no: se perdería el audio). */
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
        // Lo que haya propuesto de ella sigue esperando respuesta.
        const said = prior?.para === para ? { propuesta: prior.propuesta, nota: prior.nota } : {};
        wanted.push({ ...request, ...cast, ...said, id: prior?.id ?? request.id });
      }
      await this.options.desk.apply({ ask: wanted, mark: [], drop: [] });
      const count = wanted.length;
      const person = this.options.members().find((m) => m.email === para);
      this.options.say(
        count === 0
          ? 'Esas líneas ya están enviadas o aprobadas.'
          : `Pedidas ${linesText(count)} a ${person?.name ?? para}.`,
      );
    } catch (error) {
      this.options.say(`No se han podido pedir: ${message(error)}.`, true);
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
                '¿Quitarla de la nube con su audio? Si ya la aprobaste, la tienes en tu navegador.',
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
