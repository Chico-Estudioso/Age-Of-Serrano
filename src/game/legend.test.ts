import { describe, expect, it } from 'vitest';
import { CATALOG } from '../data/catalog';
import { type Legend, legendOf } from './legend';

const fact = (legend: Legend | null, label: string) =>
  legend?.facts.find((f) => f.label === label)?.value;

describe('fichas de unidades, edificios y recursos', () => {
  it('un edificio dice qué se deja en él, qué entrena y cuánto cuesta', () => {
    const center = legendOf(CATALOG, 'centro-urbano');
    expect(center).toMatchObject({ name: 'Centro urbano', role: 'Edificio' });
    expect(fact(center, 'Acepta')).toBe('Oro, madera y comida');
    expect(fact(center, 'Entrena')).toBe('Aldeano');
    expect(center?.summary).toMatch(/^Aquí se deja oro, madera y comida/);
    // Los héroes, aparte.
    expect(fact(center, 'Héroes')).toContain('Durotan');

    const house = legendOf(CATALOG, 'casa');
    expect(fact(house, 'Acepta')).toBe('No se deja nada');
    expect(fact(house, 'Población')).toMatch(/^\+\d+$/);
    expect(fact(house, 'Coste')).toBe('25 madera');
  });

  it('el mercado dice qué compra y vende, y cómo cambian los precios', () => {
    const market = legendOf(CATALOG, 'mercado');
    expect(market?.summary).toBe('Compra y vende comida y madera por oro.');
    expect(fact(market, 'Comercio')).toBe(
      'De 100 en 100; cada compra sube el precio y cada venta lo baja, para todos',
    );
    expect(fact(market, 'Edad')).toBe('Nueva Era');
  });

  it('con una raza, el cuartel entrena solo lo de esa raza', () => {
    const all = fact(legendOf(CATALOG, 'cuartel'), 'Entrena');
    const sergones = fact(legendOf(CATALOG, 'cuartel', 'sergones'), 'Entrena');
    expect(all).toContain('Can');
    expect(sergones).toContain('Soldado');
    expect(sergones).not.toContain('Can');
  });

  it('una tropa dice qué es, contra qué es fuerte y débil y sus números', () => {
    const lancer = legendOf(CATALOG, 'lancero');
    expect(lancer?.role).toBe('Lanceros de los Sergones');
    expect(lancer?.summary).toMatch(/cuerpo a cuerpo; fuerte contra caballería; débil contra/);
    expect(fact(lancer, 'Fuerte contra')).toMatch(/^caballería \(×\d/);
    expect(fact(lancer, 'Se entrena en')).toBe('Cuartel');
    expect(fact(lancer, 'Vida')).toBe(String(CATALOG.units.lancero!.hp));

    const pistol = legendOf(CATALOG, 'pistolero');
    expect(pistol?.summary).toMatch(/^Ataca a distancia/);
    expect(fact(pistol, 'Ataque')).toMatch(/alcance 5$/);
    expect(fact(pistol, 'Edad')).toBe('Nueva Era');
  });

  it('el sanador no pelea, cura; el templo entrena el sanador y la criatura de cada raza', () => {
    const healer = legendOf(CATALOG, 'sanitas');
    expect(healer?.summary).toMatch(/^No pelea: cura a los tuyos; débil contra/);
    expect(fact(healer, 'Cura')).toMatch(
      /^3 de vida cada 1,5 s al más herido de los tuyos a 3 casillas/,
    );
    expect(fact(healer, 'Se entrena en')).toBe('Templo');
    expect(fact(legendOf(CATALOG, 'templo', 'querberos'), 'Entrena')).toBe(
      'Matasanos y Sevillista',
    );
    expect(fact(legendOf(CATALOG, 'templo', 'lohloboh'), 'Entrena')).toBe('Üngüentista y Cerberin');
  });

  it('las criaturas del templo: grandes, desde la Etapa Serrana y con lo suyo de cada raza', () => {
    const quejo = legendOf(CATALOG, 'quejo');
    expect(quejo?.role).toBe('Criatura de los Sergones');
    expect(fact(quejo, 'Se entrena en')).toBe('Templo');
    expect(fact(quejo, 'Edad')).toBe('Etapa Serrana');
    expect(fact(quejo, 'Población')).toBe('3');
    expect(fact(quejo, 'Especial')).toBe('cada 3 golpes, pega ×1,5 y aturde 1 s');
    expect(fact(legendOf(CATALOG, 'cerberin'), 'En área')).toBe('50 % a 1,2 casillas');
    expect(fact(legendOf(CATALOG, 'sevillista'), 'Roba vida')).toBe(
      'se cura el 50 % del daño que hace',
    );
    expect(legendOf(CATALOG, 'antropomorfo')?.summary).toMatch(/^Ataca a distancia/);
  });

  it('el ariete solo ataca edificios; la catapulta, de lejos, en área y no a lo que tiene encima', () => {
    const ram = legendOf(CATALOG, 'ariete');
    expect(ram?.role).toBe('Asedio');
    expect(ram?.summary).toMatch(
      /^Solo ataca edificios; fuerte contra edificio; débil contra caballería/,
    );
    expect(fact(ram, 'Objetivos')).toBe('Solo edificios');
    expect(fact(ram, 'Se entrena en')).toBe('Taller de asedio');
    expect(fact(ram, 'Edad')).toBe('Etapa Serrana');

    const catapult = legendOf(CATALOG, 'catapulta');
    expect(catapult?.summary).toMatch(/^Ataca a distancia/);
    expect(fact(catapult, 'Ataque')).toMatch(/alcance 7$/);
    expect(fact(catapult, 'Alcance mínimo')).toBe('2,5 casillas: no tira a lo que tiene encima');
    expect(fact(catapult, 'En área')).toBe('50 % a 1,2 casillas');
    expect(fact(catapult, 'Objetivos')).toBeUndefined();
  });

  it('la fortaleza dice cuántas flechas tira y lo que investiga', () => {
    const fort = legendOf(CATALOG, 'fortaleza');
    expect(fact(fort, 'Flechas')).toBe('4 por andanada: a su objetivo y a los de alrededor');
    expect(fact(fort, 'Edad')).toBe('Futuro Arcano');
    expect(fact(legendOf(CATALOG, 'torre'), 'Flechas')).toBeUndefined();
  });

  it('la tropa de élite de cada raza sale de la fortaleza en el Futuro Arcano', () => {
    const bull = legendOf(CATALOG, 'buen-bull');
    expect(bull?.role).toBe('Caballería de los Sergones');
    expect(fact(bull, 'Se entrena en')).toBe('Fortaleza');
    expect(fact(bull, 'Edad')).toBe('Futuro Arcano');
    expect(fact(bull, 'Especial')).toBe('cada 3 golpes, pega ×1,5 y empuja 1,5 casillas');
    expect(fact(legendOf(CATALOG, 'carcelero-de-bestias'), 'Especial')).toBe(
      'cada 4 golpes, aturde 1,5 s',
    );
    expect(fact(legendOf(CATALOG, 'poseido'), 'Roba vida')).toBe(
      'se cura el 30 % del daño que hace',
    );
    expect(fact(legendOf(CATALOG, 'phosmiko'), 'En área')).toBe('40 % a 1 casilla');
    expect(fact(legendOf(CATALOG, 'fortaleza', 'querberos'), 'Entrena')).toBe(
      'Poseido y Portador de brasas',
    );
  });

  it('el aldeano recoge y construye; un héroe dice sus habilidades', () => {
    const villager = legendOf(CATALOG, 'aldeano');
    expect(villager?.role).toBe('Trabajador');
    expect(villager?.summary).toMatch(/^Recoge .* y construye\.$/);
    expect(fact(villager, 'Construye')).toContain('Casa');

    const hero = legendOf(CATALOG, 'durotan');
    expect(hero?.role).toBe('Héroe de los Sergones');
    expect(hero?.summary).toMatch(/^Único/);
  });

  it('animales, mascotas y recursos', () => {
    expect(legendOf(CATALOG, 'ciervo')?.summary).toMatch(/^Se caza y da \d+ de comida\.$/);
    expect(legendOf(CATALOG, 'cabra')?.role).toBe('Ganado');
    expect(legendOf(CATALOG, 'gansito')?.role).toBe('Mascota');
    const tree = legendOf(CATALOG, 'arbol');
    expect(tree).toMatchObject({ role: 'Recurso', summary: 'Da madera.' });
    expect(fact(tree, 'Da')).toBe('100 de madera');
    expect(fact(tree, 'Lo recoge')).toContain('Aldeano');
    expect(legendOf(CATALOG, 'no-existe')).toBeNull();
  });

  it('un adorno dice que no da nada y si deja pasar', () => {
    const crystals = legendOf(CATALOG, 'cristales');
    expect(crystals).toMatchObject({
      role: 'Adorno',
      summary: 'No da nada ni se recoge: solo adorna el mapa y no deja pasar.',
    });
    expect(fact(crystals, 'Paso')).toBe('No se puede pasar');
  });

  it('el asentamiento dice qué se construye encima, y el centro urbano, dónde', () => {
    const site = legendOf(CATALOG, 'asentamiento');
    expect(site).toMatchObject({
      role: 'Asentamiento',
      summary:
        'Aquí se puede construir un centro urbano desde la Nueva Era. Si cae, el sitio vuelve a quedar libre.',
    });
    expect(fact(site, 'Se construye')).toBe('Centro urbano');
    const center = legendOf(CATALOG, 'centro-urbano');
    expect(fact(center, 'Dónde')).toBe('Solo encima de un asentamiento abandonado');
    expect(fact(center, 'Coste')).toBe('200 oro y 300 madera');
  });

  it('todo lo del catálogo tiene ficha, con su resumen', () => {
    const kinds = [
      ...Object.keys(CATALOG.units),
      ...Object.keys(CATALOG.buildings),
      ...Object.keys(CATALOG.nodes),
    ];
    for (const kind of kinds) {
      const legend = legendOf(CATALOG, kind);
      expect(legend?.summary.length, kind).toBeGreaterThan(5);
      expect(legend?.facts.length, kind).toBeGreaterThan(0);
    }
  });
});
