import { CATALOG } from '../data/catalog';
import type { MapFile } from '../data/map-format';
import { TEAMS } from '../data/teams';
import { cinematicLength } from '../sim/cinematics';
import {
  addActor,
  addCinematic,
  type MapCinematic,
  removeActor,
  removeCinematic,
  updateActor,
  updateCinematic,
} from './cinematic-doc';
import { button, element } from './dom';
import type { PanelForm } from './mission-panel';

/** Lo que hace falta del editor para las cinemáticas (además del formulario del panel). */
export interface CinematicTools {
  /** Abre la línea de tiempo de una cinemática. */
  timeline(id: string): void;
  /** Ver la cinemática en una partida. */
  preview(id: string): void;
  /** Elegir un punto del mapa con el siguiente clic. */
  pick(done: (x: number, y: number) => void): void;
}

/** Las cinemáticas del mapa: su nombre, sus actores, abrir su línea de tiempo y añadir otra. */
export function cinematicItems(
  doc: MapFile,
  form: PanelForm,
  tools: CinematicTools,
): HTMLElement[] {
  const note = element('p', 'editor-note');
  note.textContent =
    'Escenas con la partida parada. Las lanza un trigger con la acción "Cinemática" (al empezar, por un hito o al acabar la partida).';
  const items = doc.cinematics.map((c, index) => cinematicBox(form, tools, c, index));
  const add = button('Añadir cinemática');
  add.dataset.key = 'cinematica-anadir';
  add.addEventListener('click', () => {
    let id = '';
    form.update((d) => {
      const next = addCinematic(d);
      id = next.cinematics[next.cinematics.length - 1]!.id;
      return next;
    });
    if (id) tools.timeline(id);
  });
  return [note, ...items, add];
}

function cinematicBox(
  form: PanelForm,
  tools: CinematicTools,
  c: MapCinematic,
  index: number,
): HTMLElement {
  const box = element('div', 'editor-item-box');
  const key = `cinematica-${index}`;
  const head = element('div', 'editor-line');
  const name = form.text(c.name, 80, `${key}-nombre`);
  name.setAttribute('aria-label', `Nombre de la cinemática ${index + 1}`);
  name.addEventListener('input', () =>
    form.edit((d) => {
      const current = d.cinematics[index];
      return current ? updateCinematic(d, index, { ...current, name: name.value }) : d;
    }),
  );
  const remove = button('Quitar');
  remove.dataset.key = `${key}-quitar`;
  remove.addEventListener('click', () => form.update((d) => removeCinematic(d, index)));
  head.append(name, remove);

  const actions = element('div', 'editor-line');
  const timeline = button('Línea de tiempo');
  timeline.dataset.key = `${key}-linea`;
  timeline.addEventListener('click', () => tools.timeline(c.id));
  const preview = button('▶ Ver');
  preview.title = 'Probar el mapa con esta cinemática al empezar';
  preview.addEventListener('click', () => tools.preview(c.id));
  const length = element('span', 'editor-note');
  length.textContent = `${c.events.length} eventos · ${cinematicLength(c).toFixed(1)} s`;
  actions.append(timeline, preview, length);

  const units = Object.values(CATALOG.units).map((u): [string, string] => [u.id, u.name]);
  const actors = c.actors.map((a) => {
    const row = element('div', 'editor-params editor-row-box');
    const akey = `${key}-actor-${a.id}`;
    const title = element('strong');
    title.textContent = a.id;
    row.append(title);
    form.choice(row, 'Sprite', units, a.kind, `${akey}-tipo`, (kind) =>
      form.update((d) => updateActor(d, index, a.id, { kind })),
    );
    form.choice(
      row,
      'Color',
      TEAMS.map((t): [string, string] => [t.id, t.name]),
      a.team,
      `${akey}-color`,
      (team) => form.update((d) => updateActor(d, index, a.id, { team })),
    );
    const line = element('div', 'editor-line');
    const where = element('span', 'editor-note');
    where.textContent = `Empieza en (${a.x}, ${a.y})`;
    const pick = button('📍 En el mapa');
    pick.dataset.key = `${akey}-punto`;
    pick.title = 'Elegir dónde empieza: toca el mapa';
    pick.addEventListener('click', () =>
      tools.pick((x, y) => form.update((d) => updateActor(d, index, a.id, { x, y }))),
    );
    const drop = button('Quitar');
    drop.dataset.key = `${akey}-quitar`;
    drop.addEventListener('click', () => form.update((d) => removeActor(d, index, a.id)));
    line.append(where, pick, drop);
    row.append(line);
    return row;
  });

  // Añadir un actor: su nombre y el tipo de unidad del que toma el sprite.
  const add = element('div', 'editor-line');
  const actorName = form.text('', 40, `${key}-actor-nuevo`);
  actorName.setAttribute('aria-label', `Nombre del actor nuevo de la cinemática ${index + 1}`);
  actorName.placeholder = 'Héroe';
  const addButton = button('Añadir actor');
  addButton.dataset.key = `${key}-actor-anadir`;
  addButton.addEventListener('click', () =>
    form.update((d) => addActor(d, index, actorName.value, 'soldado')),
  );
  add.append(actorName, addButton);
  box.append(head, actions, ...actors, add);
  return box;
}
