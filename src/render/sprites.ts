// Definición de todos los sprites de la maqueta (design/arte.md §3): matrices copiadas y piezas armadas por código.
// Sin Phaser, para poder probar en Vitest que las filas miden lo mismo y que cada carácter está en la paleta.
import {
  ARBOL, CARNE, CARTA, MONEDA, PROTA_IDLE, PROTA_WALK_A, PROTA_WALK_B, TOCON,
} from './matrices';
import layoutJson from '../../data/mundo_layout.json';
import { poleMarks, poleSize } from '../game/poste';
import type { Pole } from '../game/tipos';
import { PAL, PAL_BRUMA, PAL_ROBLE } from './paleta';
import { ellipse, fromRows, grid, outline, paintRows, px, rect, remap, toRows } from './pixel';

export interface SpriteDef {
  key: string;
  frames: string[][];
  pal: Record<string, string>;
  /** Pivote 0–1: los pies o la base del sprite. */
  origin: [number, number];
}

const PAL_ROBLE_BRUMA = { ...PAL_BRUMA, h: '#aeb08a', l: '#7a8a5e', g: '#40564a' };

// ---- Conejo 12×10 (mira a la derecha), 2 frames: quieto y salto ------------------------------
export const CONEJO_A = [
  '.....kk.kk..',
  '....krskrsk.',
  '....krskrsk.',
  '....krrrrrk.',
  '.kkkkrrkrrrk',
  'kwwkrrrrrrek',
  'kwwkrrrrrrrk',
  '.krrrrrrrrk.',
  '.krttttttrk.',
  '..kcckkcck..',
];
// Salto: todo sube 1 px y las patas se estiran en la última fila.
const CONEJO_B = [...CONEJO_A.slice(1, 9), '..kcckkcck..', '.kc.k..k.ck.'];

// ---- Venado 24×24 (mira a la derecha), 2 frames: de pie y pastando ---------------------------
function venado(pasta: boolean): string[] {
  const g = grid(24, 24);
  const dy = pasta ? 4 : 0;
  // cuerpo (tonel) con lomo, panza y manchas
  ellipse(g, 12, 13, 8, 4.2, 'r');
  rect(g, 6, 9, 13, 1, 'm');
  rect(g, 7, 16, 11, 1, 't');
  for (const x of [8, 11, 14, 16]) px(g, x, 11, 'w');
  px(g, 4, 10, 'w');
  // patas y pezuñas
  for (const x of [7, 9, 16, 18]) { rect(g, x, 17, 1, 5, 'm'); }
  // cuello y cabeza (bajan 4 px al pastar)
  rect(g, 17, 5 + dy, 3, 6 - dy, 'r');
  ellipse(g, 20.5, 5.5 + dy, 3, 2.4, 'r');
  rect(g, 21, 6 + dy, 2, 2, 'c');
  px(g, 21, 4 + dy, 'k');
  px(g, 17, 4 + dy, 'r');
  // astas: ramificadas, 3 puntas por lado
  const a = (x: number, y: number) => px(g, x, y + dy, 't');
  for (const [x, y] of [[18, 3], [18, 2], [17, 1], [19, 2], [19, 1], [20, 3], [20, 2], [21, 1], [22, 2], [16, 2]] as const) a(x, y);
  outline(g, 'k');
  px(g, 22, 6 + dy, 'k');
  return toRows(g);
}

// ---- Persona (protagonista, clientes, vendedor) -----------------------------------------------
const PERSONA = [PROTA_IDLE, PROTA_WALK_A, PROTA_WALK_B];

/** Quita la bufanda roja: cuello crema, o bufanda amarilla en el cliente de la pista de las cartas. */
function sinBufanda(rows: string[], amarilla: boolean): string[] {
  const map = amarilla ? { e: 'y', d: 'o' } : { e: 'w', d: 'a' };
  // Las mejillas (fila 6) conservan su rojo; solo cambian el cuello y la bufanda (filas 8 a 13).
  return rows.map((r, y) => (y >= 8 && y <= 13 ? remap([r], map)[0] : r));
}

