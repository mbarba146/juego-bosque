// Lo que se ve desde dentro de la cabaña por la ventana y por el vano de la puerta (encargo V08).
// Todo es emisivo (color puro): el azul del invierno no se tiñe con el rojo del ambiente `trato`.
// Funciones puras de su estado; nada se guarda entre cuadros.
import { punto, rect, tramado } from '../nucleo/bufer';
import { CLAVES, emi } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';

export type Afuera = 'atardecer' | 'nevada' | 'ventisca' | 'noche' | 'deshielo';

export interface EstadoAfuera {
  clima: Afuera;
  /** ms: mueve los copos. */
  t: number;
  /** Cuántos copos caen. Sin dar, lo propio del clima (atardecer y deshielo: 0). P1.5 usa 1 y luego 5. */
  copos?: number;
  /** 0..1: el verde que avanza sobre la nieve de izquierda a derecha, como una mano de pintura (P3.10). */
  pintado?: number;
}

/** Índices emisivos por clave. */
const E: Record<string, number> = {};
for (const c of CLAVES) E[c] = emi(c);

// Recorte propio (coordenadas del mundo): todo lo de este archivo se pinta dentro de una caja.
let X0 = 0, Y0 = 0, X1 = 207, Y1 = 448;
function r(l: Lienzo, x: number, y: number, w: number, h: number, c: string): void {
  const a = Math.max(x, X0), b = Math.max(y, Y0), a1 = Math.min(x + w, X1), b1 = Math.min(y + h, Y1);
  if (a1 > a && b1 > b) rect(l, a, b, a1 - a, b1 - b, E[c]);
}
function tr(l: Lienzo, x: number, y: number, w: number, h: number, c: string, d: string, u: number): void {
  const a = Math.max(x, X0), b = Math.max(y, Y0), a1 = Math.min(x + w, X1), b1 = Math.min(y + h, Y1);
  if (a1 > a && b1 > b) tramado(l, a, b, a1 - a, b1 - b, E[c], E[d], u);
}
function pt(l: Lienzo, x: number, y: number, c: string): void {
  if (x >= X0 && x < X1 && y >= Y0 && y < Y1) punto(l, x, y, E[c]);
}

interface Tonos {
  /** Franjas del cielo, de arriba abajo. */
  cielo: string;
  /** Loma lejana, tronco, copa y su remate (nieve o luz). */
  loma: string; tronco: string; copa: string; remate: string;
  suelo: string; suelo2: string;
  copo: string; n: number; vx: number; vy: number;
}
const TONOS: Record<Afuera | 'pintado', Tonos> = {
  atardecer: { cielo: 'zdeot', loma: 'd', tronco: 'p', copa: 'p', remate: 'd', suelo: 'u', suelo2: 'c', copo: 'x', n: 0, vx: 3, vy: 16 },
  nevada:    { cielo: 'FFfq', loma: 'f', tronco: 'F', copa: 'F', remate: 'j', suelo: 'j', suelo2: 'q', copo: 'x', n: 12, vx: 5, vy: 22 },
  ventisca:  { cielo: 'fqqa', loma: 'q', tronco: 'f', copa: 'f', remate: 'j', suelo: 'j', suelo2: 'a', copo: 'x', n: 46, vx: 95, vy: 46 },
  noche:     { cielo: 'kkbb', loma: 'b', tronco: 'k', copa: 'k', remate: 'F', suelo: 'F', suelo2: 'b', copo: 'q', n: 26, vx: 70, vy: 40 },
  deshielo:  { cielo: 'fQjj', loma: 'q', tronco: 'F', copa: 'G', remate: 'a', suelo: 'j', suelo2: 'q', copo: 'x', n: 0, vx: 0, vy: 0 },
  pintado:   { cielo: 'AQQL', loma: 'M', tronco: 'c', copa: 'l', remate: 'h', suelo: 'h', suelo2: 'l', copo: 'x', n: 0, vx: 0, vy: 0 },
};

