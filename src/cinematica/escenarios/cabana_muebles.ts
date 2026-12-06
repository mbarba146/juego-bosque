// Muebles del interior de la cabaña (encargo V08): chimenea con su hogar vacío, olla, espetón, estante,
// pila de leña, cama con mantas, mesa, jarra y tres bancos. La llama y la luz son de V10: no van aquí.
import { elipse, linea, punto, rect, tramado } from '../nucleo/bufer';
import { azar } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import type { EstadoInterior } from './cabana_interior';

/** Donde pisan los personajes (los pies). El fondo de la pared queda en y = 330. */
export const SUELO_Y = 350;
/** Base de la llama, en el centro del hogar. */
export const HOGAR = { x: 34, y: 327 };
/**
 * Punto del colchón a la altura donde se acuesta alguien; la almohada (la cara) queda a la derecha. La cama
 * va de x = 92 a 160 (colchón 95–155): el centro geométrico es x = 125, pero el ancla no se movió (V15).
 */
export const CAMA = { x: 130, y: 309 };
export const ALMOHADA = { x: 149, y: 306 };
/** Centro del tablero de la mesa (lo que se pone encima se apoya en esta y). */
export const MESA = { x: 104, y: 322 };
/** Lo mismo cuando el estado lleva `mesa: 'lumbre'` (arrimada a la chimenea, delante de la leña). */
export const MESA_LUMBRE = { x: 70, y: 322 };
/** Asiento de cada banco: x al centro, y arriba del asiento. El 1 es el de junto a la lumbre. */
export const BANCO_1 = { x: 72, y: 335 };
export const BANCO_2 = { x: 140, y: 335 };
/** Umbral de la puerta: quien llena el vano pisa aquí. */
export const PUERTA = { x: 181, y: 332 };

const MANTA = 'dbuzD', MANTA_LUZ = 'ezrGC';

/** Mampostería: hiladas de 9 px con piedras de ancho desigual; unas claras y otras oscuras. */
function piedras(l: Lienzo, x: number, y: number, w: number, h: number, semilla: number): void {
  rect(l, x, y, w, h, 'i');
  for (let f = 0, yy = y; yy < y + h; f++, yy += 9) {
    const alto = Math.min(9, y + h - yy);
    for (let cx = x - Math.floor(azar(semilla, f) * 8), k = 0; cx < x + w; k++) {
      const ancho = 9 + Math.floor(azar(semilla + 1, f * 16 + k) * 7), tono = azar(semilla + 2, f * 16 + k);
      const a = Math.max(x, cx), b = Math.min(x + w, cx + ancho);
      if (b > a) {
        if (tono < 0.3) tramado(l, a, yy, b - a, alto, 'i', 'a', 6);
        else if (tono > 0.75) tramado(l, a, yy, b - a, alto, 'i', 'G', 9);
        rect(l, a, yy, b - a, 1, tono < 0.3 ? 'a' : 'i');
        if (b < x + w) rect(l, b - 1, yy, 1, alto, 'G');
      }
      cx += ancho;
    }
    if (alto === 9) rect(l, x, yy + 8, w, 1, 'G');
  }
  rect(l, x + w - 2, y, 2, h, 'G');                        // canto en sombra
}

function chimenea(l: Lienzo, e: EstadoInterior): void {
  piedras(l, 16, 120, 36, 126, 3);                         // el tiro, hasta la viga
  piedras(l, 8, 252, 52, 78, 7);                           // el cuerpo
  rect(l, 4, 246, 60, 6, 'c'); rect(l, 4, 246, 60, 1, 'm'); rect(l, 4, 251, 60, 1, 'p');   // repisa
  elipse(l, 34, 284, 16, 10, 'k'); rect(l, 18, 284, 33, 44, 'k');                // la boca del hogar
  tramado(l, 21, 282, 27, 44, 'k', 'p', 7);                                      // fondo tiznado
  rect(l, 4, 328, 62, 6, 'G'); rect(l, 4, 328, 62, 1, 'i'); rect(l, 4, 333, 62, 1, 'F');   // losa
  elipse(l, 34, 327, 11, 2, 'F'); tramado(l, 26, 326, 16, 2, 'F', 'i', 6);       // ceniza: el hogar va vacío
  if (e.espeton ?? false) {
    for (let k = 0; k < 2; k++) {                          // dos horquillas y la vara
      const x = 13 + k * 41;
      rect(l, x, 304, 2, 25, 'k'); punto(l, x - 1, 302, 'k'); punto(l, x + 2, 302, 'k');
      punto(l, x - 1, 303, 'k'); punto(l, x + 2, 303, 'k');
    }
    rect(l, 9, 304, 52, 1, 'F'); rect(l, 61, 304, 1, 5, 'F'); rect(l, 61, 308, 3, 1, 'F');
  }
  if (e.olla ?? true) {
    rect(l, 34, 274, 1, 16, 'F');                          // llar
    linea(l, 27, 295, 34, 289, 'F'); linea(l, 34, 289, 41, 295, 'F');            // asa
    elipse(l, 34, 303, 9, 8, 'k'); elipse(l, 34, 303, 8, 7, 'F');
    rect(l, 25, 295, 19, 2, 'i'); rect(l, 25, 297, 19, 1, 'k');                  // borde
    tramado(l, 34, 299, 8, 10, '.', 'k', 8);                                     // panza en sombra
    rect(l, 28, 300, 1, 5, 'a');
  }
}

