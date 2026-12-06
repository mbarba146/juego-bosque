// Luz por niveles (arte-cinematica.md §6): cada píxel tiene un nivel 0..4 en `l.luz`; el paso entre
// niveles es tramado con Bayer 4 × 4, nunca transparencia. Se llama DESPUÉS de pintar fondo y personajes.
// Coordenadas del mundo (respetan cámara y parallax), salvo `vineta` e `iris`, que son de pantalla.
import { camX, camY, mascara } from './bufer';
import { color } from './paleta_cine';
import { azar } from './ruido';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, EMISIVO, type Color, type Lienzo, type Sprite } from './tipos';

// Copias locales de lo importado que se usa dentro de bucles por píxel (un acceso local es más rápido
// que uno a través del módulo, sobre todo bajo Vitest).
const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_;

/** Pone todo el lienzo al mismo nivel (el `luzBase` del ambiente, normalmente). */
export function luzBase(l: Lienzo, nivel: number): void {
  l.luz.fill(nivel);
}

/** Fija el nivel de luz de un rectángulo (una ventana, una puerta abierta, una franja de sombra). */
export function luzCaja(l: Lienzo, x: number, y: number, w: number, h: number, nivel: number): void {
  const px = Math.floor(x) - camX(l), py = Math.floor(y) - camY(l);
  const x0 = Math.max(0, px), x1 = Math.min(ANCHO, px + Math.floor(w));
  const y0 = Math.max(0, py), y1 = Math.min(ALTO, py + Math.floor(h));
  if (x1 <= x0) return;
  for (let sy = y0; sy < y1; sy++) l.luz.fill(nivel, sy * ANCHO + x0, sy * ANCHO + x1);
}

/**
 * Luz redonda con centro (x, y): en el centro vale `niveles` (4 por defecto) y cae por anillos hasta 0
 * en `radio`. Con 4 niveles: nivel 4 hasta 0,45 × radio; 3 hasta 0,63; 2 hasta 0,77; 1 hasta 0,89. Solo sube la luz que ya había (nunca oscurece), así que se pueden sumar varias.
 * Para la lumbre: `luzRedonda(l, x, y, radio + parpadeo(t))`.
 */
export function luzRedonda(l: Lienzo, x: number, y: number, radio: number, niveles = 4): void {
  if (radio <= 0) return;
  const ox = camX(l), oy = camY(l);
  const mx = Math.floor(x) - ox, my = Math.floor(y) - oy, r = Math.ceil(radio);
  const x0 = Math.max(0, mx - r), x1 = Math.min(ANCHO, mx + r + 1);
  const y0 = Math.max(0, my - r), y1 = Math.min(ALTO, my + r + 1);
  const r2 = radio * radio, luz = l.luz;
  for (let sy = y0; sy < y1; sy++) {
    const dy = sy - my, fila = ((sy + oy) & 3) * 4;
    for (let sx = x0; sx < x1; sx++) {
      const dx = sx - mx, d2 = dx * dx + dy * dy;
      if (d2 >= r2) continue;
      // Anillos del mismo ancho; la mitad exterior de cada anillo se trama hacia el nivel de abajo.
      const f = (niveles + 1) * (1 - d2 / r2);
      let n = Math.floor(f);
      const resto = (f - n) * 2;
      if (resto < 1 && resto * 16 <= BAYER[fila + ((sx + ox) & 3)]) n--;
      if (n > niveles) n = niveles;
      const i = sy * ANCHO + sx;
      if (n > luz[i]) luz[i] = n;
    }
  }
}

/** Cambio de radio de la lumbre: −4, 0 o +3 px, con un ruido fijo de 8 pasos por segundo. */
export function parpadeo(t: number, semilla = 7): number {
  const a = azar(semilla, Math.floor(t / 125));
  return a < 0.3 ? -4 : a < 0.7 ? 0 : 3;
}

export interface OpcionesSombra {
  /** Ampliación entera de la silueta: 2 o 3 (por defecto 2). */
  escala?: number;
  /** Niveles de luz que baja (por defecto 2). */
  baja?: number;
  espejo?: boolean;
  /** Ancho en píxeles del borde tramado (por defecto 2). */
  borde?: number;
}
const SOMBRA_NORMAL: OpcionesSombra = {};

/**
 * Sombra de pared: la silueta del sprite, ampliada, baja la luz de lo que haya debajo. (x, y) es la
 * esquina superior izquierda de la sombra ya ampliada. El borde va tramado. Llámala después de las luces.
 */
