// El afuera (encargo V09): lo que hay al sur de la niebla, en P7.3–P7.6. Es el mundo REAL, y debe verse
// sin explicación frente al puesto pintado: ningún árbol se repite, el suelo es desigual, la nieve se
// derrite a parches, hay un sol bajo a la derecha y todo echa una sombra larga hacia la izquierda.
// Aquí, las piezas comunes y la vista M; la vista L con la tumba (la grúa final) está en afuera_lejos.ts.
import { bandas, capa, linea, punto, rect, tramado } from '../nucleo/bufer';
import { emi } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { arbolPelado, pino } from './afuera_arbol';
import { mancha } from './cabana_exterior';

/** Cielo del amanecer, de arriba abajo: malva, gris, durazno, arena, crema. */
const CIELO = 'zQQaaassttwx';

/** Cielo por franjas y sol bajo (emisivo) con su halo. El sol queda en (sx, sy) del mundo de la capa. */
export function cieloSur(l: Lienzo, y0: number, y1: number, sx: number, sy: number, radio: number): void {
  bandas(l, y0, y1, CIELO, 12);
  mancha(l, sx, sy, radio * 3, radio * 2, 'x', 3); mancha(l, sx, sy, radio * 2, radio + 6, 'x', 7);
  mancha(l, sx, sy, radio + 5, radio + 4, emi('w'), 9);
  mancha(l, sx, sy, radio, radio, emi('x'));
}

/** Lomas del fondo: dos crestas desiguales (sumas de senos de periodos que no casan). */
export function lomas(l: Lienzo, base: number, x0: number, x1: number): void {
  for (let x = x0; x < x1; x++) {
    const a = Math.round(15 + 9 * Math.sin(x * 0.021 + 1) + 5 * Math.sin(x * 0.057 + 4) + 2 * Math.sin(x * 0.19));
    const b = Math.round(7 + 5 * Math.sin(x * 0.033 + 3) + 3 * Math.sin(x * 0.11 + 1));
    rect(l, x, base - a, 1, a + 4, 'G'); rect(l, x, base - a, 1, 1, 's');          // filo de luz en la cresta
    rect(l, x, base - b, 1, b + 4, 'z');
  }
}

/** Sombra larga hacia la izquierda desde el pie (x, y): `largo` px, cae 1 px cada 5, y se adelgaza. */
export function sombraLarga(l: Lienzo, x: number, y: number, ancho: number, largo: number): void {
  for (let k = 0; k < largo; k++) {
    const w = Math.max(1, Math.round(ancho * (1 - (k / largo) * 0.6)));
    tramado(l, x - k, y + Math.floor(k / 5) - (w >> 1), 1, w, '.', 'z', k > largo - 12 ? 5 : 10);
  }
}

/**
 * Un árbol del afuera, a contraluz, cada uno con otra semilla y otra forma. `tipo` 0 pelado, 1 pino, 2 torcido.
 * (x, y) = el pie, por su izquierda; `w` = grueso abajo. Echa su sombra larga hacia la izquierda.
 */
export function arbolReal(l: Lienzo, x: number, y: number, w: number, alto: number, tipo: number, semilla: number): void {
  sombraLarga(l, x + (w >> 1), y, w + 2, Math.round(alto * 0.9) + 30);
  if (tipo === 1) pino(l, x, y, w, alto, semilla); else arbolPelado(l, x, y, w, alto, tipo === 2, semilla);
}

/** Un parche de deshielo: tierra y pasto que asoman, con el borde mojado. Cada uno distinto. */
export function parche(l: Lienzo, x: number, y: number, rx: number, ry: number, semilla: number): void {
  mancha(l, x, y, rx + 2, ry + 1, 'q', 9);
  mancha(l, x, y, rx, ry, 'u');
  mancha(l, x - (rx >> 2), y, rx >> 1, Math.max(1, ry - 1), 'v', 11);
  for (let k = 0; k < rx / 2; k++) {
    const px = x - rx + Math.floor(azar(semilla, k) * rx * 2), py = y - ry + Math.floor(azar(semilla + 1, k) * ry * 2);
    if (k % 3 === 0) rect(l, px, py - 1, 1, 2, 'l'); else punto(l, px, py, k & 1 ? 'c' : 'v');
  }
  if (semilla % 3 === 0) { rect(l, x + 1, y, Math.max(2, rx >> 1), 1, 'Q'); punto(l, x + 2, y, 't'); }   // un charco
}

/** El suelo desigual: nieve, ventisqueros con luz a la derecha y sombra a la izquierda, y `n` parches al azar. */
export function campo(l: Lienzo, hor: number, x0: number, x1: number, n: number): void {
  for (let x = x0; x < x1; x++) {
    const y = hor + Math.round(2.5 * Math.sin(x * 0.043 + 2) + 1.5 * Math.sin(x * 0.117));
    rect(l, x, y, 1, 560 - y, 'j'); punto(l, x, y, 'x');
  }
  for (let i = 0; i < n; i++) {
    const hondo = azar(211, i), x = x0 + Math.floor(azar(223, i) * (x1 - x0)), y = hor + 8 + Math.floor(hondo * 108);
    const rx = 5 + Math.floor(hondo * 14 + azar(227, i) * 10);
    if (i % 3 === 2) {                                                       // ventisquero
      mancha(l, x, y, rx, 3, 'x', 16, true); tramado(l, x - rx, y, rx, 2, '.', 'q', 8);
    } else parche(l, x, y, rx, 2 + Math.floor(hondo * 5), 300 + i);
  }
}