function estante(l: Lienzo, lleno: boolean): void {
  rect(l, 66, 266, 40, 3, 'c'); rect(l, 66, 266, 40, 1, 'm');
  rect(l, 70, 269, 2, 6, 'c'); rect(l, 100, 269, 2, 6, 'c');
  if (!lleno) {                                            // vacío: un tarro volcado y un cordel sin nada
    rect(l, 88, 261, 11, 5, 'C'); rect(l, 88, 261, 11, 1, 'w'); rect(l, 99, 261, 1, 5, 'u');
    rect(l, 78, 269, 1, 9, 'u');
    return;
  }
  rect(l, 68, 254, 8, 12, 'C'); rect(l, 68, 254, 2, 12, 'w'); rect(l, 68, 252, 8, 2, 'u');   // tarro
  elipse(l, 82, 261, 4, 5, 'D'); rect(l, 80, 255, 5, 1, 'u'); rect(l, 81, 253, 3, 2, 'D');    // costal
  elipse(l, 93, 262, 5, 4, 'm'); elipse(l, 93, 261, 4, 2, 'r'); rect(l, 91, 259, 4, 1, 't');                                  // pan
  rect(l, 100, 255, 5, 11, 'g'); rect(l, 101, 250, 3, 5, 'g'); rect(l, 100, 256, 1, 9, 'M');  // botella
  for (let k = 0; k < 3; k++) {                            // ristra colgada
    rect(l, 76 + k * 8, 269, 1, 3 + k, 'u');
    elipse(l, 76 + k * 8, 275 + k, 2, 3, k === 1 ? 'C' : 'd');
  }
}

/** Pila de leña junto a la chimenea: 3 llena, 2 media, 1 un leño, 0 astillas. */
function lena(l: Lienzo, n: number): void {
  if (n >= 2) {
    rect(l, 62, n === 3 ? 292 : 310, 2, n === 3 ? 38 : 20, 'c');                 // estacas
    rect(l, 90, n === 3 ? 292 : 310, 2, n === 3 ? 38 : 20, 'c');
    const filas = n === 3 ? 4 : 2;
    for (let f = 0; f < filas; f++) {
      for (let k = 0; k < 3; k++) {
        const x = 68 + k * 9 + ((f & 1) ? 1 : -1), y = 325 - f * 8;
        elipse(l, x, y, 4, 4, 'c'); elipse(l, x, y, 3, 3, f + k & 1 ? 'r' : 'm');
        punto(l, x, y, 't'); punto(l, x - 1, y - 1, 't');
      }
    }
  } else if (n === 1) {
    rect(l, 66, 323, 18, 7, 'm'); rect(l, 66, 323, 18, 1, 'r'); rect(l, 66, 329, 18, 1, 'c');
    elipse(l, 84, 326, 2, 3, 'r'); punto(l, 84, 326, 't'); rect(l, 72, 326, 5, 1, 'c');
  } else {
    rect(l, 68, 329, 4, 1, 'c'); rect(l, 77, 328, 3, 1, 'm'); rect(l, 84, 329, 2, 1, 'c');   // astillas
  }
}

