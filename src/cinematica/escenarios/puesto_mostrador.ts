// El mostrador del puesto en sus cuatro estados (encargo V09), escala M. Crece sobre el mismo sitio:
// 0 dos tocones · 1 una tabla sobre los dos tocones (P4.5) · 2 mostrador con toldo · 3 con anexos.
// El toldo de franjas rojas y crema y la barra con carne son los del mostrador del juego (sprites.ts).
import { linea, punto, rect, tramado } from '../nucleo/bufer';
import type { Lienzo } from '../nucleo/tipos';
import { tocon } from './puesto_piezas';

/** Medidas respecto al centro del mostrador: media anchura y altura del tablero sobre el piso. */
export const MEDIO_MOSTRADOR = 42;
export const ALTO_TABLA = 20;
export const ALTO_MOSTRADOR = 30;
const ALTO_TOLDO = 94;

/** La tabla sola (P4.5 la pone en 3 cuadros: `paso` 1 inclinada en el suelo, 2 a medias, 3 puesta). */
export function tabla(l: Lienzo, x: number, y: number, paso = 3): void {
  const m = MEDIO_MOSTRADOR;
  if (paso <= 0) return;
  if (paso === 1) {                                                         // apoyada en el tocón izquierdo
    for (let g = 0; g < 4; g++) linea(l, x - m + 2, y - 2 - g, x + m - 12, y - ALTO_TABLA - 4 - g, g ? 'r' : 'm');
    return;
  }
  const dy = paso === 2 ? -9 : 0;                                           // en el aire, a punto de caer
  rect(l, x - m, y - ALTO_TABLA - 4 + dy, m * 2, 4, 'r');
  rect(l, x - m, y - ALTO_TABLA - 4 + dy, m * 2, 1, 't');
  rect(l, x - m, y - ALTO_TABLA - 1 + dy, m * 2, 1, 'm');
  rect(l, x - m, y - ALTO_TABLA - 4 + dy, 1, 4, 'c'); rect(l, x + m - 1, y - ALTO_TABLA - 4 + dy, 1, 4, 'c');
  for (let k = 9; k < m * 2 - 4; k += 17) rect(l, x - m + k, y - ALTO_TABLA - 3 + dy, 5, 1, 'm');   // veta
}

function conToldo(l: Lienzo, x: number, y: number): void {
  const m = MEDIO_MOSTRADOR, y0 = y - ALTO_TOLDO;
  for (const px of [x - m + 3, x + m - 6]) { rect(l, px, y0 + 12, 3, ALTO_TOLDO - 12, 'm'); rect(l, px + 2, y0 + 12, 1, ALTO_TOLDO - 12, 'c'); }
  rect(l, x - m + 8, y0 + 24, m * 2 - 16, 1, 'i');                          // la barra del gancho
  for (let k = 0; k < 3; k++) {                                             // tres piezas de carne, iguales
    const cx = x - 24 + k * 24;
    rect(l, cx, y0 + 25, 1, 3, 'i');
    rect(l, cx - 4, y0 + 28, 9, 11, 'k'); rect(l, cx - 3, y0 + 29, 7, 9, 'e'); rect(l, cx - 3, y0 + 34, 7, 4, 'd');
    rect(l, cx - 2, y0 + 30, 2, 2, 'x');
  }
  for (let k = -m - 4; k < m + 4; k++) {                                    // el toldo: franjas de 8 px
    const roja = Math.floor((k + m + 4) / 8) % 2 === 0, px = x + k;
    rect(l, px, y0, 1, 14, roja ? 'e' : 'w'); punto(l, px, y0 + 14, roja ? 'd' : 't');
    if ((k + m + 4) % 8 > 1 && (k + m + 4) % 8 < 6) rect(l, px, y0 + 15, 1, 2, roja ? 'e' : 'w');   // festón
    if ((k + m + 4) % 8 > 2 && (k + m + 4) % 8 < 5) punto(l, px, y0 + 17, roja ? 'e' : 'w');
  }
  rect(l, x - m - 4, y0 - 1, m * 2 + 8, 1, 'p'); rect(l, x - m - 4, y0, 1, 14, 'p'); rect(l, x + m + 3, y0, 1, 14, 'p');
  rect(l, x - m, y - ALTO_MOSTRADOR, m * 2, 5, 'r'); rect(l, x - m, y - ALTO_MOSTRADOR, m * 2, 1, 't');   // tablero
  rect(l, x - m, y - ALTO_MOSTRADOR + 5, m * 2, ALTO_MOSTRADOR - 5, 'm');                                 // frente
  rect(l, x - m, y - ALTO_MOSTRADOR + 5, m * 2, 1, 'c');
  for (let k = 13; k < m * 2; k += 14) rect(l, x - m + k, y - ALTO_MOSTRADOR + 6, 1, ALTO_MOSTRADOR - 6, 'c');
  for (let k = 0; k < 6; k++) rect(l, x - m + 4 + k * 14, y - 9 - (k % 3) * 5, 2, 2, 'c');   // clavos, iguales
  rect(l, x - m, y - 1, m * 2, 1, 'p'); rect(l, x - m, y - ALTO_MOSTRADOR, 1, ALTO_MOSTRADOR, 'p');
  rect(l, x + m - 1, y - ALTO_MOSTRADOR, 1, ALTO_MOSTRADOR, 'p');
}