export function sombraPared(
  l: Lienzo, s: Sprite | string[], x: number, y: number, o: OpcionesSombra = SOMBRA_NORMAL,
): void {
  const m = mascara(s), e = Math.max(1, Math.floor(o.escala ?? 2)), baja = o.baja ?? 2;
  const borde = o.borde ?? 2, esp = o.espejo === true;
  const ox = camX(l), oy = camY(l), w = m.w * e, h = m.h * e;
  const px = Math.floor(x) - ox, py = Math.floor(y) - oy;
  const x0 = Math.max(0, px), x1 = Math.min(ANCHO, px + w);
  const y0 = Math.max(0, py), y1 = Math.min(ALTO, py + h);
  const luz = l.luz;
  for (let sy = y0; sy < y1; sy++) {
    const v = sy - py, fila = ((sy + oy) & 3) * 4;
    for (let sx = x0; sx < x1; sx++) {
      const u = esp ? w - 1 - (sx - px) : sx - px;
      if (!dentro(m, u, v, e)) continue;
      let q = baja;
      const orilla = borde > 0 && !(dentro(m, u - borde, v, e) && dentro(m, u + borde, v, e)
        && dentro(m, u, v - borde, e) && dentro(m, u, v + borde, e));
      if (orilla && BAYER[fila + ((sx + ox) & 3)] < 8) q--;
      const i = sy * ANCHO + sx;
      luz[i] = luz[i] > q ? luz[i] - q : 0;
    }
  }
}
function dentro(m: Sprite, u: number, v: number, e: number): boolean {
  if (u < 0 || v < 0) return false;
  const c = (u / e) | 0, f = (v / e) | 0;
  return c < m.w && f < m.h && m.pix[f * m.w + c] !== 0;
}

/**
 * Contraluz: el personaje (el mismo sprite y posición con que se pegó) queda al nivel `base` (1) y con un
 * filo de 1 px al nivel `filo` (4) del lado de la luz: `lado` −1 = luz a la izquierda, 1 = a la derecha.
 */
export function contraluz(
  l: Lienzo, s: Sprite | string[], x: number, y: number, lado: -1 | 1, base = 1, filo = 4, espejo = false,
): void {
  const m = mascara(s), ox = camX(l), oy = camY(l);
  const px = Math.floor(x) - ox, py = Math.floor(y) - oy;
  for (let v = 0; v < m.h; v++) {
    const sy = py + v;
    if (sy < 0 || sy >= ALTO) continue;
    for (let c = 0; c < m.w; c++) {
      const sx = px + c;
      if (sx < 0 || sx >= ANCHO) continue;
      const u = espejo ? m.w - 1 - c : c;
      if (m.pix[v * m.w + u] === 0) continue;
      const vecino = espejo ? u - lado : u + lado;
      const alFilo = vecino < 0 || vecino >= m.w || m.pix[v * m.w + vecino] === 0;
      l.luz[sy * ANCHO + sx] = alFilo ? filo : base;
    }
  }
}

/**
 * Viñeta (pantalla): fuera del círculo de centro (cx, cy) y radio `r`, la luz baja un nivel cada
 * `borde / 4` píxeles, con tramado, hasta 0 a la distancia r + borde. Solo oscurece.
 */
export function vineta(l: Lienzo, cx: number, cy: number, r: number, borde = 48): void {
  const r2 = r > 0 ? r * r : 0, luz = l.luz;
  for (let sy = 0; sy < ALTO; sy++) {
    const dy = sy - cy, fila = (sy & 3) * 4;
    for (let sx = 0; sx < ANCHO; sx++) {
      const dx = sx - cx, d2 = dx * dx + dy * dy;
      if (d2 <= r2) continue;
      const f = 4 - ((Math.sqrt(d2) - r) / borde) * 4;
      let n = Math.floor(f);
      if ((f - n) * 16 > BAYER[fila + (sx & 3)]) n++;
      if (n < 0) n = 0;
      const i = sy * ANCHO + sx;
      if (n < luz[i]) luz[i] = n;
    }
  }
}

/**
 * Iris (pantalla): todo lo que queda fuera del círculo de centro (cx, cy) y radio `r` se tapa con la clave
 * `c` (negro `k` por defecto), emisiva para que sea el mismo negro en cualquier ambiente. Orilla tramada
 * de 2 px. Con r ≤ 0 tapa todo. Va al final del cuadro (es una transición).
 */
export function iris(l: Lienzo, cx: number, cy: number, r: number, c: Color = 'k'): void {
  const v = color(c) | EMISIVO, pix = l.pix;
  const r2 = r > 0 ? r * r : -1, e2 = r > 0 ? (r + 2) * (r + 2) : -1;
  for (let sy = 0; sy < ALTO; sy++) {
    const dy = sy - cy, fila = (sy & 3) * 4;
    for (let sx = 0; sx < ANCHO; sx++) {
      const dx = sx - cx, d2 = dx * dx + dy * dy;
      if (d2 <= r2) continue;
      if (d2 < e2 && BAYER[fila + (sx & 3)] < 8) continue;
      pix[sy * ANCHO + sx] = v;
    }
  }
}
