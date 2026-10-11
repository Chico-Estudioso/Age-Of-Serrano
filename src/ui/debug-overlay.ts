/** Panel de depuración: FPS, coste del tick, unidades y caminos en espera. Se alterna con F3. */
export class DebugOverlay {
  private elapsed = 0;

  constructor(
    private readonly element: HTMLElement,
    visible: boolean,
  ) {
    element.hidden = !visible;
    window.addEventListener('keydown', (e) => {
      if (e.key === 'F3') {
        e.preventDefault();
        element.hidden = !element.hidden;
      }
    });
  }

  /** Llamar cada fotograma; refresca el texto dos veces por segundo. */
  update(
    deltaMs: number,
    info: { fps: number; tickMs: number; units: number; tick: number; waitingPaths: number },
  ): void {
    this.elapsed += deltaMs;
    if (this.element.hidden || this.elapsed < 500) return;
    this.elapsed = 0;
    this.element.textContent =
      `FPS ${Math.round(info.fps)} · tick ${info.tickMs.toFixed(2)} ms · ` +
      `unidades ${info.units} · caminos en espera ${info.waitingPaths} · tick nº ${info.tick}`;
  }
}