/** Los anexos del puesto grande: cajones a un lado, un farol apagado en su palo y una hilera de banderines. */
function anexos(l: Lienzo, x: number, y: number): void {
  const m = MEDIO_MOSTRADOR, y0 = y - ALTO_TOLDO;
  for (let k = 0; k < 2; k++) {                                             // dos cajones idénticos, apilados
    const cy = y - 14 - k * 13, cx = x + m + 3;
    rect(l, cx, cy, 16, 13, 'u'); rect(l, cx, cy, 16, 1, 'r'); rect(l, cx, cy + 12, 16, 1, 'p');
    rect(l, cx, cy, 1, 13, 'c'); rect(l, cx + 15, cy, 1, 13, 'c'); linea(l, cx + 1, cy + 1, cx + 14, cy + 11, 'c');
  }
  const fx = x - m - 13;                                                    // el farol, apagado (lo enciende V10)
  rect(l, fx, y0 + 6, 2, ALTO_TOLDO - 6, 'c'); rect(l, fx, y0 + 6, 10, 2, 'c');
  rect(l, fx + 7, y0 + 8, 1, 3, 'i'); rect(l, fx + 4, y0 + 11, 7, 9, 'k'); rect(l, fx + 5, y0 + 12, 5, 7, 'F');
  rect(l, fx + 7, y0 + 13, 1, 5, 'i'); rect(l, fx + 3, y0 + 10, 9, 1, 'p'); rect(l, fx + 3, y0 + 20, 9, 1, 'p');
  for (let k = 0; k < 9; k++) {                                             // banderines: del toldo hacia la niebla
    const bx = x + m + 6 + k * 9, by = y0 + 3 + Math.round(Math.sin((k / 8) * Math.PI) * 5);
    rect(l, bx - 2, by, 9, 1, 'p');
    const c = 'ewt'[k % 3];
    rect(l, bx, by + 1, 5, 2, c); rect(l, bx + 1, by + 3, 3, 2, c); punto(l, bx + 2, by + 5, c);
  }
  rect(l, x + m + 84, y0 - 4, 2, ALTO_TOLDO + 4, 'c');                      // el palo que los sostiene
}

/** El mostrador con el centro del pie en (x, y). `estado` 0..3; `paso` solo cuenta en el estado 1. */
export function mostrador(l: Lienzo, x: number, y: number, estado: number, paso = 3): void {
  const m = MEDIO_MOSTRADOR, e = Math.max(0, Math.min(3, Math.floor(estado)));
  if (e <= 1) {
    tocon(l, x - m + 12, y, 18, ALTO_TABLA); tocon(l, x + m - 12, y, 18, ALTO_TABLA);
    if (e === 1) tabla(l, x, y, paso);
    return;
  }
  tramado(l, x - m - 2, y - 1, m * 2 + 4, 3, '.', 'l', 8);                  // el pasto, pisado alrededor
  conToldo(l, x, y);
  if (e === 3) anexos(l, x, y);
}
