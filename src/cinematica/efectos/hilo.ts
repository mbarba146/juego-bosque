// El hilo (encargo V10): la línea dorada que ata al leñador con el hombre de negro, su versión gris y
// apagada (la de la gente gris), los tres puntos de luz que lo recorren en el apretón, la raíz con la que
// entra en el pecho negro y la lazada floja de la muñeca. El dorado es emisivo; el gris no brilla.
import { emi, idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ALTO as ALTO_, ANCHO as ANCHO_, type Lienzo } from '../nucleo/tipos';
import { camX, camY } from '../nucleo/bufer';
import { cruz, mod, pm } from './base';

const ANCHO = ANCHO_, ALTO = ALTO_;
const T = emi('t'), Y = emi('y'), X = emi('x'), O = emi('o'), D = emi('d');
const GRIS = idx('i'), GRIS2 = idx('G'), SOMBRA = idx('r'), SOMBRA_GRIS = idx('q');
/** Claves claras (nieve, cielo pálido): sobre ellas el hilo lleva debajo 1 px de sombra para despegarse. */
const CLARA = new Uint8Array(64);
for (const c of 'jxaqwCLN') CLARA[idx(c)] = 1;

/** Punto de la curva: lo deja en `PT` (se reutiliza; cópialo si lo guardas). */
export const PT = { x: 0, y: 0 };
/**
 * Curva suave (Catmull-Rom) que pasa por todos los `puntos` = [x0, y0, x1, y1, …]; `p` 0..1 la recorre.
 * Con 2 puntos es una recta. Deja el resultado en `PT`.
 */
export function enCurva(puntos: readonly number[], p: number): void {
  const n = puntos.length >> 1, q = (p <= 0 ? 0 : p >= 1 ? 1 : p) * (n - 1);
  const i = Math.min(n - 2, Math.floor(q)), u = q - i;
  const a = Math.max(0, i - 1) * 2, b = i * 2, c = (i + 1) * 2, d = Math.min(n - 1, i + 2) * 2;
  const u2 = u * u, u3 = u2 * u;
  const fa = -0.5 * u3 + u2 - 0.5 * u, fb = 1.5 * u3 - 2.5 * u2 + 1, fc = -1.5 * u3 + 2 * u2 + 0.5 * u, fd = 0.5 * u3 - 0.5 * u2;
  PT.x = puntos[a] * fa + puntos[b] * fb + puntos[c] * fc + puntos[d] * fd;
  PT.y = puntos[a + 1] * fa + puntos[b + 1] * fb + puntos[c + 1] * fc + puntos[d + 1] * fd;
}
/** Largo aproximado de la curva en px (suma de los tramos rectos). */
export function largoCurva(puntos: readonly number[]): number {
  let s = 0;
  for (let i = 2; i < puntos.length; i += 2) s += Math.hypot(puntos[i] - puntos[i - 2], puntos[i + 1] - puntos[i - 1]);
  return s;
}

export interface OpcionesHilo {
  /** El hilo de la gente gris: `i`, sin destellos ni emisión. */
  gris?: boolean;
  /** Hasta tres puntos de luz que lo recorren: posiciones 0..1 a lo largo del hilo (P3.8). */
  luces?: readonly number[];
  /** 0..1: cuánto brilla. Con 0 no hay destellos y el dorado baja a `o` (el hilo «se afloja», P6.10). */
  brillo?: number;
}
const SIN: OpcionesHilo = {};

/**
 * El hilo: línea de 1 px que pasa por `puntos` ([x, y, x, y…], del mundo), dibujada desde el primero
 * hasta la fracción `avance` (0 no pinta nada; 1 llega al último punto). Destellos `y` viajan por él
 * hacia el final. Sobre fondo claro lleva 1 px de sombra debajo. Devuelve cuántos píxeles pintó.
 */
export function hilo(l: Lienzo, puntos: readonly number[], avance: number, t: number, o: OpcionesHilo = SIN): number {
  if (avance <= 0 || puntos.length < 4) return 0;
  const gris = o.gris === true, brillo = o.brillo ?? 1, pix = l.pix, ox = camX(l), oy = camY(l);
  const pasos = Math.ceil(largoCurva(puntos) * 1.5), fin = Math.round(pasos * Math.min(1, avance));
  const corre = Math.floor(t / 45), base = gris ? GRIS : brillo > 0 ? T : O;
  let k = 0, ux = -9999, uy = -9999;
  for (let s = 0; s <= fin; s++) {
    enCurva(puntos, s / pasos);
    const sx = Math.floor(PT.x) - ox, sy = Math.floor(PT.y) - oy;
    if (sx === ux && sy === uy) continue;
    ux = sx; uy = sy; k++;
    if (sx < 0 || sx >= ANCHO || sy < 0 || sy >= ALTO - 1) continue;
    const i = sy * ANCHO + sx, punta = avance < 1 && s > fin - 4;
    // La sombra: solo si debajo hay nieve (o algo claro) y no es el propio hilo.
    if (CLARA[pix[i + ANCHO] & 127] && pix[i + ANCHO] < 128) pix[i + ANCHO] = gris ? SOMBRA_GRIS : SOMBRA;
    const d = mod(k - corre, 29);
    pix[i] = gris ? (k % 7 === 3 ? GRIS2 : GRIS) : punta ? X : brillo > 0 && d < 3 ? (d === 1 ? X : Y) : base;
  }
  const luces = o.luces;
  if (luces) for (let j = 0; j < luces.length && j < 3; j++) {
    const p = luces[j];
    if (p < 0 || p > avance) continue;
    enCurva(puntos, p);
    cruz(l, PT.x, PT.y, X, X);
    for (let q = 0; q < 4; q++) { pm(l, PT.x + (q & 1 ? 1 : -1), PT.y + (q & 2 ? 1 : -1), Y); pm(l, PT.x + (q & 1 ? 2 : -2) * (q & 2 ? 1 : 0), PT.y + (q & 2 ? 0 : q & 1 ? 2 : -2), T); }
  }
  return k;
}

