// Geometría pura del combate. Sin estado, sin azar.
import type { Vec } from './tipos';

export function distancia(a: Vec, b: Vec): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Vector unitario; el vector nulo devuelve (0, 0). */
export function normalizar(v: Vec): Vec {
  const l = Math.hypot(v.x, v.y);
  return l < 1e-9 ? { x: 0, y: 0 } : { x: v.x / l, y: v.y / l };
}

/** Rota un vector `grados` (positivo = giro de x hacia y, con y hacia abajo). */
export function rotar(v: Vec, grados: number): Vec {
  const r = (grados * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

export function puntoEnCirculo(centro: Vec, radio: number, p: Vec): boolean {
  return distancia(centro, p) <= radio;
}

/** Cono (sector circular): `dir` unitario, `anguloTotalGrados` es la apertura completa. Incluye el borde. */
export function puntoEnCono(origen: Vec, dir: Vec, radio: number, anguloTotalGrados: number, p: Vec): boolean {
  const dx = p.x - origen.x;
  const dy = p.y - origen.y;
  const d = Math.hypot(dx, dy);
  if (d > radio) return false;
  if (d < 1e-9) return true;
  const u = normalizar(dir);
  const cos = (dx * u.x + dy * u.y) / d;
  const lim = Math.cos(((anguloTotalGrados / 2) * Math.PI) / 180);
  return cos >= lim - 1e-9;
}

/** Franja (rectángulo orientado) del segmento a-b con el ancho total dado. */
export function puntoEnFranja(a: Vec, b: Vec, ancho: number, p: Vec): boolean {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const l2 = abx * abx + aby * aby;
  if (l2 < 1e-12) return distancia(a, p) <= ancho / 2;
  const t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / l2;
  if (t < 0 || t > 1) return false;
  const px = a.x + abx * t;
  const py = a.y + aby * t;
  return Math.hypot(p.x - px, p.y - py) <= ancho / 2 + 1e-9;
}

/** Franja tocada por un círculo de `radio` centrado en p (el hitbox): distancia al rectángulo orientado <= radio. Sin radio, igual que puntoEnFranja. */
export function circuloTocaFranja(a: Vec, b: Vec, ancho: number, radio: number, p: Vec): boolean {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const l = Math.hypot(abx, aby);
  if (l < 1e-9) return distancia(a, p) <= ancho / 2 + radio;
  const ux = abx / l;
  const uy = aby / l;
  const dx = p.x - (a.x + b.x) / 2;
  const dy = p.y - (a.y + b.y) / 2;
  const sobra = Math.hypot(Math.max(Math.abs(dx * ux + dy * uy) - l / 2, 0), Math.max(Math.abs(-dx * uy + dy * ux) - ancho / 2, 0));
  return sobra <= radio + 1e-9;
}

/** Rectángulo (centro, ancho, alto) tocado por un círculo de `radio` en p: esquinas redondeadas. */
export function circuloTocaRect(centro: Vec, ancho: number, alto: number, radio: number, p: Vec): boolean {
  const sx = Math.max(Math.abs(p.x - centro.x) - ancho / 2, 0);
  const sy = Math.max(Math.abs(p.y - centro.y) - alto / 2, 0);
  return Math.hypot(sx, sy) <= radio + 1e-9;
}

/** Cono tocado por un círculo de `radio` en p: dentro del cono, o a `radio` o menos de su arco o de sus dos lados. */
export function circuloTocaCono(origen: Vec, dir: Vec, r: number, anguloTotalGrados: number, radio: number, p: Vec): boolean {
  if (puntoEnCono(origen, dir, r, anguloTotalGrados, p)) return true;
  const dx = p.x - origen.x;
  const dy = p.y - origen.y;
  const d = Math.hypot(dx, dy);
  const u = normalizar(dir);
  const lim = Math.cos(((anguloTotalGrados / 2) * Math.PI) / 180);
  if (d > 1e-9 && (dx * u.x + dy * u.y) / d >= lim - 1e-9) return d - r <= radio + 1e-9; // dentro del ángulo: solo falta el arco
  const m = anguloTotalGrados / 2;
  return [m, -m].some((g) => {
    const e = rotar(u, g);
    return distanciaPuntoSegmento(p, origen, { x: origen.x + e.x * r, y: origen.y + e.y * r }) <= radio + 1e-9;
  });
}

/** Rectángulo alineado a los ejes, dado por su centro. */
export function puntoEnRect(centro: Vec, ancho: number, alto: number, p: Vec): boolean {
  return Math.abs(p.x - centro.x) <= ancho / 2 && Math.abs(p.y - centro.y) <= alto / 2;
}

/** Distancia desde `origen` hasta el impacto del rayo con el círculo, o null. Un rayo que roza (tangente) cuenta. */
export function rayoContraCirculo(origen: Vec, dir: Vec, centro: Vec, radio: number): number | null {
  const u = normalizar(dir);
  const fx = origen.x - centro.x;
  const fy = origen.y - centro.y;
  const b = fx * u.x + fy * u.y;
  const c = fx * fx + fy * fy - radio * radio;
  const disc = b * b - c;
  if (disc < -1e-9) return null;
  const raiz = Math.sqrt(Math.max(0, disc));
  const t1 = -b - raiz;
  const t2 = -b + raiz;
  if (t1 >= 0) return t1;
  if (t2 >= 0) return 0; // el origen está dentro
  return null;
}

/** Distancia desde `origen` hasta el impacto del rayo con el rectángulo (centro, ancho, alto), o null. */
export function rayoContraRect(origen: Vec, dir: Vec, centro: Vec, ancho: number, alto: number): number | null {
  const u = normalizar(dir);
  const min = { x: centro.x - ancho / 2, y: centro.y - alto / 2 };
  const max = { x: centro.x + ancho / 2, y: centro.y + alto / 2 };
  let tmin = -Infinity;
  let tmax = Infinity;
  for (const e of ['x', 'y'] as const) {
    if (Math.abs(u[e]) < 1e-12) {
      if (origen[e] < min[e] || origen[e] > max[e]) return null;
    } else {
      let t1 = (min[e] - origen[e]) / u[e];
      let t2 = (max[e] - origen[e]) / u[e];
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax + 1e-9) return null;
    }
  }
  if (tmax < 0) return null;
  return tmin >= 0 ? tmin : 0;
}

/** Empuja `p` fuera del círculo si está dentro (con `margen` extra). Si no está dentro, lo devuelve igual. */
export function sacarDeCirculo(p: Vec, centro: Vec, radio: number, margen = 0): Vec {
  const r = radio + margen;
  const d = distancia(centro, p);
  if (d >= r) return { x: p.x, y: p.y };
  if (d < 1e-9) return { x: centro.x, y: centro.y + r };
  return { x: centro.x + ((p.x - centro.x) / d) * r, y: centro.y + ((p.y - centro.y) / d) * r };
}

/** Empuja un círculo de radio `radioP` en `p` fuera del rectángulo (centro, ancho, alto). */
export function sacarDeRect(p: Vec, centro: Vec, ancho: number, alto: number, radioP = 0): Vec {
  const hx = ancho / 2 + radioP;
  const hy = alto / 2 + radioP;
  const dx = p.x - centro.x;
  const dy = p.y - centro.y;
  if (Math.abs(dx) >= hx || Math.abs(dy) >= hy) return { x: p.x, y: p.y };
  const ox = hx - Math.abs(dx);
  const oy = hy - Math.abs(dy);
  if (ox < oy) return { x: centro.x + (dx >= 0 ? hx : -hx), y: p.y };
  return { x: p.x, y: centro.y + (dy >= 0 ? hy : -hy) };
}

/** Mantiene `p` dentro del círculo de la arena (centro 0,0) con el radio dado. */
export function limitarALaArena(p: Vec, radioArena: number): Vec {
  const d = Math.hypot(p.x, p.y);
  if (d <= radioArena) return { x: p.x, y: p.y };
  return { x: (p.x / d) * radioArena, y: (p.y / d) * radioArena };
}

/** Distancia del punto `p` al segmento a-b. */
export function distanciaPuntoSegmento(p: Vec, a: Vec, b: Vec): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const l2 = abx * abx + aby * aby;
  const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / l2));
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
}

/** ¿El segmento a-b atraviesa el INTERIOR del rectángulo (centro, medio ancho hx, medio alto hy)? Rozar el borde no cuenta. */
export function segmentoCruzaRect(a: Vec, b: Vec, centro: Vec, hx: number, hy: number): boolean {
  const e = 1e-6;
  let t0 = 0;
  let t1 = 1;
  const ejes: [number, number, number][] = [
    [a.x - centro.x, b.x - a.x, hx - e],
    [a.y - centro.y, b.y - a.y, hy - e],
  ];
  for (const [o, d, h] of ejes) {
    if (Math.abs(d) < 1e-12) {
      if (Math.abs(o) >= h) return false;
      continue;
    }
    let ta = (-h - o) / d;
    let tb = (h - o) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 >= t1) return false;
  }
  return true;
}
