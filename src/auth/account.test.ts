import { describe, expect, it } from 'vitest';
import { isFirebaseConfig, loadFirebaseConfig, signInErrorText } from './account';

const CONFIG = {
  apiKey: 'clave-publica',
  authDomain: 'age-of-serrano.firebaseapp.com',
  projectId: 'age-of-serrano',
  appId: '1:2:web:3',
};

function memory(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> & {
  data: Map<string, string>;
} {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const json = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response);

describe('inicio de sesión', () => {
  it('reconoce la configuración web de Firebase', () => {
    expect(isFirebaseConfig(CONFIG)).toBe(true);
    expect(isFirebaseConfig({ apiKey: 'x' })).toBe(false);
    expect(isFirebaseConfig(null)).toBe(false);
  });

  it('pide la configuración a Firebase Hosting y la guarda para cuando no haya conexión', async () => {
    const storage = memory();
    expect(await loadFirebaseConfig(() => json(CONFIG), storage)).toEqual(CONFIG);
    // Sin conexión: la guardada.
    const offline = () => Promise.reject(new TypeError('Failed to fetch'));
    expect(await loadFirebaseConfig(offline, storage)).toEqual(CONFIG);
  });

  it('sin Firebase Hosting (el servidor de desarrollo devuelve la portada), no hay inicio de sesión', async () => {
    const html = () =>
      Promise.resolve({ ok: true, json: () => Promise.reject(new SyntaxError('<')) } as Response);
    expect(await loadFirebaseConfig(html, memory())).toBeNull();
    expect(await loadFirebaseConfig(() => json({}, false), null)).toBeNull();
  });

  it('dice por qué no se ha podido entrar; cerrar la ventana no es un error', () => {
    expect(signInErrorText({ code: 'auth/popup-closed-by-user' })).toBeNull();
    expect(signInErrorText({ code: 'auth/operation-not-allowed' })).toContain('no está activado');
    expect(signInErrorText({ code: 'auth/unauthorized-domain' })).toContain('no está autorizada');
    expect(signInErrorText(new Error('x'))).toBe('algo ha fallado al entrar');
  });
});
