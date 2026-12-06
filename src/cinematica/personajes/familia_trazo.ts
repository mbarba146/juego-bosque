// Constructor de las figuras de la familia (encargo V05): Lucía niña, Lucía adulta y la esposa.
// Mismo oficio que el leñador de V04: cada parte se traza por articulaciones en su propia tabla, se le pone
// contorno `k` y se apila. Todo corre UNA vez, al cargar el módulo; de aquí salen matrices de texto normales.
// Coordenadas de un gesto: x hacia delante (a donde mira), y hacia abajo.
import type { Cabeza, Pieza, Punto } from '../nucleo/figura';
import { caja, contorno, hueso, mancha, pon, sobre, sombrea, tabla, type Tabla } from './lenador_trazo';

/** Codo y muñeca desde el hombro. */
export type Arm = readonly [cx: number, cy: number, mx: number, my: number];
/** Rodilla y tobillo desde la cadera. */
export type Pata = readonly [rx: number, ry: number, tx: number, ty: number];
/** Puntos de la figura dentro de la tabla de trabajo, para las capas propias de cada gesto. */
export interface Ctx { cx: number; cy: number; sx: number; sy: number; mx: number; my: number; lx: number; ly: number; suelo: number }
export type Capa = (g: Tabla, c: Ctx) => void;
export interface Falda { largo: number; vuelo: number; sesgo?: number }
export interface Testa extends Cabeza { trenzas?: readonly Punto[] }

export interface Estilo {
  /** Altura de la cadera, largo del torso (cadera a hombros) y medios anchos de hombros y cintura. */
  cad: number; torso: number; mh: number; mc: number;
  tela: string; sombra: string;
  falda: Falda; faldaTela: string; faldaSombra: string;
  manga: string; mangaS: string; piel: string; gb: number; gm: number;
  media: string; gp: number; bota: string; botaLuz: string;
  cabeza: Testa; pelo: string; peloLuz: string;
  /** Lo que va encima del torso: chal, botones, cinturón. */
  ropa?: Capa;
  /** Color de la manga del hombro al codo, si lo tapa otra prenda (el chal). */
  hombrera?: string;
  /** Medio ancho de la vuelta de la bufanda amarilla (solo Lucía); 0 = no lleva. */
  bufanda: number;
}
export interface Gesto {
  c?: Arm; l?: Arm; pc?: Pata; pl?: Pata;
  /** Inclinación del torso hacia delante, y lo que sube (−) o baja (+) de la cadera para arriba. */
  inc?: number; dy?: number;
  /** Altura de la cadera, si no está de pie (agachada, sentada). */
  cad?: number; falda?: Falda;
  cab?: Punto; cabeza?: Testa;
  /** Hacia dónde cae cada trenza desde su raíz: [dx, dy] de la punta. */
  trenzas?: readonly Punto[];
  /** Capas propias: detrás de todo, en la mano de cerca (bajo el brazo o encima) y delante de todo. */
  detras?: Capa; obj?: Capa; encima?: boolean; delante?: Capa;
  sinCerca?: boolean; sinLejos?: boolean; sinOjos?: boolean; sinPunta?: boolean;
  /** La vuelta de la bufanda se repinta encima del brazo de cerca (cuando el brazo sube al cuello de otro). */
  bufandaEncima?: boolean;
  /** Punta de la bufanda ya dibujada en la figura, por debajo del brazo de cerca y de lo que lleve en la mano. */
  punta?: Pieza;
}
/** Una figura entera ya armada. Ancla = el suelo entre los pies; los puntos van respecto a esa ancla. */
export interface Cuadro extends Pieza {
  ojo: Punto; nudo: Punto; mano: Punto; manoL: Punto; coronilla: Punto;
  /** Admite parche de ojos / lleva la punta de la bufanda. */
  ojos: boolean; punta: boolean;
}

const W = 110, H = 100, OX = 54, OY = 86;

export function palmaDe(a: Arm, mas = 2): Punto {
  const dx = a[2] - a[0], dy = a[3] - a[1], n = Math.hypot(dx, dy) || 1;
  return [Math.round(a[2] + (dx / n) * mas), Math.round(a[3] + (dy / n) * mas)];
}

