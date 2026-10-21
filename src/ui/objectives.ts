import type { ObjectiveLine } from '../game/mission-text';

/** Lista de objetivos: cumplidos con ✓, pendientes con ○ y los secundarios marcados. */
export function objectiveList(lines: readonly ObjectiveLine[], label: string): HTMLUListElement {
  const list = document.createElement('ul');
  list.className = 'objectives';
  list.setAttribute('aria-label', label);
  for (const line of lines) {
    const item = document.createElement('li');
    item.dataset.done = String(line.done);
    const mark = document.createElement('span');
    mark.className = 'objective-mark';
    mark.textContent = line.done ? '✓' : '○';
    mark.setAttribute('aria-label', line.done ? 'Cumplido:' : 'Pendiente:');
    const text = document.createElement('span');
    text.textContent = line.optional ? `${line.text} (secundario)` : line.text;
    item.append(mark, text);
    list.append(item);
  }
  return list;
}
