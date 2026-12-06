// El venado a escala M (encargo V07): al hombro (cuelga), tendido junto a la lumbre, la pieza en el
// espetón y las astas de 6 puntas como sprite aparte (para la silueta de P3.1). Cuerpo `r`/`m`, vientre `w`,
// astas `C`/`t`. Todo se traza UNA vez al cargar el módulo; de aquí salen matrices de texto normales.
// «De sombra» no es otro dibujo: es el mismo con `sombra: 0..3` (0 = todo `k`, 3 = el venado real).
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { idx, remapa, siluetaDe } from '../nucleo/paleta_cine';
import type { Lienzo } from '../nucleo/tipos';
import { caja, contorno, hueso, mancha, pon, sombrea, tabla, type Tabla } from './lenador_trazo';

export interface PiezaVenado { m: string[]; ax: number; ay: number; anclas: Record<string, readonly [number, number]> }
export type VersionVenado = 'hombro' | 'tendido';

function cierra(g: Tabla, ax: number, ay: number, anclas: Record<string, readonly [number, number]> = {}): PiezaVenado {
  return { m: g.map((f) => f.join('')), ax, ay, anclas };
}
function elipse(g: Tabla, cx: number, cy: number, rx: number, ry: number, c: string): void {
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) g[y][x] = c;
  }
}
/** Pata tiesa: muslo grueso, caña fina y pezuña `p`. */
function pata(g: Tabla, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c = 'm'): void {
  hueso(g, x0, y0, x1, y1, 3, c);
  hueso(g, x1, y1, x2, y2, 2, c);
  mancha(g, x2, y2, 2, 'p');
}

/**
 * Las astas, 23 × 17: dos varas que se abren desde la base (la de cerca `C` con luz `t`, la de lejos `D`),
 * tres puntas cada una, separadas para que el contorno no las pegue. Ancla = la base.
 */
const VARA: readonly (readonly [number, number])[] = [
  [0, 15], [1, 14], [1, 13], [2, 12], [3, 11], [4, 10], [5, 9], [6, 8], [7, 7], [8, 6], [9, 5], [9, 4], [10, 3], [10, 2], [11, 1], [11, 0],
  [2, 11], [2, 10], [2, 9], [1, 8], [1, 7],                 // punta baja
  [6, 7], [6, 6], [6, 5], [5, 4], [5, 3], [5, 2],           // punta media
];
function trazaAstas(): PiezaVenado {
  const g = tabla(25, 17);
  for (const [x, y] of VARA) pon(g, 11 - x, y + 1, 'D');
  for (const [x, y] of VARA) pon(g, 13 + x, y + 1, y > 9 && x < 4 ? 't' : 'C');
  pon(g, 12, 16, 't');
  contorno(g);
  return cierra(g, 12, 16);
}
export const ASTAS_VENADO: PiezaVenado = trazaAstas();

/** Tendido de costado, 56 × 24: lomo arriba, patas tiesas hacia delante, la cabeza en el suelo. Mira a +x. */
function trazaTendido(): PiezaVenado {
  const g = tabla(56, 24);
  pata(g, 13, 16, 9, 20, 3, 21);                       // patas de atrás, estiradas hacia la grupa
  pata(g, 16, 17, 14, 21, 8, 22);
  elipse(g, 22, 13, 15, 6.5, 'r');
  for (let x = 9; x < 36; x++) for (let y = 6; y < 10; y++) if (g[y][x] === 'r' && (y < 8 || (x + y) % 3 === 0)) g[y][x] = 'm';  // lomo
  for (let x = 10; x < 34; x++) for (let y = 16; y < 20; y++) if (g[y][x] === 'r' && y > 16) g[y][x] = 'w';                     // vientre
  for (const [x, y] of [[14, 11], [18, 10], [23, 11], [27, 10], [20, 13]] as const) pon(g, x, y, 't');                         // motas
  mancha(g, 7, 11, 3, 'w'); pon(g, 6, 13, 'w');                                                                               // rabo
  pata(g, 31, 17, 37, 20, 34, 22);                     // patas de delante, dobladas
  pata(g, 33, 16, 41, 19, 39, 22);
  hueso(g, 34, 11, 44, 17, 6, 'r');                    // cuello caído
  hueso(g, 35, 14, 43, 19, 2, 'w');                    // la garganta, clara
  elipse(g, 48, 18.5, 4.6, 3.4, 'r');                  // cabeza en el suelo
  hueso(g, 50, 19, 54, 20, 3, 'r'); mancha(g, 54, 20, 2, 'p');   // hocico
  hueso(g, 44, 14, 42, 11, 2, 'm');                    // oreja
  pon(g, 48, 17, 'k'); pon(g, 49, 17, 'k');            // ojo cerrado: una rayita
  sombrea(g, 'r', 'm');
  contorno(g);
  return cierra(g, 24, 23, { astas: [46, 15], lomo: [22, 6] });
}