/** Trenza: cadena de 3 px con vetas claras y un mechón al final. */
export function trenza(g: Tabla, x: number, y: number, dx: number, dy: number, pelo: string, luz: string): void {
  const n = Math.max(Math.abs(dx), Math.abs(dy), 1), t = tabla(g[0].length, g.length);
  for (let i = 0; i <= n; i++) {
    const px = x + (dx * i) / n, py = y + (dy * i) / n;
    mancha(t, px, py, i >= n - 1 ? 2 : 3, pelo);
    if (i % 3 === 1 && i < n - 1) pon(t, px, py, luz);
  }
  mancha(t, x + (dx * (n - 2)) / n, y + (dy * (n - 2)) / n, 2, 'r');
  contorno(t);
  sobre(g, t);
}

function brazo(g: Tabla, hx: number, hy: number, a: Arm, e: Estilo, lejos: boolean): Punto {
  const t = tabla(W, H), [px, py] = palmaDe(a, e.gm > 3 ? 2 : 1), tela = lejos ? e.mangaS : e.manga;
  hueso(t, hx + a[0], hy + a[1], hx + a[2], hy + a[3], e.gb, tela);
  mancha(t, hx, hy, e.gb + 1, e.hombrera ?? tela);
  hueso(t, hx, hy, hx + a[0], hy + a[1], e.gb, e.hombrera ?? tela);
  mancha(t, hx + px, hy + py, e.gm, lejos ? 'r' : e.piel);
  if (!lejos) sombrea(t, e.manga, e.mangaS);
  contorno(t);
  sobre(g, t);
  return [hx + px, hy + py];
}

function pierna(g: Tabla, cx: number, cy: number, p: Pata, e: Estilo, lejos: boolean): void {
  const t = tabla(W, H), [rx, ry, tx, ty] = p, largo = e.gp > 3 ? 8 : 6;
  hueso(t, cx, cy + 1, cx + rx, cy + ry, e.gp, e.media);
  hueso(t, cx + rx, cy + ry, cx + tx, cy + ty - 1, e.gp, e.media);
  caja(t, cx + tx - 2, cy + ty - 2, e.gp + 1, 4, e.bota);
  caja(t, cx + tx - 2, cy + ty, largo, 2, e.bota);
  if (!lejos) caja(t, cx + tx - 2, cy + ty, 3, 1, e.botaLuz);
  contorno(t);
  sobre(g, t);
}

/** Torso y falda en una sola pieza: hombros redondeados, cintura, y la falda o el abrigo abriéndose. */
function cuerpo(g: Tabla, c: Ctx, e: Estilo, f: Falda): void {
  const t = tabla(W, H), n = e.torso;
  for (let j = 0; j <= n; j++) {
    const m = Math.round(e.mh + ((e.mc - e.mh) * j) / n) - (j === 0 ? 2 : j === 1 ? 1 : 0);
    const x = Math.round(c.sx + ((c.cx - c.sx) * j) / n);
    caja(t, x - m, c.sy + j, m * 2, 1, e.tela);
    caja(t, x + m - 2, c.sy + j, 2, 1, e.sombra);
  }
  for (let j = 1; j <= f.largo; j++) {
    const m = Math.round(e.mc + ((f.vuelo - e.mc) * j) / f.largo), x = c.cx + Math.round(((f.sesgo ?? 0) * j) / f.largo);
    caja(t, x - m, c.cy + j, m * 2, 1, e.faldaTela);
    caja(t, x + m - 2, c.cy + j, 2, 1, e.faldaSombra);
    if (j > 3) { pon(t, x - m + 3 + (j > f.largo / 2 ? 0 : 1), c.cy + j, e.faldaSombra); if (m > 6) pon(t, x + 1, c.cy + j, e.faldaSombra); }
  }
  sombrea(t, e.faldaTela, e.faldaSombra);
  e.ropa?.(t, c);
  contorno(t);
  sobre(g, t);
}

/** La vuelta de la bufanda al cuello: 4 px de alto, `y` con sombra `o` abajo y del lado de atrás. */
export function vuelta(g: Tabla, x: number, y: number, medio: number): void {
  const t = tabla(g[0].length, g.length);
  caja(t, x - medio, y, medio * 2 + 1, 4, 'y');
  caja(t, x - medio, y + 3, medio * 2 + 1, 1, 'o');
  caja(t, x - medio, y + 1, 1, 3, 'o');
  pon(t, x - medio, y, '.'); pon(t, x + medio, y, '.');
  pon(t, x + medio - 2, y + 1, 'o'); pon(t, x + medio - 2, y + 2, 'o');   // el nudo
  contorno(t);
  sobre(g, t);
}

export function pega(g: Tabla, p: Pieza, x: number, y: number): void {
  p.m.forEach((fila, j) => { for (let i = 0; i < fila.length; i++) if (fila[i] !== '.') pon(g, x - p.ax + i, y - p.ay + j, fila[i]); });
}

