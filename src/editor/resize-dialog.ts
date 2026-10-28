import type { MapFile } from '../data/map-format';
import { button, element, select } from './dom';
import {
  type MapMargins,
  MAX_MAP_SIZE,
  MIN_MAP_SIZE,
  type ResizeReport,
  resizedSize,
  resizeMap,
} from './map-doc';

/** Los cuatro lados del rombo, en el orden en que salen en el diálogo. */
const SIDES: readonly { key: keyof MapMargins; name: string }[] = [
  { key: 'topLeft', name: 'Arriba a la izquierda' },
  { key: 'topRight', name: 'Arriba a la derecha' },
  { key: 'bottomLeft', name: 'Abajo a la izquierda' },
  { key: 'bottomRight', name: 'Abajo a la derecha' },
];

/** Los extremos de cada lado en el dibujo del rombo (160 x 80). */
const SIDE_LINES: Record<keyof MapMargins, string> = {
  topLeft: 'M4 40L80 2',
  topRight: 'M80 2L156 40',
  bottomRight: 'M156 40L80 78',
  bottomLeft: 'M80 78L4 40',
};

const SVG = 'http://www.w3.org/2000/svg';

/** "2 unidades, 1 edificio y 3 recursos". */
function removedText(removed: ResizeReport['removed']): string {
  const parts = [
    [removed.units, 'unidad', 'unidades'],
    [removed.buildings, 'edificio', 'edificios'],
    [removed.nodes, 'recurso', 'recursos'],
  ]
    .filter(([n]) => (n as number) > 0)
    .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}` : parts.join('');
}

/**
 * Cambiar el tamaño del mapa: casillas de más (o de menos) por cada lado del rombo,
 * con lo que quedará y lo que se quita antes de aceptar.
 */
export class ResizeDialog {
  private readonly dialog: HTMLDialogElement;
  private readonly inputs = new Map<keyof MapMargins, HTMLInputElement>();
  private readonly lines = new Map<keyof MapMargins, SVGPathElement>();
  private readonly fill: HTMLSelectElement;
  private readonly result: HTMLElement;
  private readonly warnings: HTMLElement;
  private readonly accept: HTMLButtonElement;
  private doc: MapFile | null = null;

  constructor(
    root: HTMLElement,
    terrains: readonly { char: string; name: string }[],
    apply: (margins: MapMargins, fill: string | null) => void,
  ) {
    this.dialog = element('dialog', 'menu-dialog editor-resize');
    this.dialog.setAttribute('aria-labelledby', 'editor-resize-title');
    const title = element('h2');
    title.id = 'editor-resize-title';
    title.textContent = 'Cambiar tamaño';
    const help = element('p', 'editor-note');
    help.textContent =
      'Escribe cuántas casillas añadir por cada lado del mapa (con un número negativo, se quitan). ' +
      'Lo que ya hay se queda donde está.';

    // Los cuatro lados alrededor del dibujo del rombo, cada uno en su sitio.
    const sides = element('div', 'editor-resize-sides');
    const drawing = document.createElementNS(SVG, 'svg');
    drawing.setAttribute('viewBox', '0 0 160 80');
    drawing.setAttribute('class', 'editor-resize-map');
    drawing.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS(SVG, 'path');
    shape.setAttribute('d', 'M80 2L156 40L80 78L4 40Z');
    shape.setAttribute('class', 'editor-resize-shape');
    drawing.append(shape);
    for (const side of SIDES) {
      const line = document.createElementNS(SVG, 'path');
      line.setAttribute('d', SIDE_LINES[side.key]);
      drawing.append(line);
      this.lines.set(side.key, line);
      const label = element('label', `editor-resize-side editor-resize-${side.key}`);
      const text = element('span');
      text.textContent = side.name;
      const input = element('input');
      input.type = 'number';
      input.step = '8';
      input.value = '0';
      input.min = String(-MAX_MAP_SIZE);
      input.max = String(MAX_MAP_SIZE);
      input.addEventListener('input', () => this.update());
      label.append(text, input);
      sides.append(label);
      this.inputs.set(side.key, input);
    }
    sides.append(drawing);

    // Atajos: lo mismo por los cuatro lados.
    const quick = element('div', 'editor-resize-quick');
    const all = (n: number) => {
      for (const input of this.inputs.values()) input.value = String(n);
      this.update();
    };
    for (const [text, n] of [
      ['+8 por cada lado', 8],
      ['+16 por cada lado', 16],
      ['Todo a 0', 0],
    ] as const) {
      const b = button(text);
      b.addEventListener('click', () => all(n));
      quick.append(b);
    }

    const fillLabel = element('label', 'editor-resize-fill');
    const fillText = element('span');
    fillText.textContent = 'Lo nuevo, de ';
    this.fill = select(
      [['', 'lo que haya en el borde'], ...terrains.map((t): [string, string] => [t.char, t.name])],
      '',
    );
    fillLabel.append(fillText, this.fill);

    this.result = element('p', 'editor-resize-result');
    this.result.setAttribute('role', 'status');
    this.warnings = element('ul', 'editor-resize-warnings');

    this.accept = button('Cambiar tamaño');
    this.accept.addEventListener('click', () => {
      const margins = this.margins();
      this.dialog.close();
      apply(margins, this.fill.value || null);
    });
    const cancel = button('Cancelar');
    cancel.classList.add('menu-secondary');
    cancel.addEventListener('click', () => this.dialog.close());
    const actions = element('div', 'menu-actions');
    actions.append(this.accept, cancel);

    this.dialog.append(title, help, sides, quick, fillLabel, this.result, this.warnings, actions);
    root.append(this.dialog);
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  /** Abre el diálogo para el mapa de ahora, con todo a 0. */
  open(doc: MapFile): void {
    this.doc = doc;
    for (const input of this.inputs.values()) input.value = '0';
    this.fill.value = '';
    this.update();
    this.dialog.showModal();
  }

  private margins(): MapMargins {
    const value = (key: keyof MapMargins) => Math.trunc(Number(this.inputs.get(key)?.value) || 0);
    return {
      topLeft: value('topLeft'),
      topRight: value('topRight'),
      bottomRight: value('bottomRight'),
      bottomLeft: value('bottomLeft'),
    };
  }

  /** Lo que quedará: el tamaño, los lados que cambian en el dibujo y lo que se quita. */
  private update(): void {
    const doc = this.doc;
    if (!doc) return;
    const margins = this.margins();
    for (const [key, line] of this.lines) {
      const n = margins[key];
      line.setAttribute(
        'class',
        n > 0 ? 'editor-resize-grow' : n < 0 ? 'editor-resize-shrink' : 'editor-resize-same',
      );
    }
    const { width, height } = resizedSize(doc, margins);
    const same = Object.values(margins).every((n) => n === 0);
    const fits = Math.min(width, height) >= MIN_MAP_SIZE && Math.max(width, height) <= MAX_MAP_SIZE;
    this.accept.disabled = same || !fits;
    this.result.classList.toggle('editor-resize-bad', !fits);
    this.result.textContent = !fits
      ? `Así mediría ${width} x ${height}: tiene que ser de ${MIN_MAP_SIZE} a ${MAX_MAP_SIZE} casillas por lado.`
      : same
        ? `Ahora mide ${doc.width} x ${doc.height} casillas.`
        : `Pasará de ${doc.width} x ${doc.height} a ${width} x ${height} casillas.`;
    const notes: string[] = [];
    if (fits && !same) {
      const { report } = resizeMap(doc, margins, this.fill.value || null);
      const removed = removedText(report.removed);
      if (removed) notes.push(`Se quitan ${removed} que se quedan fuera.`);
      if (report.regions.length > 0) {
        notes.push(`Regiones que se recortan o pasan al borde: ${report.regions.join(', ')}.`);
      }
      if (report.points > 0) {
        notes.push(
          `${report.points} punto${report.points === 1 ? '' : 's'} de las cinemáticas pasa${report.points === 1 ? '' : 'n'} al borde.`,
        );
      }
    }
    this.warnings.replaceChildren(
      ...notes.map((text) => {
        const li = element('li');
        li.textContent = text;
        return li;
      }),
    );
  }
}
