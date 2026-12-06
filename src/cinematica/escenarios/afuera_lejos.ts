// El afuera a escala L (encargo V09): el plano abierto de P7.3 y la grúa final de P7.6, con la tumba en
// primer término (la misma `tumba` de la cabaña, V08), sus flores en 4 pasos y el chal en la cruz.
import { capa, punto, rect } from '../nucleo/bufer';
import { azar, paso } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { afueraM, arbolReal, camino, campo, cieloSur, lomas, sombraLarga } from './afuera';
import { tumba } from './cabana_arroyo';
import { mancha } from './cabana_exterior';

export { cabanaLejos, floresGrandes, tumbaGrande, TUMBA_GRANDE, type OpcionesTumba } from './tumba_grande';

export interface EstadoSur {
  /** ms: mece la punta del chal. */
  t: number;
  /** `M` (por defecto): el encuadre de P7.3–P7.5. `L`: el plano abierto de P7.3 y la grúa de P7.6. */
  escala?: 'M' | 'L';
  /** Solo en `L`: la tumba (por defecto, sí), sus flores en 0..4 pasos (por defecto 0) y el chal (sí). */
  tumba?: boolean; flores?: number; chal?: boolean;
}

/** Anclajes de la vista L: pie de la tumba, por dónde caminan los dos (pies) y el sol. */
export const TUMBA = { x: 92, y: 368 };
export const SENDA_SUR_Y = 338;
export const SOL_L = { x: 172, y: 286 };
/** La grúa de P7.6: `cam.y` va de 0 a `GRUA` (sube 90 px). Capas a 0,1 / 0,25 / 0,5 / 1. */
export const GRUA = -90;

/** Dónde brota cada flor respecto al pie de la tumba, y de qué color abre. */
const FLORES: [number, number, string][] = [
  [-22, 2, 'x'], [19, 3, 'N'], [-9, 6, 'x'], [26, -1, 'x'], [-28, -3, 'Q'],
  [8, 7, 'N'], [-16, -5, 'x'], [32, 5, 'Q'], [-34, 4, 'x'], [14, -4, 'x'], [-3, 9, 'x'],
];
const BROTES = [0, 4, 7, 9, 11], ABIERTAS = [0, 0, 2, 6, 11];

/**
 * Las flores que asoman de la nieve alrededor de (x, y). `n` 0..4: nada; brotes; más brotes y los dos
 * primeros botones; seis abiertas; todas abiertas y más altas.
 */
export function flores(l: Lienzo, x: number, y: number, n: number): void {
  const p = Math.max(0, Math.min(4, Math.floor(n)));
  for (let i = 0; i < BROTES[p]; i++) {
    const [dx, dy, c] = FLORES[i], fx = x + dx, fy = y + dy, abierta = i < ABIERTAS[p];
    const alto = abierta ? (p === 4 ? 5 : 4) : 2;
    rect(l, fx, fy - alto, 1, alto, 'l'); punto(l, fx + (i & 1 ? 1 : -1), fy - 1, 'l');
    if (!abierta) { if (p >= 2 && i < 4) punto(l, fx, fy - alto - 1, c); continue; }
    rect(l, fx - 1, fy - alto - 1, 3, 1, c); rect(l, fx, fy - alto - 2, 1, 3, c); punto(l, fx, fy - alto - 1, 't');
  }
}

/** El chal verde anudado en el travesaño; la punta se mece con `t`. (x, y) = pie de la tumba. */
export function chalEnCruz(l: Lienzo, x: number, y: number, t: number): void {
  const m = paso(t, 500, 4), dx = m === 1 ? 1 : m === 3 ? -1 : 0;
  rect(l, x + 3, y - 28, 5, 5, 'M'); rect(l, x + 3, y - 28, 5, 1, 'L'); punto(l, x + 5, y - 26, 'g');   // el nudo
  rect(l, x + 4, y - 23, 3, 5, 'M'); rect(l, x + 4 + dx, y - 18, 3, 5, 'M'); rect(l, x + 5 + dx * 2, y - 13, 2, 3, 'M');
  rect(l, x + 6, y - 23, 1, 5, 'L'); rect(l, x + 6 + dx, y - 18, 1, 5, 'L');
}

/** La vista L. Respeta `l.cam.y` (la grúa): al subir la cámara, el suelo baja y el cielo se abre. */
function afueraL(l: Lienzo, e: EstadoSur): void {
  capa(l, 0.1); cieloSur(l, -130, 312, SOL_L.x, SOL_L.y, 11);
  capa(l, 0.25); lomas(l, 306, -10, 260); rect(l, -10, 306, 280, 300, 'z');
  capa(l, 0.5);
  campo(l, 302, -10, 300, 0);
  // el bosque, atrás a la izquierda: quieto, en invierno, y ya sin repetirse
  for (let i = 0; i < 9; i++) {
    const x = -6 + i * 8 + Math.floor(azar(461, i) * 7), alto = 60 + Math.floor(azar(463, i) * 70);
    arbolReal(l, x, 304 + Math.floor(azar(467, i) * 6), 2 + (i % 3), alto, i % 4 === 3 ? 1 : 0, 470 + i * 3);
  }
  arbolReal(l, 118, 305, 2, 26, 1, 503); arbolReal(l, 143, 303, 2, 18, 2, 509); arbolReal(l, 201, 306, 3, 34, 0, 521);
  capa(l, 1);
  campo(l, 318, -10, 300, 30);
  camino(l, -10, 240, SENDA_SUR_Y - 2, 320, 6);
  arbolReal(l, 8, 334, 7, 170, 0, 541); arbolReal(l, 38, 326, 4, 92, 2, 547); arbolReal(l, -10, 352, 13, 300, 0, 557);
  arbolReal(l, 62, 322, 3, 52, 1, 563);
  if (e.tumba ?? true) {
    mancha(l, TUMBA.x, TUMBA.y + 2, 40, 9, 'j'); sombraLarga(l, TUMBA.x, TUMBA.y - 1, 9, 54);
    tumba(l, TUMBA.x, TUMBA.y, 0);
    if (e.chal ?? true) chalEnCruz(l, TUMBA.x, TUMBA.y, e.t);
    flores(l, TUMBA.x, TUMBA.y, e.flores ?? 0);
  }
}

/** El afuera: `escala` M (cámara fija) o L (acepta la grúa). Sin personajes, pájaros ni motas. */
export function afuera(l: Lienzo, e: EstadoSur): void {
  if (e.escala === 'L') afueraL(l, e); else afueraM(l);
  capa(l, 1);
}
