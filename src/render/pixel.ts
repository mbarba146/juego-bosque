// Herramientas para armar sprites de pixel art por código (rejillas de caracteres de la paleta).
// Sin Phaser.

export type Grid = string[][];

export function grid(w: number, h: number): Grid {
  return Array.from({ length: h }, () => Array<string>(w).fill('.'));
}

export function px(g: Grid, x: number, y: number, ch: string): void {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = ch;
}

export function rect(g: Grid, x: number, y: number, w: number, h: number, ch: string): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(g, x + i, y + j, ch);
}

/** Elipse rellena (centro y radios en píxeles; el borde se decide por el centro de cada píxel). */
export function ellipse(g: Grid, cx: number, cy: number, rx: number, ry: number, ch: string): void {
  for (let y = 0; y < g.length; y++) {
    for (let x = 0; x < g[0].length; x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      if (d <= 1) g[y][x] = ch;
    }
  }
}

/** Contorno exterior de 1 px en `ch` (tinta) alrededor de lo dibujado, solo sobre píxeles vacíos. */
export function outline(g: Grid, ch = 'k'): void {
  const h = g.length, w = g[0].length;
  const add: [number, number][] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (g[y][x] !== '.') continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && g[ny][nx] !== '.' && g[ny][nx] !== ch) { add.push([x, y]); break; }
      }
    }
  }
  for (const [x, y] of add) g[y][x] = ch;
}

export function toRows(g: Grid): string[] {
  return g.map(r => r.join(''));
}

export function fromRows(rows: string[]): Grid {
  return rows.map(r => [...r]);
}

/** Cambia caracteres según un mapa (recolorear una matriz con otra paleta de claves). */
export function remap(rows: string[], map: Record<string, string>): string[] {
  return rows.map(r => [...r].map(ch => map[ch] ?? ch).join(''));
}

/** Pone el valor de `ch` en las filas y columnas indicadas de las filas de texto. */
export function paintRows(rows: string[], y0: number, y1: number, x0: number, x1: number, from: string, to: string): string[] {
  return rows.map((r, y) => (y < y0 || y > y1 ? r : [...r].map((c, x) => (x >= x0 && x <= x1 && c === from ? to : c)).join('')));
}
