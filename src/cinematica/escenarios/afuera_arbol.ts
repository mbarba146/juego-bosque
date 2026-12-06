// Los árboles del afuera (V15, fila A6): fuera los "postes de luz". El tronco se afina de abajo arriba y se
// tuerce 1–3 px por tramo; las ramas salen a 30–60° de la vertical y se bifurcan, cada vez más finas; la nieve
// queda en montones sueltos sobre las ramas y en las horquillas. Ninguna rama llega a 90°. Contraluz: el
// cuerpo es `p`, con un filo dorado `t` del lado del sol (la derecha). Todo sale de la semilla.
import { linea, punto, rect } from '../nucleo/bufer';
import { azar } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';

const GRADO = Math.PI / 180;
/** Lo más que se aparta una rama de la vertical, en radianes (66°): nada horizontal. */
export const ANGULO_MAX = 66 * GRADO;

/** Lo que se tuerce el tronco en el tramo `i`: 1..3 px a un lado (el torcido se va más, y casi siempre al mismo). */
function giro(semilla: number, i: number, torcido: boolean): number {
  const lado = azar(semilla, 0) < 0.5 ? -1 : 1, s = azar(semilla + 5, i) < (torcido ? 0.78 : 0.5) ? lado : -lado;
  return s * (1 + Math.floor(azar(semilla + 6, i) * 3) + (torcido ? 1 : 0));
}
/** Corrimiento del eje del tronco a la altura `k` (px sobre el pie): quebrado por tramos, recto dentro de cada uno. */
export function ejeTronco(alto: number, k: number, semilla: number, torcido: boolean): number {
  const tramo = Math.max(8, Math.round(alto / (torcido ? 5 : 7)));
  let o = 0, i = 0;
  for (; (i + 1) * tramo <= k; i++) o += giro(semilla, i, torcido);
  return o + (giro(semilla, i, torcido) * (k - i * tramo)) / tramo;
}
/** Grueso del tronco a la altura `k`: de `w` en el pie a 1 en la punta (y el pie se ensancha en las raíces). */
function grueso(w: number, alto: number, k: number): number {
  return Math.max(1, Math.round(w + ((1 - w) * k) / alto)) + (k < 4 && w > 2 ? 4 - k : 0);
}

/** Un montón de nieve de `ancho` px sobre el punto (x, y) de una rama: irregular, con su brillo arriba. */
function monton(l: Lienzo, x: number, y: number, ancho: number, s: number): void {
  const a = Math.max(2, ancho), x0 = Math.round(x) - (a >> 1), y0 = Math.round(y);
  rect(l, x0, y0 - 1, a, 1, 'j'); punto(l, x0 + a - 1, y0 - 1, 'x');
  if (a >= 3) rect(l, x0 + 1 + Math.floor(azar(s, 1) * (a - 2)), y0 - 2, Math.max(1, a - 3), 1, 'x');     // la joroba, nunca en medio exacto
  if (a >= 4 && azar(s, 2) < 0.6) punto(l, x0 + (azar(s, 3) < 0.5 ? 0 : a - 1), y0, 'j');                   // una gota que cuelga
}

/**
 * Una rama desde (x, y) con ángulo `ang` (0 = vertical, + = hacia la derecha), `largo` px y `g` px de grueso.
 * Se curva un poco, se afina, y con `nivel` > 0 se parte en dos a media longitud (cada hija más fina).
 */
function rama(l: Lienzo, x: number, y: number, ang: number, largo: number, g: number, nivel: number, s: number): void {
  const curva = (azar(s, 1) - 0.5) * 0.5, corte = nivel > 0 ? Math.round(largo * (0.42 + azar(s, 2) * 0.22)) : largo;
  let px = x, py = y, a = ang;
  for (let k = 0; k <= corte; k++) {
    a = Math.max(-ANGULO_MAX, Math.min(ANGULO_MAX, ang + (curva * k) / largo));
    const gg = Math.max(1, Math.round(g * (1 - (0.5 * k) / largo))), x0 = Math.round(px - gg / 2), y0 = Math.round(py);
    rect(l, x0, y0, gg, 1, 'p');
    if (gg >= 2) punto(l, x0 + gg - 1, y0, 't');
    if (k % 5 === 2 && Math.abs(a) > 22 * GRADO && azar(s + 9, k) < 0.62) monton(l, px - Math.sign(a), py - (gg >> 1), 2 + Math.min(gg, 2) + Math.floor(azar(s + 10, k) * 2), s + k);
    if (nivel === 0 && k % 7 === 4 && k < corte - 2 && azar(s + 11, k) < 0.6) {                          // ramitas hacia arriba
      const d = azar(s + 12, k) < 0.5 ? -1 : 1;
      linea(l, Math.round(px), y0, Math.round(px) + d * 2, y0 - 3, 'p');
    }
    px += Math.sin(a); py -= Math.cos(a);
  }
  if (nivel <= 0) return;
  const resto = largo - corte, abre = (18 + azar(s, 3) * 16) * GRADO, gh = Math.max(1, g * 0.68);
  monton(l, px, py - 1, 3 + Math.floor(azar(s, 4) * 3), s + 7);                                          // la horquilla
  rama(l, px, py, a - abre * (0.5 + azar(s, 5) * 0.6), resto * (0.75 + azar(s, 6) * 0.35), gh, nivel - 1, s * 7 + 1);
  rama(l, px, py, a + abre * (0.5 + azar(s, 7) * 0.6), resto * (0.75 + azar(s, 8) * 0.35), gh, nivel - 1, s * 7 + 2);
}

