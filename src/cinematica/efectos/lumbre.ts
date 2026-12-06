// La lumbre (encargo V10): llama de 6 cuadros en 4 tamaños, brasas, chispas que suben, prender en 3 pasos
// y la luz que parpadea. La llama y la brasa son emisivas. Las llamas se trazan UNA vez al cargar el
// módulo (lenguas con panza que se mecen); en `dibujar` solo se pegan.
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzRedonda, parpadeo } from '../nucleo/luz';
import { emi, idx, remapa } from '../nucleo/paleta_cine';
import { azar, paso } from '../nucleo/ruido';
import type { Lienzo, Sprite } from '../nucleo/tipos';
import { pm } from './base';

/** Tamaños de llama: 0 mínima (rescoldo con una lengua), 1 chica, 2 media, 3 grande. */
export const LLAMA = { minima: 0, chica: 1, media: 2, grande: 3 } as const;
/** Ancho y alto de cada tamaño, en píxeles. */
export const MEDIDAS: readonly (readonly [number, number])[] = [[5, 6], [9, 13], [13, 21], [19, 32]];
const CUADROS = 6;
/** Capas de fuera adentro: rojo, naranja, amarillo, blanco. Cada una es la lengua encogida hacia la base. */
const CAPAS = [idx('e'), idx('o'), idx('y'), idx('x')];
const ENCOGE = [1, 0.76, 0.52, 0.3];
/** Alto de la llama en cada cuadro (respira) y lenguas: [desvío, ancho, alto, fase]. */
const ALTO_CUADRO = [1, 0.9, 1.06, 0.84, 0.97, 0.9];
const LENGUAS = [[0, 0.86, 1, 0], [-0.3, 0.54, 0.6, 2.1], [0.28, 0.5, 0.46, 4.2]];

/** Panza de la lengua: ancha abajo, más ancha a un cuarto de la altura y en punta arriba. */
function panza(u: number): number {
  return ((0.4 + 2.2 * u) * Math.pow(1 - u, 1.25)) / 0.78;
}

function trazar(tam: number, cuadro: number): Sprite {
  const [W, H] = MEDIDAS[tam];
  const w = W + 8, h = H + 5, pix = new Uint8Array(w * h), cx = w / 2;
  const lenguas = tam === 0 ? 1 : tam === 1 ? 2 : 3;
  for (let c = 0; c < CAPAS.length; c++) {
    if (tam === 0 && c === 3) break;                                   // la mínima no llega a blanco
    for (let k = 0; k < lenguas; k++) {
      const [dx, an, al, fase] = LENGUAS[k];
      const alto = H * ALTO_CUADRO[(cuadro + k * 2) % CUADROS] * al * ENCOGE[c];
      for (let j = 0; j < h; j++) {
        const u = (j + 0.5) / alto;
        if (u >= 1) break;
        const medio = (W / 2) * an * ENCOGE[c] * panza(u);
        const mece = W * 0.24 * u * u * Math.sin((cuadro / CUADROS) * 6.2832 + fase + u * 2.6);
        const centro = cx + dx * W * (1 - u * 0.35) + mece;
        const x0 = Math.round(centro - medio), x1 = Math.round(centro + medio);
        for (let x = Math.max(0, x0); x < Math.min(w, Math.max(x1, x0 + 1)); x++) pix[(h - 1 - j) * w + x] = CAPAS[c];
      }
    }
  }
  if (tam > 0 && (cuadro === 2 || cuadro === 5)) {                      // una lengüeta que se suelta
    const y = h - 1 - Math.round(H * ALTO_CUADRO[cuadro]) - 1, x = Math.round(cx + (cuadro === 2 ? 1 : -2));
    if (y >= 0) { pix[y * w + x] = CAPAS[1]; if (tam > 1 && y > 0) pix[(y - 1) * w + x] = CAPAS[0]; }
  }
  return { w, h, pix };
}

const LLAMAS: Sprite[][] = MEDIDAS.map((_, tam) => Array.from({ length: CUADROS }, (_, c) => trazar(tam, c)));
const VIVA: OpcionesPegar = { emisivo: true };
/** El matiz del trato: todo un paso más rojo (el blanco pasa a amarillo y el rojo a granate). */
const ROJA: OpcionesPegar = { emisivo: true, remapa: remapa({ x: 'y', y: 'o', o: 'e', e: 'd' }) };
const D = emi('d'), E = emi('e'), O = emi('o'), Y = emi('y'), T = emi('t');

export interface OpcionesLumbre {
  /** 0 mínima, 1 chica, 2 media (por defecto), 3 grande. */
  tamano?: number;
  /** El fuego del trato: más rojo. */
  roja?: boolean;
  /** Cuántas chispas suben (por defecto 2, 4, 6, 8 según el tamaño; 0 = ninguna). */
  chispas?: number;
  /** Lecho de brasas bajo la llama (por defecto sí). */
  brasas?: boolean;
}
const SIN: OpcionesLumbre = {};
const tamEntero = (t: number): number => (t < 0 ? 0 : t > 3 ? 3 : Math.floor(t));

