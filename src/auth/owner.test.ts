import { describe, expect, it } from 'vitest';
import { canEdit, isLocalHost, isOwner, OWNER_EMAIL_SHA256, sha256Hex } from './owner';

describe('dueño del editor', () => {
  it('la huella es SHA-256 en hexadecimal', async () => {
    expect(await sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(OWNER_EMAIL_SHA256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('solo la cuenta con esa huella y el correo verificado (sin mirar mayúsculas ni espacios)', async () => {
    const hash = await sha256Hex('autor@ejemplo.es');
    expect(await isOwner({ email: 'autor@ejemplo.es', emailVerified: true }, hash)).toBe(true);
    expect(await isOwner({ email: ' Autor@Ejemplo.ES ', emailVerified: true }, hash)).toBe(true);
    expect(await isOwner({ email: 'autor@ejemplo.es', emailVerified: false }, hash)).toBe(false);
    expect(await isOwner({ email: 'otra@ejemplo.es', emailVerified: true }, hash)).toBe(false);
    expect(await isOwner({ email: null, emailVerified: true }, hash)).toBe(false);
    expect(await isOwner(null, hash)).toBe(false);
  });

  it('en el propio ordenador (localhost) el editor está abierto', () => {
    expect(isLocalHost('localhost')).toBe(true);
    expect(isLocalHost('127.0.0.1')).toBe(true);
    expect(isLocalHost('age-of-serrano.web.app')).toBe(false);
  });

  it('el editor: en el propio ordenador siempre; en la web, solo el autor', () => {
    expect(canEdit('localhost', null, false)).toBe(true);
    expect(canEdit('age-of-serrano.web.app', true, false)).toBe(true);
    expect(canEdit('age-of-serrano.web.app', false, true)).toBe(false);
    expect(canEdit('age-of-serrano.web.app', null, false)).toBe(false);
    // Mientras se mira la sesión, vale lo de la última vez (para abrirlo sin esperar).
    expect(canEdit('age-of-serrano.web.app', null, true)).toBe(true);
  });
});
