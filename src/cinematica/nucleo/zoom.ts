// Encuadre cerrado (decisiones-V15.md §F1): todo el cuadro ampliado ×2 alrededor de un punto. Es de PANTALLA
// (no mira la cámara) y va DESPUÉS de dibujar y de las luces del plano, y ANTES de viñetas, velos y
// transiciones, que se pintan al tamaño fino. Solo ×2, por corte dentro del plano: nunca animes el punto.
// Sin memoria por cuadro: un búfer del módulo guarda la copia del lienzo mientras se amplía.
import { color } from './paleta_cine';
import { ALTO as ALTO_, ANCHO as ANCHO_, EMISIVO, type Lienzo } from './tipos';

const ANCHO = ANCHO_, ALTO = ALTO_;
/** Centro de la pantalla: adonde va a parar el punto elegido con `acercar`. */
export const CENTRO_X = 103;
export const CENTRO_Y = 224;

const COPIA_PIX = new Uint8Array(ANCHO * ALTO);
const COPIA_LUZ = new Uint8Array(ANCHO * ALTO);
/** Columna de origen de cada columna de destino (se rellena en cada llamada). */
const COLUMNA = new Int16Array(ANCHO);

/**
 * Amplía ×2 `pix` y `luz` (vecino más cercano; conserva el bit emisivo) de modo que el píxel de pantalla
 * (cx, cy) ocupe el bloque de 2 × 2 cuya esquina es (destX, destY). Se ve la ventana de 104 × 224 px que
 * rodea al punto; si la ventana se sale del lienzo, se repite el píxel del borde (el cielo y el suelo
 * siguen; una figura cortada por el borde se estiraría: encuadra para que no pase).
 */
export function acercarA(l: Lienzo, cx: number, cy: number, destX: number, destY: number): void {
  const pix = l.pix, luz = l.luz, cp = COPIA_PIX, cl = COPIA_LUZ, col = COLUMNA;
  const ox = Math.round(cx), oy = Math.round(cy), dx = Math.round(destX), dy = Math.round(destY);
  cp.set(pix); cl.set(luz);
  for (let x = 0; x < ANCHO; x++) {
    const s = ox + ((x - dx) >> 1);
    col[x] = s < 0 ? 0 : s >= ANCHO ? ANCHO - 1 : s;
  }
  for (let y = 0, i = 0; y < ALTO; y++, i += ANCHO) {
    // Dos filas seguidas salen de la misma fila de origen: la segunda se copia de la primera.
    if (y > 0 && ((y - dy) & 1) !== 0) {
      pix.copyWithin(i, i - ANCHO, i); luz.copyWithin(i, i - ANCHO, i);
      continue;
    }
    let s = oy + ((y - dy) >> 1);
    s = s < 0 ? 0 : s >= ALTO ? ALTO - 1 : s;
    const o = s * ANCHO;
    for (let x = 0; x < ANCHO; x++) { const k = o + col[x]; pix[i + x] = cp[k]; luz[i + x] = cl[k]; }
  }
}

/**
 * Encuadre cerrado: amplía ×2 el lienzo entero alrededor del punto de pantalla (cx, cy), que queda en el
 * centro (103, 224). Una figura M pasa a medir ~120 px. Elige `cy` para que cabeza y manos caigan entre
 * y 150 y y 300: p. ej. con la cabeza en y 300 del plano general, `acercar(l, x, 320)`.
 */
export function acercar(l: Lienzo, cx: number, cy: number): void {
  acercarA(l, cx, cy, CENTRO_X, CENTRO_Y);
}

/**
 * Cuadro partido (P6.9): deja la parte de arriba de `l` y pone debajo de `yCorte` la de `otro` (las mismas
 * filas de pantalla, con su luz), separadas por una raya `k` emisiva de 2 px en yCorte y yCorte + 1.
 * Dibuja `otro` con su asunto ya colocado en la mitad de abajo (p. ej. con `acercarA`).
 */
export function partir(l: Lienzo, otro: Lienzo, yCorte: number): void {
  const y0 = Math.max(0, Math.min(ALTO, Math.round(yCorte))), y1 = Math.min(ALTO, y0 + 2);
  l.pix.fill(color('k') | EMISIVO, y0 * ANCHO, y1 * ANCHO);
  const pa = l.pix, la = l.luz, pb = otro.pix, lb = otro.luz;
  for (let i = y1 * ANCHO, n = ANCHO * ALTO; i < n; i++) { pa[i] = pb[i]; la[i] = lb[i]; }
}
