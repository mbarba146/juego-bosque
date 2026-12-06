// Piezas de la carta (encargo V11b): la hoja con sus rayitas (ninguna letra), el conejo de seis trazos
// y las manos ya pintadas: la de Lucía con el carbón y las dos del leñador viejo que sostienen la hoja.
import { rect, tramado } from '../nucleo/bufer';
import { azar } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { ABRIGO, MANO_LUCIA, muestrea, PUNO_LANA } from './d_b_comun';
import { escalar, manga, mano, type PoseMano } from './d_mano';
import { pulgar } from './d_apreton_piezas';
import { MANO_LENADOR } from './d_talla';
import { cadena, masa, tela, type Punto, type Tela, type Tonos } from './d_trazo';

/** La hoja mide 140 × 330; el conejo va al pie, en una caja de 60 × 70 con esquina en `CONEJO_EN`. */
export const HOJA_W = 140, HOJA_H = 330;
export const CONEJO_EN = { x: 30, y: 196 };
/** Tamaño del dibujo sobre la caja de 60 × 70 en que están escritos los trazos. */
const ESC = 1.25;

/**
 * El conejo en seis trazos (sentado, de perfil, mira a la izquierda: el mismo de la talla), en px de su
 * caja: cabeza, oreja, otra oreja, lomo y anca, pecho y patas, y la cola.
 */
const TRAZOS_CURVA: number[][] = [
  [20, 17, 11, 20, 8, 28, 13, 35, 23, 36, 30, 30, 29, 21, 20, 17],
  [19, 18, 16, 6, 20, -3, 25, 3, 25, 18],
  [26, 18, 29, 5, 36, -1, 39, 6, 31, 22],
  [30, 29, 42, 31, 51, 42, 52, 55, 45, 65],
  [16, 36, 12, 47, 15, 58, 9, 66, 26, 67, 45, 66],
  [53, 52, 58, 53, 59, 58, 55, 61, 51, 58, 53, 53],
];
/** Cada trazo ya muestreado a 1 px: [x, y, …]. */
export const TRAZOS: number[][] = TRAZOS_CURVA.map(c => muestrea(c.map(v => v * ESC)));
/** El ojo: el último toque, un punto. */
export const OJO_CONEJO = { x: 18, y: 30 };

/** La hoja en (x0, y0). `plegada`: con las marcas de haber estado doblada en cuatro. */
export function hoja(l: Lienzo, x0: number, y0: number, plegada: boolean): void {
  tramado(l, x0 + 4, y0 + 5, HOJA_W, HOJA_H, '.', 'k', 10);            // su sombra
  rect(l, x0, y0, HOJA_W, HOJA_H, 'w');
  rect(l, x0 + HOJA_W - 3, y0, 3, HOJA_H, 'C'); rect(l, x0, y0 + HOJA_H - 3, HOJA_W, 3, 'C');   // papel liso (V15, B24): solo un canto en sombra
  for (let i = 0; i < 9; i++) {                                        // el borde, rasgado a mano
    rect(l, x0 + Math.floor(azar(90, i) * 130), y0, 5 + Math.floor(azar(91, i) * 8), 1, 'p');
    rect(l, x0 + HOJA_W - 1, y0 + Math.floor(azar(92, i) * 320), 1, 4 + Math.floor(azar(93, i) * 9), 'p');
  }
  if (plegada) {
    const mx = x0 + 70, my = y0 + 165;
    rect(l, x0, y0, 70, 165, 'x');                                     // el cuarto que mira a la luz, liso
    rect(l, mx, y0, 1, HOJA_H, 'D'); rect(l, mx + 1, y0, 1, HOJA_H, 'x');
    rect(l, x0, my, HOJA_W, 1, 'D'); rect(l, x0, my + 1, HOJA_W, 1, 'x');
    rect(l, mx - 2, my - 2, 5, 5, 'C');                                // el cruce de los dobleces, gastado
  }
  // Las rayitas: once renglones en tres párrafos. Solo rayas rectas de largo variable.
  for (let r = 0; r < 11; r++) {
    const y = y0 + 22 + r * 15, fin = r % 4 === 3 ? 0.45 + azar(80, r) * 0.25 : 1;
    if (r % 4 === 3 && r === 11) continue;
    let x = 14 + (r % 4 === 0 ? 12 : 0), k = 0;
    while (x < (HOJA_W - 16) * fin) {
      const largo = Math.min(HOJA_W - 14 - x, 5 + Math.floor(azar(81 + r, k) * 24));
      rect(l, x0 + x, y + (azar(82 + r, k) < 0.25 ? 1 : 0), largo, 2, azar(83 + r, k) < 0.3 ? 'F' : 'G');
      x += largo + 4 + Math.floor(azar(84 + r, k) * 4); k++;
    }
  }
}

