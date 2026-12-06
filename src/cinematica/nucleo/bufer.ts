// Búfer indexado: lienzo y formas. Todo recorta contra el borde y respeta la cámara (`l.cam` × `l.par`).
// Las coordenadas que reciben las funciones son del MUNDO; en pantalla caen en x − round(cam.x × par).
import { color } from './paleta_cine';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, type Color, type Lienzo } from './tipos';

export { mascara, pegar, sprite, type OpcionesPegar } from './bufer_sprites';

export { BAYER } from './tipos';

// Copias locales de lo importado que se usa dentro de bucles por píxel (un acceso local es más rápido
// que uno a través del módulo, sobre todo bajo Vitest).
const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_;

export function crearLienzo(): Lienzo {
  return {
    ancho: ANCHO, alto: ALTO,
    pix: new Uint8Array(ANCHO * ALTO), luz: new Uint8Array(ANCHO * ALTO),
    cam: { x: 0, y: 0 }, par: 1,
  };
}

/** Empieza un cuadro: todo del color `c` (por defecto vacío), luz al `nivel` dado y parallax 1. No toca la cámara. */
export function limpiar(l: Lienzo, c: Color = 0, nivel = 4): void {
  l.pix.fill(color(c));
  l.luz.fill(nivel);
  l.par = 1;
}

/** Cambia el parallax de lo que se dibuje a continuación: 0 = fijo en pantalla, 0.5 = fondo lento, 1 = normal. */
export function capa(l: Lienzo, factor: number): void {
  l.par = factor;
}

/** Desplazamiento entero de la capa actual (mundo → pantalla). */
export function camX(l: Lienzo): number { return Math.round(l.cam.x * l.par); }
export function camY(l: Lienzo): number { return Math.round(l.cam.y * l.par); }

export function punto(l: Lienzo, x: number, y: number, c: Color): void {
  const sx = Math.floor(x) - camX(l), sy = Math.floor(y) - camY(l);
  if (sx >= 0 && sx < ANCHO && sy >= 0 && sy < ALTO) l.pix[sy * ANCHO + sx] = color(c);
}

/** Rectángulo relleno. */
export function rect(l: Lienzo, x: number, y: number, w: number, h: number, c: Color): void {
  const px = Math.floor(x) - camX(l), py = Math.floor(y) - camY(l), v = color(c);
  const x0 = Math.max(0, px), x1 = Math.min(ANCHO, px + Math.floor(w));
  const y0 = Math.max(0, py), y1 = Math.min(ALTO, py + Math.floor(h));
  if (x1 <= x0) return;
  for (let sy = y0; sy < y1; sy++) l.pix.fill(v, sy * ANCHO + x0, sy * ANCHO + x1);
}

/** Línea de 1 px (Bresenham), extremos incluidos. */
export function linea(l: Lienzo, x0: number, y0: number, x1: number, y1: number, c: Color): void {
  const ox = camX(l), oy = camY(l), v = color(c);
  let x = Math.floor(x0) - ox, y = Math.floor(y0) - oy;
  const xf = Math.floor(x1) - ox, yf = Math.floor(y1) - oy;
  const dx = Math.abs(xf - x), dy = -Math.abs(yf - y);
  const px = x < xf ? 1 : -1, py = y < yf ? 1 : -1;
  let e = dx + dy;
  for (let n = dx - dy; n >= 0; n--) {
    if (x >= 0 && x < ANCHO && y >= 0 && y < ALTO) l.pix[y * ANCHO + x] = v;
    if (x === xf && y === yf) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x += px; }
    if (e2 <= dx) { e += dx; y += py; }
  }
}

/** Elipse rellena con centro (cx, cy) y radios rx, ry en píxeles (rx = ry da un círculo). */
export function elipse(l: Lienzo, cx: number, cy: number, rx: number, ry: number, c: Color): void {
  const v = color(c);
  const mx = Math.floor(cx) - camX(l), my = Math.floor(cy) - camY(l);
  const a = Math.floor(rx), b = Math.floor(ry), b2 = (b + 0.5) * (b + 0.5);
  for (let dy = -b; dy <= b; dy++) {
    const sy = my + dy;
    if (sy < 0 || sy >= ALTO) continue;
    const m = Math.round(a * Math.sqrt(1 - (dy * dy) / b2));
    const x0 = Math.max(0, mx - m), x1 = Math.min(ANCHO, mx + m + 1);
    if (x1 > x0) l.pix.fill(v, sy * ANCHO + x0, sy * ANCHO + x1);
  }
}

/**
 * Rectángulo de dos claves mezcladas con Bayer 4 × 4. `umbral` (0..16) es cuántos de cada 16 píxeles
 * son de `b`: 0 = todo `a`, 8 = ajedrez, 16 = todo `b`. Si una de las dos es 0 o '.', esos píxeles no
 * se tocan (sirve para velos y para deshacer algo sobre el fondo). El patrón va anclado al mundo.
 */
export function tramado(
  l: Lienzo, x: number, y: number, w: number, h: number, a: Color, b: Color, umbral: number,
): void {
  const ox = camX(l), oy = camY(l), va = color(a), vb = color(b);
  const px = Math.floor(x) - ox, py = Math.floor(y) - oy;
  const x0 = Math.max(0, px), x1 = Math.min(ANCHO, px + Math.floor(w));
  const y0 = Math.max(0, py), y1 = Math.min(ALTO, py + Math.floor(h));
  for (let sy = y0; sy < y1; sy++) {
    const fila = ((sy + oy) & 3) * 4;
    for (let sx = x0; sx < x1; sx++) {
      const v = BAYER[fila + ((sx + ox) & 3)] < umbral ? vb : va;
      if (v !== 0) l.pix[sy * ANCHO + sx] = v;
    }
  }
}

/**
 * Cielo o niebla por franjas horizontales, de lado a lado, entre y0 y y1 (sin incluir y1).
 * `claves` da las franjas de arriba abajo, todas del mismo alto: 'bbzf' son dos partes de `b`, una de
 * `z` y una de `f`. Entre dos franjas distintas hay una zona tramada de `mezcla` píxeles de alto.
 */
export function bandas(l: Lienzo, y0: number, y1: number, claves: string, mezcla = 8): void {
  const ox = camX(l), oy = camY(l), n = claves.length;
  const alto = (y1 - y0) / n;
  const s0 = Math.max(0, Math.floor(y0) - oy), s1 = Math.min(ALTO, Math.floor(y1) - oy);
  for (let sy = s0; sy < s1; sy++) {
    const f = (sy + oy - y0) / alto;
    const i = Math.min(n - 1, Math.floor(f));
    const d = (f - i) * alto; // píxeles desde el inicio de la franja i
    let a = color(claves[i]), b = a, umbral = 0;
    if (i > 0 && d < mezcla / 2) {
      a = color(claves[i - 1]); umbral = Math.round((0.5 + (d + 0.5) / mezcla) * 16);
    } else if (i < n - 1 && alto - d <= mezcla / 2) {
      b = color(claves[i + 1]); umbral = Math.round((0.5 - (alto - d - 0.5) / mezcla) * 16);
    }
    if (a === b) { l.pix.fill(a, sy * ANCHO, sy * ANCHO + ANCHO); continue; }
    const fila = ((sy + oy) & 3) * 4;
    for (let sx = 0; sx < ANCHO; sx++) {
      l.pix[sy * ANCHO + sx] = BAYER[fila + ((sx + ox) & 3)] < umbral ? b : a;
    }
  }
}
