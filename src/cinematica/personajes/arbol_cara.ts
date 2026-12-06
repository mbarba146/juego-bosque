// El árbol con cara a escala M (encargo V07): solo el tronco, 64 × 140, con la cara tallada de 24 × 30 a la
// altura de una persona y la lágrima de savia (los 8 cuadros de `LAGRIMA`, del juego, sin copiarlos).
// Tres caras (dormida, abierta, torcida: las mismas del `ARBOL_BLANCO` del juego), la variante con el nudo
// en forma de sombrero de ala (P4.7) y tres árboles chicos (32 × 72) para el fondo.
// Corteza `C` con luz `x` y sombra `D`: sobre la nieve `j` el blanco puro se perdería.
import { pegar, punto, type OpcionesPegar } from '../nucleo/bufer';
import type { Lienzo } from '../nucleo/tipos';
import { LAGRIMA } from '../../render/matrices_v3';
import { caja, contorno, hueso, pon, tabla, type Tabla } from './lenador_trazo';

export type Cara = 0 | 1 | 2;
export interface PiezaArbol { m: string[]; ax: number; ay: number; ojoI: readonly [number, number]; ojoD: readonly [number, number] }
export interface Molde { w: number; h: number; hw: number; cara: Cara; yOjos: number; ojo: readonly [number, number]; sep: number; sombrero?: boolean; sinCara?: boolean }

