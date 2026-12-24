import { describe, expect, it } from 'vitest';
import { FirestoreError, MemoryFirestore } from '../cloud/firestore';
import {
  type Member,
  memberProblem,
  missingRules,
  normalizeEmail,
  permissionsText,
  rulesConsoleUrl,
  sortMembers,
  wantsTeam,
} from './team';
import { firestoreTeamStore, memberFields, memberFromDoc } from './team-store';

const ana: Member = {
  email: 'ana@x.com',
  name: 'Ana',
  voces: true,
  niveles: false,
  ver: true,
  joined: 5,
  demo: [],
};

describe('el equipo', () => {
  it('el correo, en minúsculas y sin espacios; lo que no es un correo, no', () => {
    expect(normalizeEmail('  Ana.Perez@Gmail.COM ')).toBe('ana.perez@gmail.com');
    for (const bad of ['', 'ana', 'ana@', 'ana@gmail', 'a b@x.com', 'a/b@x.com']) {
      expect(normalizeEmail(bad), bad).toBeNull();
    }
  });

  it('dice por qué no se puede invitar así', () => {
    const base = { email: 'b@x.com', name: 'Berta', voces: true, niveles: false, ver: false };
    expect(memberProblem(base, [ana])).toBeNull();
    expect(memberProblem({ ...base, email: 'berta' }, [ana])).toMatch(/correo de Google/);
    expect(memberProblem({ ...base, name: '  ' }, [ana])).toMatch(/nombre/);
    expect(memberProblem({ ...base, name: 'x'.repeat(61) }, [ana])).toMatch(/60 letras/);
    // Sin permisos se puede: mandará ideas.
    expect(memberProblem({ ...base, voces: false }, [ana])).toBeNull();
    expect(memberProblem({ ...base, email: 'ANA@x.com' }, [ana])).toMatch(/ya está/);
    // Al cambiar a alguien, su propio correo no cuenta como repetido.
    expect(memberProblem({ ...ana }, [ana], 'ana@x.com')).toBeNull();
  });

  it('los permisos en una frase y la lista por nombre', () => {
    expect(permissionsText(ana)).toBe('Voces y ver la campaña');
    expect(permissionsText({ voces: true, niveles: true, ver: true })).toBe(
      'Voces, niveles y ver la campaña',
    );
    expect(permissionsText({ voces: false, niveles: false, ver: false })).toBe('Solo mandar ideas');
    const zoe = { ...ana, email: 'zoe@x.com', name: 'Zoe' };
    const bea = { ...ana, email: 'bea@x.com', name: 'Bea' };
    expect(sortMembers([zoe, ana, bea]).map((m) => m.name)).toEqual(['Ana', 'Bea', 'Zoe']);
  });

  it('?equipo abre el panel', () => {
    expect(wantsTeam('?equipo')).toBe(true);
    expect(wantsTeam('?equipo=')).toBe(true);
    expect(wantsTeam('?aldea')).toBe(false);
  });
});

describe('el equipo en Firestore', () => {
  it('los campos, en español como en las reglas', () => {
    expect(memberFields({ ...ana, name: '  Ana  ' })).toEqual({
      nombre: 'Ana',
      voces: true,
      niveles: false,
      ver: true,
      alta: 5,
    });
    expect(memberFromDoc({ id: 'ana@x.com', fields: memberFields(ana) })).toEqual(ana);
    // Lo que no tiene lo que debe se deja fuera.
    expect(memberFromDoc({ id: 'ana@x.com', fields: { voces: true } })).toBeNull();
    expect(memberFromDoc({ id: 'no-es-correo', fields: memberFields(ana) })).toBeNull();
  });

  it('invitar, leer la ficha de uno, la lista y quitar', async () => {
    const db = new MemoryFirestore();
    const store = firestoreTeamStore(db);
    await store.save(ana);
    await store.save({ ...ana, email: 'Bea@X.com', name: 'Bea', ver: false });
    expect([...db.docs.keys()].sort()).toEqual(['equipo/ana@x.com', 'equipo/bea@x.com']);
    expect((await store.members()).map((m) => m.name)).toEqual(['Ana', 'Bea']);
    expect(await store.member('ANA@x.com')).toEqual(ana);
    expect(await store.member('nadie@x.com')).toBeNull();
    expect(await store.member('no-es-correo')).toBeNull();
    await store.remove('ana@x.com');
    expect((await store.members()).map((m) => m.name)).toEqual(['Bea']);
  });
});

describe('las reglas del equipo en Firebase', () => {
  it('un 403 de Firestore es que faltan las reglas; lo demás, no', () => {
    expect(missingRules(new FirestoreError(403, 'Missing or insufficient permissions'))).toBe(true);
    expect(missingRules(new FirestoreError(401, 'sin sesión'))).toBe(false);
    expect(missingRules(new FirestoreError(500, 'error'))).toBe(false);
    expect(missingRules(new Error('sin conexión'))).toBe(false);
  });

  it('la página de las reglas en la consola del proyecto', () => {
    expect(rulesConsoleUrl('age-of-serrano')).toBe(
      'https://console.firebase.google.com/project/age-of-serrano/firestore/rules',
    );
    expect(rulesConsoleUrl(null)).toBeNull();
  });
});
