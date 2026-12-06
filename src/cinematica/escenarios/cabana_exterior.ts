// Exterior de la cabaña, escala L (encargo V08): las piezas del encuadre de P1.1. La composición por
// capas y las cuatro estaciones están en cabana_exterior_2; el arroyo, la rama y la tumba, en cabana_arroyo.
import { elipse, linea, punto, rect, tramado } from '../nucleo/bufer';
import { emi } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';

export type Tiempo = 'otono' | 'ventisca' | 'noche' | 'copiado';

/** Los colores de una estación. Las copas van en tres claves: sombra, medio y luz. */
export interface Tema {
  cielo: string;
  lejos: string; lejos2: string;
  medioTronco: string; medioCopa: string;
  tronco: string; troncoLuz: string; copa: string;
  suelo: string; suelo2: string; orilla: string;
  madera: string; maderaLuz: string; techo: string; techo2: string;
  /** Hielo del arroyo y nieve posada (más apagados de noche). */
  hielo: string; blanco: string;
  nieve: boolean;
}
export const TEMAS: Record<Tiempo, Tema> = {
  otono: {
    cielo: 'zzGdeoot', lejos: 'z', lejos2: 'G', medioTronco: 'p', medioCopa: 'pdd', tronco: 'c', troncoLuz: 'm',
    copa: 'deo', suelo: 'u', suelo2: 'c', orilla: 'p', madera: 'm', maderaLuz: 'r', techo: 'p', techo2: 'c', hielo: 'j', blanco: 'j', nieve: false,
  },
  ventisca: {
    cielo: 'ffqqqaa', lejos: 'f', lejos2: 'q', medioTronco: 'F', medioCopa: 'fqj', tronco: 'p', troncoLuz: 'F',
    copa: 'fqj', suelo: 'j', suelo2: 'q', orilla: 'f', madera: 'c', maderaLuz: 'm', techo: 'q', techo2: 'j', hielo: 'j', blanco: 'j', nieve: true,
  },
  noche: {
    cielo: 'kkbbbbF', lejos: 'b', lejos2: 'k', medioTronco: 'k', medioCopa: 'kFf', tronco: 'k', troncoLuz: 'p',
    copa: 'bFf', suelo: 'f', suelo2: 'F', orilla: 'b', madera: 'p', maderaLuz: 'c', techo: 'F', techo2: 'f', hielo: 'q', blanco: 'q', nieve: true,
  },
  copiado: {
    cielo: 'Q', lejos: 'L', lejos2: 'M', medioTronco: 'c', medioCopa: 'gMl', tronco: 'm', troncoLuz: 'r',
    copa: 'glh', suelo: 'h', suelo2: 'l', orilla: 'g', madera: 'm', maderaLuz: 'r', techo: 'c', techo2: 'm', hielo: 'j', blanco: 'j', nieve: false,
  },
};

/**
 * Mancha elíptica por filas. `umbral` 16 = maciza; menos = deshecha (tramado sobre lo que haya).
 * Con `domo`, solo la mitad de arriba: (cx, cy) es entonces el centro de la base.
 */
export function mancha(
  l: Lienzo, cx: number, cy: number, rx: number, ry: number, c: string | number, umbral = 16, domo = false,
): void {
  if (rx < 1 || ry < 1) return;
  const b2 = (ry + 0.5) * (ry + 0.5);
  for (let dy = -ry; dy <= (domo ? 0 : ry); dy++) {
    const m = Math.round(rx * Math.sqrt(1 - (dy * dy) / b2));
    if (umbral >= 16) rect(l, cx - m, cy + dy, m * 2 + 1, 1, c);
    else tramado(l, cx - m, cy + dy, m * 2 + 1, 1, '.', c, umbral);
  }
}

/** Columna de humo que sube desde (x, y) y deriva a la derecha: 10 bocanadas que se deshacen. */
export function humo(l: Lienzo, x: number, y: number, t: number, semilla: number, alto = 70): void {
  for (let i = 0; i < 10; i++) {
    const f = (((t / 3400 + i / 10 + azar(semilla, i) * 0.05) % 1) + 1) % 1;
    const px = x + Math.round(Math.sin(f * 6 + i * 2.1) * 3 * f + f * f * 16);
    const py = y - Math.round(f * alto), radio = 3 + Math.round(f * 6);
    mancha(l, px, py, radio, Math.max(1, radio - 1), f < 0.35 ? 'a' : 'i', Math.round(15 - f * 11));
    if (f < 0.5) mancha(l, px - 1, py - 1, radio >> 1, radio >> 1, 'j', 9);
  }
}

