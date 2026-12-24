import { type AccountService, signInErrorText } from '../auth/account';
import { button, el } from './team-dom';

/**
 * Lo primero que ve quien abre el enlace de su invitación (`?equipo`) sin haber
 * entrado: qué es y «Entrar con Google». Al entrar, `entered`.
 */
export function showTeamWelcome(
  root: HTMLElement,
  accounts: Pick<AccountService, 'available' | 'signIn'>,
  options: { entered: () => void; onExit: () => void },
): void {
  const box = el('section', 'team-box team-welcome');
  box.setAttribute('aria-labelledby', 'team-title');
  const title = el('h2', undefined, 'El equipo de Age of Serrano');
  title.id = 'team-title';
  const status = el('p', 'team-status');
  status.setAttribute('role', 'status');
  const exit = button('Volver a la portada');
  exit.classList.add('team-exit');
  exit.addEventListener('click', options.onExit);
  if (!accounts.available) {
    const retry = button('Probar otra vez');
    retry.addEventListener('click', () => location.reload());
    box.append(
      title,
      el('p', undefined, 'Ahora mismo no se puede iniciar sesión. Mira si tienes conexión.'),
      retry,
      exit,
    );
  } else {
    const enter = button('Entrar con Google');
    enter.classList.add('team-enter');
    enter.addEventListener('click', () => {
      enter.disabled = true;
      status.textContent = '';
      accounts
        .signIn()
        .then(options.entered)
        .catch((error: unknown) => {
          enter.disabled = false;
          const why = signInErrorText(error);
          if (why) {
            status.textContent = `No se ha podido entrar: ${why}. Si has abierto el enlace dentro de otra aplicación, ábrelo en Safari o en Chrome.`;
          }
        });
    });
    box.append(
      title,
      el(
        'p',
        undefined,
        'Entra con tu cuenta de Google para ver lo que te toca. Usa el correo con el que te han invitado.',
      ),
      enter,
      status,
      exit,
    );
  }
  root.hidden = false;
  root.replaceChildren(box);
}
