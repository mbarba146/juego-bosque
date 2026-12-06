// El puesto entero a escala L (encargo V09), para el montaje de los veinte inviernos (P4.6): cámara fija,
// sprites del juego de 16 × 20. Es el mismo sitio que `puesto.ts` visto de lejos: poste a la izquierda,
// mostrador, fila hacia la derecha y la niebla del sur como una pared al borde. Bosque clonado cada 48 px.
import { capa, linea, punto, rect, tramado } from '../nucleo/bufer';
import { ALTO as ALTO_, ANCHO as ANCHO_, type Lienzo } from '../nucleo/tipos';
import { arbol, mancha } from './cabana_exterior';

const ANCHO = ANCHO_, ALTO = ALTO_;

export interface EstadoLejos {
  /** ms (nada se mueve solo). */
  t: number;
  /** 0 dos tocones · 1 tabla · 2 mostrador con toldo · 3 con anexos. Por defecto, 2. */
  mostrador?: number;
  /** Rayas del poste, 0..20. Por defecto, 0. */
  rayas?: number;
  /** Filas de la pila de leña, 0..4. Por defecto, 2. */
  lena?: number;
}

/** Anclajes (pantalla; cámara fija). Los pies van en `SENDA_L`. */
export const SENDA_L = 322;
export const POSTE_L = { x: 44, y: 320 };
export const MOSTRADOR_L = { x: 84, y: 320 };
/** Los pies de las seis almas de la fila (sprites de 16 px, cada 13). */
export const FILA_L = [0, 1, 2, 3, 4, 5].map(i => ({ x: 118 + i * 13, y: SENDA_L }));
export const NIEBLA_L = 190;
/** Cada cuántos px se repite el bosque de esta vista. */
export const PERIODO_L = 48;
const HOR = 300;

function bosque(l: Lienzo): void {
  capa(l, 0); rect(l, 0, 0, ANCHO, ALTO, 'Q');
  for (let x = -12; x < ANCHO + 12; x += 12) {                               // pinos lejanos, idénticos
    for (let k = 0, y = 170; y < HOR; k++, y += 8) { const w = Math.min(11, 1 + k * 2); rect(l, x + 6 - (w >> 1), y, w, 8, 'L'); }
  }
  rect(l, 0, 282, ANCHO, 30, 'L');
  for (let x = -24; x < ANCHO + 24; x += 24) arbol(l, x + 9, 298, 4, 150, 12, 5, 'u', 'u', 'gMl', 31, false);
  for (let x = -12; x < ANCHO + 12; x += 12) mancha(l, x + 4, 300, 7, 8, 'M', 16, true);
  for (let x = -48; x < ANCHO + 48; x += 48) arbol(l, x + 26, HOR + 2, 9, 196, 19, 7, 'm', 'r', 'glh', 83, false);
  rect(l, 0, HOR, ANCHO, ALTO - HOR, 'h'); tramado(l, 0, HOR, ANCHO, 2, 'h', 'l', 8);
  tramado(l, 0, SENDA_L - 5, ANCHO, 9, 'h', 'C', 8);                         // la senda, a regla
  for (let fila = 0; fila < 9; fila++) {
    const y = HOR + 5 + fila * 12;
    if (y > SENDA_L - 8 && y < SENDA_L + 6) continue;
    for (let x = (fila & 1) * 6; x < ANCHO; x += 12) { rect(l, x, y, 1, 2, 'l'); punto(l, x + 1, y + 1, 'l'); }
  }
  tramado(l, 0, 404, ANCHO, 44, '.', 'l', 8);
}

function posteL(l: Lienzo, rayas: number): void {
  const x = POSTE_L.x - 4, y = POSTE_L.y - 30;
  rect(l, x, y, 9, 30, 'm'); rect(l, x, y, 2, 30, 'r'); rect(l, x + 7, y, 2, 30, 'c'); rect(l, x, y, 9, 1, 't');
  rect(l, x - 1, y + 29, 11, 1, 'p');
  for (let i = 0; i < Math.min(20, Math.floor(rayas)); i++) {
    const g = Math.floor(i / 5), k = i % 5, gy = y + 3 + g * 6;
    if (k < 4) rect(l, x + 1 + k * 2, gy, 1, 4, 'k'); else linea(l, x + 1, gy + 3, x + 7, gy, 'k');
  }
}