/** Pinta `n` puntos de un trazo de carbón (2 px, con grano) con la esquina de la caja en (x, y). */
export function carbon(l: Lienzo, pts: readonly number[], n: number, x: number, y: number, c1: number | string, c2: number | string): void {
  const fin = Math.min(pts.length >> 1, n);
  for (let i = 0; i < fin; i++) {
    const px = x + pts[i * 2], py = y + pts[i * 2 + 1];
    rect(l, px, py, 2, 2, c1);
    if (i % 5 === 2) rect(l, px + (i % 2), py + 1, 1, 1, c2);
  }
}

export interface Pieza { t: Tela; ancla: Punto }
const CARBON: Tonos = { luz: 'G', base: 'k', sombra: 'k', linea: 'k' };
/** La mano toma el carbón como un lápiz: índice y pulgar se juntan; los otros tres, recogidos. */
const LAPIZ: PoseMano = {
  dedos: [[-0.2, -0.4, -0.62], [-0.1, -0.6, -1.2], [0, -0.5, -1.2], [0.1, -0.4, -1.2]],
  escorzo: [0.95, 0.62, 0.5, 0.44], pulgar: [-0.34, 0.16], pulgarEncima: true, pulgarBase: [0.4, -0.44],
};
/** La mano de Lucía con el carbón: entra por la derecha. Ancla = la punta del carbón. */
export const MANO_CARBON: Pieza = (() => {
  const t = tela(170, 150), tipo = escalar(MANO_LUCIA, 1.25), ang = Math.PI + 0.42, mx = 118, my = 98;
  const a = mano(tela(170, 150), tipo, LAPIZ, mx, my, ang), y0 = a.yemas[0], n0 = a.nudillos[0];
  const d = Math.hypot(y0[0] - n0[0], y0[1] - n0[1]), ux = (y0[0] - n0[0]) / d, uy = (y0[1] - n0[1]) / d;
  const punta: Punto = [y0[0] + ux * 13 + 2, y0[1] + uy * 13 + 7], cabo: Punto = [n0[0] - ux * 30 + 3, n0[1] - uy * 30 - 3];
  const medio: Punto = [n0[0] - ux * 4 + 1, n0[1] - uy * 4 + 8];
  masa(t, cadena([cabo, punta], [3.6, 1.2]), CARBON);                  // el carbón entero, detrás de los dedos
  mano(t, tipo, LAPIZ, mx, my, ang);
  masa(t, cadena([cabo, medio], [3.6, 3.2]), CARBON);                  // y el cabo, que descansa sobre el dorso
  manga(t, mx, my, ang, tipo.ancho * 0.5, 80, ABRIGO, PUNO_LANA, 14, 5);
  return { t, ancla: punta };
})();

const VIEJA = escalar(MANO_LENADOR.vieja, 1.15);
/**
 * Una mano del leñador sosteniendo la hoja por una esquina de abajo (V15, B24), pintada como la izquierda (la
 * derecha se pega en espejo). Los dedos van por detrás del papel y no se ven: queda el talón de la mano, que
 * asoma bajo la hoja con su manga, y, con `solo`, el pulgar: corto, entra desde abajo y pisa el papel.
 */
export function manoSosten(solo: boolean, _cicatriz: boolean): Tela {
  const t = tela(110, 160);
  if (solo) pulgar(t, [[36, 100], [44, 83], [49, 68]], [12, 10.5, 9], VIEJA);
  else {
    masa(t, [[32, 100, 25, 38, 118, 24]], VIEJA.piel);
    manga(t, 37, 116, -Math.PI / 2, 23, 80, MANO_LENADOR.manga.vieja, MANO_LENADOR.puno.vieja, 12);
  }
  return t;
}
