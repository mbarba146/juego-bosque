// Utilería de los efectos (encargo V10): escribir píxeles sueltos deprisa, bocanadas tramadas y tiempos.
// Todo es función de sus argumentos; nada asigna memoria.
import { camX, camY } from '../nucleo/bufer';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, type Lienzo } from '../nucleo/tipos';

const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_;

/** Un píxel en coordenadas de PANTALLA (enteras), con recorte. `v` es un índice ya resuelto. */
export function px(l: Lienzo, sx: number, sy: number, v: number): void {
  if (sx >= 0 && sx < ANCHO && sy >= 0 && sy < ALTO) l.pix[sy * ANCHO + sx] = v;
}

/** Un píxel del MUNDO (respeta cámara y parallax). Con `luz` > 0 sube además la luz de ese píxel. */
export function pm(l: Lienzo, x: number, y: number, v: number, luz = 0): void {
  const sx = Math.floor(x) - camX(l), sy = Math.floor(y) - camY(l);
  if (sx < 0 || sx >= ANCHO || sy < 0 || sy >= ALTO) return;
  const i = sy * ANCHO + sx;
  l.pix[i] = v;
  if (luz > l.luz[i]) l.luz[i] = luz;
}

/** Cruz de 5 px (centro y cuatro brazos) en el mundo. */
export function cruz(l: Lienzo, x: number, y: number, centro: number, brazos: number): void {
  pm(l, x - 1, y, brazos); pm(l, x + 1, y, brazos); pm(l, x, y - 1, brazos); pm(l, x, y + 1, brazos);
  pm(l, x, y, centro);
}

/**
 * Bocanada: disco (o elipse, con `ry`) con el corazón liso y la orilla tramada (Bayer anclado al mundo).
 * `densidad` 0..16: 16 = disco casi entero, 8 = medio deshecho, 2 = unas motas. Con `luz` > 0 sube la luz
 * de lo pintado (para que un vaho se vea en un cuarto oscuro sin ser emisivo).
 */
export function bocanada(
  l: Lienzo, cx: number, cy: number, r: number, v: number, densidad: number, luz = 0, ry = r,
): void {
  if (r <= 0 || ry <= 0 || densidad <= 0) return;
  const ox = camX(l), oy = camY(l);
  const mx = Math.floor(cx) - ox, my = Math.floor(cy) - oy;
  const a = Math.ceil(r), b = Math.ceil(ry), ir2 = 1 / ((r + 0.5) * (r + 0.5)), iy2 = 1 / ((ry + 0.5) * (ry + 0.5));
  const y0 = Math.max(0, my - b), y1 = Math.min(ALTO - 1, my + b);
  const x0 = Math.max(0, mx - a), x1 = Math.min(ANCHO - 1, mx + a);
  for (let sy = y0; sy <= y1; sy++) {
    const dy = sy - my, fila = ((sy + oy) & 3) * 4;
    for (let sx = x0; sx <= x1; sx++) {
      const dx = sx - mx, d = dx * dx * ir2 + dy * dy * iy2;
      if (d >= 1) continue;
      // Del centro a la orilla la densidad cae: el centro aguanta y el borde se deshace primero.
      if (BAYER[fila + ((sx + ox) & 3)] >= densidad * (1.35 - d * 1.1)) continue;
      const i = sy * ANCHO + sx;
      l.pix[i] = v;
      if (luz > l.luz[i]) l.luz[i] = luz;
    }
  }
}

/** Resto siempre positivo. */
export function mod(a: number, n: number): number {
  const r = a % n;
  return r < 0 ? r + n : r;
}

/**
 * Tiempo de partícula que se FRENA: avanza normal y pierde velocidad hasta quedar quieto a los `dura` ms.
 * `frenar(t, 2000)` crece hasta 1000 y ahí se queda (velocidad 0 exacta desde t = dura). P0.1.
 */
export function frenar(t: number, dura = 2000): number {
  if (t <= 0) return t;
  if (t >= dura) return dura / 2;
  return t - (t * t) / (2 * dura);
}

/**
 * El mismo tiempo que ARRANCA otra vez desde donde `frenar` lo dejó: parte quieto y en `dura` ms llega a
 * la velocidad `ritmo` (0,5 = cae a la mitad de la velocidad normal: nieve suave). P6.11.
 */
export function reanudar(t: number, dura = 2000, ritmo = 0.5, frenado = 2000): number {
  const base = frenado / 2;
  if (t <= 0) return base;
  if (t >= dura) return base + ritmo * (t - dura / 2);
  return base + (ritmo * t * t) / (2 * dura);
}