type Variante = (rows: string[], i: number) => string[];
const VARIANTES: Variante[] = [
  // A, leñador viejo: túnica musgo, sombrero de ala ancha y barba.
  (rows) => {
    const r = paintRows(remap(rows, { b: 'l' }), 7, 8, 3, 12, 's', 'w');
    return ['......kkkkkk....', '..kkkmmmmmmkkk..', ...r].map(f => f.padEnd(16, '.'));
  },
  // B, mujer del mercado: túnica lavanda y pañoleta de trigo que tapa el pelo.
  (rows) => {
    const r = remap(rows, { b: 'z' }).map((f, y) => (y <= 4 ? remap([f], { c: 't', r: 'o' })[0] : f));
    return ['................', '................', ...r];
  },
  // C, niño: túnica naranja y un mechón despeinado.
  (rows) => ['................', '......kc.ck.....', ...remap(rows, { b: 'o' })],
];

function cliente(variante: number, amarilla: boolean): string[][] {
  return PERSONA.map(f => VARIANTES[variante](sinBufanda(f, amarilla), variante));
}

function vendedor(): string[][] {
  const f = (rows: string[]): string[] => {
    let r = remap(sinBufanda(rows, false), { b: 'r' });
    r = paintRows(r, 10, 15, 4, 11, 'r', 'w'); // delantal
    r = paintRows(r, 7, 7, 6, 9, 's', 'c'); // bigote
    return ['................', '................', ...r];
  };
  return [f(PROTA_IDLE), f(PROTA_WALK_A)];
}

// ---- Mostrador / puesto 48×40 ------------------------------------------------------------------
function mostrador(): string[] {
  const g = grid(48, 40);
  for (let x = 0; x < 48; x++) {
    const franja = Math.floor(x / 4) % 2 === 0;
    rect(g, x, 0, 1, 8, franja ? 'e' : 'w');
    px(g, x, 8, franja ? 'd' : 't'); // sombra bajo el toldo
    if (x % 4 < 2) px(g, x, 9, franja ? 'e' : 'w'); // borde festoneado
  }
  for (const x of [2, 44]) { rect(g, x, 10, 2, 18, 'm'); rect(g, x + 1, 10, 1, 18, 'c'); }
  rect(g, 10, 10, 28, 1, 'i'); // barra del gancho
  for (const x of [14, 28]) {
    for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) px(g, x + i, 11 + j, i === 0 || j === 0 || i === 6 || j === 4 ? 'k' : (j < 3 ? 'e' : 'd'));
    px(g, x + 2, 12, 'x');
  }
  rect(g, 0, 24, 48, 4, 'r'); // tablero
  rect(g, 0, 24, 48, 1, 't');
  rect(g, 0, 28, 48, 11, 'm'); // frente
  for (let x = 7; x < 48; x += 8) rect(g, x, 28, 1, 11, 'c');
  rect(g, 3, 32, 2, 2, 'c'); rect(g, 27, 35, 2, 2, 'c');
  rect(g, 0, 39, 48, 1, 'k');
  rect(g, 0, 24, 1, 16, 'k'); rect(g, 47, 24, 1, 16, 'k');
  outline(g, 'k');
  return toRows(g);
}

// ---- Piezas pequeñas ----------------------------------------------------------------------------
const BROTE = [
  '..hh.ll.', '.hhl.lll', '..hhllll', '...lll..', '....l...', '....l...', '...kllk.', '..kkkkkk',
].map(f => f.padEnd(8, '.'));

const HACHA = [
  '...aa...'.slice(0, 7), '..aaai.'.padEnd(7, '.'), '..aaai.'.padEnd(7, '.'), '...mi..'.padEnd(7, '.'),
  '...m...'.padEnd(7, '.'), '...m...'.padEnd(7, '.'), '...m...'.padEnd(7, '.'), '...k...'.padEnd(7, '.'),
];

export const MONEDA_CANTO = ['kyyyyyyk', 'kooooook', '.kkkkkk.'];

/** Nube de polvo: 3 frames que crecen (el "poof" de la caza). */
function poof(): string[][] {
  return [3, 4.5, 5.5].map((r, i) => {
    const g = grid(12, 12);
    ellipse(g, 6, 6, r, r * 0.85, i === 2 ? 'f' : 'w');
    if (i < 2) ellipse(g, 6, 6, r * 0.5, r * 0.45, 'x');
    px(g, 1, 2, 'y'); px(g, 10, 3, 'x'); px(g, 9, 10, 'y');
    return toRows(g);
  });
}

const VALLA = (() => {
  const g = grid(16, 16);
  rect(g, 1, 4, 14, 2, 'm'); rect(g, 1, 9, 14, 2, 'm');
  rect(g, 1, 6, 14, 1, 'c'); rect(g, 1, 11, 14, 1, 'c');
  rect(g, 6, 1, 4, 14, 'r'); rect(g, 9, 1, 1, 14, 'c');
  rect(g, 6, 0, 4, 1, 't');
  outline(g, 'k');
  return toRows(g);
})();

