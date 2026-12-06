// El vaho (encargo V10; rehecho en V15, filas A9 y B8): el aliento que mide la vida de la niña. Es una nube: dos o
// tres bolitas que salen de la boca, se abren y suben, y se deshacen encogiéndose (sin tramado, que en una bolita
// chica deja cruces); nunca una cruz ni una flecha. No pasa del alcance del vaho de V10 (~10 px con fuerza 2). Con
// fuerza < 1 pinta como mínimo 2 px. No es emisivo: sube su propia luz a 3 (píntalo DESPUÉS de las luces). Con
// `{ fondo: true }` oscurece un nivel de luz un óvalo detrás, para que se vea sobre una pared o un cielo claros.
// Se exporta también desde vaho_humo.ts (los mismos nombres de siempre).
import { camX, camY } from '../nucleo/bufer';
import { idx } from '../nucleo/paleta_cine';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, type Lienzo } from '../nucleo/tipos';
import { mod } from './base';

const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_, X = idx('x'), J = idx('j'), A = idx('a');
/** Lo que dura un vaho: tres tiempos de 300 ms (nace, crece, se deshace). */
export const VIDA_VAHO = 900;

export interface OpcionesFondo {
  /** Oscurece un nivel de luz un óvalo detrás del vaho (para fondos claros) y le da al vaho luz 4. */
  fondo?: boolean;
}
const SIN_FONDO: OpcionesFondo = {};
/** Bolitas chicas, sin forma de cruz: 2 × 2, 4 × 3 y 5 × 4 (filas: desde, hasta, relativas al centro). */
const BOLITA: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 1], [0, 1]],
  [[1, 2], [0, 3], [1, 2]],
  [[1, 3], [0, 4], [0, 4], [1, 3]],
];
/** Cada bolita: tamaño relativo y cuánto sube de más (la del medio, la que más; la de la boca, algo, para dejar libre
 * la boca). La k-ésima va k huecos más allá. */
const TAM = [1, 1.15, 1], ALZA = [0.3, 1, 0.4];
/** Dónde va la bolita de la boca (px desde la boca, como el vaho de V10) y el hueco entre bolitas, a la edad `q` 0..1. */
const base = (fuerza: number, q: number): number => 1 + fuerza * (0.9 + q);
const hueco = (fuerza: number, q: number): number => (fuerza / 2) * 1.6 * (1 + q) + (fuerza < 1.5 ? 0.8 : 0);

/** Un píxel de pantalla del vaho, con su luz (y sin pasarse del lienzo). */
function px(l: Lienzo, sx: number, sy: number, v: number, luz: number): void {
  if (sx < 0 || sx >= ANCHO || sy < 0 || sy >= ALTO) return;
  const i = sy * ANCHO + sx;
  l.pix[i] = v;
  if (luz > l.luz[i]) l.luz[i] = luz;
}

/** Una bolita lisa de radio `r` centrada en (cx, cy) del mundo: cada píxel tiene un vecino en diagonal (no hay cruz). */
function bolita(l: Lienzo, cx: number, cy: number, r: number, v: number, luz: number): void {
  const ox = camX(l), oy = camY(l), mx = Math.round(cx) - ox, my = Math.round(cy) - oy;
  if (r < 2.4) {
    const f = BOLITA[r < 1.2 ? 0 : r < 1.8 ? 1 : 2], w = f[1][1] + 1, h = f.length, x0 = mx - (w >> 1), y0 = my - (h >> 1);
    for (let j = 0; j < h; j++) for (let i = f[j][0]; i <= f[j][1]; i++) px(l, x0 + i, y0 + j, v, luz);
    return;
  }
  const a = Math.ceil(r), q = 1 / ((r + 0.5) * (r + 0.5));
  for (let dy = -a; dy <= a; dy++) for (let dx = -a; dx <= a; dx++) {
    if ((dx * dx + dy * dy) * q < 1) px(l, mx + dx, my + dy, v, luz);   // disco liso: sin orilla en rombo
  }
}

/** Baja un nivel la luz en un óvalo (mundo), con la orilla tramada: el fondo oscuro que le pone el vaho. */
function velo(l: Lienzo, cx: number, cy: number, rx: number, ry: number): void {
  const ox = camX(l), oy = camY(l), mx = Math.round(cx) - ox, my = Math.round(cy) - oy, a = Math.ceil(rx), b = Math.ceil(ry);
  for (let dy = -b; dy <= b; dy++) for (let dx = -a; dx <= a; dx++) {
    const sx = mx + dx, sy = my + dy, d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
    if (d >= 1 || sx < 0 || sx >= ANCHO || sy < 0 || sy >= ALTO) continue;
    if (d > 0.55 && BAYER[(sy & 3) * 4 + (sx & 3)] >= (1 - d) * 36) continue;
    const i = sy * ANCHO + sx;
    if (l.luz[i] > 0) l.luz[i]--;
  }
}

