// Cámara: movimientos en píxeles enteros y con suavizado. Todo es función de t (sin estado entre cuadros).
// Uso dentro de `dibujar`:  encuadrar(l, pan(t, 0, 5000, 0, 160) + sacudida(t, 2));
import { azar, suave } from '../nucleo/ruido';
import { ANCHO, type Lienzo } from '../nucleo/tipos';

/**
 * Ajustes de reproducción que no dependen del tiempo. `reducido` = el espectador pidió menos movimiento
 * (`prefers-reduced-motion`): las sacudidas valen 0 y los destellos no se pintan. Lo pone el reproductor.
 */
export const AJUSTES = { reducido: false };

/** Coloca la cámara en un píxel entero del mundo. */
export function encuadrar(l: Lienzo, x: number, y = 0): void {
  l.cam.x = Math.round(x);
  l.cam.y = Math.round(y);
}

/**
 * Travelling o grúa: va de `de` a `a` entre los instantes t0 y t1 (ms del plano), con arranque y frenado
 * suaves. Antes de t0 vale `de` y después de t1 vale `a`. Con `lineal`, a velocidad constante (para un
 * travelling que continúa en el plano siguiente).
 */
export function pan(t: number, t0: number, t1: number, de: number, a: number, lineal = false): number {
  let p = t1 > t0 ? (t - t0) / (t1 - t0) : t >= t1 ? 1 : 0;
  p = p <= 0 ? 0 : p >= 1 ? 1 : p;
  return Math.round(de + (a - de) * (lineal ? p : suave(p)));
}

/**
 * Temblor continuo: un entero entre −fuerza y +fuerza que cambia cada `ms`. Usa semillas distintas para
 * x y para y. Con movimiento reducido vale 0.
 */
export function sacudida(t: number, fuerza: number, semilla = 1, ms = 50): number {
  if (AJUSTES.reducido || fuerza <= 0) return 0;
  return Math.round((azar(semilla, Math.floor(t / ms)) * 2 - 1) * fuerza);
}

/** Sacudida de un golpe: empieza en t0 con toda la `fuerza` y se apaga en `dura` ms. Fuera de ahí, 0. */
export function golpe(t: number, t0: number, dura: number, fuerza: number, semilla = 1): number {
  if (t < t0 || t >= t0 + dura) return 0;
  return sacudida(t - t0, fuerza * (1 - (t - t0) / dura), semilla, 40);
}

/**
 * Cámara que sigue a algo con retraso: devuelve el `cam.x` que deja centrado el punto `pos(t)`, suavizado
 * con la media de su posición en los últimos `ms`, y recortado entre `min` y `max`. `pos` debe ser una
 * función pura de t definida FUERA de `dibujar` (p. ej. `const xHombre = (t: number) => 40 + t * 0.03`).
 */
export function seguir(pos: (t: number) => number, t: number, ms = 400, min = -Infinity, max = Infinity): number {
  let suma = 0;
  for (let k = 0; k < 8; k++) suma += pos(t - (ms * k) / 7);
  const x = Math.round(suma / 8 - (ANCHO - 1) / 2);
  return x < min ? min : x > max ? max : x;
}
