import type { FirebaseOptions } from '@firebase/app';
import type { Auth, User } from '@firebase/auth';
import { isOwner } from './owner';

/**
 * Inicio de sesión con Google (Firebase Authentication). La configuración del
 * proyecto la sirve Firebase Hosting en `/__/firebase/init.json`; se guarda en
 * el navegador para que la sesión siga sin conexión. El SDK se carga aparte,
 * después de la portada.
 */

const CONFIG_URL = '/__/firebase/init.json';
const CONFIG_KEY = 'age-of-serrano/firebase';
const OWNER_KEY = 'age-of-serrano/autor';
/** Lo más que se espera a saber si hay sesión antes de seguir sin ella. */
const READY_TIMEOUT_MS = 8000;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** La cuenta con la que se ha entrado. */
export interface Account {
  /** Id de la cuenta en Firebase: de quién es la aldea. */
  uid: string;
  name: string;
  email: string | null;
  photo: string | null;
  /** Es el autor: tiene el editor de niveles. */
  owner: boolean;
}

export interface AccountService {
  /** Ya se sabe si hay sesión (o que en este sitio no hay inicio de sesión). */
  readonly ready: Promise<void>;
  /** Hay inicio de sesión en este sitio (Firebase configurado). */
  readonly available: boolean;
  /** La cuenta, o null sin sesión. */
  readonly account: Account | null;
  /** La última vez que se miró, la cuenta era la del autor (para no esperar al abrir). */
  readonly wasOwner: boolean;
  onChange(listener: (account: Account | null) => void): void;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  /** Proyecto de Firebase (para Firestore), o null sin inicio de sesión en este sitio. */
  readonly projectId: string | null;
  /** Token de la sesión para las APIs de Firebase, o null sin sesión. */
  idToken(): Promise<string | null>;
}

/** ¿Parece la configuración web de un proyecto de Firebase? */
export function isFirebaseConfig(value: unknown): value is FirebaseOptions {
  const v = value as Record<string, unknown> | null;
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof v.apiKey === 'string' &&
    typeof v.authDomain === 'string' &&
    typeof v.projectId === 'string'
  );
}

/**
 * La configuración del proyecto: la de Firebase Hosting y, si no se puede
 * pedir (sin conexión), la última guardada. null si no hay ninguna (por
 * ejemplo, en el servidor de desarrollo).
 */
export async function loadFirebaseConfig(
  fetcher: (url: string) => Promise<Response>,
  storage: Store | null,
): Promise<FirebaseOptions | null> {
  try {
    const response = await fetcher(CONFIG_URL);
    if (response.ok) {
      const config: unknown = await response.json();
      if (isFirebaseConfig(config)) {
        storage?.setItem(CONFIG_KEY, JSON.stringify(config));
        return config;
      }
    }
  } catch {
    // Sin conexión o no es JSON (otro servidor): la guardada, si la hay.
  }
  try {
    const saved: unknown = JSON.parse(storage?.getItem(CONFIG_KEY) ?? 'null');
    return isFirebaseConfig(saved) ? saved : null;
  } catch {
    return null;
  }
}

/** Por qué no se ha podido entrar, en palabras (los códigos de Firebase que se esperan). */
export function signInErrorText(error: unknown): string | null {
  const code = (error as { code?: unknown } | null)?.code;
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null;
    case 'auth/popup-blocked':
      return 'el navegador ha bloqueado la ventana de Google: permite las ventanas emergentes de esta página';
    case 'auth/network-request-failed':
      return 'no hay conexión';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'el inicio de sesión con Google no está activado en Firebase';
    case 'auth/unauthorized-domain':
      return 'esta dirección no está autorizada en Firebase';
    default:
      return 'algo ha fallado al entrar';
  }
}

class Accounts implements AccountService {
  available = false;
  account: Account | null = null;
  readonly ready: Promise<void>;
  private auth: Auth | null = null;
  private readonly listeners: ((account: Account | null) => void)[] = [];

  constructor(private readonly storage: Store | null) {
    this.ready = this.start().catch(() => {
      // Si Firebase no carga, se juega igual, sin sesión.
    });
  }

  get projectId(): string | null {
    return this.auth?.app.options.projectId ?? null;
  }

  async idToken(): Promise<string | null> {
    return (await this.auth?.currentUser?.getIdToken()) ?? null;
  }

  get wasOwner(): boolean {
    try {
      return this.storage?.getItem(OWNER_KEY) === '1';
    } catch {
      return false;
    }
  }

  onChange(listener: (account: Account | null) => void): void {
    this.listeners.push(listener);
  }

  async signIn(): Promise<void> {
    await this.ready;
    if (!this.auth) throw Object.assign(new Error('sin Firebase'), { code: 'auth/unavailable' });
    const { GoogleAuthProvider, signInWithPopup } = await import('@firebase/auth');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(this.auth, provider);
  }

  async signOut(): Promise<void> {
    await this.ready;
    if (!this.auth) return;
    const { signOut } = await import('@firebase/auth');
    await signOut(this.auth);
  }

  private async start(): Promise<void> {
    const config = await loadFirebaseConfig((url) => fetch(url), this.storage);
    if (!config) return;
    const [{ initializeApp }, { getAuth, onAuthStateChanged }] = await Promise.all([
      import('@firebase/app'),
      import('@firebase/auth'),
    ]);
    const auth = getAuth(initializeApp(config));
    auth.languageCode = 'es';
    this.auth = auth;
    this.available = true;
    let first = true;
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, READY_TIMEOUT_MS);
      onAuthStateChanged(auth, (user) => {
        void this.update(user).then(() => {
          if (!first) return;
          first = false;
          clearTimeout(timer);
          resolve();
        });
      });
    });
  }

  private async update(user: User | null): Promise<void> {
    const owner = await isOwner(user);
    this.account = user
      ? {
          uid: user.uid,
          name: user.displayName ?? user.email ?? 'Sin nombre',
          email: user.email,
          photo: user.photoURL,
          owner,
        }
      : null;
    try {
      if (owner) this.storage?.setItem(OWNER_KEY, '1');
      else this.storage?.removeItem(OWNER_KEY);
    } catch {
      // Sin almacenamiento, se mira cada vez.
    }
    for (const listener of this.listeners) listener(this.account);
  }
}

/** Empieza a mirar la sesión (en segundo plano). */
export function startAccounts(storage: Store | null): AccountService {
  return new Accounts(storage);
}
