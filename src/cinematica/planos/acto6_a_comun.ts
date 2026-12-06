// Acto VI-a (encargo V12f; V15 lote 10): lo común de los contraplanos P6.2–P6.7. Todos van dentro de la MISMA viñeta
// (el resto de la pantalla, negro) y con ambiente `ascua`: es la única marca de "esto lo vivió la figura negra".
// V15 (F2, R13): la viñeta es un óvalo de 100 × 140 centrado en y 224 (antes, un círculo en y 286 que dejaba el 40 % de
// arriba en negro). Los planos en general suben su cuadro 62 px (`subir`); los cerrados usan `acercar` (núcleo).
import { ALTO, ANCHO, BAYER, type Lienzo } from '../nucleo/tipos';
import { emi, idx } from '../nucleo/paleta_cine';
import { entre, suave } from '../nucleo/ruido';
import { vinetaRecuerdo } from '../tiempo/transiciones';

/** La viñeta de los contraplanos: centro y radios fijos en los cinco planos (el corte ocurre DENTRO del óvalo). */
export const VIN = { x: 103, y: 224, rx: 100, ry: 140, borde: 16 } as const;
/** Lo que sube el cuadro de un plano en general para que lo que estaba centrado en y 286 caiga en el centro nuevo. */
export const SUBE = 62;
const ALTO_OVALO = VIN.ry / VIN.rx;
/** Radio horizontal con el que el óvalo (y su orilla tramada) ya no toca ninguna esquina de la pantalla. */
const LLENO = Math.ceil(Math.hypot(Math.max(VIN.x, ANCHO - 1 - VIN.x), Math.max(VIN.y, ALTO - 1 - VIN.y) / ALTO_OVALO)) + VIN.borde + 3;

/** La viñeta quieta, de radio horizontal `rx` (el vertical va en proporción). Va al final del cuadro (es de pantalla). */
export function vineta6(l: Lienzo, rx: number = VIN.rx, cx: number = VIN.x, cy: number = VIN.y): void {
  vinetaRecuerdo(l, cx, cy, rx, VIN.borde, Math.round(rx * ALTO_OVALO));
}

/** P6.2: la viñeta se abre desde el hueco del pecho (donde cerró el iris de P6.1) hasta su sitio, en `ms`. */
export function vinetaAbre(l: Lienzo, t: number, cx: number, cy: number, ms = 500): void {
  const p = suave(entre(t, 0, ms));
  vineta6(l, Math.round(VIN.rx * p), Math.round(cx + (VIN.x - cx) * p), Math.round(cy + (VIN.y - cy) * p));
}

/** P6.7: la viñeta se abre hasta llenar la pantalla (presente) entre `t0` y `t1`. */
export function vinetaLlena(l: Lienzo, t: number, t0: number, t1: number): void {
  const p = entre(t, t0, t1);
  if (p >= 1) return;
  vineta6(l, Math.round(VIN.rx + (LLENO - VIN.rx) * p * p));
}

/**
 * Plano en general: sube el cuadro ya pintado `dy` filas (píxeles y luz), sin memoria nueva. Las últimas filas se
 * quedan repetidas, pero caen fuera del óvalo (que acaba en y 366): la viñeta las tapa. Va antes de la viñeta.
 */
export function subir(l: Lienzo, dy: number = SUBE): void {
  const n = dy * ANCHO;
  l.pix.copyWithin(0, n); l.luz.copyWithin(0, n);
}

const K = idx('k'), P = idx('p'), O = emi('o'), D = emi('d');
/** La brasa arde: el saco se enciende por dentro, tramado, en naranja (solo sobre el cuerpo: nada de bola ni halo azul, que
 * es lo que da `luzRedonda` con el ambiente `ascua`). P6.2 (el latido) y P6.6 (al comer). Va después de las luces. */
export function arde(l: Lienzo, x: number, y: number, r: number, t: number): void {
  const late = (Math.floor(t / 110) & 1) * 2;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const sx = x + dx, sy = y + dy, d = Math.sqrt(dx * dx + dy * dy) / r;
    if (d >= 1 || sx < 0 || sx >= ANCHO || sy < 0 || sy >= ALTO) continue;
    const i = sy * ANCHO + sx, v = l.pix[i];
    if ((v !== K && v !== P) || BAYER[(sy & 3) * 4 + (sx & 3)] >= (1 - d) * (d < 0.45 ? 16 : 9 + late)) continue;
    l.pix[i] = d < 0.45 ? O : D;
  }
}
