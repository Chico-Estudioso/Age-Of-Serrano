/** Evento de puntero normalizado (ratón, dedo o lápiz), en píxeles CSS del lienzo. */
export interface PointerInput {
  kind: 'down' | 'move' | 'up' | 'cancel';
  id: number;
  pointerType: 'mouse' | 'touch' | 'pen';
  /** 0 izquierdo, 1 central, 2 derecho (solo ratón). */
  button: number;
  x: number;
  y: number;
  /** Milisegundos. */
  t: number;
  shift: boolean;
}

export interface WheelInput {
  kind: 'wheel';
  x: number;
  y: number;
  deltaY: number;
}

/**
 * Acciones abstractas: ratón y táctil producen las mismas. El juego decide qué
 * hacer con ellas (seleccionar, ordenar, mover la cámara…).
 */
export type InputAction =
  /** Clic o toque. `contextual`: en táctil, si no hay unidad propia debajo es una orden. */
  | { type: 'tap'; x: number; y: number; additive: boolean; contextual: boolean }
  /** Doble clic o doble toque: todas las del mismo tipo en pantalla. */
  | { type: 'doubleTap'; x: number; y: number }
  /** Mantener pulsado (táctil): añadir o quitar de la selección. */
  | { type: 'longPress'; x: number; y: number }
  /** Caja de selección; `final` al soltar, antes solo es para dibujarla. */
  | {
      type: 'box';
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      additive: boolean;
      final: boolean;
    }
  /** Caja cancelada (por ejemplo, al poner un segundo dedo). */
  | { type: 'boxCancel' }
  /** Clic derecho: orden inteligente. */
  | { type: 'command'; x: number; y: number }
  /** Mover la cámara, en píxeles de pantalla. */
  | { type: 'pan'; dx: number; dy: number }
  /** Zoom alrededor de un punto de pantalla; factor > 1 acerca. */
  | { type: 'zoom'; factor: number; x: number; y: number };
