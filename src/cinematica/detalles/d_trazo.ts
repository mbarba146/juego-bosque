// Pincel de los planos detalle (encargo V11). Todo se pinta UNA vez, al cargar el módulo, sobre una
// `Tela` (un `Sprite` normal) que luego se pega con `pegar`. Nada de esto corre dentro de `dibujar`.
// La forma básica es la `masa`: unión de cápsulas (tramos gruesos de punta redonda) con contorno de
// 1 px y tres tonos según de dónde viene la luz. Un dedo es una masa; una palma, otra.
import { idx } from '../nucleo/paleta_cine';
import type { Sprite } from '../nucleo/tipos';

export type Tela = Sprite;
/** Tonos de un material: luz, base, sombra y línea de contorno ('' = sin contorno). `filo`: borde claro de 1 px. */
export interface Tonos { luz: string; base: string; sombra: string; linea: string; filo?: string; brillo?: string }
/** Cápsula: [x0, y0, r0, x1, y1, r1]. */
export type Capsula = readonly [number, number, number, number, number, number];
export type Punto = [number, number];

/** De dónde viene la luz (unitario): arriba a la izquierda, como la lumbre de la cabaña. */
export const LUZ: Punto = [-0.6, -0.8];

export function tela(w: number, h: number): Tela {
  return { w, h, pix: new Uint8Array(w * h) };
}

/** Distancia con signo de (px, py) a la cápsula; deja en `N` la normal × profundidad para sombrear. */
const N = [0, 0];
function dist(c: Capsula, px: number, py: number): number {
  const dx = c[3] - c[0], dy = c[4] - c[1], l2 = dx * dx + dy * dy;
  let u = l2 > 0 ? ((px - c[0]) * dx + (py - c[1]) * dy) / l2 : 0;
  u = u < 0 ? 0 : u > 1 ? 1 : u;
  const r = c[2] + (c[5] - c[2]) * u;
  const ex = px - (c[0] + dx * u), ey = py - (c[1] + dy * u);
  N[0] = ex / (r || 1); N[1] = ey / (r || 1);
  return Math.sqrt(ex * ex + ey * ey) - r;
}

/**
 * Pinta la unión de cápsulas: contorno de 1 px por fuera y relleno en tres tonos. `corte` (0..1) mueve
 * la frontera de la luz; `plano` quita el sombreado (un solo tono con filo).
 */
export function masa(t: Tela, caps: readonly Capsula[], tn: Tonos, luz: Punto = LUZ): void {
  let x0 = t.w, y0 = t.h, x1 = 0, y1 = 0;
  for (const c of caps) {
    const r = Math.max(c[2], c[5]) + 2;
    x0 = Math.min(x0, c[0] - r, c[3] - r); x1 = Math.max(x1, c[0] + r, c[3] + r);
    y0 = Math.min(y0, c[1] - r, c[4] - r); y1 = Math.max(y1, c[1] + r, c[4] + r);
  }
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(t.w - 1, Math.ceil(x1)); y1 = Math.min(t.h - 1, Math.ceil(y1));
  const cLuz = idx(tn.luz), cBase = idx(tn.base), cSom = idx(tn.sombra), cLin = tn.linea ? idx(tn.linea) : 0;
  const cFilo = tn.filo ? idx(tn.filo) : 0, cBri = tn.brillo ? idx(tn.brillo) : 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      let d = 1e9, nx = 0, ny = 0;
      for (const c of caps) {
        const e = dist(c, x + 0.5, y + 0.5);
        if (e < d) { d = e; nx = N[0]; ny = N[1]; }
      }
      if (d > 1) continue;
      const i = y * t.w + x;
      if (d > 0) { if (cLin) t.pix[i] = cLin; continue; }
      const n = nx * luz[0] + ny * luz[1];              // 1 = de cara a la luz, −1 = de espaldas
      let v = cBase;
      if (n > 0.42 || (n > 0.3 && ((x + y) & 1) === 0)) v = cLuz;
      else if (n < -0.38 || (n < -0.26 && ((x + y) & 1) === 0)) v = cSom;
      if (cBri && n > 0.78) v = cBri;
      if (cFilo && d > -2.2 && n > 0.1) v = cFilo;
      t.pix[i] = v;
    }
  }
}

/** Cadena de tramos (un dedo, un brazo): puntos y radios → cápsulas. */
export function cadena(p: readonly Punto[], r: readonly number[]): Capsula[] {
  const c: Capsula[] = [];
  for (let i = 0; i + 1 < p.length; i++) c.push([p[i][0], p[i][1], r[i], p[i + 1][0], p[i + 1][1], r[i + 1]]);
  return c;
}

/** Un píxel, solo si cae dentro de la tela. `sobre`: solo si ya hay algo pintado (para marcas en la piel). */
export function marca(t: Tela, x: number, y: number, c: string, sobre = true): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= t.w || y >= t.h) return;
  const i = y * t.w + x;
  if (sobre && (t.pix[i] === 0 || t.pix[i] === idx('k'))) return;
  t.pix[i] = idx(c);
}

/** Raya de 1 px entre dos puntos, con `marca`. */
export function raya(t: Tela, x0: number, y0: number, x1: number, y1: number, c: string, sobre = true): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) marca(t, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, sobre);
}

/** Cambia una clave por otra dentro de una caja de la tela (yemas blancas, costuras, manchas). */
export function tine(t: Tela, x: number, y: number, w: number, h: number, de: string, a: string): void {
  const cd = idx(de), ca = idx(a);
  for (let j = Math.max(0, y); j < Math.min(t.h, y + h); j++) {
    for (let i = Math.max(0, x); i < Math.min(t.w, x + w); i++) if (t.pix[j * t.w + i] === cd) t.pix[j * t.w + i] = ca;
  }
}

/** Copia de una tela (para variantes: la misma mano con otro detalle). */
export function copia(t: Tela): Tela {
  return { w: t.w, h: t.h, pix: t.pix.slice() };
}

export const giro = (x: number, y: number, a: number): Punto =>
  [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
