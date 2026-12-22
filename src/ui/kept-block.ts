import { sizeText } from '../editor/library';
import { MAX_SNAPSHOTS, type KeptInfo, TRASH_DAYS } from '../editor/safekeeping';

/** Lo que se puede hacer con lo de la papelera y las copias automáticas. */
export interface KeptActions {
  /** Vuelve a cómo estaba todo en esa copia. */
  back(info: KeptInfo): void;
  /** Saca algo de la papelera y lo deja en su sitio. */
  recover(info: KeptInfo): void;
  /** Todos los archivos que faltan (de cada uno, el último). */
  recoverFiles(files: readonly KeptInfo[]): void;
  empty(): void;
}

/** Las filas que se enseñan: con cientos de voces, la lista entera no se lee. */
const SHOWN = 40;

const KIND = { mapa: 'Mapa', archivo: 'Archivo', campana: 'Campaña', copia: 'Copia' } as const;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text: string, label: string, run: () => void): HTMLButtonElement {
  const b = el('button', undefined, text);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.addEventListener('click', run);
  return b;
}

const when = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' });

/** "22/12/26, 18:05", para los nombres de las copias. */
export function keptDate(info: KeptInfo): string {
  return when.format(info.at);
}

function row(title: string, detail: string, action: HTMLElement): HTMLElement {
  const li = el('li', 'admin-item');
  const main = el('div', 'admin-item-main');
  const head = el('div', 'admin-item-title');
  head.append(el('b', undefined, title));
  main.append(head, el('span', 'admin-item-detail', detail));
  const side = el('div', 'admin-item-actions');
  side.append(action);
  li.append(main, side);
  return li;
}

/**
 * Las copias automáticas y la papelera, en Inicio (docs/PANEL_ADMIN.md, sección
 * 9). `files`: los archivos que se pueden devolver a su sitio de una vez.
 */
export function keptBlocks(
  kept: readonly KeptInfo[],
  files: readonly KeptInfo[],
  open: { copies: boolean; trash: boolean },
  actions: KeptActions,
): HTMLElement[] {
  const copies = kept.filter((k) => k.kind === 'copia');
  const trash = kept.filter((k) => k.kind !== 'copia');

  const copyBlock = el('details', 'admin-block');
  copyBlock.open = open.copies;
  copyBlock.addEventListener('toggle', () => {
    open.copies = copyBlock.open;
  });
  const copyList = el('ul', 'admin-list');
  copyList.setAttribute('aria-label', 'Copias automáticas');
  if (copies.length === 0) copyList.append(el('li', 'admin-empty', 'Aún no hay ninguna.'));
  for (const info of copies) {
    copyList.append(
      row(
        info.title,
        `${keptDate(info)} · ${sizeText(info.size)}`,
        button('Volver a esta copia', `Volver a la copia del ${keptDate(info)}`, () =>
          actions.back(info),
        ),
      ),
    );
  }
  copyBlock.append(
    el('summary', undefined, `Copias automáticas (${copies.length})`),
    el(
      'p',
      'admin-help',
      `Antes de poner al día una campaña, o de importar una copia, se guarda aquí cómo estaban tus mapas y tus campañas. Quedan las ${MAX_SNAPSHOTS} últimas. Las voces no van dentro porque nada de eso las borra.`,
    ),
    copyList,
  );

  const trashBlock = el('details', 'admin-block');
  trashBlock.open = open.trash;
  trashBlock.addEventListener('toggle', () => {
    open.trash = trashBlock.open;
  });
  const trashList = el('ul', 'admin-list');
  trashList.setAttribute('aria-label', 'Papelera');
  if (trash.length === 0) trashList.append(el('li', 'admin-empty', 'La papelera está vacía.'));
  for (const info of trash.slice(0, SHOWN)) {
    const verb = info.replaced ? 'Cambiado por otro el' : 'Borrado el';
    trashList.append(
      row(
        info.title,
        `${KIND[info.kind]} · ${verb} ${keptDate(info)} · ${sizeText(info.size)}${info.said ? ` · «${info.said}»` : ''}`,
        button('Recuperar', `Recuperar ${info.title}`, () => actions.recover(info)),
      ),
    );
  }
  if (trash.length > SHOWN) {
    trashList.append(el('li', 'admin-empty', `Y ${trash.length - SHOWN} cosas más, más antiguas.`));
  }
  const tools = el('div', 'admin-row');
  if (files.length > 0) {
    const text =
      files.length === 1
        ? 'Recuperar el archivo que falta'
        : `Recuperar los ${files.length} archivos que faltan`;
    tools.append(button(text, text, () => actions.recoverFiles(files)));
  }
  if (trash.length > 0) {
    const empty = button('Vaciar la papelera…', 'Vaciar la papelera', () => actions.empty());
    empty.className = 'admin-danger';
    tools.append(empty);
  }
  const bytes = trash.reduce((n, k) => n + k.size, 0);
  trashBlock.append(
    el(
      'summary',
      undefined,
      `Papelera (${trash.length}${trash.length > 0 ? ` · ${sizeText(bytes)}` : ''})`,
    ),
    el(
      'p',
      'admin-help',
      `Los mapas, las campañas, las voces y los demás archivos que borres, y las voces que cambies por otra toma, se quedan aquí ${TRASH_DAYS} días. Al recuperar una voz, la que hubiera en su sitio pasa a la papelera.`,
    ),
    ...(tools.childElementCount > 0 ? [tools] : []),
    trashList,
  );
  return [copyBlock, trashBlock];
}