/**
 * Árbol pelado con el pie izquierdo en (x, y): `w` px de grueso abajo, `alto` px. `torcido`: se va de lado,
 * con menos ramas, más abiertas y más quebradas (los arbolillos y matas del campo).
 */
export function arbolPelado(l: Lienzo, x: number, y: number, w: number, alto: number, torcido: boolean, semilla: number): void {
  const c = x + w / 2, tope = Math.round(alto * (torcido ? 0.86 : 0.78));                             // el tronco se abre en la copa
  for (let k = 0; k < tope; k++) {
    const g = grueso(w, alto, k), x0 = Math.round(c + ejeTronco(alto, k, semilla, torcido) - g / 2);
    rect(l, x0, y - k, g, 1, 'p');
    if (g >= 5) rect(l, x0 + g - 3, y - k, 2, 1, 'c');
    if (g >= 3) punto(l, x0 + g - 1, y - k, 't');
    if (g >= 6 && azar(semilla + 13, k >> 2) < 0.22) punto(l, x0 + 2 + Math.floor(azar(semilla + 14, k >> 2) * (g - 5)), y - k, 'k');
  }
  const n = Math.max(2, Math.min(12, Math.round(alto / (torcido ? 24 : 19)))), nivel = alto >= 160 ? 3 : alto >= 50 ? 2 : 1;
  const lado0 = azar(semilla, 20) < 0.5 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const fh = (torcido ? 0.3 : 0.34) + ((torcido ? 0.54 : 0.44) * (i + azar(semilla + 21, i) * 0.7)) / n, h = Math.round(alto * fh);
    const lado = i & 1 ? lado0 : -lado0, ang = lado * (34 + azar(semilla + 22, i) * (torcido ? 28 : 24)) * GRADO;
    const largo = alto * (0.16 + 0.3 * (1 - fh)) * (0.8 + azar(semilla + 23, i) * 0.45) * (torcido ? 1.2 : 1) + 4;
    const g = Math.max(1, Math.round(grueso(w, alto, h) * 0.7));
    rama(l, c + ejeTronco(alto, h, semilla, torcido) + (lado * grueso(w, alto, h)) / 2 - lado, y - h, ang, largo, g, nivel, semilla * 13 + i);
  }
  const top = c + ejeTronco(alto, tope, semilla, torcido), corona = alto - tope + alto * 0.08, gc = Math.max(1, grueso(w, alto, tope));
  monton(l, top, y - tope - 1, 4, semilla + 40);                                                          // la copa: tres guías
  rama(l, top, y - tope + 1, -(14 + azar(semilla, 30) * 12) * GRADO, corona, gc * 0.8, nivel - 1, semilla * 17 + 1);
  rama(l, top, y - tope + 1, (4 + azar(semilla, 32) * 8) * GRADO * lado0, corona * 1.1, gc, nivel - 1, semilla * 17 + 3);
  rama(l, top, y - tope + 1, (16 + azar(semilla, 31) * 12) * GRADO, corona * 0.9, gc * 0.8, nivel - 1, semilla * 17 + 2);
  if (w >= 3) { rect(l, Math.round(c) - w, y - 1, w * 2, 2, 'j'); rect(l, Math.round(c) - w + 1, y - 2, w + 1, 1, 'x'); }   // nieve al pie
}

/** Pino con el pie izquierdo en (x, y): tronco fino que se afina, pisos que cuelgan en las puntas y nieve a montones. */
export function pino(l: Lienzo, x: number, y: number, w: number, alto: number, semilla: number): void {
  const c = x + w / 2;
  for (let k = 0; k < alto; k++) {
    const g = Math.max(1, Math.round(w - ((w - 1) * k) / alto)), x0 = Math.round(c + ejeTronco(alto, k, semilla, false) * 0.4 - g / 2);
    rect(l, x0, y - k, g, 1, 'p');
  }
  for (let k = 0, yy = y - alto - 4; yy < y - alto * 0.28; k++, yy += 6 + (k % 3)) {
    const m = 3 + k * 2 + Math.floor(azar(semilla, k) * 4), cx = Math.round(c + ejeTronco(alto, y - yy, semilla, false) * 0.4);
    for (let f = 0; f < 6; f++) {                                            // el piso: angosto arriba, ancho abajo
      const mf = Math.max(1, Math.round((m * (f + 3)) / 8));
      rect(l, cx - mf, yy + f, mf * 2, 1, f > 3 ? 'n' : 'g');
      punto(l, cx + mf - 1, yy + f, f < 2 ? 'g' : 't');                       // filo de sol a la derecha
    }
    punto(l, cx - m, yy + 6, 'n'); punto(l, cx + m - 1, yy + 6, 'n');         // las puntas cuelgan
    const nj = 2 + (m >> 2), hueco = Math.max(4, Math.floor((m * 2) / nj));
    for (let j = 0; j < nj; j++) {                                            // nieve: un montón por hueco, nunca pegados
      const p = azar(semilla + 3, k * 8 + j), a = 3 + Math.floor(p * Math.min(3, hueco - 4));
      const xc = cx - m + j * hueco + (a >> 1) + Math.floor(azar(semilla + 4, k * 8 + j) * (hueco - a));
      const f = Math.max(0, Math.min(5, Math.ceil((8 * (Math.abs(xc - cx) + 1)) / m) - 3));          // se posa en la ladera del piso
      monton(l, xc, yy + f, a, semilla + k * 8 + j);
    }
  }
}
