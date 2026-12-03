// Texturas "por código" de la arena (arte-v2 §3.2, §3.5 y §2.12): funciones puras que devuelven rejillas
// de caracteres de la paleta (o de índices). Sin Phaser ni DOM: el módulo de escena las vuelca a un canvas.
import { COPO } from './matrices_efectos';

export type FormaAviso = 'circulo' | 'semicirculo' | 'cono' | 'franja';
/** Hacia dónde apunta el semicírculo, el cono o la franja (n arriba, s abajo, e derecha, o izquierda). */
export type DirAviso = 'n' | 's' | 'e' | 'o';

/** Tamaño de cada escalón de llenado en píxeles de radio (arte-v2 §3.5: escalones de 4 px, no continuo). */
export const ESCALON_PX = 4;

interface Punto { u: number; v: number }

/** Coordenadas normalizadas (−1..1) del centro del píxel dentro de la elipse inscrita en w×h. */
function norm(x: number, y: number, w: number, h: number): Punto {
  return { u: (x + 0.5 - w / 2) / (w / 2), v: (y + 0.5 - h / 2) / (h / 2) };
}

/** Pasa a (a lo largo del eje de la dirección, lateral): a va de 0 en el lado opuesto a 1 en el lado al que apunta. */
function aEje({ u, v }: Punto, dir: DirAviso): { a: number; l: number } {
  switch (dir) {
    case 'e': return { a: (u + 1) / 2, l: v };
    case 'o': return { a: (1 - u) / 2, l: v };
    case 's': return { a: (v + 1) / 2, l: u };
    default: return { a: (1 - v) / 2, l: u };
  }
}

/** Si el píxel pertenece a la forma y a qué distancia normalizada (0 centro/origen, 1 borde) está. */
function mide(forma: FormaAviso, p: Punto, dir: DirAviso): number | null {
  const r = Math.hypot(p.u, p.v);
  if (forma === 'circulo') return r <= 1 ? r : null;
  const { a, l } = aEje(p, dir);
  if (forma === 'semicirculo') {
    // Mitad del círculo hacia la dirección: el origen es el centro del diámetro.
    return r <= 1 && a >= 0.5 ? r : null;
  }
  if (forma === 'franja') return Math.abs(l) <= 1 ? a : null;
  // cono: el vértice en el lado opuesto, se abre hasta el ancho completo
  return Math.abs(l) <= a ? a : null;
}

/**
 * Aviso rayado de un ataque. `llenado` va de 0 a 1: lo ya alcanzado se pinta en `o` (el golpe, llenado 1, todo en `e`)
 * y lo que falta en `q`. Rayado diagonal de periodo 4 y contorno en `d` de 1 o 2 px (no `x`: sobre nieve no se ve).
 * La elipse ya viene achatada por el tamaño w×h que pide el llamador (vista 3/4, eje vertical a 1/1,6).
 */
export function avisoRayado(
  forma: FormaAviso, w: number, h: number, llenado: number, dir: DirAviso = 's', contorno: 1 | 2 = 1,
): string[] {
  const nivel = Math.max(0, Math.min(1, llenado));
  const radioPx = Math.max(w, h) / 2;
  // Escalones de 4 px: el llenado solo cambia cuando el radio cruza un múltiplo de ESCALON_PX.
  const alcanzado = nivel >= 1 ? 1 : (Math.floor((nivel * radioPx) / ESCALON_PX) * ESCALON_PX) / radioPx;
  const dentro = (x: number, y: number): number | null =>
    x < 0 || y < 0 || x >= w || y >= h ? null : mide(forma, norm(x, y, w, h), dir);
  const filas: string[] = [];
  for (let y = 0; y < h; y++) {
    let fila = '';
    for (let x = 0; x < w; x++) {
      const d = dentro(x, y);
      if (d === null) { fila += '.'; continue; }
      let borde = false;
      for (let k = 1; k <= contorno && !borde; k++) {
        borde = dentro(x + k, y) === null || dentro(x - k, y) === null || dentro(x, y + k) === null || dentro(x, y - k) === null;
    }
      if (borde) { fila += 'd'; continue; }
      if ((x + y) % 4 !== 0) { fila += '.'; continue; }
      fila += nivel >= 1 ? 'e' : d <= alcanzado && nivel > 0 ? 'o' : 'q';
    }
    filas.push(fila);
  }
  return filas;
}

