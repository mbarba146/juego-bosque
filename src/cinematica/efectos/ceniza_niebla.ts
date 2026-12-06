// Ceniza, niebla y detalles (encargo V10): la ceniza que el viento se lleva a la izquierda, las bandas de
// niebla tramada que se abren al paso, el destello del disparo, la lágrima y el agua del vaso.
import { camX, camY } from '../nucleo/bufer';
import { luzRedonda } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, type Lienzo } from '../nucleo/tipos';
import { AJUSTES } from '../tiempo/camara';
import { bocanada, mod, pm } from './base';

const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_;
const G = idx('G'), I = idx('i'), F = idx('F'), A = idx('a'), K = idx('k'), C = idx('C');
const X = idx('x'), J = idx('j'), Q = idx('Q'), L = idx('L'), AZ = idx('A');
const EX = emi('x'), EY = emi('y'), EO = emi('o');
export const MAX_GRANOS = 30;
const GRANO = [G, I, F, A, K, I];

/**
 * Ceniza que el viento se lleva (P6.11): `n` granos (máximo 30) que se sueltan de una figura de `w` × `h`
 * con los pies en (x, y) y se van hacia `dir` (−1 = izquierda), primero despacio y luego arrastrados.
 * `p` 0..1 es el avance: se deshace de arriba abajo. Complementa `disolver` de V06 (que deshace la silueta).
 */
export function ceniza(l: Lienzo, x: number, y: number, p: number, t: number, n = 30, w = 20, h = 40, dir = -1): void {
  if (p <= 0 || p >= 1) return;
  const m = Math.min(MAX_GRANOS, n), cuadro = Math.floor(t / 90);
  for (let i = 0; i < m; i++) {
    const alto = azar(81, i), sale = alto * 0.36 + azar(82, i) * 0.1, a = (p - sale) / 0.54;   // arriba sale antes
    if (a <= 0 || a >= 1) continue;
    if (a > 0.75 && ((cuadro + i) & 1)) continue;                       // al final titila y desaparece
    const vuelo = a * a * (60 + azar(83, i) * 50) + a * 8;
    const sx = x + (azar(84, i) - 0.5) * w + dir * vuelo;
    const sy = y - (1 - alto) * h + Math.sin(a * 7 + i) * 3 * a - a * (4 + azar(85, i) * 14) + a * a * 10;
    const c = GRANO[i % 6];
    pm(l, sx, sy, c);
    if (i % 2 === 0 && a < 0.7) pm(l, sx - dir, sy, c);                 // la mitad, de 2 px
    if (i % 5 === 0 && a > 0.3) pm(l, sx - dir * 3, sy + 1, A);         // y un rastro claro
  }
}

/** Onda de la niebla (128 px de periodo), en 0..255. */
const ONDA = new Uint8Array(128);
for (let i = 0; i < 128; i++) ONDA[i] = Math.round((Math.sin((i / 128) * 6.2832) * 0.6 + Math.sin((i / 128) * 18.85 + 1) * 0.4 + 1) * 127);
const CLAVES_NIEBLA = [X, J, A];

export interface OpcionesNiebla {
  /** 0..1: 1 = niebla cerrada; baja en 6 pasos (5/6, 4/6…) para disolverla (P7.2). */
  densidad?: number;
  /** Centro de la abertura (x del mundo): la niebla se aparta a su alrededor. */
  abreX?: number;
  /** Media anchura de la abertura en px (P4.4: 12; P7.2: 20). 0 = cerrada. */
  abre?: number;
  /** La niebla empieza en esta x del mundo y espesa hacia la derecha en 40 px (un muro al borde del decorado). */
  desdeX?: number;
}
const SIN_NIEBLA: OpcionesNiebla = {};

/**
 * Niebla en 3 bandas horizontales entre y0 y y1: cada banda es espesa en su centro y se deshilacha en los
 * bordes, ondea y se desliza a su velocidad. Tramada (Bayer anclado al mundo), sin transparencias.
 * La abertura es un hueco de bordes suaves alrededor de `abreX`.
 */
export function niebla(l: Lienzo, y0: number, y1: number, t: number, o: OpcionesNiebla = SIN_NIEBLA): void {
  const den = (o.densidad ?? 1) * 30, abre0 = o.abre ?? 0, ox = camX(l), oy = camY(l), pix = l.pix;
  if (den <= 0) return;
  const cx = (o.abreX ?? -999) - ox, x0 = o.desdeX === undefined ? -9999 : o.desdeX - ox, alto = (y1 - y0) / 3;
  const s0 = Math.max(0, Math.floor(y0) - oy), s1 = Math.min(ALTO, Math.floor(y1) - oy), T = t / 1000;
  for (let sy = s0; sy < s1; sy++) {
    const f = (sy + oy - y0) / alto, b = Math.min(2, Math.floor(f)), u = f - b;
    const cuerpo = Math.sin(u * 3.1416), fila = ((sy + oy) & 3) * 4, c = CLAVES_NIEBLA[b];
    const corre = Math.floor(T * (5 + b * 4)) + b * 37 + ox, sube = sy * 2 + Math.floor(T * 3);
    const abre = abre0 <= 0 ? -99 : abre0 + Math.sin((sy + oy) * 0.09 + b) * 3;      // la abertura, de orillas blandas
    for (let sx = Math.max(0, Math.floor(x0)); sx < ANCHO; sx++) {
      let d = den * cuerpo * cuerpo * (0.12 + (ONDA[(sx + corre) & 127] + ONDA[(sx * 2 + sube) & 127]) * 0.0017);
      const lejos = Math.abs(sx - cx) - abre;
      if (lejos < 0) continue;
      if (lejos < 16) d *= lejos * 0.0625;
      if (sx - x0 < 40) d *= (sx - x0) * 0.025;
      if (d >= 2 && BAYER[fila + ((sx + ox) & 3)] < d) pix[sy * ANCHO + sx] = c;   // sin la rejilla de puntos sueltos
    }
  }
}

