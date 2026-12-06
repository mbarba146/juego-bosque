// Pincel del hombre de negro (encargo V06). Sus poses no se escriben fila por fila: se trazan una sola vez,
// al cargar el módulo, con tubos, óvalos y polígonos sobre una malla de claves, y de ahí sale la matriz de
// texto que entiende `sprite()`. Nada de esto corre dentro de `dibujar`. Sin azar: todo sale de `azar(semilla, i)`.
import { azar } from '../nucleo/ruido';

/** Malla de trabajo: una clave por celda ('.' = vacío). */
export interface Malla { w: number; h: number; c: string[] }
/** Punto de un tubo: x, y y radio. */
export type P3 = readonly [number, number, number];
export type P2 = readonly [number, number];

/** Pose terminada: matriz, ancla de apoyo (el punto del suelo bajo el cuerpo) y anclas con nombre. */
export interface Pose {
  m: string[];
  ax: number;
  ay: number;
  anclas: Record<string, P2>;
}

export function malla(w: number, h: number): Malla {
  return { w, h, c: new Array<string>(w * h).fill('.') };
}
export function pon(g: Malla, x: number, y: number, c: string): void {
  x = Math.floor(x); y = Math.floor(y);
  if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.c[y * g.w + x] = c;
}
export function lee(g: Malla, x: number, y: number): string {
  return x >= 0 && y >= 0 && x < g.w && y < g.h ? g.c[y * g.w + x] : '.';
}
/** Óvalo relleno (centro y radios en píxeles, con decimales; se pinta el píxel cuyo centro cae dentro). */
export function ovalo(g: Malla, cx: number, cy: number, rx: number, ry: number, c: string): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) pon(g, x, y, c);
    }
  }
}
/** Tubo que sigue una línea quebrada y cambia de grosor de punto a punto (brazos, piernas, espalda). */
export function tubo(g: Malla, pts: readonly P3[], c: string): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0, r0] = pts[i], [x1, y1, r1] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let s = 0; s <= n; s++) {
      const p = s / n, r = r0 + (r1 - r0) * p;
      ovalo(g, x0 + (x1 - x0) * p, y0 + (y1 - y0) * p, r, r, c);
    }
  }
}
/** Polígono relleno (regla par-impar, muestreado en el centro del píxel). */
export function poli(g: Malla, pts: readonly P2[], c: string): void {
  for (let y = 0; y < g.h; y++) {
    const cy = y + 0.5, xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= cy && y1 > cy) || (y1 <= cy && y0 > cy)) xs.push(x0 + ((cy - y0) / (y1 - y0)) * (x1 - x0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let x = Math.ceil(xs[i] - 0.5); x + 0.5 <= xs[i + 1]; x++) pon(g, x, y, c);
    }
  }
}
/** Raya de 1 px. Con `sobre`, solo pinta donde ya hay esa clave (los pliegues `p` nunca salen del cuerpo). */
export function raya(g: Malla, x0: number, y0: number, x1: number, y1: number, c: string, sobre = ''): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let s = 0; s <= n; s++) {
    const x = Math.floor(x0 + ((x1 - x0) * s) / n), y = Math.floor(y0 + ((y1 - y0) * s) / n);
    if (!sobre || lee(g, x, y) === sobre) pon(g, x, y, c);
  }
}
/**
 * Pega la malla `b` (un brazo de delante) sobre `g`. Donde el brazo pisa cuerpo, su orilla de abajo y de
 * atrás queda en `costura` ('p'): es el pliegue que separa la manga del saco sin usar contorno.
 */
