/**
 * Entrées : doigt / souris (pointer events) et clavier, converties en gestes horodatés.
 * Le glissé est détecté au mouvement ; le temps retenu par l'arbitre reste celui du contact.
 */

export interface InputHandler {
  press(timeStamp: number, gesture: 'tap' | 'swipe'): void;
  swipe(timeStamp: number): void;
  release(timeStamp: number): void;
  pause(): void;
}

const TAP_KEYS = new Set(['Space', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyS', 'KeyL', 'Enter']);
const SWIPE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
/** Distance (px CSS) à parcourir pour un glissé. */
export const SWIPE_DISTANCE = 26;

interface Touch {
  x: number;
  y: number;
  swiped: boolean;
}

export class Input {
  private readonly touches = new Map<number, Touch>();
  private readonly keys = new Set<string>();
  private readonly abort = new AbortController();
  enabled = true;

  constructor(
    private readonly surface: HTMLElement,
    private readonly handler: InputHandler,
  ) {
    const o = { signal: this.abort.signal };
    surface.addEventListener('pointerdown', (e) => this.down(e), o);
    surface.addEventListener('pointermove', (e) => this.move(e), o);
    surface.addEventListener('pointerup', (e) => this.up(e), o);
    surface.addEventListener('pointercancel', (e) => this.up(e), o);
    surface.addEventListener('contextmenu', (e) => e.preventDefault(), o);
    window.addEventListener('keydown', (e) => this.keyDown(e), o);
    window.addEventListener('keyup', (e) => this.keyUp(e), o);
    window.addEventListener('blur', () => this.clear(performance.now()), o);
  }

  private down(e: PointerEvent): void {
    if (!this.enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    try {
      this.surface.setPointerCapture(e.pointerId);
    } catch {
      /* pointeur déjà relâché */
    }
    this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, swiped: false });
    this.handler.press(e.timeStamp, 'tap');
  }

  private move(e: PointerEvent): void {
    const t = this.touches.get(e.pointerId);
    if (!t || t.swiped || !this.enabled) return;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) >= SWIPE_DISTANCE) {
      t.swiped = true;
      this.handler.swipe(e.timeStamp);
    }
  }

  private up(e: PointerEvent): void {
    if (!this.touches.delete(e.pointerId)) return;
    if (this.enabled) this.handler.release(e.timeStamp);
  }

  private keyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.enabled) this.handler.pause();
      return;
    }
    const tap = TAP_KEYS.has(e.code);
    const swipe = SWIPE_KEYS.has(e.code);
    if (!tap && !swipe) return;
    e.preventDefault();
    if (e.repeat || this.keys.has(e.code) || !this.enabled) return;
    this.keys.add(e.code);
    this.handler.press(e.timeStamp, swipe ? 'swipe' : 'tap');
  }

  private keyUp(e: KeyboardEvent): void {
    if (!this.keys.delete(e.code)) return;
    if (this.enabled) this.handler.release(e.timeStamp);
  }

  /** Oublie tous les appuis (perte de focus) en signalant les relâchements. */
  clear(timeStamp: number): void {
    const n = this.touches.size + this.keys.size;
    this.touches.clear();
    this.keys.clear();
    for (let i = 0; i < n; i++) this.handler.release(timeStamp);
  }

  dispose(): void {
    this.abort.abort();
  }
}
