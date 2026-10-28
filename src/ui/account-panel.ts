import type { AccountService } from '../auth/account';
import { signInErrorText } from '../auth/account';

/**
 * La cuenta, arriba a la derecha de la portada: "Iniciar sesión con Google" o
 * quién ha entrado y "Cerrar sesión". No sale si en este sitio no hay inicio
 * de sesión.
 */
export function mountAccountPanel(
  root: HTMLElement,
  accounts: AccountService,
  say: (text: string) => void,
): void {
  const render = (): void => {
    root.replaceChildren();
    root.hidden = !accounts.available;
    if (!accounts.available) return;
    const account = accounts.account;
    if (!account) {
      const signIn = document.createElement('button');
      signIn.type = 'button';
      signIn.className = 'account-sign-in';
      signIn.textContent = 'Iniciar sesión con Google';
      signIn.addEventListener('click', () => {
        signIn.disabled = true;
        accounts.signIn().catch((error: unknown) => {
          const why = signInErrorText(error);
          if (why) say(`No se ha podido iniciar sesión: ${why}.`);
          signIn.disabled = false;
        });
      });
      root.append(signIn);
      return;
    }
    const who = document.createElement('span');
    who.className = 'account-name';
    who.textContent = account.name;
    if (account.owner) {
      const badge = document.createElement('small');
      badge.className = 'account-owner';
      badge.textContent = 'Autor';
      who.append(' ', badge);
    }
    const signOut = document.createElement('button');
    signOut.type = 'button';
    signOut.className = 'account-sign-out';
    signOut.textContent = 'Cerrar sesión';
    signOut.addEventListener('click', () => void accounts.signOut());
    root.append(who, signOut);
  };
  render();
  accounts.onChange(render);
  void accounts.ready.then(render);
}
