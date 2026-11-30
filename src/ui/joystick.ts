// Joystick flotante (design/ux.md §2): aparece donde se apoya el pulgar en la mitad inferior.
// Pointer Events con setPointerCapture; un solo dedo; se suelta con pointerup, pointercancel,
// lostpointercapture, blur y visibilitychange.
import type { Input } from '../game/tipos';

/** Medidas en puntos CSS, de ux.md §2.1. */
const RADIO = 56;
const ZONA_MUERTA = 8;
const TOPE_ANALOGICO = 34;
const MARGEN = 24;

export interface Joystick {
  readonly input: Input;
  /** Suelta el joystick (al abrir una carta o pausar). */
  release(): void;
  /** En la arena el joystick solo vive en la mitad izquierda (el pulgar derecho es de los botones). */
  limitarIzquierda(on: boolean): void;
}

export function createJoystick(root: HTMLElement): Joystick {
  const zone = document.createElement('div');
  zone.className = 'joy-zone';
  const base = document.createElement('div');
  base.className = 'joy-base';
  const knob = document.createElement('div');
  knob.className = 'joy-knob';
  base.appendChild(knob);
  const ghost = document.createElement('div'); // joystick fantasma hasta que se use por primera vez
  ghost.className = 'joy-ghost';
  root.append(zone, base, ghost);

  const input: Input = { dx: 0, dy: 0 };
  let id: number | null = null;
  let bx = 0, by = 0;
  let izquierda = false;

  const show = (v: boolean): void => { base.classList.toggle('on', v); };

  function release(): void {
    id = null;
    input.dx = 0;
    input.dy = 0;
    show(false);
  }

  function move(cx: number, cy: number): void {
    let dx = cx - bx, dy = cy - by;
    const d = Math.hypot(dx, dy);
    if (d > RADIO) { // la base se arrastra detrás del dedo
      bx = cx - (dx / d) * RADIO;
      by = cy - (dy / d) * RADIO;
      dx = cx - bx; dy = cy - by;
    }
    const dist = Math.min(d, RADIO);
    const mag = dist <= ZONA_MUERTA ? 0 : Math.min(1, (dist - ZONA_MUERTA) / (TOPE_ANALOGICO - ZONA_MUERTA));
    const len = Math.hypot(dx, dy) || 1;
    input.dx = (dx / len) * mag;
    input.dy = (dy / len) * mag;
    const r = root.getBoundingClientRect();
    base.style.transform = `translate(${bx - r.left - RADIO}px, ${by - r.top - RADIO}px)`;
    const k = Math.min(Math.hypot(dx, dy), RADIO);
    knob.style.transform = `translate(${(dx / len) * k}px, ${(dy / len) * k}px)`;
  }

  zone.addEventListener('pointerdown', e => {
    if (id !== null) return; // un solo dedo
    e.preventDefault();
    id = e.pointerId;
    const r = root.getBoundingClientRect();
    const lim = izquierda ? zone.getBoundingClientRect() : r;
    bx = Math.min(lim.right - MARGEN - RADIO, Math.max(r.left + MARGEN + RADIO, e.clientX));
    by = Math.min(r.bottom - 8 - RADIO, e.clientY);
    try { zone.setPointerCapture(e.pointerId); } catch { /* el puntero ya no existe */ }
    show(true);
    ghost.hidden = true;
    move(e.clientX, e.clientY);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === id) move(e.clientX, e.clientY); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    zone.addEventListener(t, e => { if (e.pointerId === id) release(); });
  }
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });

  const limitarIzquierda = (on: boolean): void => {
    izquierda = on;
    zone.classList.toggle('joy-izquierda', on);
    release();
  };

  return { input, release, limitarIzquierda };
}