function mostradorL(l: Lienzo, e: number): void {
  const x = MOSTRADOR_L.x, y = MOSTRADOR_L.y;
  if (e <= 1) {
    for (const tx of [x - 12, x + 8]) { rect(l, tx, y - 7, 6, 7, 'm'); rect(l, tx, y - 7, 6, 1, 't'); rect(l, tx + 4, y - 6, 2, 6, 'c'); }
    if (e === 1) { rect(l, x - 16, y - 9, 34, 2, 'r'); rect(l, x - 16, y - 9, 34, 1, 't'); }
    return;
  }
  for (let k = -24; k < 24; k++) {                                           // el toldo del juego: franjas de 4 px
    const roja = Math.floor((k + 24) / 4) % 2 === 0;
    rect(l, x + k, y - 40, 1, 8, roja ? 'e' : 'w'); punto(l, x + k, y - 32, roja ? 'd' : 't');
    if ((k + 24) % 4 < 2) punto(l, x + k, y - 31, roja ? 'e' : 'w');
  }
  for (const px of [x - 22, x + 20]) { rect(l, px, y - 30, 2, 18, 'm'); punto(l, px + 1, y - 30, 'c'); }
  rect(l, x - 14, y - 30, 28, 1, 'i');
  for (const cx of [x - 10, x + 4]) { rect(l, cx, y - 29, 7, 5, 'k'); rect(l, cx + 1, y - 28, 5, 3, 'e'); punto(l, cx + 2, y - 28, 'x'); }
  rect(l, x - 24, y - 16, 48, 4, 'r'); rect(l, x - 24, y - 16, 48, 1, 't');
  rect(l, x - 24, y - 12, 48, 12, 'm'); rect(l, x - 24, y - 1, 48, 1, 'p');
  for (let k = 7; k < 48; k += 8) rect(l, x - 24 + k, y - 12, 1, 11, 'c');
  if (e < 3) return;
  for (let k = 0; k < 7; k++) {                                              // anexos: banderines, cajones y farol
    const bx = x + 26 + k * 9, by = y - 38 + Math.round(Math.sin((k / 6) * Math.PI) * 3), c = 'ewt'[k % 3];
    rect(l, bx - 2, by, 9, 1, 'p'); rect(l, bx, by + 1, 3, 2, c); punto(l, bx + 1, by + 3, c);
  }
  rect(l, x + 86, y - 42, 1, 42, 'c');
  rect(l, x + 26, y - 8, 8, 8, 'u'); rect(l, x + 26, y - 8, 8, 1, 'r'); rect(l, x + 27, y - 15, 7, 7, 'u'); rect(l, x + 27, y - 15, 7, 1, 'r');
  rect(l, x - 30, y - 34, 1, 34, 'c'); rect(l, x - 30, y - 34, 5, 1, 'c'); rect(l, x - 28, y - 32, 4, 5, 'k'); rect(l, x - 27, y - 31, 2, 3, 'F');
}

/** La pila de leña (x 6–28) y, con anexos, su tejadillo. */
function pilaL(l: Lienzo, filas: number, techo: boolean): void {
  const n = Math.max(0, Math.min(4, Math.floor(filas))), y = SENDA_L - 3;
  rect(l, 6, y - n * 5 - 3, 1, n * 5 + 3, 'c'); rect(l, 28, y - n * 5 - 3, 1, n * 5 + 3, 'c');
  for (let f = 0; f < n; f++) for (let k = 0; k < 4; k++) {
    const x = 9 + k * 5 + (f & 1); rect(l, x - 1, y - 4 - f * 5, 4, 4, 'c'); rect(l, x, y - 3 - f * 5, 2, 2, (f + k) % 3 ? 'r' : 't');
  }
  if (techo) { for (let k = 0; k < 4; k++) rect(l, 2 + k, y - n * 5 - 12 + k, 30 - k, 1, k & 1 ? 'c' : 'm'); rect(l, 4, y - n * 5 - 8, 1, 8, 'p'); rect(l, 30, y - n * 5 - 8, 1, 8, 'p'); }
}

/** El puesto de lejos, completo: bosque clonado, pila, poste, mostrador, hogar vacío y la pared de niebla. */
export function puestoLejos(l: Lienzo, e: EstadoLejos): void {
  const m = Math.max(0, Math.min(3, Math.floor(e.mostrador ?? 2)));
  bosque(l);
  pilaL(l, e.lena ?? 2, m >= 3);
  posteL(l, e.rayas ?? 0);
  mostradorL(l, m);
  if (m >= 2) {                                                              // el hogar, en primer término
    mancha(l, 112, 338, 8, 3, 'i'); mancha(l, 112, 338, 5, 2, 'F'); linea(l, 108, 338, 115, 335, 'c'); linea(l, 109, 335, 116, 338, 'm');
  }
  for (let k = 0; k < 3; k++) tramado(l, NIEBLA_L + k * 3, 0, 3, ALTO, '.', 'a', 3 + k * 5);
  rect(l, NIEBLA_L + 9, 0, ANCHO - NIEBLA_L - 9, ALTO, 'j');
  capa(l, 1);
}