/**
 * Zona de la cobija (arte-v2 §3.5): tramado de musgo `l` y luz `t` con el borde punteado en `o`.
 * Dos frames de respiración (el tramado se invierte). Elipse de 48×30 por omisión.
 */
export function zonaCobija(frame: 0 | 1, w = 48, h = 30): string[] {
  const filas: string[] = [];
  const dentro = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const { u, v } = norm(x, y, w, h);
    return u * u + v * v <= 1;
  };
  for (let y = 0; y < h; y++) {
    let fila = '';
    for (let x = 0; x < w; x++) {
      if (!dentro(x, y)) { fila += '.'; continue; }
      const borde = !dentro(x + 1, y) || !dentro(x - 1, y) || !dentro(x, y + 1) || !dentro(x, y - 1);
      if (borde) fila += (x + y + frame) % 2 === 0 ? 'o' : '.';
      else fila += (x + y + frame) % 2 === 0 ? 'l' : 't';
    }
    filas.push(fila);
  }
  return filas;
}

/** Alfas de los 4 escalones del anillo de niebla, de dentro hacia fuera (arte-v2 §2.12). */
export const ALFAS_NIEBLA = [0.2, 0.4, 0.6, 0.8] as const;

/** Alfa de la niebla `f` fuera del cerco de ventisca (se baja para que se vean los árboles blancos). */
export const ALFA_NIEBLA_FUERA = 0.4;

/**
 * Alfa de la niebla `f` a la distancia `d` del centro. La banda de ventisca va por DENTRO del borde duro `radio`:
 * de `radio - ancho` a `radio`, 4 escalones iguales (ALFAS_NIEBLA); de `radio` a `radio + ancho`, plano en el último
 * alfa (el cerco de afuera); más allá, ALFA_NIEBLA_FUERA. Todo en píxeles lógicos, sin degradado.
 */
export function alfaNiebla(d: number, radio: number, ancho: number): number {
  const ini = radio - ancho;
  if (d < ini) return 0;
  if (d >= radio + ancho) return ALFA_NIEBLA_FUERA;
  const paso = ancho / ALFAS_NIEBLA.length;
  return ALFAS_NIEBLA[Math.min(ALFAS_NIEBLA.length - 1, Math.floor((d - ini) / paso))];
}

/**
 * Anillo de niebla del borde de la arena: rejilla cuadrada de lado 2·(radio+ancho) con los dígitos '1'..'4'
 * (escalón, ver ALFAS_NIEBLA) entre `radio` y `radio+ancho`, en escalones iguales y sin degradado; '.' en el resto.
 */
export function anilloNiebla(radio = 120, ancho = 16): string[] {
  const R = radio + ancho;
  const lado = 2 * R;
  const paso = ancho / ALFAS_NIEBLA.length;
  const filas: string[] = [];
  for (let y = 0; y < lado; y++) {
    let fila = '';
    for (let x = 0; x < lado; x++) {
      const d = Math.hypot(x + 0.5 - R, y + 0.5 - R);
      if (d < radio || d >= R) fila += '.';
      else fila += String(Math.min(ALFAS_NIEBLA.length, 1 + Math.floor((d - radio) / paso)));
    }
    filas.push(fila);
  }
  return filas;
}

export interface TrazoPerdigon { x: number; y: number; filas: string[] }

/**
 * Rayo del perdigón: Bresenham píxel a píxel. Frame 0 en `x` continuo; frame 1 en `t`, un píxel sí y otro no.
 * Devuelve la rejilla y su esquina superior izquierda en coordenadas de mundo.
 */
export function trazoPerdigon(x0: number, y0: number, x1: number, y1: number, frame: 0 | 1): TrazoPerdigon {
  const ax = Math.round(x0), ay = Math.round(y0), bx = Math.round(x1), by = Math.round(y1);
  const minX = Math.min(ax, bx), minY = Math.min(ay, by);
  const w = Math.abs(bx - ax) + 1, h = Math.abs(by - ay) + 1;
  const g = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let err = dx + dy, x = ax, y = ay, n = 0;
  for (;;) {
    if (frame === 0) g[y - minY][x - minX] = 'x';
    else if (n % 2 === 0) g[y - minY][x - minX] = 't';
    n++;
    if (x === bx && y === by) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return { x: minX, y: minY, filas: g.map(r => r.join('')) };
}

/** Copo de nieve de 3×3 (partícula `vfx_copo`). */
export function copo(): string[] {
  return [...COPO];
}