/** Al hombro, 40 × 24: el cuerpo en arco sobre el hombro, las ancas y las patas colgando atrás, la cabeza colgando delante. */
function trazaHombro(): PiezaVenado {
  const g = tabla(40, 24);
  pata(g, 5, 13, 3, 18, 4, 23); pata(g, 8, 13, 8, 18, 10, 22);        // patas de atrás: cuelgan flojas
  pata(g, 27, 11, 26, 17, 27, 22); pata(g, 29, 11, 29, 16, 31, 20);   // patas de delante
  const lomo: [number, number][] = [[5, 12], [9, 7], [15, 4], [22, 4], [28, 6], [31, 9]];
  for (let i = 0; i < lomo.length - 1; i++) hueso(g, lomo[i][0], lomo[i][1], lomo[i + 1][0], lomo[i + 1][1], 8, 'r');
  for (let x = 0; x < 40; x++) {
    let arriba = 0;
    for (let y = 0; y < 24; y++) {
      if (g[y][x] !== 'r') continue;
      if (arriba < 2 || (arriba === 2 && x % 3 === 0)) g[y][x] = 'm';                 // el lomo, arriba
      else if (x > 9 && x < 27 && g[y + 1]?.[x] === '.') { g[y][x] = 'w'; g[y - 1][x] = 'w'; }   // el vientre, dentro del arco
      arriba++;
    }
  }
  for (const [x, y] of [[11, 7], [16, 5], [21, 6], [26, 7]] as const) pon(g, x, y, 't');
  mancha(g, 2, 12, 3, 'w');                                            // rabo
  hueso(g, 32, 9, 35, 14, 5, 'r');                                     // cuello que cuelga
  hueso(g, 32, 12, 33, 15, 2, 'w');
  elipse(g, 35.5, 17, 3.2, 3.6, 'r');                                  // cabeza, hocico abajo
  hueso(g, 35, 19, 34, 21, 3, 'r'); mancha(g, 34, 22, 2, 'p');
  hueso(g, 38, 13, 39, 11, 2, 'm');                                    // oreja
  pon(g, 36, 17, 'k'); pon(g, 36, 18, 'k');
  sombrea(g, 'r', 'm');
  contorno(g);
  return cierra(g, 18, 8, { astas: [37, 14], lomo: [18, 1] });
}

/** La pieza en el espetón, 38 × 20: dos horquetas, la vara y un pernil dorado con su hueso. Ancla = el suelo, al centro. */
function trazaEspeton(): PiezaVenado {
  const g = tabla(38, 20);
  for (const x of [3, 34]) {
    caja(g, x, 5, 2, 15, 'c'); pon(g, x - 1, 4, 'c'); pon(g, x - 2, 3, 'c'); pon(g, x + 2, 4, 'c'); pon(g, x + 3, 3, 'c');
    pon(g, x, 8, 'm'); pon(g, x, 12, 'm');
  }
  caja(g, 1, 5, 36, 1, 'm');
  elipse(g, 17, 6, 8, 4.4, 'm');
  elipse(g, 16, 5.4, 6, 2.8, 'r');
  pon(g, 13, 4, 't'); pon(g, 14, 4, 't'); pon(g, 12, 5, 't');
  hueso(g, 24, 6, 28, 6, 3, 'c'); mancha(g, 29, 6, 3, 'w');            // el hueso del pernil
  for (const x of [12, 16, 20]) pon(g, x, 8, 'c');
  contorno(g);
  return cierra(g, 18, 19, { carne: [17, 6] });
}