function tronco(g: Tabla, o: Molde): void {
  const cx = o.w >> 1, h = o.h;
  hueso(g, cx - o.hw + 4, h * 0.2, cx - o.hw - o.hw * 0.7, 0, Math.round(o.hw * 0.6), 'C');      // dos ramas que salen del cuadro
  hueso(g, cx + o.hw - 4, h * 0.13, cx + o.hw + o.hw * 0.5, 0, Math.round(o.hw * 0.5), 'C');
  for (let y = 0; y < h; y++) {
    const pie = Math.max(0, y - (h - o.hw * 0.7)), abre = Math.round(pie * pie * 0.12);
    const x0 = cx - o.hw - abre + (y * 7 % 11 === 0 ? 1 : 0) + (y < h * 0.3 ? 1 : 0), x1 = cx + o.hw - 1 + abre - (y * 5 % 13 === 0 ? 1 : 0);
    for (let x = x0; x <= x1; x++) {
      const luz = x < x0 + Math.max(3, o.hw / 3) - (y % 9 === 0 ? 1 : 0), sombra = x > x1 - Math.round(o.hw * 0.4) + (y % 7 < 2 ? 1 : 0);
      pon(g, x, y, luz ? 'x' : sombra ? 'D' : 'C');
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < o.w; x++) {     // las ramas, sombreadas por la derecha
    if (g[y][x] === 'C' && y < h * 0.2 && (x < cx - o.hw || x > cx + o.hw) && g[y][x + 1] === '.') g[y][x] = 'D';
  }
  // Vetas y nudos de la corteza: fijos, sin azar; no pisan la cara.
  const n = Math.round(h / 9);
  for (let i = 0; i < n; i++) {
    const x = cx - o.hw + 4 + ((i * 37) % (o.hw * 2 - 8)), y = 6 + ((i * 53) % (h - 20)), largo = 3 + (i % 4) * 2;
    if (y + largo > o.yOjos - o.ojo[1] && y < o.yOjos + o.ojo[1] * 5 && Math.abs(x - cx) < o.sep + o.ojo[0] + 2) continue;
    for (let j = 0; j < largo; j++) pon(g, x + (j > 3 ? 1 : 0), y + j, 'G');
  }
}

function cara(g: Tabla, o: Molde): [readonly [number, number], readonly [number, number]] {
  const cx = o.w >> 1, [ew, eh] = o.ojo, u = ew >= 4 ? 2 : 1;
  let yI = o.yOjos, yD = o.yOjos;
  if (o.cara === 2) { yI -= u; yD += u >> 1 || 1; }
  const xI = cx - o.sep - ew + 1, xD = cx + o.sep;
  const ojo = (x: number, y: number, lado: -1 | 1) => {
    if (o.cara === 0) { caja(g, x, y + eh - 2, ew, 1, 'p'); caja(g, x, y + eh - 3, ew, 1, 'k'); caja(g, x, y + eh - 1, ew, 1, 'G'); }   // dormida: una raya
    else { caja(g, x, y, ew, eh, 'p'); caja(g, x, y - 1, ew, 1, 'k'); pon(g, lado < 0 ? x : x + ew - 1, y + eh - 1, 'G'); }             // hueca, con párpado
    for (let i = 0; i < ew; i++) pon(g, lado < 0 ? x - 1 + i : x + ew - i, y - 2 - u - Math.round((i * u) / ew + 0.3), 'G');          // ceja de corte
  };
  ojo(xI, yI, -1); ojo(xD, yD, 1);
  const yN = o.yOjos + Math.round(eh * 0.6);
  caja(g, cx - (u >> 1), yN, u, eh + u, 'G'); pon(g, cx - (u >> 1) - 1, yN + eh + u - 1, 'G');                  // nariz tallada
  const yB = o.yOjos + eh * 2 + u * 3, bw = ew * 2;
  if (o.cara === 0) { caja(g, cx - (bw >> 1), yB, bw, 1, 'p'); caja(g, cx - (bw >> 1), yB - 1, bw, 1, 'k'); }
  else if (o.cara === 1) { caja(g, cx - (bw >> 1) + 1, yB - 1, bw - 2, eh - 1, 'p'); caja(g, cx - (bw >> 1) + 1, yB - 2, bw - 2, 1, 'k'); caja(g, cx - (bw >> 1), yB, 1, eh - 3, 'G'); }
  else for (let i = 0; i < bw; i++) { caja(g, cx - (bw >> 1) + i, yB - 1 + Math.floor(i / (u + 1)), 1, u, 'p'); }
  if (u > 1) {                                                                                                // las mejillas: dos cortes largos
    for (let j = 0; j < eh * 3; j++) { pon(g, xI - 4 + (j > eh * 2 ? 1 : 0), yI + 2 + j, 'D'); pon(g, xD + ew + 3 - (j > eh * 2 ? 1 : 0), yD + 2 + j, j % 5 === 0 ? 'D' : 'G'); }
    if (o.cara === 2) for (let x = cx - 12; x <= cx + 10; x++) pon(g, x, o.yOjos - 11 + Math.round((x - cx + 12) * 0.2), 'G');   // la veta de la frente
  }
  return [[xI + (ew >> 1), o.cara === 0 ? yI + eh - 1 : yI + eh], [xD + (ew >> 1) - (ew % 2 ? 0 : 1), o.cara === 0 ? yD + eh - 1 : yD + eh]];
}

/** El nudo con la forma del sombrero de ala: una copa y un ala que se sale del tronco por los dos lados. */
function sombrero(g: Tabla, o: Molde): void {
  const cx = o.w >> 1, y = o.yOjos - 12;
  caja(g, cx - 8, y - 9, 16, 9, 'D'); caja(g, cx - 7, y - 10, 14, 1, 'D'); caja(g, cx - 8, y - 9, 3, 9, 'C'); caja(g, cx + 5, y - 9, 3, 9, 'G');
  caja(g, cx - 8, y - 3, 16, 2, 'G');                                             // la cinta
  caja(g, cx - 21, y, 42, 3, 'D'); caja(g, cx - 21, y, 42, 1, 'C'); caja(g, cx - 19, y + 3, 38, 1, 'G');
  caja(g, cx - 8, y - 11, 16, 1, 'G'); caja(g, cx - 9, y - 10, 1, 10, 'G'); caja(g, cx + 8, y - 10, 1, 10, 'G');
}

/** Traza un árbol (sin contorno si `crudo`: lo usa `almas_raiz.ts` para el encadenado). */
export function trazaArbol(o: Molde, crudo = false): PiezaArbol {
  const g = tabla(o.w, o.h);
  tronco(g, o);
  if (o.sombrero) sombrero(g, o);
  const [ojoI, ojoD] = o.sinCara ? [[0, 0], [0, 0]] as const : cara(g, o);
  if (!crudo) contorno(g);
  return { m: g.map((f) => f.join('')), ax: o.w >> 1, ay: o.h - 2, ojoI, ojoD };
}
export const GRANDE = { w: 64, h: 140, hw: 15, yOjos: 84, ojo: [5, 6], sep: 3 } as const;
const CHICO = { w: 32, h: 72, hw: 7, yOjos: 40, ojo: [2, 3], sep: 2 } as const;

/** Las tres caras a 64 × 140: 0 dormida, 1 abierta, 2 torcida. Ancla = el pie del tronco. */
export const ARBOL_CARA: PiezaArbol[] = ([0, 1, 2] as Cara[]).map((c) => trazaArbol({ ...GRANDE, cara: c }));
/** El del sombrero de ala (P4.7): la cara abierta bajo un nudo con forma de sombrero. */
export const ARBOL_SOMBRERO: PiezaArbol = trazaArbol({ ...GRANDE, cara: 1, sombrero: true });
/** Los del fondo, 32 × 72, cada uno con una cara distinta. */
export const ARBOL_FONDO: PiezaArbol[] = ([0, 1, 2] as Cara[]).map((c) => trazaArbol({ ...CHICO, cara: c }));

export interface OpcionesArbol {
  cara?: Cara;
  sombrero?: boolean;
  /** Los chicos del fondo (32 × 72). */
  fondo?: boolean;
  /** Cuadro de la lágrima, 0..7 (deja el rastro `d` por donde ya pasó); 8 o más = rastro entero, ya seco. Sin él, no llora. */
  lagrima?: number;
  espejo?: boolean;
  remapa?: Uint8Array;
  disuelve?: number;
}
const SIN: OpcionesArbol = {}, OP: OpcionesPegar = {};
/** Hasta qué fila llegó la gota en cada cuadro (como `frameLagrima` del juego). */
const TOPE = [0, 0, 3, 6, 9, 10, 11, 14];

export function piezaArbol(o: OpcionesArbol = SIN): PiezaArbol {
  return o.fondo ? ARBOL_FONDO[o.cara ?? 0] : o.sombrero ? ARBOL_SOMBRERO : ARBOL_CARA[o.cara ?? 1];
}
/** La savia bajo un ojo: (x, y) = justo debajo del hueco. `lado` −1 = ojo izquierdo (el rastro se abre hacia fuera). */
function savia(l: Lienzo, x: number, y: number, lado: -1 | 1, cuadro: number, corto: boolean): void {
  const k = Math.floor(cuadro), n = corto ? 7 : 16, tope = k >= 8 ? n : Math.min(n, TOPE[k]);
  for (let r = 0; r < tope; r++) punto(l, x + (r >= 5 ? lado : 0), y + r, 'd');
  if (k >= 8 || (corto && TOPE[k] >= n)) return;
  OP.espejo = lado > 0; OP.remapa = undefined; OP.disuelve = 0;
  pegar(l, LAGRIMA[k], x - 1, y, OP);
}

/** El árbol con cara: (x, y) = el pie del tronco, al centro. */
export function arbolCara(l: Lienzo, x: number, y: number, o: OpcionesArbol = SIN): PiezaArbol {
  const p = piezaArbol(o), esp = o.espejo === true, w = p.m[0].length;
  x = Math.floor(x); y = Math.floor(y);
  const x0 = x - (esp ? w - 1 - p.ax : p.ax), y0 = y - p.ay;
  OP.espejo = esp; OP.remapa = o.remapa; OP.disuelve = o.disuelve;
  pegar(l, p.m, x0, y0, OP);
  if (o.lagrima === undefined || o.lagrima < 0) return p;
  const a = esp ? p.ojoD : p.ojoI, b = esp ? p.ojoI : p.ojoD;
  savia(l, x0 + (esp ? w - 1 - a[0] : a[0]), y0 + a[1], -1, o.lagrima, o.fondo === true);
  savia(l, x0 + (esp ? w - 1 - b[0] : b[0]), y0 + b[1], 1, o.lagrima, o.fondo === true);
  return p;
}
