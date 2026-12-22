/** Las reglas de Firestore (el texto de firestore.rules) y dónde se pegan. */
export interface RulesHelp {
  text: string;
  /** La página de las reglas en la consola de Firebase, o null si no se sabe. */
  consoleUrl: string | null;
}

/**
 * Los pasos para publicar a mano las reglas de Firestore, que cambian con el
 * juego y no se despliegan solas: copiarlas, pegarlas en la consola y volver a
 * probar (`again`: el botón que se pulsa después). Los usan el equipo y el panel.
 */
export function rulesSteps(
  rules: RulesHelp,
  again: string,
  say: (text: string) => void,
): HTMLElement[] {
  const text = document.createElement('textarea');
  text.className = 'team-rules-text';
  text.readOnly = true;
  text.rows = 8;
  text.value = rules.text;
  text.hidden = true;
  text.setAttribute('aria-label', 'Reglas de Firestore');
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Copiar las reglas';
  copy.addEventListener('click', () => {
    void navigator.clipboard
      .writeText(rules.text)
      .then(() => say('Reglas copiadas: pégalas en la consola de Firebase.'))
      .catch(() => {
        // Sin portapapeles: el texto, seleccionado, para copiarlo a mano.
        text.hidden = false;
        text.select();
        say('Cópialas a mano: están seleccionadas abajo.');
      });
  });
  const li = (...content: (Node | string)[]) => {
    const item = document.createElement('li');
    item.append(...content);
    return item;
  };
  const steps = document.createElement('ol');
  steps.className = 'team-steps';
  let open: HTMLLIElement;
  if (rules.consoleUrl) {
    const link = document.createElement('a');
    link.textContent = 'Abre las reglas de Firestore en la consola de Firebase';
    link.href = rules.consoleUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    open = li(link, ' (Firestore Database → Reglas).');
  } else {
    open = li('Abre la consola de Firebase: Firestore Database → Reglas.');
  }
  steps.append(
    li(copy),
    open,
    li('Borra lo que haya, pega las reglas y pulsa Publicar.'),
    li(`Espera un minuto y pulsa ${again}.`),
  );
  return [steps, text];
}
