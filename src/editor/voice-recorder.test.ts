import { describe, expect, it } from 'vitest';
import { recordingExtension } from './voice-recorder';

describe('grabar voces en el editor', () => {
  it('la extensión del archivo según lo que graba el navegador', () => {
    expect(recordingExtension('audio/webm;codecs=opus')).toBe('webm');
    expect(recordingExtension('audio/mp4')).toBe('m4a');
    expect(recordingExtension('audio/ogg; codecs=opus')).toBe('ogg');
    expect(recordingExtension('')).toBe('webm');
  });
});