/** Comprueba al cargar que una cabeza escrita a mano tiene todas las filas del mismo ancho. */
export function testa(t: Testa): Testa {
  for (const fila of t.m) if (fila.length !== t.m[0].length) throw new Error(`cabeza: fila de ${fila.length} en vez de ${t.m[0].length}: ${fila}`);
  return t;
}

export function arma(e: Estilo, q: Gesto = {}): Cuadro {
  const g = tabla(W, H), cad = q.cad ?? e.cad, inc = q.inc ?? 0, dy = q.dy ?? 0;
  const c: Ctx = { cx: OX, cy: OY - cad, sx: OX + inc, sy: OY - cad - e.torso + dy, mx: 0, my: 0, lx: 0, ly: 0, suelo: OY };
  const ac = q.c ?? [0, 6, 1, 11], al = q.l ?? [0, 6, 0, 10], t = cad - 3;
  const pc = q.pc ?? [-1, t >> 1, -2, t], pl = q.pl ?? [1, t >> 1, 2, t];
  const cz = q.cabeza ?? e.cabeza, kx = c.sx + 1 + (q.cab?.[0] ?? 0), ky = c.sy + 1 + (q.cab?.[1] ?? 0);
  const raiz = cz.trenzas ?? [], cae = q.trenzas ?? [];
  q.detras?.(g, c);
  if (raiz[1]) trenza(g, kx - cz.ax + raiz[1][0], ky - cz.ay + raiz[1][1], cae[1]?.[0] ?? -4, cae[1]?.[1] ?? 6, e.pelo, e.peloLuz);
  if (!q.sinLejos) [c.lx, c.ly] = brazo(g, c.sx + 2, c.sy + 2, al, e, true);
  pierna(g, c.cx + 1, c.cy, pl, e, true);
  pierna(g, c.cx - 1, c.cy, pc, e, false);
  cuerpo(g, c, e, q.falda ?? e.falda);
  pega(g, cz, kx, ky);
  if (e.bufanda) vuelta(g, c.sx + 1, c.sy, e.bufanda);
  const hx = c.sx - 1, hy = c.sy + 3, p = palmaDe(ac, e.gm > 3 ? 2 : 1);
  if (q.punta) pega(g, q.punta, c.sx + e.bufanda, c.sy + 4);
  c.mx = hx + p[0]; c.my = hy + p[1];
  if (q.obj && !q.encima) { const o = tabla(W, H); q.obj(o, c); contorno(o); sobre(g, o); }
  if (!q.sinCerca) brazo(g, hx, hy, ac, e, false);
  if (raiz[0]) trenza(g, kx - cz.ax + raiz[0][0], ky - cz.ay + raiz[0][1], cae[0]?.[0] ?? 0, cae[0]?.[1] ?? 9, e.pelo, e.peloLuz);
  if (q.obj && q.encima) { const o = tabla(W, H); q.obj(o, c); contorno(o); sobre(g, o); }
  if (e.bufanda && q.bufandaEncima) vuelta(g, c.sx + 1, c.sy, e.bufanda);
  q.delante?.(g, c);
  return recorta(g, {
    ojo: [kx - cz.ax + (cz.ojos?.[0] ?? 0), ky - cz.ay + (cz.ojos?.[1] ?? 0)], nudo: [c.sx + e.bufanda, c.sy + 4],
    mano: [c.mx, c.my], manoL: [c.lx, c.ly], coronilla: [kx, ky - cz.ay],
    ojos: !q.sinOjos, punta: e.bufanda > 0 && !q.sinPunta && !q.punta,
  });
}

type Puntos = Omit<Cuadro, 'm' | 'ax' | 'ay'>;
/** Recorta la tabla a lo dibujado y pasa los puntos a coordenadas respecto a los pies. */
export function recorta(g: Tabla, p: Puntos): Cuadro {
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] === '.') continue;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const m: string[] = [], r = (q: Punto): Punto => [q[0] - OX, q[1] - OY];
  for (let y = y0; y <= y1; y++) m.push(g[y].slice(x0, x1 + 1).join(''));
  return { m, ax: OX - x0, ay: OY - y0, ojos: p.ojos, punta: p.punta, ojo: r(p.ojo), nudo: r(p.nudo), mano: r(p.mano), manoL: r(p.manoL), coronilla: r(p.coronilla) };
}
export const ORIGEN: Punto = [OX, OY];
