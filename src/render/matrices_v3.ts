// Matrices de la vuelta 3 (design/osos-v3.md §10): el árbol antiguo blanco con su cara tallada, su tocón y la lágrima.
// Diseño propio. Se arman por código con las herramientas de pixel.ts (sin Phaser) y quedan fijas al cargar el módulo.
import { grid, outline, px, rect, toRows, type Grid } from './pixel';

// ---- Herramientas locales ---------------------------------------------------------------------

/** Línea gruesa de `w0` px en el origen a `w1` px en la punta (cuadrados que se achican a lo largo de la recta). */
function trazo(g: Grid, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, ch: string): void {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5) + 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = Math.max(1, Math.round(w0 + (w1 - w0) * t));
    const x = Math.round(x0 + (x1 - x0) * t - (w - 1) / 2);
    const y = Math.round(y0 + (y1 - y0) * t - (w - 1) / 2);
    rect(g, x, y, w, w, ch);
  }
}

const en = (g: Grid, x: number, y: number): string => (g[y] && g[y][x]) || '.';

/** Rama curva (Bézier de un punto de control) con su horquilla: base, control, punta, y la rama hija desde `fork`. */
interface Rama {
  b: [number, number]; c: [number, number]; p: [number, number];
  fork: number; hijo: [number, number];
  /** Montones de nieve: posición 0–1 sobre la curva y ancho en px. */
  nieve: [number, number][];
}

// Cinco ramas en abanico desde la copa del tronco, hasta y = 2; la silueta ocupa casi todo el ancho.
const RAMAS: Rama[] = [
  { b: [26, 43], c: [10, 40], p: [4, 17], fork: 0.62, hijo: [14, 12], nieve: [[0.35, 7], [0.85, 4]] },
  { b: [29, 41], c: [18, 26], p: [13, 4], fork: 0.5, hijo: [25, 12], nieve: [[0.3, 5], [0.7, 3]] },
  { b: [32, 40], c: [36, 22], p: [31, 3], fork: 0.5, hijo: [22, 14], nieve: [[0.55, 4]] },
  { b: [35, 41], c: [46, 26], p: [51, 4], fork: 0.5, hijo: [40, 11], nieve: [[0.3, 5], [0.7, 3]] },
  { b: [38, 43], c: [54, 40], p: [60, 18], fork: 0.62, hijo: [50, 12], nieve: [[0.35, 7], [0.85, 4]] },
];

/** Punto de una rama a la fracción `t` de su curva. */
function puntoRama(r: Rama, t: number): [number, number] {
  const u = 1 - t;
  return [Math.round(u * u * r.b[0] + 2 * u * t * r.c[0] + t * t * r.p[0]), Math.round(u * u * r.b[1] + 2 * u * t * r.c[1] + t * t * r.p[1])];
}

function curva(g: Grid, r: Rama, w0: number, w1: number, ch: string): void {
  const n = 40;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = puntoRama(r, i / n), [x1, y1] = puntoRama(r, (i + 1) / n);
    const t = i / n;
    trazo(g, x0, y0, x1, y1, w0 + (w1 - w0) * t, w0 + (w1 - w0) * (t + 1 / n), ch);
  }
}

function copa(g: Grid): void {
  for (const r of RAMAS) {
    curva(g, r, 6, 2, 'j');
    const [fx, fy] = puntoRama(r, r.fork);
    trazo(g, fx, fy, r.hijo[0], r.hijo[1], 2, 1, 'j');
  }
  // Luz arriba y sombra abajo: según lo que haya encima o debajo de cada píxel de corteza.
  const copia = g.map(f => [...f]);
  for (let y = 0; y < 44; y++) for (let x = 0; x < 64; x++) {
    if (copia[y][x] !== 'j') continue;
    if (en(copia, x, y - 1) === '.') g[y][x] = 'x';
    else if (en(copia, x, y + 1) === '.' || en(copia, x + 1, y) === '.') g[y][x] = 'q';
  }
  // Montones de nieve (3–9 px de ancho, 2 de alto) encima de cada rama.
  for (const r of RAMAS) {
    for (const [t, ancho] of r.nieve) {
      const [cx, cy] = puntoRama(r, t);
      let y = cy;
      while (y > 1 && en(g, cx, y - 1) !== '.') y--; // sube hasta el borde superior de la rama
      const x0 = cx - Math.floor(ancho / 2);
      rect(g, x0, y - 1, ancho, 1, 'x');
      rect(g, x0 + 1, y - 2, Math.max(1, ancho - 2), 1, 'x');
    }
  }
}

/** Carámbanos de 1×2 px (`Q`) colgando de tres ramas por su cara de abajo. */
function carambanos(g: Grid): void {
  for (const [x, y] of [[9, 20], [20, 8], [45, 8]] as const) {
    let yy = y;
    while (yy < 40 && en(g, x, yy) === '.') yy++; // baja hasta tocar la rama
    if (en(g, x, yy) !== '.') { px(g, x, yy + 1, 'Q'); px(g, x, yy + 2, 'Q'); }
  }
}