/**
 * La raíz (P6.8, detalle): el hilo que llega a (x, y) se abre hacia `dir` en raicillas que se bifurcan,
 * `largo` px adentro. `avance` 0..1 las hace crecer. Doradas en el tronco y rojizas en las puntas: están
 * metidas en la carne del pecho negro.
 */
export function raiz(l: Lienzo, x: number, y: number, dir: number, largo = 26, avance = 1, ramas = 5): void {
  if (avance <= 0) return;
  for (let r = 0; r < ramas; r++) {
    const abre = (r / (ramas - 1) - 0.5) * 1.9, n = Math.round(largo * (0.6 + azar(71, r) * 0.4) * avance);
    let px = x, py = y, ang = abre * 0.35;
    for (let s = 0; s < n; s++) {
      const p = s / largo;
      ang += (abre - ang) * 0.12 + (azar(72 + r, s >> 2) - 0.5) * 0.5;      // se abre y titubea
      px += Math.cos(ang) * dir; py += Math.sin(ang);
      pm(l, px, py, p < 0.35 ? T : p < 0.6 ? O : D);
      if (s === (n >> 1) && r % 2 === 0) {                                // una raicilla secundaria
        let qx = px, qy = py;
        for (let j = 0; j < n * 0.35; j++) { qx += dir * 0.7; qy += abre > 0 ? -0.7 : 0.7; pm(l, qx, qy, j < 3 ? O : D); }
      }
    }
  }
}

export interface OpcionesLazada {
  /** Radios de la lazada. Por defecto 3 × 4 (muñeca a escala M); en plano detalle, 9 × 12 o más. */
  rx?: number;
  ry?: number;
  /** Grosor en px: 1 (por defecto) o 2 (plano detalle). */
  grosor?: number;
  /** La de la gente gris. */
  gris?: boolean;
  /** 0..1: aplastada contra el suelo (1 = tirada en la nieve, casi una raya). */
  plana?: number;
  /** Largo de los dos cabos sueltos, en px. Por defecto `rx`. */
  cabo?: number;
}
const SIN_LAZADA: OpcionesLazada = {};

/**
 * La lazada: una vuelta de hilo SIN NUDO alrededor de la muñeca, centrada en (x, y). Está floja (cuelga
 * más por abajo) y arriba se ve que los dos cabos solo se cruzan: no hay nudo que deshacer.
 */
export function lazada(l: Lienzo, x: number, y: number, t: number, o: OpcionesLazada = SIN_LAZADA): void {
  const rx = o.rx ?? 3, plana = o.plana ?? 0, ry = (o.ry ?? 4) * (1 - plana * 0.8), g = o.grosor ?? 1;
  const gris = o.gris === true, cabo = o.cabo ?? rx, pasos = Math.ceil((rx + ry) * 4), corre = Math.floor(t / 70);
  for (let s = 0; s <= pasos; s++) {
    // Se recorre casi toda la vuelta; el hueco de arriba (donde los cabos se cruzan) queda abierto.
    const a = -1.2 + (s / pasos) * 5.5, floja = Math.sin(a) > 0 ? 1.25 : 1;
    const px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry * floja;
    const c = gris ? (s % 5 === 2 ? GRIS2 : GRIS) : mod(s - corre, 17) < 2 ? X : s % 6 === 0 ? Y : T;
    pm(l, px, py, c);
    if (g > 1) pm(l, px + (Math.cos(a) > 0 ? -1 : 1), py, gris ? GRIS2 : O);
  }
  for (let j = 1; j <= cabo; j++) {                                    // los dos cabos, cruzados y sueltos
    const sube = Math.round(ry) + Math.round(j * 0.6 * (1 - plana));
    pm(l, x + j * 0.8, y - sube, gris ? GRIS : j === cabo ? O : T);
    pm(l, x - j * 0.9 + 1, y - sube + 1, gris ? GRIS2 : j === cabo ? O : T);
  }
}

/**
 * Sacarse la lazada y dejarla caer (P6.8): `p` 0..1. Hasta 0,62 (5 cuadros) se desliza desde la muñeca
 * (x, y) hacia `dir` saliendo por la mano; después (3 cuadros) cae hasta `sueloY` y queda tirada, plana.
 */
export function lazadaCae(
  l: Lienzo, x: number, y: number, sueloY: number, p: number, t: number, dir = 1, o: OpcionesLazada = SIN_LAZADA,
): void {
  const rx = o.rx ?? 3, sale = Math.min(4, Math.floor((p / 0.62) * 5)) / 4;
  CAE.rx = rx; CAE.ry = o.ry; CAE.grosor = o.grosor; CAE.gris = o.gris; CAE.cabo = o.cabo;
  if (p < 0.62) { CAE.plana = 0; lazada(l, x + dir * sale * rx * 2.5, y + sale * 1.5, t, CAE); return; }
  const cae = Math.min(2, Math.floor(((p - 0.62) / 0.38) * 3)) / 2, y0 = y + 1.5;
  CAE.plana = cae;
  lazada(l, x + dir * rx * (2.5 + cae), y0 + (sueloY - y0) * cae * cae, t, CAE);
}
const CAE: OpcionesLazada = {};
