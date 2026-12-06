// Piezas del pecho del hombre de negro (encargo V11b): el saco abierto visto de frente (forro ciruela a los
// lados, el cuerpo `k` sin contorno al centro), el hueco del pecho y la brasa a escala de detalle. Las usan
// `d_pecho.ts` (P6.5, el caballero) y `d_lazada.ts` (P6.8, el hambriento en harapos).
import { emi, idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ANCHO, BAYER, type Lienzo } from '../nucleo/tipos';
import { tela, type Tela } from './d_trazo';

/** El hueco: centro y radios. La brasa cuelga en su centro. */
export const HUECO = { x: 104, y: 236, rx: 50, ry: 58 };
/** Radio del hueco en cada dirección: un óvalo mordido, irregular. */
function borde(a: number): number {
  const k = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 14), u = ((a + Math.PI) / (Math.PI * 2)) * 14 - k;
  const r0 = azar(61, k % 14), r1 = azar(61, (k + 1) % 14);
  return 0.86 + 0.2 * (r0 + (r1 - r0) * u);
}
/** Distancia normalizada al borde del hueco (1 = en el borde). */
export function enHueco(x: number, y: number): number {
  const dx = (x - HUECO.x) / HUECO.rx, dy = (y - HUECO.y) / HUECO.ry;
  return Math.hypot(dx, dy) / borde(Math.atan2(dy, dx));
}

/** Borde interior de la solapa izquierda en la fila y (la derecha es su espejo): el saco se abre hacia arriba. */
const solapa = (y: number): number => 30 + Math.round((448 - y) * 0.05 + 6 * Math.sin(y / 70));

/**
 * El pecho, 207 × 448. `harapos`: el saco del hambriento (forro roto, sin cuello blanco).
 * Se pinta una vez. Los 124 px de arriba (hombros y cuello) se pegan aparte para poder bajarlos.
 */
export function pecho(harapos: boolean): Tela {
  const t = tela(207, 448), K = idx('k'), P = idx('p'), G = idx('G'), C = idx('c'), F = idx('F');
  for (let y = 0; y < 448; y++) {
    const s = solapa(y);
    for (let x = 0; x < 207; x++) {
      const lado = x < 104 ? x : 206 - x, b = BAYER[(y & 3) * 4 + (x & 3)];
      let v = K;
      if (lado < s) {                                           // el forro: ciruela, con pliegues que caen
        const pliegue = Math.sin((lado + 7 * Math.sin(y / 90)) / 5.5);
        v = pliegue > 0.55 ? (b < 6 ? C : P) : pliegue < -0.5 ? (b < 9 ? K : P) : P;
        if (lado === s - 1) v = G;                              // el canto de la solapa
        if (lado === s - 5 && y % 6 < 3) v = C;                 // el pespunte
        if (harapos && azar(62, (y >> 5) * 31 + (lado >> 1)) < 0.13 && azar(71, (y >> 1) * 7 + lado) < 0.85) v = K;   // el forro, rasgado a tiras
        if (harapos && lado > s - 2 - azar(63, y >> 1) * 7) v = K;         // y el canto, deshilachado
      }
      if (Math.abs(x - 104) > 26 && y < 20 + 40 * Math.pow(Math.abs(x - 104) / 104, 1.6)) v = b < 5 ? idx('b') : K;   // sobre los hombros: la noche
      const d = enHueco(x, y);
      const ang = Math.atan2(y - HUECO.y, x - HUECO.x), roto = azar(64, Math.floor(ang * 23)) * azar(70, Math.floor(ang * 7));
      if (d < 1.02 + 0.2 * roto) {                              // el hueco: borde roto, pared y fondo
        const luz = (x - HUECO.x) * -0.6 + (y - HUECO.y) * -0.8 > 0;
        v = d > 1 ? (luz ? G : P)
          : d > 0.95 ? (luz ? P : G) : d > 0.5 ? (b < (d - 0.5) * 34 ? (d > 0.8 && !luz && b < 6 ? F : P) : K) : K;
        if (d > 0.5 && d <= 0.95 && azar(69, Math.floor(Math.atan2(y - HUECO.y, x - HUECO.x) * 16)) < 0.3 && b < 12) v = K;   // surcos en la pared
      }
      t.pix[y * 207 + x] = v;
    }
  }
  for (let i = 0; i < 22; i++) {                                // hilachas alrededor del hueco: tela rota hacia afuera
    const a = (i / 22) * Math.PI * 2 + azar(65, i), r = borde(a) * 1.1, n = 3 + Math.floor(azar(66, i) * (harapos ? 9 : 5));
    for (let j = 0; j < n; j++) {
      const x = Math.round(HUECO.x + Math.cos(a + j * 0.03) * HUECO.rx * (r + j * 0.03)), y = Math.round(HUECO.y + Math.sin(a + j * 0.03) * HUECO.ry * (r + j * 0.03));
      if (x >= 0 && x < 207) t.pix[y * 207 + x] = j % 3 === 2 ? G : P;
    }
  }
  if (!harapos) {                                               // el caballero: cuello blanco, pechera y botones
    const X = idx('x'), A = idx('a');
    for (let y = 20; y < 124; y++) {
      const w = Math.round((124 - y) * 0.3);
      for (let x = 104 - w; x <= 104 + w; x++) t.pix[y * 207 + x] = Math.abs(x - 104) > w - 2 || (x === 104 && y > 60) ? A : X;
    }
    for (const y of [140, 160, 316, 340, 364]) for (let j = 0; j < 9; j++) t.pix[(y + (j / 3 | 0)) * 207 + 103 + (j % 3)] = j === 4 ? P : G;
  }
  return t;
}

