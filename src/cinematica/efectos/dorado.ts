// Lo dorado (encargo V10): la luz de un recuerdo que vuela (punto, halo y estela), las chispas, el
// resplandor del pecho, las motas del amanecer y el filo de contraluz. Todo es emisivo. El hilo, la raíz
// y la lazada están en hilo.ts y se reexportan aquí.
import { luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ALTO as ALTO_, ANCHO as ANCHO_, type Caja, type Lienzo } from '../nucleo/tipos';
import { bocanada, cruz, mod, pm } from './base';
import { enCurva, PT } from './hilo';

export { enCurva, hilo, largoCurva, lazada, lazadaCae, PT, raiz, type OpcionesHilo, type OpcionesLazada } from './hilo';

const ANCHO = ANCHO_, ALTO = ALTO_;
const X = emi('x'), Y = emi('y'), T = emi('t'), O = emi('o'), D = emi('d');

/**
 * Una luz dorada quieta en (x, y). `tam` 0 = chispa de 1 px; 1 = el punto de 5 px con halo (la luz que
 * vuela); 2 = grande (las de P6.10): corazón de 3 × 3, brazos de 2 y halo de 7 px. El halo respira.
 * `radioLuz` > 0 alumbra además lo que tiene cerca (P0.2: 12).
 */
export function luzDorada(l: Lienzo, x: number, y: number, t: number, tam = 1, radioLuz = 0): void {
  if (radioLuz > 0) luzRedonda(l, x, y, radioLuz);
  if (tam <= 0) { pm(l, x, y, Y); return; }
  const late = Math.floor(t / 125) & 3, r = tam >= 2 ? 6.5 : 3.6;
  bocanada(l, x, y, r + (late === 0 ? 1 : 0), O, 6 + (late & 1) * 2);
  bocanada(l, x, y, r * 0.66, O, 99);                                  // aro naranja liso: lo recorta de cualquier fondo
  bocanada(l, x, y, r * 0.5, T, 99);
  bocanada(l, x, y, r * 0.34, Y, 99);
  cruz(l, x, y, X, tam >= 2 ? X : Y);
  if (tam >= 2) {
    pm(l, x - 2, y, Y); pm(l, x + 2, y, Y); pm(l, x, y - 2, Y); pm(l, x, y + 2, Y);
    pm(l, x - 1, y - 1, X); pm(l, x + 1, y - 1, X); pm(l, x - 1, y + 1, X); pm(l, x + 1, y + 1, X);
  }
  if (late === 2) { pm(l, x - (tam + 2), y, T); pm(l, x + tam + 2, y, T); }   // un destello de vez en cuando
}

/**
 * La luz que vuela por una curva (`puntos` = [x, y, x, y…]; `p` 0..1 la recorre) dejando una estela de 5
 * que se apaga: `t`, `t`, `o`, `o`, `d`. Deja en `PT` dónde quedó la cabeza (para ponerle una estampa o
 * una luz). Con `p` fuera de 0..1 no pinta.
 */
export function luzVuela(l: Lienzo, puntos: readonly number[], p: number, t: number, tam = 1, radioLuz = 0): void {
  if (p < 0 || p > 1) return;
  const paso = (tam >= 2 ? 7 : 4.5) / Math.max(20, largoDe(puntos));
  for (let k = 5; k >= 1; k--) {
    const q = p - k * paso;
    if (q < 0) continue;
    enCurva(puntos, q);
    const c = k <= 2 ? T : k <= 4 ? O : D;
    pm(l, PT.x, PT.y, c);
    if (k <= 2 || tam >= 2) { pm(l, PT.x + 1, PT.y, c); pm(l, PT.x, PT.y + 1, k === 1 ? Y : c); }
    if (k === 1 && tam >= 2) cruz(l, PT.x, PT.y, Y, T);
  }
  enCurva(puntos, p);
  const hx = PT.x, hy = PT.y;
  luzDorada(l, hx, hy, t, tam, radioLuz);
  PT.x = hx; PT.y = hy;
}
function largoDe(puntos: readonly number[]): number {
  let s = 0;
  for (let i = 2; i < puntos.length; i += 2) s += Math.abs(puntos[i] - puntos[i - 2]) + Math.abs(puntos[i + 1] - puntos[i - 1]);
  return s;
}

/**
 * Chispas que vuelan de (x0, y0) a (x1, y1) (P6.10: 40; P5.2: una sola, del papel al pecho). `p` 0..1 es
 * el avance del conjunto: cada chispa sale a su tiempo, hace su propio arco y titila. Máximo 40.
 */
export function chispas(
  l: Lienzo, x0: number, y0: number, x1: number, y1: number, p: number, t: number, n = 40, abre = 22, semilla = 13,
): void {
  if (p <= 0 || p >= 1) return;
  const dx = x1 - x0, dy = y1 - y0, largo = Math.hypot(dx, dy) || 1, nx = -dy / largo, ny = dx / largo;
  const cuadro = Math.floor(t / 70), m = Math.min(40, n);
  for (let i = 0; i < m; i++) {
    const sale = m === 1 ? 0 : azar(semilla, i) * 0.55, a = (p - sale) / (m === 1 ? 1 : 0.45);
    if (a <= 0 || a >= 1) continue;
    if (m > 1 && azar(semilla + 1, i + cuadro * 41) < 0.22) continue;       // titila
    const e = a * a * (3 - 2 * a), arco = (azar(semilla + 2, i) - 0.5) * 2 * abre * Math.sin(a * 3.1416);
    const vib = Math.sin(a * 14 + i) * 1.5;
    const sx = x0 + dx * e + nx * (arco + vib), sy = y0 + dy * e + ny * (arco + vib);
    if (i % 6 === 0) cruz(l, sx, sy, X, Y); else pm(l, sx, sy, a < 0.3 ? X : a < 0.7 ? Y : T);
    if (i % 3 === 0) pm(l, sx - dx / largo * 2, sy - dy / largo * 2, O);    // colita
  }
}

