/**
 * Lo que sale arriba, debajo de los recursos, y se va solo: el diálogo a la
 * izquierda (`root`) y, en el centro de lo que queda, las instrucciones al
 * colocar un edificio y los avisos, uno debajo de otro (`center`). Van en una
 * misma pila para que nunca se tapen; en una pantalla estrecha, el centro baja
 * debajo del diálogo.
 */
export function topMessages(host: HTMLElement): { root: HTMLElement; center: HTMLElement } {
  const root = document.createElement('div');
  root.className = 'top-messages';
  const center = document.createElement('div');
  center.className = 'top-center';
  root.append(center);
  host.append(root);
  return { root, center };
}
