import { button, el } from './team-dom';

/**
 * Un mensaje ya escrito para mandárselo a alguien del equipo (el juego no manda
 * correos ni avisos): copiarlo, abrirlo en WhatsApp o compartirlo con lo que
 * tenga el aparato.
 */
export function messageBox(options: {
  text: string;
  /** Cómo se llama el texto para los lectores de pantalla. */
  label: string;
  /** «la invitación de Ana», para el nombre de los botones. */
  what: string;
  name: string;
  say: (text: string, problem?: boolean) => void;
}): HTMLElement {
  const { text, label, what, name, say } = options;
  const box = el('div', 'cast-message');
  const area = el('textarea');
  area.readOnly = true;
  area.rows = 6;
  area.value = text;
  area.setAttribute('aria-label', label);
  const row = el('div', 'team-row');
  const copy = button('Copiar', `Copiar ${what}`);
  copy.addEventListener('click', () => {
    const byHand = () => {
      area.focus();
      area.select();
      say('Seleccionado: cópialo con Ctrl+C (⌘C en Mac).');
    };
    if (!navigator.clipboard) return byHand();
    navigator.clipboard
      .writeText(text)
      .then(() => say(`Copiado: pégaselo a ${name} por WhatsApp, por correo…`))
      .catch(byHand);
  });
  const whatsapp = el('a', 'team-link', 'Abrir en WhatsApp');
  whatsapp.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  whatsapp.target = '_blank';
  whatsapp.rel = 'noopener noreferrer';
  whatsapp.setAttribute('aria-label', `Abrir ${what} en WhatsApp`);
  row.append(copy, whatsapp);
  if (typeof navigator.share === 'function') {
    const share = button('Compartir…', `Compartir ${what}`);
    share.addEventListener('click', () => {
      // Si lo cierra sin compartir, no pasa nada.
      navigator.share({ text }).catch(() => {});
    });
    row.append(share);
  }
  box.append(area, row);
  return box;
}