const O = emi('o'), T = emi('t'), Y = emi('y'), D = emi('d'), X = emi('x');
const CARBON = idx('p'), CARBON_L = idx('c'), NEGRO = idx('k');
/** Forma de la brasa: un carbón de ocho caras. */
const cara = (a: number): number => 0.82 + 0.2 * azar(67, Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8) % 8);

/**
 * La brasa a escala de detalle, centrada en (cx, cy). `paso` 0..3: baja (un carbón casi negro con una grieta
 * que late), dos pasos intermedios y viva (corazón `y`, lenguas y halo). Emisiva. Late cada `periodo` ms.
 */
export function brasaGrande(l: Lienzo, cx: number, cy: number, paso: number, t: number, periodo = 700): void {
  const p = Math.max(0, Math.min(3, Math.round(paso))), R = 15 + p * 3, c = Math.floor(t / 110);
  const late = ((t % periodo) + periodo) % periodo / periodo < 0.35 ? 1 : 0, vivo = azar(11, c);
  if (p === 3) {                                                // el halo y las lenguas
    for (let y = cy - R - 14; y <= cy + R + 8; y++) for (let x = cx - R - 10; x <= cx + R + 10; x++) {
      const d = Math.hypot(x - cx, (y - cy) * (y < cy ? 0.8 : 1.1)) / (R + 9 + late);
      if (d < 1 && BAYER[(y & 3) * 4 + (x & 3)] < (1 - d) * 22) l.pix[y * ANCHO + x] = d < 0.75 ? O : D;
    }
    for (let i = 0; i < 4; i++) {
      const fx = cx - 8 + i * 5 + Math.round(azar(12 + i, c) * 3), alto = 6 + Math.round(azar(16 + i, c) * 9);
      for (let j = 0; j < alto; j++) { const y = cy - R + 3 - j, x = fx + Math.round(Math.sin((j + c) / 2.2) * 1.5); l.pix[y * ANCHO + x] = j < alto / 2 ? T : O; if (j < alto / 3) l.pix[y * ANCHO + x + 1] = Y; }
    }
  }
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / (R * cara(a));
    if (d > 1) continue;
    const grieta = azar(68, Math.floor((a + 4) * 3)) < 0.45 && Math.abs(((a + 4) * 3) % 1 - 0.5) < 0.16 + p * 0.07;
    const b = BAYER[(y & 3) * 4 + (x & 3)];
    let v: number;
    if (p === 0) v = d < 0.22 + 0.1 * late ? (late ? T : O) : grieta && d < 0.5 + 0.2 * late ? (late ? O : D) : d > 0.8 ? NEGRO : (x + y * 2) % 7 < 2 ? CARBON_L : CARBON;
    else if (p === 1) v = d < 0.3 ? T : d < 0.5 || (grieta && d < 0.85) ? O : d < 0.66 && b < 8 ? D : d > 0.85 ? NEGRO : CARBON;
    else if (p === 2) v = d < 0.22 ? Y : d < 0.5 ? T : d < 0.78 || grieta ? O : b < 10 ? D : CARBON;
    else v = d < 0.2 ? X : d < 0.5 + 0.06 * vivo ? Y : d < 0.8 ? T : O;
    l.pix[y * ANCHO + x] = v;
  }
}