export const VENADO: Record<VersionVenado, PiezaVenado> = { hombro: trazaHombro(), tendido: trazaTendido() };
export const ESPETON: PiezaVenado = trazaEspeton();

/**
 * Recoloreo de la sombra al venado (P6.3): 0 = todo `k`; 1 = `k` con el vientre y las astas en `p`;
 * 2 = el venado en oscuro (cuerpo `c`, lomo `p`, claros `G`/`u`); 3 = el venado real (sin tabla).
 */
export const RECOLOR: (Uint8Array | undefined)[] = [
  siluetaDe('k'),
  (() => { const t = siluetaDe('k').slice(); for (const c of 'wCt') t[idx(c)] = idx('p'); return t; })(),
  remapa({ r: 'c', m: 'p', w: 'G', C: 'u', t: 'm', D: 'p' }),
  undefined,
];
export interface OpcionesVenado {
  espejo?: boolean;
  /** 0..3: de sombra pura al venado real. Por defecto 3. */
  sombra?: number;
  /** Sin astas (se pintan aparte, o es una hembra). */
  sinAstas?: boolean;
  disuelve?: number;
  emisivo?: boolean;
}
const SIN: OpcionesVenado = {}, OP: OpcionesPegar = {};

function pinta(l: Lienzo, p: PiezaVenado, x: number, y: number, o: OpcionesVenado): void {
  const esp = o.espejo === true, w = p.m[0].length;
  OP.espejo = esp; OP.disuelve = o.disuelve; OP.emisivo = o.emisivo;
  OP.remapa = RECOLOR[Math.max(0, Math.min(3, Math.round(o.sombra ?? 3)))];
  pegar(l, p.m, Math.round(x) - (esp ? w - 1 - p.ax : p.ax), Math.round(y) - p.ay, OP);
}
/** Dónde cae un ancla (`astas`, `lomo`, `carne`) de una pieza pintada en (x, y). El arreglo se reutiliza. */
const SAL: [number, number] = [0, 0];
export function anclaVenado(p: PiezaVenado, nombre: string, x: number, y: number, espejo = false): [number, number] {
  const a = p.anclas[nombre] ?? [p.ax, p.ay];
  SAL[0] = Math.round(x) + (espejo ? p.ax - a[0] : a[0] - p.ax);
  SAL[1] = Math.round(y) + a[1] - p.ay;
  return SAL;
}

/**
 * El venado. `hombro`: (x, y) = el hombro que lo carga (ancla `hombro` del caballero de V06).
 * `tendido`: (x, y) = el suelo bajo el cuerpo. Mira a +x; `espejo` lo voltea. Las astas van encima.
 */
export function venado(l: Lienzo, version: VersionVenado, x: number, y: number, o: OpcionesVenado = SIN): void {
  const p = VENADO[version];
  pinta(l, p, x, y, o);
  if (o.sinAstas) return;
  const a = anclaVenado(p, 'astas', x, y, o.espejo === true);
  pinta(l, ASTAS_VENADO, a[0], a[1], o);
}
/** Solo las astas: (x, y) = la base. Para la silueta contra la ventisca. */
export function astasVenado(l: Lienzo, x: number, y: number, o: OpcionesVenado = SIN): void {
  pinta(l, ASTAS_VENADO, x, y, o);
}
/** La pieza asándose: (x, y) = el suelo entre las dos horquetas. La lumbre la pone el plano debajo. */
export function espeton(l: Lienzo, x: number, y: number, o: OpcionesVenado = SIN): void {
  pinta(l, ESPETON, x, y, o);
}
