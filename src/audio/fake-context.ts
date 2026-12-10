/**
 * Contexto de Web Audio de mentira, solo para los tests (en Node no hay audio):
 * guarda lo que se programa en cada nodo y deja avanzar el reloj a mano.
 */

class FakeParam {
  value = 0;
  readonly events: [string, number, number][] = [];

  setValueAtTime(v: number, t: number): this {
    this.events.push(['set', v, t]);
    return this;
  }

  linearRampToValueAtTime(v: number, t: number): this {
    this.events.push(['linear', v, t]);
    return this;
  }

  setValueCurveAtTime(values: Float32Array, t: number, duration: number): this {
    if (values.length < 2 || !(duration > 0)) throw new RangeError('curva de menos de dos valores');
    this.events.push(
      ['curve', values.length, t],
      ['curve-end', values[values.length - 1]!, t + duration],
    );
    return this;
  }

  cancelScheduledValues(t: number): this {
    this.events.push(['cancel', 0, t]);
    return this;
  }

  exponentialRampToValueAtTime(v: number, t: number): this {
    // Como el de verdad: una rampa exponencial no puede llegar a 0 ni a negativos.
    if (!(v > 0)) throw new RangeError('rampa exponencial a un valor no positivo');
    this.events.push(['exp', v, t]);
    return this;
  }
}

class FakeNode {
  connections: FakeNode[] = [];

  connect<T extends FakeNode>(node: T): T {
    this.connections.push(node);
    return node;
  }

  disconnect(): void {
    this.connections = [];
  }
}

class FakeGain extends FakeNode {
  readonly gain = new FakeParam();
}

class FakeSource extends FakeNode {
  started: number | null = null;
  stopped: number | null = null;
  ended = false;
  onended: (() => void) | null = null;

  start(when = 0): void {
    this.started = when;
  }

  stop(when = 0): void {
    this.stopped = when;
  }
}

class FakeOscillator extends FakeSource {
  type = 'sine';
  readonly frequency = new FakeParam();
}

class FakeBufferSource extends FakeSource {
  buffer: unknown = null;
  loop = false;
  offset = 0;

  override start(when = 0, offset = 0): void {
    super.start(when);
    this.offset = offset;
  }
}

class FakeFilter extends FakeNode {
  type = 'lowpass';
  readonly frequency = new FakeParam();
  readonly Q = new FakeParam();
}

class FakePanner extends FakeNode {
  readonly pan = new FakeParam();
}

class FakeCompressor extends FakeNode {
  readonly threshold = new FakeParam();
  readonly knee = new FakeParam();
  readonly ratio = new FakeParam();
  readonly attack = new FakeParam();
  readonly release = new FakeParam();
}

export class FakeAudioContext {
  currentTime = 0;
  /** Cerrado con close(): ya no suena nada. */
  closed = false;
  readonly sampleRate = 8000;
  readonly destination = new FakeNode();
  readonly sources: FakeSource[] = [];
  readonly gains: FakeGain[] = [];
  readonly panners: FakePanner[] = [];

  createGain(): FakeGain {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  }

  createOscillator(): FakeOscillator {
    const osc = new FakeOscillator();
    this.sources.push(osc);
    return osc;
  }

  createBufferSource(): FakeBufferSource {
    const source = new FakeBufferSource();
    this.sources.push(source);
    return source;
  }

  createBiquadFilter(): FakeFilter {
    return new FakeFilter();
  }

  createDynamicsCompressor(): FakeCompressor {
    return new FakeCompressor();
  }

  createStereoPanner(): FakePanner {
    const panner = new FakePanner();
    this.panners.push(panner);
    return panner;
  }

  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }

  resume(): Promise<void> {
    return Promise.resolve();
  }

  close(): Promise<void> {
    this.closed = true;
    return Promise.resolve();
  }

  /** Avanza el reloj y acaba lo que ya ha dejado de sonar. */
  advance(seconds: number): void {
    this.currentTime += seconds;
    for (const source of this.sources) {
      if (source.ended || source.stopped === null || source.stopped > this.currentTime) continue;
      source.ended = true;
      source.onended?.();
    }
  }

  /** Como lo espera el código de verdad. */
  asContext(): BaseAudioContext {
    return this as unknown as BaseAudioContext;
  }
}
