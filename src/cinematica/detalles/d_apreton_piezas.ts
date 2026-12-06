// Las manos de P3.8 ya pintadas (encargo V11a; rehechas en V15, lote 13), en tres cuadros: 0 se acercan, 1 se toman,
// 2 aprietan. Se leen por color: la del hombre, piel, por delante; la negra, detrás, la envuelve: su pulgar le cruza
// por arriba y sus cuatro yemas le asoman por abajo (`frente`). Todas las telas miden 207 × 180.
import { cicatriz, escalar, manga, type TipoMano } from './d_mano';
import { GUANTE, PUNO_BLANCO, SACO } from './d_tipos';
import { MANO_LENADOR } from './d_talla';
import { cadena, masa, raya, tela, type Capsula, type Punto, type Tela } from './d_trazo';

// ── Receta de V15 (design/v4/manos-trucos.md), la misma de `d_talla_piezas.ts`: los cuatro dedos son UNA masa
// ("manopla") con surcos de sombra, sin contorno entre ellos. La comparten los detalles del lote 13.
/** `frente`: lo que se pega DESPUÉS del objeto que la mano agarra. Misma medida y origen que `t`. */
export interface Pieza { t: Tela; ancla: Punto; frente?: Tela }
/** Dedos juntos: cápsulas paralelas que nacen de la línea de nudillos (centro `o`), hacia `dir`. */
export function dedos(o: Punto, dir: number, ancho: number, largos: readonly number[], abre = 0): Capsula[] {
  const n = largos.length, paso = ancho / n, r = paso * 0.62, px = -Math.sin(dir), py = Math.cos(dir), c: Capsula[] = [];
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2, x = o[0] + px * k * paso, y = o[1] + py * k * paso, a = dir + abre * k;
    c.push([x, y, r, x + Math.cos(a) * largos[i], y + Math.sin(a) * largos[i], r * 0.92]);
  }
  return c;
}
/** El surco entre dos dedos vecinos: una raya de sombra que no llega ni al nudillo ni a la punta. */
export function surcos(t: Tela, c: readonly Capsula[], tono: string, desde = 0.3, hasta = 0.9): void {
  for (let i = 0; i + 1 < c.length; i++) {
    const a = c[i], b = c[i + 1], x0 = (a[0] + b[0]) / 2, y0 = (a[1] + b[1]) / 2, x1 = (a[3] + b[3]) / 2, y1 = (a[4] + b[4]) / 2;
    raya(t, x0 + (x1 - x0) * desde, y0 + (y1 - y0) * desde, x0 + (x1 - x0) * hasta, y0 + (y1 - y0) * hasta, tono);
  }
}
/** Pulgar: tres puntos, con su uña (si el tipo la tiene) y el pliegue de la articulación. */
export function pulgar(t: Tela, p: readonly Punto[], r: readonly number[], tipo: TipoMano): void {
  masa(t, cadena(p, r), tipo.piel);
  const a = p[1], b = p[2], f = (u: number): Punto => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  if (tipo.unas) masa(t, cadena([f(0.5), f(0.96)], [r[2] * 0.5, r[2] * 0.58]), tipo.unas);
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, vx = (-(b[1] - a[1]) / n) * r[1] * 0.6, vy = ((b[0] - a[0]) / n) * r[1] * 0.6;
  if (tipo.piel.linea) raya(t, a[0] - vx, a[1] - vy, a[0] + vx, a[1] + vy, tipo.piel.sombra);
}


const LEN = escalar(MANO_LENADOR.joven, 1.25), W = LEN.ancho;
export const TELA_W = 207, TELA_H = 180, EJE = 90;
/** Cuánto le falta a cada mano para llegar, por cuadro. */
const DL = [-22, -3, 0], DN = [24, 3, 0];
/** Muñeca del leñador y del guante dentro de la tela, por cuadro. */
export const MUNECA_L = DL.map(d => 40 + d), MUNECA_N = DN.map(d => 176 + d);
const CIERRA = [0, 0.34, 0.55], L2 = [21, 23, 22, 18];

