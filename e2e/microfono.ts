import type { Page } from '@playwright/test';

/**
 * Un micrófono de mentira (un tono, para que el medidor se mueva) y dos en la
 * lista; las restricciones pedidas quedan en `window.pedido` para mirarlas.
 */
export async function fakeMicrophone(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const devices = [
      { deviceId: 'mesa', groupId: 'a', kind: 'audioinput', label: 'Micrófono de mesa' },
      { deviceId: 'cascos', groupId: 'b', kind: 'audioinput', label: 'Cascos' },
    ];
    let context: AudioContext | null = null;
    const media = navigator.mediaDevices;
    media.enumerateDevices = () =>
      Promise.resolve(devices.map((d) => ({ ...d, toJSON: () => d })) as MediaDeviceInfo[]);
    media.getUserMedia = (constraints) => {
      (window as unknown as { pedido: unknown }).pedido = constraints;
      context ??= new AudioContext();
      void context.resume();
      const tone = context.createOscillator();
      tone.frequency.value = 220;
      const level = context.createGain();
      level.gain.value = 0.3;
      const out = context.createMediaStreamDestination();
      tone.connect(level).connect(out);
      tone.start();
      return Promise.resolve(out.stream);
    };
  });
}

/** Un WAV de un segundo con un tono (el silencio se recorta). */
export function toneWav(): Buffer {
  const rate = 22_050;
  const samples = rate;
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples * 2, 40);
  for (let k = 0; k < samples; k++) {
    buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * k) / rate) * 12000), 44 + k * 2);
  }
  return buffer;
}
