// Las piezas sueltas del puesto, escala M (encargo V09): poste de las rayas, pila de leña con su leño
// rajado, árbol con hueco, tocón de cortar y hogar vacío. Todas reciben su posición: sirven en otro plano.
import { elipse, linea, punto, rect, tramado } from '../nucleo/bufer';
import type { Color, Lienzo } from '../nucleo/tipos';
import { arbol, mancha } from './cabana_exterior';

/**
 * Una muesca (V15 corta B): una mordida de hacha en el CANTO del poste, no una raya en la cara (las rayas con tachadura
 * se leían "HH"). `lado` −1 el canto izquierdo, 1 el derecho; `a` la fila del fondo de la mordida (desde la testa);
 * `d` lo hondo (px); `u` y `b` las filas que abre por arriba y por abajo. La cara de abajo mira al cielo (clara, `t`),
 * la de arriba a la sombra (`p`) y el fondo es un píxel `k`. Por fuera, la madera falta: se ve lo que hay detrás.
 */
export interface Muesca { lado: -1 | 1; a: number; d: number; u: number; b: number }
const mu = (lado: -1 | 1, a: number, d: number, u: number, b: number): Muesca => ({ lado, a, d, u, b });
/**
 * En el orden en que se tallan (un invierno cada una). Las veinte de la película bajan alternando de canto, cada una de su
 * hondura y su forma; nunca dos a la misma altura en los dos cantos (eso hace "cintura" y simetría). Las cinco últimas
 * solo las pide la ficha (25): mordiscos sueltos en los huecos que quedan.
 */
export const MUESCAS: readonly Muesca[] = [
  mu(1, 4, 3, 1, 1), mu(-1, 6, 2, 0, 1), mu(1, 8, 2, 1, 0), mu(-1, 10, 3, 1, 1), mu(1, 12, 4, 1, 1),
  mu(-1, 14, 2, 0, 1), mu(1, 16, 2, 1, 1), mu(-1, 18, 3, 1, 1), mu(1, 20, 3, 1, 2), mu(-1, 23, 2, 1, 1),
  mu(1, 25, 2, 0, 1), mu(-1, 27, 4, 1, 1), mu(1, 29, 2, 1, 1), mu(-1, 31, 2, 0, 1), mu(1, 33, 3, 1, 1),
  mu(-1, 35, 3, 1, 0), mu(1, 37, 2, 1, 1), mu(-1, 39, 2, 1, 2), mu(1, 41, 3, 1, 1), mu(-1, 44, 3, 1, 1),
  mu(1, 24, 2, 0, 0), mu(-1, 33, 2, 0, 0), mu(1, 44, 3, 1, 0), mu(-1, 2, 2, 0, 1), mu(1, 9, 2, 0, 1),
];
/** Lo más que cabe en el poste (la película llega a 20). */
export const RAYAS_MAX = MUESCAS.length;

/** Lo que la mordida le quita al canto en la fila `r` (relativa al fondo): 0 = nada, la cara va en el borde. */
export function hondoMuesca(q: Muesca, r: number): number {
  if (r === 0) return q.d - 1;
  const lado = r < 0 ? q.u : q.b;
  return Math.abs(r) > lado ? -1 : Math.floor(q.d * (1 - Math.abs(r) / (lado + 1)));
}
const CORTE_I = new Int8Array(50), CORTE_D = new Int8Array(50);

/** Pinta las caras de la muesca `i` del poste con el pie en (x, y); con `clave`, todas de ese color (la recién tallada). */
export function muesca(l: Lienzo, x: number, y: number, i: number, clave?: Color): void {
  const q = MUESCAS[i], x0 = x - 6, y0 = y - 50;
  if (!q) return;
  for (let r = -q.u; r <= q.b; r++) {
    const c = hondoMuesca(q, r), px = q.lado > 0 ? x0 + 12 - c : x0 + c;
    punto(l, px, y0 + q.a + r, clave ?? (r === 0 ? 'k' : r < 0 ? 'p' : 't'));
  }
}

/**
 * El poste: 13 × 50, con el pie en (x, y). `rayas` 0..25 (`RAYAS_MAX`): los inviernos, en mordidas de hacha por los dos
 * cantos (`MUESCAS`), de arriba abajo; nada que se lea como letra ni número. Encima queda sitio para el conejo de madera.
 */
export function poste(l: Lienzo, x: number, y: number, rayas = 0): void {
  const x0 = x - 6, y0 = y - 50, n = Math.max(0, Math.min(RAYAS_MAX, Math.floor(rayas)));
  CORTE_I.fill(0); CORTE_D.fill(0);
  for (let i = 0; i < n; i++) {
    const q = MUESCAS[i], corte = q.lado > 0 ? CORTE_D : CORTE_I;
    for (let r = -q.u; r <= q.b; r++) corte[q.a + r] = Math.max(corte[q.a + r], hondoMuesca(q, r));
  }
  for (let f = 0; f < 50; f++) {                                            // la madera, fila a fila, menos lo mordido
    const i0 = CORTE_I[f], d0 = 13 - CORTE_D[f];
    rect(l, x0 + i0, y0 + f, d0 - i0, 1, f === 0 ? 't' : 'm');
    if (f > 0 && i0 === 0) punto(l, x0, y0 + f, 'r');
    if (f > 0) rect(l, x0 + Math.max(11, i0), y0 + f, d0 - Math.max(11, i0), 1, 'c');
  }
  rect(l, x0 + 1, y0 - 1, 11, 1, 'r');                                      // la testa, plana
  rect(l, x0 - 1, y - 3, 15, 3, 'c'); rect(l, x0 - 2, y - 1, 17, 1, 'p');   // el pie clavado
  punto(l, x0 + 4, y0 + 47, 'c'); rect(l, x0 + 8, y0 + 44, 1, 2, 'c');      // dos vetas
  for (let i = 0; i < n; i++) muesca(l, x, y, i);
}