/** El camino: una franja de tierra con rodadas que sube y se estrecha hacia el sol, de (x0, yCerca) a (x1, yLejos). */
export function camino(l: Lienzo, x0: number, x1: number, yCerca: number, yLejos: number, alto: number): void {
  for (let x = x0; x < x1; x++) {
    const f = (x - x0) / (x1 - x0), y = Math.round(yCerca + (yLejos - yCerca) * f * f);
    const h = Math.max(2, Math.round(alto * (1 - f * 0.75))), mella = Math.round(1 + Math.sin(x * 0.13) + 0.6 * Math.sin(x * 0.41));
    rect(l, x, y - h + mella, 1, h * 2 - mella, 'u');
    punto(l, x, y - h + mella, 'c'); punto(l, x, y + h - 1, 'q');
    if ((x >> 2) % 9 !== 4) punto(l, x, y - (h >> 1) + (mella >> 1), 'c');                     // rodadas
    if ((x >> 2) % 11 !== 6) punto(l, x, y + (h >> 1), 'c');
    if (azar(251, x >> 3) < 0.3) rect(l, x, y - 1, 1, 2, azar(257, x >> 3) < 0.5 ? 'j' : 'Q');   // nieve y charcos
    if (azar(263, x) < 0.04) punto(l, x, y, 't');
  }
}

/** Lo que asoma de la nieve en primer término: matas secas, todas distintas, y alguna piedra con su sombra. */
export function rastrojo(l: Lienzo, y0: number, y1: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(azar(281, i) * 207), y = y0 + Math.floor(azar(283, i) * (y1 - y0));
    if (i % 5 === 4) {
      sombraLarga(l, x, y, 4, 22); mancha(l, x, y - 2, 4, 3, 'i'); mancha(l, x + 1, y - 3, 2, 1, 'a'); rect(l, x + 3, y - 3, 1, 3, 't');
      continue;
    }
    const hojas = 2 + Math.floor(azar(293, i) * 4);
    for (let k = 0; k < hojas; k++) {
      const alto = 3 + Math.floor(azar(307 + i, k) * 8), inclina = Math.floor(azar(311 + i, k) * 5) - 2;
      linea(l, x + k * 2, y, x + k * 2 + inclina, y - alto, k & 1 ? 'u' : 'c');
    }
    tramado(l, x - 9, y, 10, 2, '.', 'z', 7);
  }
}

/** Vista M: horizonte hacia 334 y pies en 350, como en el puesto. El bosque queda a la izquierda. */
export const SOL_M = { x: 168, y: 312 };
export const PISO_SUR = 350;
/** Donde se encuentran y se abrazan los dos (P7.3, P7.5): ninguna rama entra en este aire, a la altura del pecho. */
export const AIRE_ABRAZO = { x: 70, y: 286, w: 71, h: 56 };
/** Los árboles de la vista M, de atrás adelante: [x, y, w, alto, tipo, semilla]. Ninguno toca `AIRE_ABRAZO`. */
export const ARBOLES_M: readonly (readonly [number, number, number, number, number, number])[] = [
  [56, 336, 2, 30, 1, 401], [196, 346, 5, 88, 0, 419], [187, 384, 4, 40, 2, 421],
  [44, 343, 9, 250, 0, 431], [24, 339, 4, 92, 2, 433], [-8, 352, 24, 470, 0, 439], [6, 340, 6, 120, 1, 443],
];

/** El encuadre de P7.3–P7.5 (cámara fija): bosque a la izquierda, camino hacia el sol a la derecha. */
export function afueraM(l: Lienzo): void {
  capa(l, 0); cieloSur(l, 0, 336, SOL_M.x, SOL_M.y, 14);
  capa(l, 0.2); lomas(l, 336, -10, 260);
  capa(l, 1);
  campo(l, 332, -10, 300, 34);
  for (let i = 0; i < 3; i++) { const a = ARBOLES_M[i]; arbolReal(l, a[0], a[1], a[2], a[3], a[4], a[5]); }
  camino(l, -10, 230, 358, 338, 9);
  for (let i = 3; i < ARBOLES_M.length; i++) { const a = ARBOLES_M[i]; arbolReal(l, a[0], a[1], a[2], a[3], a[4], a[5]); }
  rastrojo(l, 384, 446, 22);
  for (let i = 0; i < 14; i++) punto(l, 90 + Math.floor(azar(271, i) * 110), 340 + Math.floor(azar(277, i) * 90), 'x');
}
