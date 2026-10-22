import { describe, expect, it } from 'vitest';
import { mediaPaths, portraitImageUrl, voiceUrl } from '../data/characters';
import { dialogLines, readingTime } from './dialog-text';

const script = {
  characters: [{ id: 'abuela', name: 'La abuela', portrait: { unit: 'aldeano', team: 'verde' } }],
  dialogs: [
    {
      id: 'intro',
      name: 'Al llegar',
      lines: [
        { character: 'narrador', text: 'Amanece en el valle.', audio: 'intro-01' },
        { character: 'abuela', text: '¡Ya era hora!', audio: null },
        { character: 'nadie', text: '¿Quién soy?', audio: null },
      ],
    },
  ],
};

describe('diálogos en la partida', () => {
  it('cada línea con el nombre y el retrato de quien habla', () => {
    expect(dialogLines(script, 'intro')).toEqual([
      { name: 'Narrador', portrait: null, text: 'Amanece en el valle.', audio: 'intro-01' },
      {
        name: 'La abuela',
        portrait: { unit: 'aldeano', team: 'verde' },
        text: '¡Ya era hora!',
        audio: null,
      },
      // Si no se encuentra (no debería: el mapa no carga), se ve su id.
      { name: 'nadie', portrait: null, text: '¿Quién soy?', audio: null },
    ]);
    expect(dialogLines(script, 'otro')).toEqual([]);
  });

  it('sin audio, el tiempo de lectura crece con el texto, entre 2,5 y 9 s', () => {
    expect(readingTime('Hola')).toBe(2500);
    expect(readingTime('x'.repeat(60))).toBe(1200 + 55 * 60);
    expect(readingTime('x'.repeat(300))).toBe(9000);
  });

  it('las voces y los retratos dibujados van en public/, fuera de lo que genera npm run art', () => {
    expect(voiceUrl('mision-1-intro-01')).toBe('voces/mision-1-intro-01.m4a');
    expect(voiceUrl(null)).toBeNull();
    expect(portraitImageUrl('abuela')).toBe('retratos/abuela.png');
  });
});

describe('archivos de los diálogos', () => {
  it('la voz de cada línea y el retrato dibujado de quien habla, sin repetir', () => {
    const local = [
      { id: 'abuela', name: 'Abuela', portrait: { image: 'abuela' } },
      { id: 'vigia', name: 'Vigía', portrait: { unit: 'aldeano', team: 'azul' } },
    ];
    const dialogs = [
      {
        lines: [
          { character: 'abuela', audio: 'a-01' },
          { character: 'abuela', audio: null },
          { character: 'vigia', audio: 'a-02' },
          { character: 'narrador', audio: 'a-01' },
        ],
      },
    ];
    expect(mediaPaths(dialogs, local)).toEqual([
      'retratos/abuela.png',
      'voces/a-01.m4a',
      'voces/a-02.m4a',
    ]);
  });
});