const FLECHA = (() => {
  const g = grid(11, 12);
  rect(g, 4, 1, 3, 5, 'y');
  for (let i = 0; i < 5; i++) rect(g, i + 1, 6 + i, 9 - 2 * i, 1, 'y');
  rect(g, 4, 2, 1, 4, 'x');
  outline(g, 'k');
  return toRows(g);
})();

export const TRONCO = ['.kkkkkkkk.', 'ktttrrrmck', 'ktrtrmmmck', 'kttrrmmcck', '.kkkkkkkk.'];

/** Globo de deseo del cliente, con un trozo de carne dentro. */
const GLOBO = [
  '..kkkkkkk..', '.kwwwwwwwk.', 'kwwkkkkkwwk', 'kwkeexeekwk', 'kwkeeeeekwk', 'kwwkdddkwwk',
  'kwwwkkkwwwk', '.kwwwwwwwk.', '..kkkwkkk..', '....kwk....', '.....k.....',
];

const HOJA = ['hl', 'lg'];
const ASTILLA = ['tr', 'rc'];

/**
 * Poste con las marcas contables talladas ('k' sobre madera clara 't'). Las marcas salen de poleMarks (mundo_layout.json):
 * cada una de 1 px de ancho con 1 px de separación como mínimo, para poder contarlas en el iPhone.
 */
export function poste(p: Pole = layoutJson.pole as Pole): string[] {
  const { w, h } = poleSize(p);
  const rows: string[][] = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) =>
    y === 0 ? 'c' : x === 0 || x === w - 1 ? 'm' : 't'));
  for (const m of poleMarks(p)) for (let y = m.y; y < m.y + m.h; y++) for (let x = m.x; x < m.x + m.w; x++) rows[y][x] = 'k';
  return rows.map(r => r.join(''));
}

/** Todos los sprites que el juego convierte en textura al arrancar. */
export function allSprites(): SpriteDef[] {
  const out: SpriteDef[] = [];
  const add = (key: string, frames: string[][], pal: Record<string, string>, origin: [number, number]) =>
    out.push({ key, frames, pal, origin });
  // Entorno: cada pieza tiene variante de bruma (sufijo _b) para la zona 2.
  const entorno = (key: string, frames: string[][], origin: [number, number], base = PAL, bruma = PAL_BRUMA) => {
    add(key, frames, base, origin);
    add(`${key}_b`, frames, bruma, origin);
  };
  entorno('arbol_pino', [ARBOL], [0.5, 46 / 48]);
  entorno('arbol_roble', [ARBOL], [0.5, 46 / 48], PAL_ROBLE, PAL_ROBLE_BRUMA);
  entorno('tocon', [TOCON], [0.5, 11 / 12]);
  entorno('brote', [BROTE], [0.5, 1]);
  entorno('conejo', [CONEJO_A, CONEJO_B], [0.5, 0.9]);
  entorno('venado', [venado(false), venado(true)], [0.5, 23 / 24]);
  entorno('valla', [VALLA], [0, 1]);
  add('prota', PERSONA.map(f => f), PAL, [0.5, 1]);
  for (let v = 0; v < VARIANTES.length; v++) {
    add(`cliente_${v}`, cliente(v, false), PAL, [0.5, 1]);
    add(`cliente_${v}_bufanda`, cliente(v, true), PAL, [0.5, 1]);
  }
  add('vendedor', vendedor(), PAL, [0.5, 1]);
  add('poste', [poste()], PAL, [0.5, 1]);
  add('mostrador', [mostrador()], PAL, [0.5, 39 / 40]);
  add('carne', [CARNE], PAL, [0.5, 0.5]);
  add('moneda', [MONEDA], PAL, [0.5, 0.5]);
  add('moneda_canto', [MONEDA_CANTO], PAL, [0.5, 1]);
  add('carta', [CARTA], PAL, [0.5, 0.5]);
  add('hacha', [HACHA], PAL, [0.5, 1]);
  add('poof', poof(), PAL, [0.5, 0.5]);
  add('flecha', [FLECHA], PAL, [0.5, 1]);
  add('hoja', [HOJA], PAL, [0.5, 0.5]);
  add('tronco', [TRONCO], PAL, [0.5, 0.5]);
  add('globo', [GLOBO], PAL, [0.5, 1]);
  add('astilla', [ASTILLA], PAL, [0.5, 0.5]);
  return out;
}

export { fromRows };
