import {
  changedFields,
  type MergeConflict,
  pieceDetail,
  pieceSummary,
  type Side,
} from '../editor/map-merge';

/** Un mapa con las partes que hay que elegir. */
export interface MergeGroup {
  /** Su id (las elecciones vuelven por él) y su nombre. */
  id: string;
  name: string;
  conflicts: MergeConflict[];
}

export interface MergeTexts {
  /** "Poner al día «La saga»". */
  title: string;
  /** Qué ha pasado y qué hay que hacer. */
  intro: string;
  /** Cómo se llama cada versión: "Lo tuyo" y "Lo del juego". */
  mine: string;
  theirs: string;
  /** El botón que lo hace: "Poner al día". */
  confirm: string;
}

/**
 * Como en una pull request con conflictos: por cada parte que cambiasteis los
 * dos, las dos versiones una al lado de la otra (en pocas palabras y, si
 * quieres, enteras) y eliges con cuál te quedas. Empieza con la otra elegida
 * (lo de antes: la puesta al día traía todo lo del juego) y con un botón para
 * elegir todo lo tuyo o todo lo otro. Devuelve lo elegido por mapa, o null si
 * cancelas.
 */
export function chooseChanges(
  groups: readonly MergeGroup[],
  texts: MergeTexts,
  host: HTMLElement = document.body,
): Promise<Record<string, Record<string, Side>> | null> {
  const dialog = document.createElement('dialog');
  dialog.className = 'menu-dialog merge-dialog';
  dialog.setAttribute('aria-labelledby', 'merge-title');
  const title = document.createElement('h2');
  title.id = 'merge-title';
  title.textContent = texts.title;
  const intro = document.createElement('p');
  intro.className = 'merge-intro';
  intro.textContent = texts.intro;

  const radios: { group: string; key: string; mine: HTMLInputElement; theirs: HTMLInputElement }[] =
    [];
  const bulk = document.createElement('div');
  bulk.className = 'merge-bulk';
  const allMine = button(`Todo: ${lower(texts.mine)}`);
  const allTheirs = button(`Todo: ${lower(texts.theirs)}`);
  allMine.addEventListener('click', () => radios.forEach((r) => (r.mine.checked = true)));
  allTheirs.addEventListener('click', () => radios.forEach((r) => (r.theirs.checked = true)));
  bulk.append(allMine, allTheirs);

  const body = document.createElement('div');
  body.className = 'merge-groups';
  let n = 0;
  for (const group of groups) {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = `«${group.name}»`;
    section.append(heading);
    for (const conflict of group.conflicts) {
      const name = `merge-${n++}`;
      const set = document.createElement('fieldset');
      set.className = 'merge-piece';
      const legend = document.createElement('legend');
      legend.textContent = conflict.label;
      const option = (side: Side, label: string, value: unknown, other: unknown) => {
        const row = document.createElement('div');
        row.className = `merge-option merge-${side}`;
        // La etiqueta, solo con la versión y su resumen: lo entero va aparte.
        const choice = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = name;
        input.value = side;
        const what = document.createElement('span');
        const strong = document.createElement('strong');
        strong.textContent = label;
        what.append(strong, ': ', pieceSummary(conflict.key, value));
        choice.append(input, what);
        const detail = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Ver entero';
        const pre = document.createElement('pre');
        pre.textContent = pieceDetail(conflict.key, value, other);
        detail.append(summary, pre);
        row.append(choice, detail);
        return { row, input };
      };
      const mine = option('mine', texts.mine, conflict.mine, conflict.theirs);
      const theirs = option('theirs', texts.theirs, conflict.theirs, conflict.mine);
      theirs.input.checked = true;
      radios.push({ group: group.id, key: conflict.key, mine: mine.input, theirs: theirs.input });
      const options = document.createElement('div');
      options.className = 'merge-options';
      options.append(mine.row, theirs.row);
      const changed = changedFields(conflict.mine, conflict.theirs);
      const what = document.createElement('p');
      what.className = 'merge-changed';
      what.textContent =
        changed === null
          ? `Solo está en ${lower(conflict.mine === undefined ? texts.theirs : texts.mine)}.`
          : `Cambia: ${changed}.`;
      set.append(legend, what, options);
      section.append(set);
    }
    body.append(section);
  }

  const actions = document.createElement('div');
  actions.className = 'merge-actions';
  const cancel = button('Cancelar');
  const confirm = button(texts.confirm);
  actions.append(cancel, confirm);
  dialog.append(title, intro, bulk, body, actions);
  host.append(dialog);

  return new Promise((resolve) => {
    let answer: Record<string, Record<string, Side>> | null = null;
    confirm.addEventListener('click', () => {
      answer = {};
      for (const r of radios) {
        (answer[r.group] ??= {})[r.key] = r.mine.checked ? 'mine' : 'theirs';
      }
      dialog.close();
    });
    cancel.addEventListener('click', () => dialog.close());
    // Esc también cancela.
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(answer);
    });
    dialog.showModal();
  });
}

function button(text: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  return b;
}

/** "Lo de Bruno" → "lo de Bruno": solo la primera letra, para no tocar los nombres. */
function lower(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}
