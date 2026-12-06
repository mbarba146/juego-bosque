// Exterior de la cabaña (encargo V08): el arroyo del primer término, la rama que se quiebra y la tumba.
import { linea, punto, rect, tramado } from '../nucleo/bufer';
import { azar, paso } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { mancha, type Tema } from './cabana_exterior';

/** Orilla de arriba del arroyo en la columna x (ondula un poco). El cauce mide `CAUCE` de alto. */
export const CAUCE = 24;
export function orillaY(x: number): number {
  return 350 + Math.round(3 * Math.sin(x * 0.045) + 1.5 * Math.sin(x * 0.13 + 2));
}

/**
 * El arroyo, de lado a lado. `hielo` 0..5: el hielo avanza de las dos orillas al centro; en 5 está
 * helado de orilla a orilla. Sin hielo, el agua brilla en 4 cuadros.
 */
export function arroyo(l: Lienzo, T: Tema, hielo: number, t: number): void {
  const h = Math.max(0, Math.min(5, hielo)), come = Math.round((h / 5) * (CAUCE / 2 + 1));
  const brillo = T.cielo.length > 1 && !T.nieve ? 't' : 'j';     // al atardecer, el agua devuelve el cielo
  for (let x = 0; x < 207; x++) {
    const y = orillaY(x);
    rect(l, x, y - 1, 1, 1, T.orilla);
    rect(l, x, y, 1, CAUCE, 'A');
    rect(l, x, y, 1, 3, 'b'); rect(l, x, y + CAUCE - 2, 1, 2, 'b');                // sombra de las orillas
    rect(l, x, y + CAUCE, 1, 1, T.orilla);
    if (come > 0) {
      const muerde = come + (azar(113, x >> 1) < 0.35 && h < 5 ? 1 : 0);          // el filo del hielo, a dientes
      rect(l, x, y, 1, muerde, T.hielo); rect(l, x, y + CAUCE - muerde, 1, muerde, T.hielo);
      if (h < 5) { punto(l, x, y + muerde, 'Q'); punto(l, x, y + CAUCE - muerde - 1, 'Q'); }
      else if (azar(127, x >> 2) < 0.3) punto(l, x, y + (CAUCE >> 1) + (x & 1), 'f');         // la costura del centro
    }
  }
  tramado(l, 0, 362, 207, 6, '.', 'Q', come > 0 ? 0 : 3);
  if (h < 5) {                                              // destellos del agua que corre, 4 cuadros
    const c = paso(t, 160, 4);
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(azar(131, i) * 200) + c * 3, y = orillaY(x) + come + 3 + Math.floor(azar(137, i) * (CAUCE - come * 2 - 6));
      const w = 3 + ((i + c) % 3) * 2;
      if (CAUCE - come * 2 > 7) rect(l, x, y, w, 1, (i + c) % 4 === 0 ? brillo : 'Q');
    }
  } else {
    for (let i = 0; i < 9; i++) {                           // grietas y lustre del hielo
      const x = 8 + i * 23 + Math.floor(azar(139, i) * 9), y = orillaY(x) + 4 + Math.floor(azar(149, i) * 12);
      linea(l, x, y, x + 6, y + 3 - (i % 3), 'f'); rect(l, x + 9, y + 4, 7, 1, T.hielo === 'j' ? 'x' : 'j');
    }
  }
  if (T.nieve) for (let x = 0; x < 207; x++) rect(l, x, orillaY(x) - 2, 1, 1, T.hielo === 'j' ? 'x' : 'j');   // canto de nieve
}

/**
 * La rama gruesa del árbol grande de la derecha. p = 0: en su sitio; entre 0 y 1: cae (la sacudida del
 * crujido la da el plano moviéndola 1 px); 1: en el suelo, y en el tronco queda el muñón de madera clara.
 */
export function rama(l: Lienzo, T: Tema, p: number): void {
  const q = p <= 0 ? 0 : p >= 1 ? 1 : p;
  const cae = Math.round(q * q * 106), gira = Math.round(q * 9);
  // extremos: el de la derecha nace en el tronco (x 188); el de la izquierda es la punta
  const x1 = 189 - (q > 0 ? 4 : 0), y1 = 206 + cae, x0 = 146, y0 = 194 + cae + gira;
  for (let g = 0; g < 5; g++) linea(l, x0, y0 + g - (g > 2 ? 1 : 0), x1, y1 + g, g === 4 ? 'p' : T.tronco);
  linea(l, x0, y0, x1, y1, T.nieve ? 'j' : T.troncoLuz);
  if (T.nieve) linea(l, x0, y0 - 1, x1 - 6, y1 - 1, 'j');
  for (let k = 0; k < 3; k++) {                             // ramillas
    const bx = 152 + k * 11, by = y0 + Math.round(((bx - x0) * (y1 - y0)) / (x1 - x0));
    linea(l, bx, by, bx - 5, by - 9 + k, T.tronco); linea(l, bx + 3, by + 4, bx - 1, by + 10, T.tronco);
    if (!T.nieve) { rect(l, bx - 6, by - 10 + k, 2, 1, T.copa[2]); punto(l, bx - 2, by + 11, T.copa[1]); }
  }
  if (q > 0) {                                              // el muñón astillado
    rect(l, 185, 205, 4, 5, 'r'); punto(l, 185, 205, 't'); punto(l, 184, 207, 'r'); punto(l, 186, 204, 'r');
  }
  if (q >= 1 && T.nieve) { rect(l, x0 - 2, y0 + 5, 16, 1, 'q'); rect(l, x1 - 14, y1 + 5, 14, 1, 'q'); }
}

/**
 * La tumba: un montículo de piedras con una cruz de dos palos, con el pie en (x, y).
 * `nieve` 0..6: la nieve sube y va tapando las piedras (en 6 solo asoma la cruz).
 */
export function tumba(l: Lienzo, x: number, y: number, nieve: number): void {
  const n = Math.max(0, Math.min(6, nieve));
  rect(l, x - 1, y - 33, 3, 30, 'c'); rect(l, x - 1, y - 33, 1, 30, 'm');          // palo de pie
  rect(l, x - 8, y - 26, 17, 3, 'c'); rect(l, x - 8, y - 26, 17, 1, 'm');          // travesaño
  rect(l, x - 2, y - 27, 5, 1, 'D'); rect(l, x - 2, y - 23, 5, 1, 'D'); punto(l, x, y - 25, 'D');   // amarre
  mancha(l, x, y, 17, 10, 'G', 16, true);                                           // montículo
  for (let k = 0; k < 9; k++) {                                                     // piedras, una por una
    const px = x - 13 + (k % 5) * 6 + (k > 4 ? 3 : 0), py = y - 3 - (k > 4 ? 5 : 0) - (k % 5 === 2 ? 1 : 0);
    mancha(l, px, py, 3, 2, k % 3 === 0 ? 'a' : 'i'); punto(l, px - 1, py - 2, 'a'); rect(l, px - 2, py + 2, 5, 1, 'F');
  }
  if (n <= 0) return;
  const alto = Math.round(2 + n * 1.5);
  mancha(l, x, y + 1, 21, alto, 'j', 16, true);                                     // la nieve que sube
  mancha(l, x + 5, y + 1, 14, Math.max(1, alto - 2), 'q', 5, true);
  if (n >= 2) { rect(l, x - 8, y - 27, 17, 1, 'j'); rect(l, x - 1, y - 34, 3, 1, 'j'); }
  if (n >= 3 && n < 6) for (let k = 5; k < 9; k++) rect(l, x - 12 + (k % 5) * 6, y - 11, 4, 1, 'j');   // gorros en las piedras
}
