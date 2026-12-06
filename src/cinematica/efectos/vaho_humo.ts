// Vaho y humos (encargo V10): humo de lumbre y carbonera, el humo negro del que se va, virutas de la talla y
// astillas del hachazo. Nada es emisivo salvo el corazón del humo negro. El vaho vive en vaho.ts (V15) y se
// reexporta aquí con sus nombres de siempre.
import { emi, idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { bocanada, mod, pm } from './base';

const A = idx('a'), I = idx('i'), G = idx('G'), C = idx('C');
const K = emi('k'), P = idx('p'), T_ = idx('t'), R = idx('r'), W = idx('w'), M = idx('m');
export { ultimoAliento, vaho, vahoPulso, vahoUno, VIDA_VAHO, type OpcionesFondo, type OpcionesVaho } from './vaho';

export interface OpcionesHumo {
  /** Hasta dónde sube, en px. Por defecto 60. */
  alto?: number;
  /** Cuánto lo tumba el viento al llegar arriba, en px (negativo = a la izquierda). Por defecto 14. */
  deriva?: number;
  /** Bocanadas a la vez. Por defecto 14. */
  n?: number;
  /** Radio al llegar arriba. Por defecto 6. */
  ancho?: number;
  /** 'claro' (leña: `C` y `a`), 'gris' (carbonera: `i` y `G`) o 'negro' (corazón `k` emisivo y orilla `p`). */
  tipo?: 'claro' | 'gris' | 'negro';
  /** 0..1: cuánto humo sale (una lumbre que se apaga echa menos). */
  fuerza?: number;
  semilla?: number;
}
const SIN_HUMO: OpcionesHumo = {};

/** Columna de humo desde (x, y): bocanadas que nacen prietas, crecen, se tumban con el viento y se deshacen. */
export function humo(l: Lienzo, x: number, y: number, t: number, o: OpcionesHumo = SIN_HUMO): void {
  const alto = o.alto ?? 60, deriva = o.deriva ?? 14, n = o.n ?? 14, ancho = o.ancho ?? 6, s = o.semilla ?? 6;
  const fuerza = o.fuerza ?? 1, tipo = o.tipo ?? 'claro', T = t / 1000;
  const c1 = tipo === 'claro' ? C : tipo === 'gris' ? I : K, c2 = tipo === 'claro' ? A : tipo === 'gris' ? G : P;
  // De arriba abajo: las viejas (deshechas) primero y las nuevas (prietas) encima.
  for (let j = n - 1; j >= 0; j--) {
    const a = mod(T * 0.25 + j / n, 1), i = Math.floor(T * 0.25 + j / n) * n + j;
    if (azar(s, i) > fuerza) continue;
    const cx = x + deriva * a * a + Math.sin(a * 5 + azar(s + 1, i) * 6) * (1 + a * 3);
    const cy = y - alto * a * (1.4 - 0.4 * a), r = 2.3 + ancho * a * (0.8 + azar(s + 2, i) * 0.4);
    const den = 16 * (1 - a) * (1 - a * 0.5) + 1;
    bocanada(l, cx, cy, r, c2, den, 0, r * 0.8);
    if (a < 0.45) bocanada(l, cx - 0.5, cy + 0.5, r * 0.6, c1, den, 0, r * 0.5);
  }
}

/**
 * Humo negro (P3.9): `n` jirones que se desprenden de una figura de `w` × `h` con los pies en (x, y) y
 * suben retorciéndose. `p` 0..1: empieza por arriba, a la mitad sale de todo el cuerpo y al final ralea.
 */
export function humoNegro(l: Lienzo, x: number, y: number, t: number, p: number, n = 20, w = 20, h = 60): void {
  if (p <= 0 || p >= 1) return;
  const T = t / 1000;
  for (let i = 0; i < n; i++) {
    const a = mod(T * (0.5 + azar(51, i) * 0.4) + azar(52, i), 1);
    if (azar(53, i + Math.floor(T * 0.7 + azar(52, i)) * 9) > Math.sin(p * 3.1416) * 1.3) continue;
    const desde = azar(54, i) * Math.min(1, p * 2.2);                    // 0 = coronilla, 1 = pies
    const cx = x + (azar(55, i) - 0.5) * w + Math.sin(a * 6 + i) * (2 + a * 5) - a * 6;
    const cy = y - h * (1 - desde) - a * (26 + azar(56, i) * 22), r = 2.2 + a * 3.6;
    bocanada(l, cx, cy, r, P, 15 * (1 - a) + 1);
    if (a < 0.7) bocanada(l, cx, cy, r * 0.75, K, 18 * (1 - a));
  }
}

/**
 * Virutas de la talla (P1.3): `n` rizos de madera que saltan de (x, y) hacia `dir` y caen `caida` px
 * revoloteando. Cada una sale a su tiempo; el ciclo dura 1,4 s. `grande`: rizos de 5 px (plano detalle).
 */
export function virutas(l: Lienzo, x: number, y: number, t: number, n = 8, dir = 1, caida = 34, grande = false): void {
  for (let i = 0; i < n; i++) {
    const a = mod(t / 1400 + i / n + azar(61, i) * 0.07, 1) * 1.6;      // 0..1 vuela; 1..1,6 espera
    if (a >= 1) continue;
    const vx = dir * (5 + azar(62, i) * 9), sx = x + vx * a + Math.sin(a * 11 + i) * 2 * a;
    const sy = y - 3 * Math.sin(a * 3.1416) * (1 - a) + caida * a * a;
    const gira = (Math.floor(a * 9) + i) & 1;
    pm(l, sx, sy, i % 3 === 0 ? W : T_); pm(l, sx + (gira ? 1 : 0), sy + (gira ? 0 : 1), R);
    if (i % 4 === 1 || grande) pm(l, sx + 1, sy + 1, T_);
    if (grande) { pm(l, sx + (gira ? 2 : 0), sy + (gira ? 1 : 2), W); pm(l, sx + (gira ? 2 : -1), sy + (gira ? 0 : 2), R); }
  }
}

/**
 * Astillas del hachazo: `n` trozos que saltan en abanico desde (x, y) hacia `dir` y caen. `edad` = ms
 * desde el golpe; duran 480 ms.
 */
export function astillas(l: Lienzo, x: number, y: number, edad: number, n = 7, dir = 1, semilla = 8, grande = false): void {
  if (edad < 0 || edad >= 480) return;
  const T = edad / 1000;
  for (let i = 0; i < n; i++) {
    const ang = -0.3 - azar(semilla, i) * 1.5, vel = 50 + azar(semilla + 1, i) * 70;
    const sx = x + dir * Math.cos(ang) * vel * T * (i % 3 === 0 ? -0.5 : 1);
    const sy = y + Math.sin(ang) * vel * T + 260 * T * T;
    if (T > 0.3 + azar(semilla + 2, i) * 0.18) continue;
    pm(l, sx, sy, i & 1 ? T_ : W);
    if (i % 3 !== 2 || grande) pm(l, sx - dir, sy + ((Math.floor(edad / 80) + i) & 1), i % 2 ? R : M);
    if (grande) { pm(l, sx + dir, sy, T_); pm(l, sx, sy - 1, W); }
  }
}