// ---- Tronco -----------------------------------------------------------------------------------

/** Tronco de 20 px con contorno (x 22–41) de y 34 a 77, con raíces que abren hasta 30 px en las tres últimas filas. */
function tronco(g: Grid): void {
  // Bordes con leves irregularidades (cada fila: cuánto se mete el lado izquierdo y el derecho respecto de x 23 y 40).
  for (let y = 36; y <= 77; y++) {
    const mI = y < 40 ? 0 : (y * 7 % 11 === 0 ? 1 : 0);
    const mD = y < 40 ? 0 : (y * 5 % 13 === 0 ? 1 : 0);
    const x0 = 23 + mI, x1 = 40 - mD;
    for (let x = x0; x <= x1; x++) {
      const luz = x < x0 + 3 - (y % 9 === 0 ? 1 : 0);
      const sombra = x > x1 - 5 + (y % 7 === 0 ? 1 : 0);
      px(g, x, y, luz ? 'x' : sombra ? 'q' : 'j');
    }
  }
  // Raíces: filas 75 a 77 abren hasta 30 px (x 17–46 con el contorno).
  const abre: [number, number][] = [[21, 42], [19, 44], [18, 45]];
  abre.forEach(([a, b], i) => {
    for (let x = a; x <= b; x++) px(g, x, 75 + i, x < 28 ? 'x' : x > 36 ? 'q' : 'j');
  });
  // Sombra bajo las ramas, en la copa del tronco.
  rect(g, 27, 44, 10, 1, 'q');
  rect(g, 29, 45, 6, 1, 'q');
  // Mancha de nieve teñida al pie, entre las raíces (5×2): ahí cae la lágrima.
  rect(g, 30, 76, 5, 2, 'N');
}

/** Vetas y nudos de la corteza (fijos, sin azar). */
function vetas(g: Grid): void {
  const lineas: [number, number, number][] = [
    [25, 40, 6], [29, 41, 4], [38, 42, 5], [24, 63, 8], [39, 64, 6], [27, 67, 6], [37, 70, 5], [26, 72, 3], [31, 43, 3], [33, 68, 4],
  ];
  for (const [x, y, n] of lineas) for (let i = 0; i < n; i++) px(g, x + (i > 3 ? 1 : 0), y + i, 'G');
  for (const [x, y] of [[24, 56], [38, 52], [30, 71]] as const) { rect(g, x, y, 2, 2, 'G'); px(g, x, y, 'j'); }
}

// ---- Cara -------------------------------------------------------------------------------------

type Cara = 0 | 1 | 2;

/** Ceja de corte en diagonal (G) arriba de un ojo: lado izquierdo o derecho. */
function ceja(g: Grid, lado: -1 | 1, xOjo: number, yOjo: number): void {
  // Baja hacia el centro: da un gesto serio sin ser un dibujo animado.
  const a = lado < 0 ? [[xOjo - 1, yOjo - 2], [xOjo, yOjo - 3], [xOjo + 1, yOjo - 3]] : [[xOjo + 4, yOjo - 2], [xOjo + 3, yOjo - 3], [xOjo + 2, yOjo - 3]];
  for (const [x, y] of a) px(g, x, y, 'G');
}

/** Savia: rastro de 1 px en `d` bajo un ojo, de la fila `desde` a la 62, con un quiebre de 1 px hacia fuera en la 56. */
function rastro(g: Grid, x: number, desde: number, fuera: -1 | 1): void {
  for (let y = desde; y <= 62; y++) px(g, y >= 56 ? x + fuera : x, y, 'd');
}

function cara(g: Grid, v: Cara): void {
  let ojoI = 48, ojoD = 48;
  if (v === 2) { ojoI = 46; ojoD = 49; }
  const hueco = (x: number, y: number, alto: number) => {
    rect(g, x, y, 4, alto, 'p');
    rect(g, x, y - 1, 4, 1, 'k'); // párpado
  };
  if (v === 0) {
    // Dormida: ojos como dos rayas de 4×1.
    for (const x of [26, 34]) { rect(g, x, 50, 4, 1, 'p'); rect(g, x, 49, 4, 1, 'k'); rect(g, x, 51, 4, 1, 'k'); } // pestaña cerrada: raya con sombra
    rect(g, 28, 58, 8, 1, 'p'); // boca recta
    rect(g, 28, 57, 8, 1, 'k'); rect(g, 28, 59, 8, 1, 'k');
    ceja(g, -1, 26, 50); ceja(g, 1, 34, 50);
    rastro(g, 27, 51, -1); rastro(g, 36, 51, 1);
  } else if (v === 1) {
    // Abierta: ojos huecos y boca abierta de 6×4.
    hueco(26, ojoI, 3); hueco(34, ojoD, 3);
    ceja(g, -1, 26, ojoI); ceja(g, 1, 34, ojoD);
    rect(g, 29, 57, 6, 4, 'p');
    rect(g, 29, 56, 6, 1, 'k'); rect(g, 29, 61, 6, 1, 'k');
    rastro(g, 27, 51, -1); rastro(g, 36, 51, 1);
  } else {
    // Torcida: un ojo más alto, boca en diagonal y una veta que cruza la frente.
    hueco(26, ojoI, 3); hueco(34, ojoD, 3);
    ceja(g, -1, 26, ojoI); ceja(g, 1, 34, ojoD);
    for (let i = 0; i < 8; i++) rect(g, 28 + i, 57 + Math.floor(i / 2), 1, 2, 'p'); // diagonal que baja a la derecha
    for (let x = 24; x <= 39; x++) px(g, x, 37 + Math.round((x - 24) * 0.2), 'G'); // veta que cruza la frente, sobre las cejas
    rastro(g, 27, 49, -1); rastro(g, 36, 51, 1);
  }
  // Nariz tallada: 2×4 de G.
  rect(g, 31, 51, 2, 4, 'G');
}