/** Un leño visto de testa: corteza, anillo y corazón. */
function testa(l: Lienzo, x: number, y: number, claro: boolean): void {
  elipse(l, x, y, 4, 4, 'c'); elipse(l, x, y, 3, 3, claro ? 't' : 'r'); elipse(l, x, y, 1, 1, 'm');
}

/**
 * Pila de leña entre dos estacas, con la esquina de abajo a la izquierda en (x, y); 40 px de ancho.
 * `filas` 0..6. Con `techo`, la cubre un tejadillo (el anexo del puesto grande).
 * A su derecha, tumbado, el **leño rajado**: su grieta está en (x + 52, y − 5).
 */
export function pilaPuesto(l: Lienzo, x: number, y: number, filas: number, techo = false): void {
  const n = Math.max(0, Math.min(6, Math.floor(filas))), arriba = y - n * 8;
  rect(l, x, arriba - 6, 2, n * 8 + 6, 'c'); rect(l, x + 38, arriba - 6, 2, n * 8 + 6, 'c');
  for (let f = 0; f < n; f++) {
    for (let k = 0; k < 4; k++) testa(l, x + 7 + k * 9 + (f & 1) * 2, y - 4 - f * 8, (f + k) % 3 === 0);
  }
  rect(l, x + 44, y - 8, 16, 8, 'm'); rect(l, x + 44, y - 8, 16, 2, 'r'); rect(l, x + 44, y - 1, 16, 1, 'c');
  testa(l, x + 60, y - 4, true);                                            // el leño tumbado, de lado
  linea(l, x + 46, y - 5, x + 57, y - 4, 'k'); linea(l, x + 49, y - 6, x + 55, y - 6, 'p');   // la raja
  if (!techo) return;
  rect(l, x - 3, arriba - 22, 2, 22 + n * 8, 'p'); rect(l, x + 41, arriba - 22, 2, 22 + n * 8, 'p');
  for (let k = 0; k < 7; k++) {
    rect(l, x - 8 + k, arriba - 28 + k, 56 - k * 2 + k, 1, k === 6 ? 'p' : k & 1 ? 'c' : 'm');
  }
  rect(l, x - 8, arriba - 29, 56, 1, 'r');
}

/** Árbol con hueco: un tronco gordo del primer plano, con el pie en (x, y). El hueco queda en (x, y − 50). */
export function arbolHueco(l: Lienzo, x: number, y: number, nieve = false): void {
  arbol(l, x - 9, y, 18, 420, 36, 8, nieve ? 'C' : 'm', nieve ? 'x' : 'r', nieve ? 'Dqj' : 'glh', 47, nieve);
  elipse(l, x, y - 50, 6, 9, 'c'); elipse(l, x + 1, y - 50, 4, 7, 'k');
  rect(l, x - 4, y - 42, 9, 1, nieve ? 'D' : 'r');                           // el labio de abajo
}

/** Tocón, con el centro del pie en (x, y): `w` de ancho y `h` de alto. El de cortar lleva tajos arriba. */
export function tocon(l: Lienzo, x: number, y: number, w: number, h: number, tajos = false): void {
  const m = w >> 1;
  rect(l, x - m, y - h + 2, w, h - 2, 'm'); rect(l, x - m, y - h + 2, 2, h - 2, 'r');
  rect(l, x + m - 3, y - h + 2, 3, h - 2, 'c');
  rect(l, x - m - 2, y - 2, w + 4, 2, 'c'); rect(l, x - m - 1, y - 4, w + 2, 2, 'm');   // raíces
  for (let k = 0; k < w - 6; k += 5) rect(l, x - m + 3 + k, y - h + 6 + (k % 3), 1, 4, 'c');
  mancha(l, x, y - h + 2, m, 3, 't'); mancha(l, x, y - h + 2, m - 3, 1, 'r');           // el corte, claro
  if (tajos) { linea(l, x - 5, y - h + 1, x + 1, y - h + 3, 'c'); linea(l, x + 2, y - h + 1, x + 6, y - h + 2, 'c'); }
}

/**
 * El hogar del puesto, vacío, con el centro en (x, y): cerco de piedras, ceniza y tres leños cruzados.
 * La llama (V10) nace en (x, y − 4).
 */
export function hogarPuesto(l: Lienzo, x: number, y: number): void {
  mancha(l, x, y, 21, 7, 'G'); mancha(l, x, y, 16, 5, 'F');
  tramado(l, x - 13, y - 3, 26, 6, 'F', 'p', 7);
  for (let k = 0; k < 10; k++) {                                             // las piedras, alrededor
    const a = (k / 10) * Math.PI * 2 + 0.3, px = x + Math.round(Math.cos(a) * 19), py = y + Math.round(Math.sin(a) * 6);
    mancha(l, px, py, 4, 3, k % 3 ? 'i' : 'a'); rect(l, px - 2, py - 3, 3, 1, 'a'); rect(l, px - 3, py + 3, 7, 1, 'F');
  }
  for (let g = 0; g < 4; g++) linea(l, x - 12, y + 1 - g, x + 9, y - 7 - g, g === 0 ? 'p' : g === 3 ? 'm' : 'c');
  for (let g = 0; g < 4; g++) linea(l, x - 9, y - 7 - g, x + 12, y + 1 - g, g === 0 ? 'p' : g === 3 ? 'r' : 'm');
  rect(l, x - 13, y - 2, 2, 3, 't'); rect(l, x + 11, y - 2, 2, 3, 't');       // las testas de los leños
}