/**
 * Árbol alto: tronco de (x, base) hacia arriba y copa de `n` matas alrededor de su punta.
 * Todo sale de la semilla: el mismo árbol es el mismo en las cuatro estaciones.
 */
export function arbol(
  l: Lienzo, x: number, base: number, w: number, alto: number, radio: number, n: number,
  tronco: string, luz: string, copa: string, semilla: number, nieve: boolean,
): void {
  const y0 = base - alto, cx = x + (w >> 1);
  rect(l, x, y0, w, alto, tronco);
  rect(l, x, y0, Math.max(1, w >> 2), alto, luz);
  if (w >= 6) {
    for (let k = 0; k < alto / 9; k++) {                   // corteza: rayas cortas
      const yy = y0 + k * 9 + Math.floor(azar(semilla, k) * 6);
      rect(l, x + 2 + Math.floor(azar(semilla + 1, k) * (w - 4)), yy, 1, 4, k & 1 ? luz : 'p');
    }
    rect(l, x - 2, base - 5, w + 4, 5, tronco); rect(l, x - 4, base - 2, w + 8, 2, tronco);   // raíces
    if (nieve) rect(l, x, y0, 1, alto - 5, copa[1]);        // escarcha del lado del viento
  }
  if (nieve) {                                             // invierno: ramas peladas con la nieve encima
    for (let i = 0; i < n; i++) {
      const mx = cx + Math.round((azar(semilla + 2, i) - 0.5) * radio * 2.6);
      const my = y0 + Math.round((azar(semilla + 3, i) - 0.6) * radio * 1.7);
      const r = Math.max(2, Math.round(radio * (0.3 + azar(semilla + 4, i) * 0.3)));
      linea(l, cx, y0 + Math.round(radio * 0.6), mx, my, tronco);
      if (w >= 6) linea(l, cx + 1, y0 + Math.round(radio * 0.6), mx + 1, my, tronco);
      linea(l, mx - r, my + 1, mx + r, my - 1, tronco);
      rect(l, mx - r, my - 1, r * 2, 2, copa[1]); rect(l, mx - r + 1, my - 2, r * 2 - 2, 2, copa[2]);
    }
    return;
  }
  for (let i = 0; i < n; i++) {                            // primero las sombras de todas las matas…
    const mx = cx + Math.round((azar(semilla + 2, i) - 0.5) * radio * 2.6);
    const my = y0 + Math.round((azar(semilla + 3, i) - 0.6) * radio * 1.7);
    const r = Math.round(radio * (0.55 + azar(semilla + 4, i) * 0.45));
    elipse(l, mx, my + 2, r, Math.round(r * 0.8), copa[0]);
  }
  for (let i = 0; i < n; i++) {                            // …y encima el cuerpo y la luz
    const mx = cx + Math.round((azar(semilla + 2, i) - 0.5) * radio * 2.6);
    const my = y0 + Math.round((azar(semilla + 3, i) - 0.6) * radio * 1.7);
    const r = Math.round(radio * (0.55 + azar(semilla + 4, i) * 0.45));
    elipse(l, mx, my - 1, r - 1, Math.round(r * 0.72), copa[1]);
    mancha(l, mx - (r >> 2), my - (r >> 1), r >> 1, Math.max(1, r >> 2), copa[2], 10);
  }
}