/**
 * UN vaho, `edad` ms después de exhalar desde la boca (x, y). Sube ~6 px y se aleja hacia `dir`. `fuerza` 0..3:
 * 3 = tres bolitas grandes (el leñador), 2 = tres medianas, 1 = dos de 2 × 2 (la niña dormida), < 1 = una sola
 * de 2 × 2 que acaba en 2 px y dura la mitad (P3.7). No pinta si ya pasó.
 */
export function vahoUno(l: Lienzo, x: number, y: number, edad: number, fuerza = 2, dir = 1, o: OpcionesFondo = SIN_FONDO): void {
  if (edad < 0 || fuerza <= 0) return;
  const vida = fuerza < 1 ? VIDA_VAHO * 0.55 : VIDA_VAHO;
  if (edad >= vida) return;
  const p = edad / vida, luz = o.fondo ? 4 : 3, n = fuerza < 1 ? 1 : fuerza < 2 ? 2 : 3, sube = 6 * p * (2 - p) * Math.min(1, 0.4 + fuerza * 0.3);
  if (o.fondo) {                                                         // el óvalo oscuro, detrás de toda la nube
    const e = fuerza / 2, largo = base(fuerza, p) + (n - 1) * hueco(fuerza, p), r = Math.max(1, e * (1 + 1.1 * p) * 1.3);
    velo(l, x + dir * (largo / 2 + 0.5), y - sube - 1, largo / 2 + r + 3, r + 3.5);
  }
  if (n === 1) {                                                         // la más chica: 2 × 2, y al final 2 × 1 (nunca menos de 2 px)
    const cx = x + dir * (1 + p * 2), cy = y - sube;
    px(l, Math.round(cx) - camX(l), Math.round(cy) - camY(l), p < 0.5 ? X : J, luz);
    px(l, Math.round(cx) + dir - camX(l), Math.round(cy) - camY(l), p < 0.75 ? J : A, luz);
    if (p < 0.6) { px(l, Math.round(cx) - camX(l), Math.round(cy) - 1 - camY(l), J, luz); px(l, Math.round(cx) + dir - camX(l), Math.round(cy) - 1 - camY(l), J, luz); }
    return;
  }
  for (let k = n - 1; k >= 0; k--) {                                     // de la más lejana a la de la boca
    const t0 = k * 0.12, q = Math.max(0, (p - t0) / (1 - t0)), e = fuerza / 2;
    if (p < t0) continue;
    const cx = x + dir * (base(fuerza, q) + k * hueco(fuerza, q)), cy = y - sube - ALZA[k] * e * (1.5 + q);   // se separan al subir
    const r = e * (1 + 1.1 * q) * TAM[k] * (q < 0.6 ? 1 : 1 - (q - 0.6) * 1.5);   // al final se encoge hasta 2 × 2
    bolita(l, cx, cy, r, q < 0.3 ? X : q < 0.75 ? J : A, luz);
  }
}

export interface OpcionesVaho extends OpcionesFondo {
  /** ms entre un vaho y el siguiente. Por defecto 2400. */
  intervalo?: number;
  /** 0..3 (ver `vahoUno`). Por defecto 2. */
  fuerza?: number;
  /** +1 exhala a la derecha, −1 a la izquierda. */
  dir?: number;
  /** ms que se retrasa el primer vaho (para desfasar dos personajes). */
  desfase?: number;
}
const SIN: OpcionesVaho = {};

/** Vaho que se repite cada `intervalo` ms: la respiración de alguien en el frío. */
export function vaho(l: Lienzo, x: number, y: number, t: number, o: OpcionesVaho = SIN): void {
  const cada = o.intervalo ?? 2400, tt = t - (o.desfase ?? 0);
  if (tt < 0) return;
  vahoUno(l, x, y, mod(tt, cada), o.fuerza ?? 2, o.dir ?? 1, o);
}

/**
 * Cuándo empezó el último aliento antes de `t`, si el intervalo entre alientos se alarga de `de` a `a` ms
 * a lo largo de `dura` ms. Se calcula recorriendo los alientos desde 0 (unas pocas vueltas, sin memoria).
 */
export function ultimoAliento(t: number, de: number, a: number, dura: number): number {
  let tk = 0;
  for (let n = 0; n < 200; n++) {
    const sig = tk + de + (a - de) * Math.min(1, tk / dura);
    if (sig > t) break;
    tk = sig;
  }
  return tk;
}

/**
 * El pulso que se apaga (P2.2 → P3.7): los vahos se espacian de `de` a `a` ms y se achican de `fuerzaDe` a
 * `fuerzaA` a lo largo de `dura` ms. Cada vaho conserva la fuerza con la que nació. `o.fondo`: ver `vahoUno`.
 */
export function vahoPulso(
  l: Lienzo, x: number, y: number, t: number, de: number, a: number, dura: number,
  fuerzaDe = 2, fuerzaA = 0.4, dir = 1, o: OpcionesFondo = SIN_FONDO,
): void {
  if (t < 0) return;
  const t0 = ultimoAliento(t, de, a, dura), p = Math.min(1, t0 / dura);
  vahoUno(l, x, y, t - t0, fuerzaDe + (fuerzaA - fuerzaDe) * p, dir, o);
}