/** Cama de 69 px (x 92–160), de la pila de leña a la jamba de la puerta; la almohada no se mueve. */
function cama(l: Lienzo, mantas: number): void {
  rect(l, 95, 323, 61, 7, 'p');                            // lo oscuro de abajo
  rect(l, 92, 298, 3, 32, 'c'); rect(l, 92, 298, 1, 32, 'm'); rect(l, 91, 296, 5, 3, 'c');   // piecero
  rect(l, 156, 286, 4, 44, 'c'); rect(l, 156, 286, 1, 44, 'm'); rect(l, 155, 284, 6, 3, 'c');   // cabecera
  rect(l, 95, 310, 61, 8, 'C'); rect(l, 95, 310, 61, 1, 'w'); tramado(l, 95, 315, 61, 3, 'C', 'D', 6);
  rect(l, 92, 318, 68, 5, 'c'); rect(l, 92, 318, 68, 1, 'm');                    // larguero
  rect(l, 124, 323, 3, 7, 'c');                                                  // pata de en medio
  elipse(l, 148, 307, 7, 3, 'x'); rect(l, 142, 309, 13, 1, 'C');                 // almohada
  const n = Math.max(0, Math.min(5, Math.round(mantas)));
  for (let i = 0; i < n; i++) {                            // de la de abajo a la de arriba
    const c = MANTA[i], luz = MANTA_LUZ[i], y = 307 - i * 3;
    rect(l, 95, 310, 47 - i, 12 - i * 2, c);               // la caída: cada manta de arriba es más corta
    rect(l, 95 + i, y, 47 - i * 2, 3, c); rect(l, 96 + i, y, 45 - i * 2, 1, luz);
    if (i === n - 1) {
      if (n >= 3) elipse(l, 118, y, 17 - n, n - 1, c);     // el bulto del montón
      rect(l, 101, y + 5, 1, 7 - i * 2, luz); rect(l, 116, y + 4, 1, 8 - i * 2, luz);   // pliegues
      rect(l, 131, y + 5, 1, 7 - i * 2, luz);
    }
    rect(l, 95, 321 - i * 2, 47 - i, 1, luz);              // el dobladillo de cada una
  }
}

function banco(l: Lienzo, x: number, y: number): void {
  for (let g = 0; g < 2; g++) {
    linea(l, x - 6 + g, y + 3, x - 8 + g, y + 14, 'c'); linea(l, x + 5 + g, y + 3, x + 7 + g, y + 14, 'c');
  }
  rect(l, x - 6, y + 9, 13, 1, 'c');
  rect(l, x - 8, y, 17, 3, 'r'); rect(l, x - 8, y, 17, 1, 't'); rect(l, x - 8, y + 3, 17, 1, 'c');
}

/** La mesa con su jarra, corrida `dx` píxeles desde el centro del cuarto. */
function mesa(l: Lienzo, jarra: boolean, dx: number): void {
  rect(l, 87 + dx, 327, 3, 23, 'c'); rect(l, 119 + dx, 327, 3, 23, 'c');
  rect(l, 87 + dx, 327, 1, 23, 'm'); rect(l, 119 + dx, 327, 1, 23, 'm');
  rect(l, 86 + dx, 326, 37, 4, 'm'); rect(l, 86 + dx, 329, 37, 1, 'c');          // faldón
  rect(l, 84 + dx, 322, 41, 4, 'r'); rect(l, 84 + dx, 322, 41, 1, 't'); rect(l, 84 + dx, 325, 41, 1, 'c');
  if (jarra) {
    const x = 93 + dx;
    elipse(l, x, 316, 4, 5, 'D'); rect(l, x - 2, 308, 5, 4, 'D'); rect(l, x - 3, 307, 7, 1, 'C');
    rect(l, x - 3, 312, 1, 7, 'C'); rect(l, x + 5, 311, 1, 5, 'D'); punto(l, x + 4, 310, 'D'); punto(l, x + 4, 316, 'D');
  }
}

/**
 * Todos los muebles, de atrás adelante. Va después de `arquitectura`. Con `mesa: 'lumbre'` la mesa se
 * arrima a la chimenea y la cama queda entera; con `'no'` no hay mesa. El tercer banco solo sale en `centro`.
 */
export function muebles(l: Lienzo, e: EstadoInterior): void {
  const sitio = e.mesa ?? 'centro', dx = sitio === 'lumbre' ? MESA_LUMBRE.x - MESA.x : 0;
  chimenea(l, e);
  estante(l, e.estante ?? true);
  lena(l, Math.round(e.lena ?? 3));
  cama(l, e.mantas ?? 1);
  if (sitio === 'centro') banco(l, 104, 331);              // el tercero, detrás de la mesa
  if (sitio !== 'no') mesa(l, e.jarra ?? true, dx);
  banco(l, BANCO_1.x, BANCO_1.y);
  banco(l, BANCO_2.x, BANCO_2.y);
}