/** La cabaña chica: troncos, techo, chimenea de piedra, ventana y puerta (x 58–146, y 226–300). */
export function casa(l: Lienzo, T: Tema, encendida: boolean, abierta: boolean): void {
  rect(l, 72, 228, 11, 24, 'i'); rect(l, 72, 228, 3, 24, 'a'); rect(l, 81, 228, 2, 24, 'G');   // chimenea
  for (let y = 233; y < 250; y += 5) rect(l, 72, y, 11, 1, 'G');
  rect(l, 70, 225, 15, 3, 'G'); rect(l, 70, 225, 15, 1, T.nieve ? 'j' : 'i');
  rect(l, 64, 266, 76, 34, T.madera);                      // pared de troncos
  for (let y = 270; y < 300; y += 5) { rect(l, 64, y, 76, 1, 'c'); tramado(l, 64, y - 4, 76, 1, T.madera, T.maderaLuz, 6); }
  for (let y = 266; y < 300; y += 5) {                     // las testas, en las dos esquinas
    rect(l, 62, y, 4, 4, T.maderaLuz); rect(l, 138, y, 4, 4, T.maderaLuz);
    punto(l, 63, y + 1, 'c'); punto(l, 139, y + 1, 'c');
  }
  rect(l, 62, 298, 80, 2, 'i');                            // cimiento
  for (let k = 0; k < 24; k++) {                           // techo: un faldón que baja hasta el alero
    const x0 = 68 - Math.round((k * 11) / 24), w = 68 + Math.round((k * 22) / 24);
    rect(l, x0, 244 + k, w, 1, k % 5 === 4 ? T.techo2 : T.techo);
    if (!T.nieve && k % 5 !== 4) tramado(l, x0, 244 + k, w, 1, T.techo, T.techo2, 3);
  }
  rect(l, 56, 268, 92, 2, 'p');                            // sombra del alero
  if (T.nieve) {
    for (let x = 60; x < 144; x++) {                       // la nieve cuelga del alero, desigual
      const cae = Math.floor(azar(101, x >> 1) * 3);
      rect(l, x, 262, 1, 6 + cae, 'j');
    }
    tramado(l, 66, 244, 72, 3, T.techo, 'j', 12);
  } else {
    rect(l, 66, 243, 72, 2, T.techo2);                     // caballete
  }
  rect(l, 83, 273, 17, 17, 'c'); rect(l, 82, 290, 19, 2, T.maderaLuz);             // ventana
  if (encendida) {
    rect(l, 85, 275, 13, 13, emi('o')); rect(l, 86, 276, 11, 9, emi('t')); rect(l, 88, 278, 5, 4, emi('x'));
  } else {
    rect(l, 85, 275, 13, 13, 'b'); tramado(l, 85, 275, 13, 6, 'b', 'z', 8);
  }
  rect(l, 91, 275, 1, 13, 'c'); rect(l, 85, 281, 13, 1, 'c');
  rect(l, 111, 273, 16, 27, 'p');                          // puerta: marco y hoja
  if (abierta) {
    rect(l, 112, 274, 14, 26, 'k'); rect(l, 123, 274, 3, 26, 'c'); rect(l, 123, 274, 1, 26, 'm');
  } else {
    rect(l, 112, 274, 14, 26, 'c');
    for (let x = 115; x < 126; x += 4) rect(l, x, 274, 1, 26, 'p');
    rect(l, 112, 280, 14, 2, 'u'); rect(l, 112, 292, 14, 2, 'u'); punto(l, 114, 287, 't');
  }
}

/** Pila de leña junto a la cabaña (x 148–176): 2 entera, 1 media, 0 nada. */
export function pilaLena(l: Lienzo, n: number, nieve: boolean): void {
  if (n <= 0) return;
  const filas = n >= 2 ? 5 : 2, arriba = 299 - filas * 5;
  rect(l, 147, arriba - 3, 2, filas * 5 + 4, 'c'); rect(l, 176, arriba - 3, 2, filas * 5 + 4, 'c');
  for (let f = 0; f < filas; f++) {
    for (let k = 0; k < 5; k++) {
      const x = 151 + k * 5 + (f & 1), y = 297 - f * 5;
      elipse(l, x, y, 2, 2, 'c'); rect(l, x - 1, y - 1, 3, 3, (f + k) % 3 ? 'r' : 'm'); punto(l, x, y, 't');
    }
  }
  if (nieve) { rect(l, 149, arriba - 2, 27, 3, 'j'); rect(l, 151, arriba - 3, 22, 1, 'j'); rect(l, 149, arriba + 1, 27, 1, 'q'); }
}

/** Carbonera (x 12–52): un domo de tierra. Humeando, con dos bocas rojas; apagada, blanca de nieve. */
export function carbonera(l: Lienzo, humea: boolean, nieve: boolean, t: number): void {
  mancha(l, 32, 300, 20, 19, nieve ? 'q' : 'p', 16, true);
  mancha(l, 32, 300, 18, 17, nieve ? 'j' : 'c', 16, true);
  if (!nieve) {                                            // tierra y césped tiznados, con parches
    mancha(l, 27, 296, 11, 11, 'u', 7, true);
    for (let k = 0; k < 6; k++) rect(l, 17 + k * 6, 296 - (k & 1) * 7 - (k === 2 ? 5 : 0), 4, 2, 'p');
  } else tramado(l, 14, 292, 36, 8, 'j', 'q', 6);
  rect(l, 30, 281, 5, 2, nieve ? 'F' : 'k');               // la boca de arriba
  if (humea) {
    rect(l, 21, 293, 2, 2, emi('o')); rect(l, 41, 290, 2, 2, emi('e')); punto(l, 32, 282, emi('o'));
    humo(l, 32, 279, t, 5, 56);
  }
}