/** La llama sola: su base queda centrada en (x, y). 6 cuadros a 125 ms. */
export function llama(l: Lienzo, x: number, y: number, t: number, tamano = 2, roja = false): void {
  const s = LLAMAS[tamEntero(tamano)][paso(t, 125, CUADROS)];
  pegar(l, s, Math.floor(x) - (s.w >> 1), Math.floor(y) - s.h + 1, roja ? ROJA : VIVA);
}

/**
 * Lecho de brasas de `ancho` px centrado en (x, y): dos filas que laten cada una a su ritmo.
 * `vida` 0..1: con 1 hay amarillos; con 0,3 quedan granates y algún naranja; con 0 no pinta.
 */
export function brasas(l: Lienzo, x: number, y: number, ancho: number, t: number, vida = 1): void {
  if (vida <= 0) return;
  const x0 = Math.floor(x) - (ancho >> 1), c = Math.floor(t / 250);
  for (let i = 0; i < ancho; i++) {
    const a = azar(31 + i, c + (i & 3)) * vida, orilla = i === 0 || i === ancho - 1;
    pm(l, x0 + i, y, a > 0.78 ? Y : a > 0.45 ? O : a > 0.18 ? E : D);
    if (!orilla) pm(l, x0 + i, y + 1, a > 0.6 ? E : D);
  }
}

/**
 * `n` chispas que suben desde (x, y) hasta `alto` px, meciéndose; nacen amarillas y mueren rojas.
 * Cada chispa es f(i, t): no hay lista que actualizar.
 */
export function chispasSuben(l: Lienzo, x: number, y: number, t: number, n = 6, alto = 46, semilla = 3): void {
  for (let i = 0; i < n; i++) {
    const vida = 900 + azar(semilla, i) * 900, tt = t + azar(semilla + 1, i) * vida;
    const vuelta = Math.floor(tt / vida), a = tt / vida - vuelta;
    if (azar(semilla + 2, i + vuelta * 17) < 0.25) continue;            // no todas salen siempre
    const lado = (azar(semilla + 3, i + vuelta * 17) - 0.5) * 2;
    const sx = x + lado * 4 + lado * 7 * a + Math.sin(a * 9 + i) * 1.6;
    const sy = y - a * (2 - a) * 0.5 * alto * (0.6 + azar(semilla + 4, i + vuelta) * 0.8);
    if (a > 0.8 && ((Math.floor(t / 60) + i) & 1)) continue;            // al final titila y se va
    pm(l, sx, sy, a < 0.25 ? Y : a < 0.5 ? T : a < 0.75 ? O : E);
  }
}

/** La lumbre completa en (x, y) = base de la llama (el anclaje `HOGAR`): brasas, llama y chispas. */
export function lumbre(l: Lienzo, x: number, y: number, t: number, o: OpcionesLumbre = SIN): void {
  const tam = tamEntero(o.tamano ?? 2), medida = MEDIDAS[tam];
  llama(l, x, y, t, tam, o.roja);
  if (o.brasas ?? true) brasas(l, x, y, medida[0] + 2, t, 0.55 + tam * 0.15);
  const n = o.chispas ?? (tam + 1) * 2;
  if (n > 0) chispasSuben(l, x, y - medida[1] * 0.6, t, n, 26 + tam * 12);
}

const PRENDE: OpcionesLumbre[] = [0, 1, 2, 3].map((tamano) => ({ tamano }));
/**
 * Prender en 3 pasos (P4.8, P6.7). `p` 0..1: hasta 1/3 solo rescoldo y una chispa; hasta 2/3 la llama
 * mínima; hasta 1 la chica; en 1, el tamaño `final`. Devuelve el tamaño pintado (−1 = aún sin llama).
 */
export function prender(l: Lienzo, x: number, y: number, t: number, p: number, final = 2): number {
  if (p <= 0) return -1;
  const etapa = p >= 1 ? tamEntero(final) : p >= 2 / 3 ? Math.min(1, final) : p >= 1 / 3 ? 0 : -1;
  if (etapa < 0) { brasas(l, x, y, 5, t, 0.2 + p * 1.5); chispasSuben(l, x, y - 1, t, 1, 10); return -1; }
  lumbre(l, x, y, t, PRENDE[etapa]);
  return etapa;
}
/** Parte del radio de luz que corresponde a cada paso de `prender`: 0,12 · 0,35 · 0,65 · 1. */
export function radioPrender(p: number): number {
  return p <= 0 ? 0 : p >= 1 ? 1 : p >= 2 / 3 ? 0.65 : p >= 1 / 3 ? 0.35 : 0.12;
}

/**
 * La luz de la lumbre: redonda, con el radio que salta entre −4, 0 y +3 px (ruido fijo de 8 pasos por
 * segundo). `calma` (P3.7): casi no parpadea (0 o +1 px, 2 pasos por segundo). Devuelve el radio usado.
 * Va DESPUÉS de `luzBase`. El matiz rojo del trato lo dan el ambiente y `roja` en la llama.
 */
export function luzLumbre(l: Lienzo, x: number, y: number, radio: number, t: number, calma = false): number {
  const r = radio + (calma ? (azar(11, Math.floor(t / 500)) < 0.5 ? 0 : 1) : parpadeo(t));
  luzRedonda(l, x, y, r);
  return r;
}
