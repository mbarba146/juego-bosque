// Herramientas de dibujo de las piezas del leñador (encargo V04). Todo esto corre UNA vez, al cargar el
// módulo: de aquí salen matrices de texto normales (las mismas que entiende `sprite`), nunca dentro de `dibujar`.
//
// Las piezas se escriben con claves provisionales (dígitos) que luego se tiñen según la edad:
//   1 barba oscura · 2 barba clara · 3 camisa · 4 sombra de camisa · 5 overol · 6 sombra de overol · 7 ojera
import type { Pieza } from '../nucleo/figura';

export type Tabla = string[][];
export type Edad = 'joven' | 'viejo' | 'erguido';

export const TINTES: Record<Edad, Record<string, string>> = {
  joven: { 1: 'c', 2: 'm', 3: 'e', 4: 'd', 5: 'b', 6: 'F', 7: 's' },
  viejo: { 1: 'i', 2: 'a', 3: 'd', 4: 'p', 5: 'z', 6: 'F', 7: 'u' },
  erguido: { 1: 'i', 2: 'a', 3: 'e', 4: 'd', 5: 'b', 6: 'F', 7: 'u' },
};
export const EDADES: Edad[] = ['joven', 'viejo', 'erguido'];

export function tabla(w: number, h: number): Tabla {
  return Array.from({ length: h }, () => Array<string>(w).fill('.'));
}

export function pon(g: Tabla, x: number, y: number, c: string): void {
  x = Math.round(x); y = Math.round(y);
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c;
}

export function caja(g: Tabla, x: number, y: number, w: number, h: number, c: string): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pon(g, x + i, y + j, c);
}

/** Mancha redonda de `gr` píxeles de diámetro centrada en (x, y). */
export function mancha(g: Tabla, x: number, y: number, gr: number, c: string): void {
  const r = (gr - 1) / 2, lim = (gr / 2) * (gr / 2) + 0.3;
  for (let j = 0; j < gr; j++) for (let i = 0; i < gr; i++) {
    if ((i - r) * (i - r) + (j - r) * (j - r) <= lim) pon(g, Math.round(x - r) + i, Math.round(y - r) + j, c);
  }
}

/** Trazo grueso de (x0, y0) a (x1, y1): un miembro (brazo, muslo) o un mango. */
export function hueso(g: Tabla, x0: number, y0: number, x1: number, y1: number, gr: number, c: string): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) mancha(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, gr, c);
}

/** Sombra propia: cada píxel `de` que no tiene nada debajo pasa a `a` (el borde de abajo del volumen). */
export function sombrea(g: Tabla, de: string, a: string): void {
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    if (g[y][x] === de && (y + 1 >= g.length || g[y + 1][x] === '.')) g[y][x] = a;
  }
}

/** Contorno `k` de 1 px alrededor de todo lo dibujado (vecinos en cruz). */
export function contorno(g: Tabla, c = 'k'): void {
  const h = g.length, w = g[0].length, marca: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g[y][x] !== '.') continue;
    if ((x > 0 && g[y][x - 1] !== '.') || (x < w - 1 && g[y][x + 1] !== '.')
      || (y > 0 && g[y - 1][x] !== '.') || (y < h - 1 && g[y + 1][x] !== '.')) marca.push(y * w + x);
  }
  for (const i of marca) g[(i / w) | 0][i % w] = c;
}

/** Copia lo dibujado en `src` encima de `dst`. */
export function sobre(dst: Tabla, src: Tabla): void {
  for (let y = 0; y < src.length; y++) for (let x = 0; x < src[0].length; x++) {
    if (src[y][x] !== '.') pon(dst, x, y, src[y][x]);
  }
}

/** Recorta la tabla a lo dibujado y la devuelve como pieza; (ox, oy) de la tabla pasa a ser su ancla. */
export function pieza(g: Tabla, ox: number, oy: number): Pieza {
  let x0 = g[0].length, x1 = -1, y0 = g.length, y1 = -1;
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    if (g[y][x] === '.') continue;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 < 0) return { m: ['.'], ax: 0, ay: 0 };
  const m: string[] = [];
  for (let y = y0; y <= y1; y++) m.push(g[y].slice(x0, x1 + 1).join(''));
  return { m, ax: ox - x0, ay: oy - y0 };
}

/** Sustituye las claves provisionales por las de una edad. */
export function tinta(m: string[], edad: Edad): string[] {
  const t = TINTES[edad];
  return m.map((fila) => fila.replace(/[1-7]/g, (d) => t[d]));
}

/** Las tres versiones (joven, viejo, erguido) de una pieza. */
export function porEdad<T extends Pieza>(p: T): Record<Edad, T> {
  return { joven: { ...p, m: tinta(p.m, 'joven') }, viejo: { ...p, m: tinta(p.m, 'viejo') }, erguido: { ...p, m: tinta(p.m, 'erguido') } };
}

/** Inclina una matriz hacia delante: la fila de arriba se corre `px` a la derecha y la de abajo, nada. */
export function inclina(m: string[], px: number): string[] {
  const h = m.length;
  return m.map((fila, y) => {
    const d = Math.round((px * (h - 1 - y)) / (h - 1));
    return '.'.repeat(d) + fila + '.'.repeat(px - d);
  });
}