export function encima(g: Malla, b: Malla, costura = 'p'): void {
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const v = b.c[y * g.w + x];
      if (v === '.') continue;
      const orilla = (lee(b, x - 1, y) === '.' && lee(g, x - 1, y) === 'k')
        || (lee(b, x, y + 1) === '.' && lee(g, x, y + 1) === 'k');
      g.c[y * g.w + x] = v === 'k' && orilla && costura ? costura : v;
    }
  }
}
/** Gira (x, y) alrededor de (ox, oy); ángulo en radianes, positivo = se inclina hacia +x (a la derecha). */
export function gira(x: number, y: number, ox: number, oy: number, a: number): [number, number] {
  const s = Math.sin(a), c = Math.cos(a), dx = x - ox, dy = y - oy;
  return [ox + dx * c - dy * s, oy + dx * s + dy * c];
}
/** Codo o rodilla: dadas las dos puntas y los dos largos, el punto medio doblado hacia `lado` (±1). */
export function dobla(a: P2, b: P2, l1: number, l2: number, lado: number): [number, number] {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01) || 0.01;
  const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u));
  return [a[0] + (dx * u) / d - (dy * h * lado) / d, a[1] + (dy * u) / d + (dx * h * lado) / d];
}
/**
 * Traje raído por máscara de borde. nivel 0 = impecable (no toca nada); 1 = gastado (mordiscos de 1 px en
 * la orilla); 2 = harapos (mordiscos hondos y tiras que cuelgan). No toca las claves de `guarda`.
 * Solo muerde donde el cuerpo es grueso (6 px o más): brazos y dedos quedan enteros para poder actuar.
 */
export function raer(m: string[], nivel: number, semilla: number, guarda = 'ax'): string[] {
  if (nivel <= 0) return m;
  const h = m.length, w = m[0].length, g: Malla = { w, h, c: m.join('').split('') };
  const pasadas = nivel >= 2 ? 2 : 1, umbral = nivel >= 2 ? 0.34 : 0.2;
  for (let n = 0; n < pasadas; n++) {
    const quita: number[] = [];
    for (let y = 0; y < h - 1; y++) {
      for (let x = 0; x < w; x++) {
        const v = lee(g, x, y);
        if (v === '.' || guarda.includes(v)) continue;
        const orilla = (lee(g, x - 1, y) === '.' && lee(g, x + 5, y) !== '.') || (lee(g, x + 1, y) === '.' && lee(g, x - 5, y) !== '.')
          || (lee(g, x, y + 1) === '.' && lee(g, x, y - 5) !== '.') || (n === 0 && lee(g, x, y - 1) === '.' && lee(g, x, y + 6) !== '.');
        // mordiscos en racimos de 2 px de alto: se lee tela rota, no ruido
        if (orilla && azar(semilla + n * 31, (y >> 1) * w + x) < umbral) quita.push(y * w + x);
      }
    }
    for (const i of quita) g.c[i] = '.';
  }
  if (nivel >= 2) {
    for (let x = 0; x < w; x++) {
      for (let y = 4; y < h - 2; y++) {
        if (lee(g, x, y) !== 'k' || lee(g, x, y + 1) !== '.' || lee(g, x, y - 3) === '.' || azar(semilla + 7, x * 13 + y) > 0.22) continue;
        const largo = 1 + Math.floor(azar(semilla + 9, x) * 3);
        for (let d = 1; d <= largo && y + d < h - 1 && lee(g, x, y + d) === '.'; d++) pon(g, x, y + d, 'k');
        break;
      }
    }
  }
  return filas(g);
}
export function filas(g: Malla): string[] {
  const out: string[] = [];
  for (let y = 0; y < g.h; y++) out.push(g.c.slice(y * g.w, (y + 1) * g.w).join(''));
  return out;
}
/** Recorta la malla a lo dibujado (deja 1 px de aire) y mueve el ancla y las anclas con nombre. */
export function cierra(g: Malla, ax: number, ay: number, anclas: Record<string, P2> = {}): Pose {
  let x0 = g.w, x1 = -1, y0 = g.h, y1 = -1;
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (g.c[y * g.w + x] === '.') continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return { m: ['.'], ax: 0, ay: 0, anclas: {} };
  y1 = Math.max(y1, Math.floor(ay));
  const m: string[] = [];
  for (let y = y0; y <= y1; y++) m.push(g.c.slice(y * g.w + x0, y * g.w + x1 + 1).join(''));
  const fuera: Record<string, P2> = {};
  for (const k of Object.keys(anclas)) fuera[k] = [Math.round(anclas[k][0]) - x0, Math.round(anclas[k][1]) - y0];
  return { m, ax: Math.round(ax) - x0, ay: Math.round(ay) - y0, anclas: fuera };
}