/** El paisaje de fondo dentro del recorte actual. `hy` = y del horizonte (donde empieza el suelo). */
function paisaje(l: Lienzo, bx: number, by: number, bw: number, bh: number, hy: number, T: Tonos): void {
  const n = T.cielo.length, alto = Math.ceil((hy - by) / n);
  for (let i = 0; i < n; i++) {
    r(l, bx, by + i * alto, bw, alto, T.cielo[i]);
    if (i > 0) tr(l, bx, by + i * alto - 2, bw, 4, T.cielo[i - 1], T.cielo[i], 8);
  }
  // Loma lejana: una joroba baja, siempre en el mismo sitio del mundo.
  for (let x = bx; x < bx + bw; x++) {
    const a = 3 + Math.round(2.5 * Math.sin(x * 0.11) + 1.5 * Math.sin(x * 0.29 + 1));
    r(l, x, hy - a, 1, a, T.loma);
  }
  // Hilera de árboles: uno cada 7 px del mundo; la altura depende solo de su casilla.
  for (let c = Math.floor(bx / 7) - 1; c * 7 < bx + bw + 7; c++) {
    const x = c * 7 + Math.floor(azar(31, c) * 4), alto2 = 12 + Math.floor(azar(37, c) * 12);
    r(l, x + 3, hy - alto2 + 6, 1, alto2 - 5, T.tronco);
    for (let k = 0; k < 4; k++) {                         // copa de pino: cuatro pisos, cada uno más ancho
      const w = 1 + k * 2, y = hy - alto2 + k * 3;
      r(l, x + 3 - k, y, w, 3, T.copa);
      r(l, x + 3 - k, y, w, 1, T.remate);
    }
  }
  r(l, bx, hy, bw, by + bh - hy, T.suelo);
  tr(l, bx, hy, bw, 2, T.suelo, T.suelo2, 8);
  for (let y = hy + 5, k = 0; y < by + bh; y += 5 + k, k++) {  // surcos: más separados hacia el frente
    const x = bx + Math.floor(azar(41, y) * bw * 0.6);
    tr(l, x, y, Math.floor(bw * 0.5), 1 + (k >> 1), T.suelo, T.suelo2, 10);
  }
}

/**
 * El exterior visto por un hueco (bx, by, bw, bh). `hy` es la y del horizonte dentro del hueco.
 * Para la ventana y el vano, usa `HUECO_VENTANA` y `HUECO_PUERTA` de cabana_interior.
 */
export function vista(l: Lienzo, bx: number, by: number, bw: number, bh: number, hy: number, e: EstadoAfuera): void {
  X0 = bx; Y0 = by; X1 = bx + bw; Y1 = by + bh;
  const T = TONOS[e.clima];
  paisaje(l, bx, by, bw, bh, hy, T);
  const p = e.pintado ?? 0;
  if (p > 0) {
    const borde = bx + Math.round(p * (bw + 3));          // un poco más allá, para que p = 1 lo tape todo
    X1 = Math.min(bx + bw, borde);
    paisaje(l, bx, by, bw, bh, hy, TONOS.pintado);
    X1 = bx + bw;
    for (let y = by; y < by + bh; y++) {                  // el filo de la brocha: fresco y un poco irregular
      const pelo = azar(53, y >> 1) < 0.4 ? 1 : 0;
      pt(l, borde - 1, y, y >= hy ? 'x' : 'L');
      if (pelo) pt(l, borde, y, y >= hy ? 'h' : 'Q');
    }
  }
  const n = e.copos ?? T.n;
  const vx = T.vx || 3, vy = T.vy || 16, raya = vx > 40;
  for (let i = 0; i < n; i++) {
    const k = 0.6 + azar(61, i) * 0.8;
    const fx = azar(67, i) * bw + (e.t * vx * k) / 1000, fy = azar(71, i) * bh + (e.t * vy * k) / 1000;
    const x = bx + bw - 1 - (Math.floor(fx) % bw), y = by + (Math.floor(fy) % bh);
    pt(l, x, y, T.copo);
    if (raya) pt(l, x + 1, y - 1, T.copo);                // ventisca: rayas de 2 px, de derecha a izquierda
  }
  X0 = 0; Y0 = 0; X1 = 207; Y1 = 448;
}

/**
 * Escarcha sobre el vidrio (bx, by, bw, bh): crece desde los bordes hacia el centro. p = 0 nada, 1 todo.
 * Para que se retire, baja p. Vale también para una caja grande (la transición de P1.5).
 */
export function escarcha(l: Lienzo, bx: number, by: number, bw: number, bh: number, p: number): void {
  if (p <= 0) return;
  const lim = p * 1.45, medio = Math.min(bw, bh) / 2;
  const j = E.j, x = E.x, q = E.q;
  for (let dy = 0; dy < bh; dy++) {
    for (let dx = 0; dx < bw; dx++) {
      const d = Math.min(dx, dy, bw - 1 - dx, bh - 1 - dy) / medio;        // 0 en el borde, 1 en el centro
      // Agujas: el ruido va por celdas alargadas en diagonal, así el borde sale en plumas y no en granos.
      const pluma = azar(83, ((dx + dy * 2) >> 2) * 97 + ((dx * 2 - dy) >> 3)) * 0.34;
      const grano = azar(89, dx * 131 + dy) * 0.1;
      const v = d + pluma + grano;
      if (v >= lim) continue;
      const hondo = lim - v;                                              // cuánto lleva helado ese punto
      punto(l, bx + dx, by + dy, hondo < 0.07 ? x : hondo > 0.25 && azar(97, ((dx - dy) >> 1) * 61 + (dy >> 2)) < 0.09 ? q : j);
    }
  }
}
