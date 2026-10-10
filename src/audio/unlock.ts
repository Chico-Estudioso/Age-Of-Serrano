type AudioContextConstructor = typeof AudioContext;

/**
 * Safari solo deja sonar audio después de un gesto del usuario.
 * Hay que llamarla dentro del manejador del toque: crea el contexto,
 * reproduce un búfer en silencio y lo reanuda.
 */
export function unlockAudio(): AudioContext | null {
  const legacy = (window as Window & { webkitAudioContext?: AudioContextConstructor })
    .webkitAudioContext;
  const Ctor = typeof AudioContext === 'undefined' ? legacy : AudioContext;
  if (!Ctor) return null;

  const ctx = new Ctor();
  const silence = ctx.createBuffer(1, 1, 22050);
  const source = ctx.createBufferSource();
  source.buffer = silence;
  source.connect(ctx.destination);
  source.start(0);
  if (ctx.state !== 'running') void ctx.resume();
  return ctx;
}