/** La mano del leñador: entra por la izquierda, dorso a la vista (se ve la cicatriz), pulgar arriba. La manga sale del cuadro. */
export function lenadorApreton(f: number): Tela {
  const t = tela(TELA_W, TELA_H), x = DL[f], y = EJE, piel = LEN.piel;
  const d1 = dedos([98 + x, y - 2], 0.06, 54, [25, 27, 26, 21], 0.02);
  const d2: Capsula[] = d1.map((c, i) => [c[3], c[4], c[5], c[3] + Math.cos(0.06 + CIERRA[f]) * L2[i], c[4] + Math.sin(0.06 + CIERRA[f]) * L2[i], c[5] * 0.9]);
  masa(t, [[40 + x, y + 2, 0.48 * W, 86 + x, y - 2, 0.5 * W], ...d1, ...d2], piel);
  surcos(t, d1, piel.sombra, 0.25, 1); surcos(t, d2, piel.sombra, 0, 0.85);
  cicatriz(t, [50 + x, y - 6], [78 + x, y + 9], piel);
  pulgar(t, f === 0 ? [[76 + x, y - 24], [92 + x, y - 46], [102 + x, y - 64]] : [[74 + x, y - 24], [96 + x, y - 40], [118 + x, y - 41]], [12.5, 10, 8.5], LEN);
  manga(t, 40 + x, y + 2, 0.04, W * 0.46, 150, MANO_LENADOR.manga.joven, MANO_LENADOR.puno.joven);
  return t;
}

/** El guante entero, con su puño blanco y la manga negra: va detrás de la mano del leñador. */
export function negroAtras(f: number): Tela {
  const t = tela(TELA_W, TELA_H), x = DN[f], y = EJE, largo = [40, 44, 42, 35];
  for (let i = 3; i >= 0; i--) {                              // los cuatro dedos, tendidos: al cerrar quedan tras la palma del hombre
    const fy = y - 14 + (i - 1.5) * 13;
    masa(t, [[124 + x, fy, 7.4, 124 + x - largo[i], fy + 1, 6.4]], GUANTE);
  }
  masa(t, [[120 + x, y - 15, 33, 176 + x, y - 20, 27]], GUANTE);
  if (f === 0) masa(t, cadena([[134 + x, y - 40], [118 + x, y - 60], [108 + x, y - 72]], [10, 8.5, 7]), GUANTE);
  manga(t, 176 + x, y - 20, Math.PI - 0.1, 27, 150, SACO, PUNO_BLANCO, 8, 8);
  return t;
}

/** Lo que el guante pone por delante al cerrar: el pulgar por arriba y cuatro yemas por abajo. */
export function negroFrente(f: number): Tela {
  if (f === 0) return tela(1, 1);
  const t = tela(TELA_W, TELA_H), x = DN[f], y = EJE, sube = f === 2 ? 4 : 0;
  masa(t, cadena([[146 + x, y - 34], [124 + x, y - 26], [103 + x, y - 14]], [13, 10.5, 8]), GUANTE);        // el pulgar, grueso, sobre los nudillos
  const c: Capsula[] = [];                                    // las yemas: una sola masa que asoma por el canto de la mano del hombre
  for (let i = 0; i < 4; i++) { const x0 = 52 + i * 11 + DL[f]; c.push([x0 + 4, y + 29, 6.8, x0, y + 16 - sube + [2, 0, 1, 4][i], 6]); }
  masa(t, c, GUANTE);
  for (let i = 0; i < 3; i++) raya(t, (c[i][0] + c[i + 1][0]) / 2, y + 27, (c[i][3] + c[i + 1][3]) / 2 + 1, y + 21, 'G', false);
  return t;
}

/** Caja del puño blanco en la tela (para encenderlo por dentro), por cuadro. */
export function cajaPuno(f: number): { x: number; y: number; w: number; h: number } {
  return { x: MUNECA_N[f] - 3, y: EJE - 20 - 38, w: 24, h: 78 };
}
/** Caja del puño de la manga roja (el brillo del leñador), por cuadro. */
export function cajaManga(f: number): { x: number; y: number; w: number; h: number } {
  return { x: MUNECA_L[f] - 21, y: EJE - 30, w: 10, h: 64 };
}