function arbol(v: Cara): string[] {
  const g = grid(64, 80);
  copa(g);
  tronco(g);
  vetas(g);
  cara(g, v);
  carambanos(g);
  outline(g, 'k');
  return toRows(g);
}

/** Árbol antiguo blanco, 3 variantes de 64×80 (pivote 32, 78): 0 dormida, 1 abierta, 2 torcida. */
export const ARBOL_BLANCO: string[][] = [arbol(0), arbol(1), arbol(2)];

// ---- Tocón blanco 24×14 (pivote 12, 13) ---------------------------------------------------------

function tocon(): string[] {
  const g = grid(24, 14);
  // Cuerpo con raíces que abren en las dos últimas filas.
  rect(g, 4, 5, 16, 8, 'j');
  rect(g, 4, 5, 3, 8, 'x');
  rect(g, 15, 5, 5, 8, 'q');
  rect(g, 3, 11, 18, 2, 'j'); rect(g, 3, 11, 3, 2, 'x'); rect(g, 17, 11, 4, 2, 'q');
  for (const [x, y] of [[8, 8], [11, 9], [13, 7], [9, 11]] as const) px(g, x, y, 'G');
  // Corte de arriba: elipse clara con dos anillos continuos de savia seca (trazados a lo largo de la elipse) y una gota fresca.
  for (let y = 0; y < 8; y++) for (let x = 0; x < 24; x++) {
    const d = ((x + 0.5 - 12) / 9.5) ** 2 + ((y + 0.5 - 4) / 3.6) ** 2;
    if (d <= 1) px(g, x, y, d > 0.8 ? 'j' : 'x');
  }
  for (const [rx, ry] of [[6.2, 2.3], [2.8, 0.9]] as const) {
    for (let a = 0; a < 6.2832; a += 0.05) px(g, Math.round(11.5 + Math.cos(a) * rx), Math.round(3.5 + Math.sin(a) * ry), 'd');
  }
  px(g, 17, 6, 'e'); px(g, 17, 7, 'e');
  outline(g, 'k');
  return toRows(g);
}

export const TOCON_BLANCO: string[][] = [tocon()];

// ---- Lágrima: 8 frames de 3×16 (osos-v3 §10.2) ---------------------------------------------------
// Fila r del frame = fila 51 + r del árbol. La columna 1 es el rastro del ojo izquierdo (x 27); a partir de la fila 5
// el rastro se corre un píxel hacia fuera (columna 0). El ojo derecho usa el mismo frame volteado.

const COL_RASTRO = (r: number): number => (r >= 5 ? 0 : 1);

function frameLagrima(f: number): string[] {
  const g = grid(3, 16);
  const gota = (r: number, alto: number, ch = 'e') => { for (let i = 0; i < alto; i++) px(g, COL_RASTRO(r + i), r + i, ch); };
  if (f === 0) px(g, 1, 0, 'e');
  else if (f === 1) { px(g, 1, 0, 'e'); px(g, 1, 1, 'd'); }
  else if (f >= 2 && f <= 5) {
    const tope = [0, 0, 3, 6, 9, 10][f]; // baja 3 px por cuadro y se frena al llegar al final del rastro
    gota(tope, 2);
    const detras = Math.max(0, tope - 2);
    for (let r = detras; r < tope; r++) px(g, COL_RASTRO(r), r, 'e'); // 2 px que luego vuelven a `d`
  } else if (f === 6) { rect(g, 0, 11, 2, 2, 'e'); }
  else { px(g, 0, 14, 'e'); px(g, 0, 15, 'e'); }
  return toRows(g);
}

export const LAGRIMA: string[][] = Array.from({ length: 8 }, (_, f) => frameLagrima(f));

/** Columna (x del árbol) del rastro de cada ojo y desde qué fila de la matriz arranca. */
export const OJOS_ARBOL = [
  { x: 26, y: 51, voltear: false },
  { x: 35, y: 51, voltear: true },
] as const;
