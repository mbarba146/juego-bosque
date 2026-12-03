// Pintor de poses del oso por código (osos-v3 §11). Mismas claves de paleta, contorno `k` y volumen que OSO (30×26).
// Sin Phaser: las poses salen como filas de texto y se prueban en Vitest.
import { grid, outline, px, rect, toRows, type Grid } from '../pixel';

export interface Forma { cx: number; cy: number; rx: number; ry: number }
export type Caja = [x: number, y: number, w: number, h: number];

/** Todo lo que cambia entre una pose y otra. Mira a la derecha; los pies quedan en la última fila. */
export interface Pieza {
  w: number; h: number;
  cuerpo: Forma;
  cabeza: Forma;
  /** Patas apoyadas (x, y, ancho, alto): llevan zarpa `p` en las dos últimas filas. */
  patas?: Caja[];
  /** Patas del lado lejano: un tono menos para dar volumen. */
  patasLejanas?: Caja[];
  /** Brazos como líneas gruesas: del hombro a la zarpa. */
  brazos?: Array<{ x0: number; y0: number; x1: number; y1: number; grosor: number; garras?: boolean }>;
  oreja?: [number, number];
  ojo?: [number, number];
  /** Ojos en cruz (aturdido y muerto). */
  ojoX?: boolean;
  hocico?: Caja;
  /** Boca abierta (x, y, ancho, alto) con colmillos. */
  boca?: Caja;
  /** Lomo de otro tono: fracción de la altura del cuerpo. */
  lomo?: number;
  cola?: [number, number];
}

export interface OpcionesPintura {
  /** Oreja con una mella de 2 px (el pardo oscuro). */
  mella?: boolean;
  /** Cicatriz de 3 px en el hocico (el cano). */
  cicatriz?: boolean;
}

function elipse(g: Grid, f: Forma, ch: string, filtro?: (x: number, y: number) => string | null): void {
  for (let y = 0; y < g.length; y++) {
    for (let x = 0; x < g[0].length; x++) {
      const d = ((x + 0.5 - f.cx) / f.rx) ** 2 + ((y + 0.5 - f.cy) / f.ry) ** 2;
      if (d > 1) continue;
      px(g, x, y, filtro?.(x, y) ?? ch);
    }
  }
}

/** Línea gruesa de un hombro a una zarpa. */
export function linea(g: Grid, x0: number, y0: number, x1: number, y1: number, grosor: number, ch: string): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
    rect(g, x - Math.floor(grosor / 2), y - Math.floor(grosor / 2), grosor, grosor, ch);
  }
}

function pata(g: Grid, [x, y, w, h]: Caja, cuerpo: string): void {
  rect(g, x, y, w, h, cuerpo);
  rect(g, x, y, 1, h, 'm');
  rect(g, x, y + h - 2, w, 2, 'p');
}

/** Pinta una pieza y le pone el contorno. */
export function pintar(p: Pieza, o: OpcionesPintura = {}): string[] {
  const g = grid(p.w, p.h);
  for (const c of p.patasLejanas ?? []) pata(g, c, 'm');
  for (const b of p.brazos ?? []) if (b.x1 < b.x0) linea(g, b.x0, b.y0, b.x1, b.y1, b.grosor, 'm');
  if (p.cola) rect(g, p.cola[0], p.cola[1], 2, 2, 'c');
  const lomoY = p.cuerpo.cy - p.cuerpo.ry * (1 - 2 * (p.lomo ?? 0.35));
  elipse(g, p.cuerpo, 'c', (_x, y) => (y < lomoY ? 'm' : null));
  for (const c of p.patas ?? []) pata(g, c, 'c');
  elipse(g, p.cabeza, 'c', (_x, y) => (y < p.cabeza.cy - p.cabeza.ry * 0.35 ? 'm' : null));
  for (const b of p.brazos ?? []) {
    if (b.x1 >= b.x0) linea(g, b.x0, b.y0, b.x1, b.y1, b.grosor, 'c');
    // La zarpa termina en `p`; las garras, en `w`.
    rect(g, b.x1 - Math.floor(b.grosor / 2), b.y1 - Math.floor(b.grosor / 2), b.grosor, Math.min(2, b.grosor), 'p');
    if (b.garras) { px(g, b.x1 + 1, b.y1 + 1, 'w'); px(g, b.x1 + 2, b.y1, 'w'); px(g, b.x1 + 1, b.y1 - 1, 'w'); }
  }
  if (p.hocico) rect(g, ...p.hocico, 'r');
  if (p.boca) {
    const [x, y, w, h] = p.boca;
    rect(g, x, y, w, h, 'd');
    px(g, x, y, 'w'); px(g, x + w - 1, y, 'w'); px(g, x, y + h - 1, 'w'); px(g, x + w - 1, y + h - 1, 'w');
  }
  if (p.oreja) {
    rect(g, p.oreja[0], p.oreja[1], 3, 3, 'c');
    if (o.mella) { px(g, p.oreja[0] + 2, p.oreja[1], '.'); px(g, p.oreja[0] + 1, p.oreja[1], '.'); }
  }
  if (p.ojo) {
    const [x, y] = p.ojo;
    if (p.ojoX) { px(g, x, y, 'k'); px(g, x + 1, y + 1, 'k'); px(g, x + 1, y, 'k'); px(g, x, y + 1, 'k'); } else px(g, x, y, 'k');
  }
  if (o.cicatriz && p.hocico) {
    const [x, y] = p.hocico;
    px(g, x, y, 'e'); px(g, x + 1, y + 1, 'e'); px(g, x + 2, y + 2, 'e');
  }
  outline(g, 'k');
  return toRows(g);
}