/** Pulso de `n` latidos desde `t0`, uno cada `ms`: sube deprisa y baja despacio. 0 fuera de los latidos. */
export function latido(t: number, t0: number, n = 2, ms = 700): number {
  const q = (t - t0) / ms;
  if (q < 0 || q >= n) return 0;
  const k = q - Math.floor(q);
  return k < 0.18 ? k / 0.18 : 1 - (k - 0.18) / 0.82;
}

/**
 * El resplandor del pecho (P3.6): bajo la camisa, a la altura del corazón, una luz dorada que se trasluce.
 * Va tramado para que se siga viendo la tela. `fuerza` 0..1 (úsese con `latido`). Alumbra a su alrededor.
 */
export function resplandorPecho(l: Lienzo, x: number, y: number, fuerza: number, radio = 6): void {
  if (fuerza <= 0.02) return;
  const f = Math.min(1, fuerza), r = radio * (0.55 + 0.45 * f);
  luzRedonda(l, x, y, r * 2.2);
  bocanada(l, x, y, r, O, 3 + f * 5);
  bocanada(l, x, y, r * 0.62, T, 4 + f * 8);
  bocanada(l, x, y, r * 0.3, Y, 6 + f * 10);
  if (f > 0.6) pm(l, x, y, X);
}

export interface OpcionesMotas {
  /** Por defecto 24. */
  cantidad?: number;
  semilla?: number;
  /** Zona de pantalla donde flotan (por defecto, toda). */
  caja?: Caja;
}
const SIN_MOTAS: OpcionesMotas = {};

/**
 * Motas del amanecer (P7.5, P7.6): polvo dorado que flota y sube muy despacio; cada mota se enciende, brilla
 * y se apaga a su ritmo. De PANTALLA (no mira la cámara).
 */
export function motas(l: Lienzo, t: number, o: OpcionesMotas = SIN_MOTAS): void {
  const n = Math.min(60, o.cantidad ?? 24), s = o.semilla ?? 17, T_ = t / 1000, c = o.caja;
  const x0 = c ? c.x : 0, y0 = c ? c.y : 0, w = c ? c.w : ANCHO, h = c ? c.h : ALTO;
  for (let i = 0; i < n; i++) {
    const fase = mod(T_ * (0.22 + azar(s + 2, i) * 0.2) + azar(s + 3, i), 1);
    if (fase > 0.8) continue;                                           // apagada
    const sx = x0 + mod(azar(s, i) * w + Math.sin(T_ * 0.5 + i) * 5 + T_ * 2.5, w);
    const sy = y0 + mod(azar(s + 1, i) * h - T_ * (3 + azar(s + 4, i) * 5), h);
    const brilla = fase > 0.3 && fase < 0.5;
    pmPantalla(l, sx, sy + 1, O); pmPantalla(l, sx, sy, brilla ? X : fase < 0.15 || fase > 0.65 ? O : Y);   // el naranja de abajo la despega de un cielo claro
    if (brilla && i % 2 === 0) { pmPantalla(l, sx - 1, sy, Y); pmPantalla(l, sx + 1, sy, Y); pmPantalla(l, sx, sy - 1, Y); pmPantalla(l, sx, sy + 1, Y); pmPantalla(l, sx, sy + 2, O); }
  }
}
function pmPantalla(l: Lienzo, x: number, y: number, v: number): void {
  const sx = Math.floor(x), sy = Math.floor(y);
  if (sx >= 0 && sx < ANCHO && sy >= 0 && sy < ALTO) l.pix[sy * ANCHO + sx] = v;
}

const ANTES = new Uint8Array(ANCHO * ALTO);
/** Guarda el cuadro tal como está (solo el fondo): llámala ANTES de pintar las figuras que llevarán filo. */
export function filoAntes(l: Lienzo): void {
  ANTES.set(l.pix);
}
/**
 * Filo dorado de contraluz (P7.3, P7.5): a todo lo pintado desde `filoAntes` se le pone 1 px `y` emisivo en
 * el borde que mira al sol. `lado` +1 = el sol está a la derecha; −1, a la izquierda. Con `arriba`, también
 * el borde de arriba (en `t`). `caja` limita la zona (de pantalla).
 */
export function filoDorado(l: Lienzo, lado: -1 | 1, arriba = false, caja?: Caja): void {
  const pix = l.pix, x0 = Math.max(1, caja ? caja.x : 1), x1 = Math.min(ANCHO - 1, caja ? caja.x + caja.w : ANCHO - 1);
  const y0 = Math.max(1, caja ? caja.y : 1), y1 = Math.min(ALTO, caja ? caja.y + caja.h : ALTO);
  for (let sy = y0; sy < y1; sy++) {
    for (let sx = x0, i = sy * ANCHO + x0; sx < x1; sx++, i++) {
      if (pix[i] === ANTES[i]) continue;                                // no es figura
      if (pix[i + lado] === ANTES[i + lado]) pix[i] = Y;
      else if (arriba && pix[i - ANCHO] === ANTES[i - ANCHO]) pix[i] = T;
    }
  }
}