/**
 * Destello del disparo (P5.5, P5.6) en la boca del cañón (x, y), hacia `dir`. `edad` = ms desde el tiro:
 * 100 ms de fogonazo (estrella blanca y amarilla que alumbra 60 px) y luego 500 ms de humo. Con movimiento
 * reducido no hay fogonazo ni luz: solo el humo.
 */
export function destelloDisparo(l: Lienzo, x: number, y: number, edad: number, dir = 1, reducido: boolean = AJUSTES.reducido): void {
  if (edad < 0 || edad >= 600) return;
  if (edad < 100 && !reducido) {
    const g = edad < 50 ? 1 : 0.6;
    luzRedonda(l, x, y, 60 * g);
    for (let j = 0; j < 12 * g; j++) {                                  // lengua hacia adelante y cuatro puntas
      pm(l, x + dir * j, y, j < 7 ? EX : EY); pm(l, x + dir * j, y - 1, j < 4 ? EX : j < 8 ? EY : EO);
      pm(l, x + dir * j, y + 1, j < 4 ? EX : j < 8 ? EY : EO);
      if (j < 6) { pm(l, x + dir * j * 0.7, y - j, j < 3 ? EY : EO); pm(l, x + dir * j * 0.7, y + j, j < 3 ? EY : EO); }
      if (j < 4) { pm(l, x + dir * (2 + j), y - 2, EY); pm(l, x + dir * (2 + j), y + 2, EY); pm(l, x - dir * j * 0.5, y - j, EO); }
    }
    return;
  }
  const a = edad / 600;
  bocanada(l, x + dir * (6 + a * 10), y - a * 9, 2.5 + a * 5, A, 15 * (1 - a) + 1, 2);
  if (a < 0.5) bocanada(l, x + dir * (4 + a * 6), y - a * 4, 2 + a * 3, C, 16 * (1 - a * 1.6), 3);
}

/**
 * Lágrima (P6.10): nace en el ojo (x, y), baja `largo` px por la mejilla y gotea. `p` 0..1: hasta 0,25 se
 * forma; hasta 0,85 corre dejando la mejilla mojada; después cae y se pierde. Sube su luz para verse.
 */
export function lagrima(l: Lienzo, x: number, y: number, p: number, largo = 6): void {
  if (p <= 0 || p >= 1) return;
  if (p < 0.25) { pm(l, x, y, p < 0.12 ? L : X, 4); return; }
  const corre = Math.min(1, (p - 0.25) / 0.6), baja = Math.floor(corre * largo);
  for (let j = 0; j < baja; j++) if ((baja - j) < 4) pm(l, x, y + j, Q, 4);   // el rastro: los últimos 3 px
  if (p < 0.85) { pm(l, x, y + baja, X, 4); return; }
  const cae = (p - 0.85) / 0.15;
  pm(l, x, y + largo + cae * cae * 6, cae < 0.6 ? X : L, 4);
}

/**
 * Agua dentro de un vaso (P3.3): llena la caja (x, y, w, h) hasta `nivel` 0..1 desde abajo. El agua es el
 * único azul claro del cuadro: `Q` con el fondo `A`, la superficie `L` y un brillo que la recorre.
 */
export function agua(l: Lienzo, x: number, y: number, w: number, h: number, nivel: number, t: number): void {
  const alto = Math.round(h * Math.max(0, Math.min(1, nivel)));
  if (alto <= 0) return;
  const top = y + h - alto, brillo = Math.floor(mod(t / 180, w + 6)) - 3, tiembla = Math.floor(t / 250) & 1;
  for (let j = 0; j < alto; j++) {
    for (let i = 0; i < w; i++) {
      const sup = j === 0, c = sup ? ((i + tiembla) % 5 === 0 ? X : L) : j === alto - 1 ? AZ : i === 1 && j > 1 && j < alto - 2 ? L : Q;
      pm(l, x + i, top + j, sup && (i === brillo || i === brillo + 1) ? X : c, 4);
    }
  }
}

/**
 * Chorro de agua de la jarra al vaso: cae de (x, y0) a (x, y1), de `ancho` px, con brillos que bajan y una
 * salpicadura abajo. Con `fuerza` < 1 el chorro se adelgaza y se corta en gotas.
 */
export function chorro(l: Lienzo, x: number, y0: number, y1: number, t: number, ancho = 2, fuerza = 1): void {
  if (fuerza <= 0) return;
  const baja = Math.floor(t / 28);
  for (let sy = Math.floor(y0); sy < y1; sy++) {
    const d = mod(sy - baja, 7);
    if (fuerza < 0.5 && d > 3) continue;                                // gotas
    for (let i = 0; i < ancho; i++) pm(l, x + i, sy, d < 2 && i === 0 ? X : d === 4 ? L : Q, 4);
  }
  const s = Math.floor(t / 80) & 3;
  pm(l, x - 1 - (s & 1), y1 - 1 - (s >> 1), X, 4); pm(l, x + ancho + (s >> 1), y1 - 1 - (s & 1), L, 4);
}
