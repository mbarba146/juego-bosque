// Definición de todos los sprites de la maqueta (design/arte.md §3): matrices copiadas y piezas armadas por código.
// Sin Phaser, para poder probar en Vitest que las filas miden lo mismo y que cada carácter está en la paleta.
import {
  ARBOL, CARNE, CARTA, MONEDA, PROTA_IDLE, PROTA_WALK_A, PROTA_WALK_B, TOCON,
} from './matrices';
import layoutJson from '../../data/mundo_layout.json';
import { poleMarks, poleSize } from '../game/poste';
import type { Pole } from '../game/tipos';
import { PAL, PAL2, PAL_ZONA } from './paleta';
import { CABANA } from './arena/matrices_mundo_extra';
import { PAL_ARENA } from './arena/paleta_arena';
import {
  ABETO, CAZADOR, CLIENTE_LENA, GLOBO_LENA, ICONOS_ESTADO, JABALI, LENADOR, LENERA, OSO, PUERTA_ARENA,
  ROBLE_VIEJO, TOCON_VIEJO, VENDEDOR_TRABAJO,
} from './matrices_v2';
import { ARBOL_BLANCO, LAGRIMA, TOCON_BLANCO } from './matrices_v3';
import { OFR_CARNE_OSO, OFR_LENA, OFR_MADERA } from './matrices_ofrenda';
import { ellipse, fromRows, grid, outline, paintRows, px, rect, remap, toRows } from './pixel';

export interface SpriteDef {
  key: string;
  frames: string[][];
  pal: Record<string, string>;
  /** Pivote 0–1: los pies o la base del sprite. */
  origin: [number, number];
}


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

/**
 * La misma persona en todas las etapas (mismo pelo y misma ropa): la de menos cartas es 4 px más baja y su bufanda le
 * cuelga hasta las rodillas; la siguiente, 2 px más baja. Se quitan filas del torso y se rellena arriba con aire.
 */
function achicada(adulta: string[][], quitar: number[], colgante: boolean): string[][] {
  return adulta.map(f => {
    const rows = f.filter((_, y) => !quitar.includes(y));
    const out = [...quitar.map(() => '.'.repeat(f[0].length)), ...rows];
    if (colgante) {
      for (let y = 16; y <= 19; y++) out[y] = out[y].slice(0, 4) + (y === 19 ? 'o' : 'y') + out[y].slice(5);
    }
    return out;
  });
}

/** Etapas de la clienta recurrente: niña, adolescente, adulta, adulta con niño (todas la misma persona). */
function clienta(etapa: number): string[][] {
  const adulta = cliente(1, true);
  if (etapa === 0) return achicada(adulta, [12, 13, 14, 15], true);
  if (etapa === 1) return achicada(adulta, [13, 15], false);
  if (etapa === 2) return adulta;
  // Con niño: la adulta a la izquierda y una figura pequeña (la plantilla del niño a media escala) de su mano.
  const nino = cliente(2, true);
  return adulta.map((f, i) => {
    const h = f.length;
    // El niño: la plantilla del niño a media escala (una de cada dos filas y columnas), pegada al borde derecho.
    const kid = nino[i].filter((_, y) => y % 2 === 0).map(r => [...r.padEnd(16, '.')].filter((_, x) => x % 2 === 0).join(''));
    const rows = f.map(r => r.padEnd(16, '.') + '........');
    for (let y = 0; y < kid.length; y++) {
      const row = h - kid.length + y;
      rows[row] = rows[row].slice(0, 16) + kid[y].padEnd(8, '.');
    }
    return rows.map(r => r.slice(0, 24).padEnd(24, '.'));
  });
}

/** Cartel de listón amarillo amarrado a una rama baja (reacción de la zona 4). */
const LISTON = [
  '.mmmmmm.',
  'mm.yy.mm',
  '...yy...',
  '..yyyy..',
  '..y..y..',
  '.yy..yy.',
];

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
export function mostrador(): string[] {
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

/** Caja del puesto de acopio (zona 4): un cajón de madera con troncos asomando. */
function cajaAcopio(): string[] {
  const g = grid(22, 16);
  rect(g, 1, 6, 20, 9, 'm');
  rect(g, 1, 6, 20, 1, 'r');
  rect(g, 1, 10, 20, 1, 'c');
  rect(g, 1, 14, 20, 1, 'c');
  for (const x of [1, 10, 19]) rect(g, x, 6, 2, 9, 'c');
  for (let i = 0; i < 4; i++) rect(g, 3 + i * 4, 3 + (i % 2), 3, 3, i % 2 ? 'r' : 't');
  outline(g, 'k');
  return toRows(g);
}

/** El cajero: la plantilla de la vendedora con la camisa lavanda. */
function cajero(): string[][] {
  return VENDEDOR_TRABAJO.map(f => remap(f, { r: 'z' }));
}

export const ZONAS = [1, 2, 3, 4, 5, 6] as const;

/** Todos los sprites que el juego convierte en textura al arrancar. */
export function allSprites(): SpriteDef[] {
  const out: SpriteDef[] = [];
  const add = (key: string, frames: string[][], pal: Record<string, string>, origin: [number, number]) =>
    out.push({ key, frames, pal, origin });
  // Entorno: una textura por zona (sufijo _z1 a _z6) con la paleta de esa zona (arte-v2 §1.2).
  const entorno = (key: string, frames: string[][], origin: [number, number]) => {
    for (const z of ZONAS) add(`${key}_z${z}`, frames, PAL_ZONA[z], origin);
  };
  entorno('arbol_pino', [ARBOL], [0.5, 46 / 48]);
  entorno('tocon', [TOCON], [0.5, 11 / 12]);
  entorno('brote', [BROTE], [0.5, 1]);
  entorno('conejo', [CONEJO_A, CONEJO_B], [0.5, 0.9]);
  entorno('venado', [venado(false), venado(true)], [0.5, 23 / 24]);
  entorno('valla', [VALLA], [0, 1]);
  entorno('roble_viejo', ROBLE_VIEJO, [0.5, 54 / 56]);
  entorno('abeto', ABETO, [0.5, 54 / 56]);
  for (const z of ZONAS) add(`tocon_viejo_z${z}`, z === 5 ? TOCON_BLANCO : TOCON_VIEJO, PAL_ZONA[z], [0.5, 13 / 14]);
  // Vuelta 3: el árbol antiguo es el árbol blanco (frame = variante 0 a 2) y en la zona 5 su tocón también (osos-v3 §10).
  entorno('arbol_antiguo', ARBOL_BLANCO, [0.5, 78 / 80]);
  entorno('jabali', JABALI, [0.5, 13 / 14]);
  entorno('oso', OSO, [0.5, 25 / 26]);
  entorno('lenera', LENERA, [0.5, 15 / 16]);
  entorno('caja_acopio', [cajaAcopio()], [0.5, 15 / 16]);
  entorno('puerta_arena', PUERTA_ARENA, [0.5, 55 / 56]);
  add('env_cabana', [CABANA], PAL_ARENA, [0.5, 43 / 44]); // la cabaña de la mejora que acorta el camino de vuelta
  add('prota', PERSONA.map(f => f), PAL2, [0.5, 1]);
  for (let v = 0; v < VARIANTES.length; v++) {
    add(`cliente_${v}`, cliente(v, false), PAL2, [0.5, 1]);
    add(`cliente_${v}_bufanda`, cliente(v, true), PAL2, [0.5, 1]);
  }
  add('cliente_lena', CLIENTE_LENA, PAL2, [0.5, 23 / 24]);
  for (let e = 0; e <= 3; e++) add(`clienta_${e}`, clienta(e), PAL2, [e === 3 ? 0.33 : 0.5, 1]);
  add('liston', [LISTON], PAL2, [0.5, 1]);
  add('conejo_madera', [CONEJO_A], PAL2, [0.5, 0.9]); // se tiñe de madera al dibujarlo
  add('vendedor', vendedor(), PAL2, [0.5, 1]); // la maqueta: ya no se usa, queda para el diario
  add('vendedora', VENDEDOR_TRABAJO, PAL2, [0.5, 21 / 22]);
  add('cajero', cajero(), PAL2, [0.5, 21 / 22]);
  add('lenador', LENADOR, PAL2, [0.5, 21 / 22]);
  add('cazador', CAZADOR, PAL2, [0.5, 21 / 22]);
  add('carretero', CLIENTE_LENA.slice(3), PAL2, [0.5, 23 / 24]);
  add('icono_estado', ICONOS_ESTADO, PAL2, [0.5, 1]);
  add('poste', [poste()], PAL2, [0.5, 1]);
  add('mostrador', [mostrador()], PAL2, [0.5, 39 / 40]);
  add('carne', [CARNE], PAL2, [0.5, 0.5]);
  add('moneda', [MONEDA], PAL2, [0.5, 0.5]);
  add('moneda_canto', [MONEDA_CANTO], PAL2, [0.5, 1]);
  add('carta', [CARTA], PAL2, [0.5, 0.5]);
  add('hacha', [HACHA], PAL2, [0.5, 1]);
  add('poof', poof(), PAL2, [0.5, 0.5]);
  add('flecha', [FLECHA], PAL2, [0.5, 1]);
  add('hoja', [HOJA], PAL2, [0.5, 0.5]);
  add('tronco', [TRONCO], PAL2, [0.5, 0.5]);
  add('ofr_lena', [OFR_LENA], PAL2, [0.5, 0.5]);
  add('ofr_madera', [OFR_MADERA], PAL2, [0.5, 0.5]);
  add('ofr_carne_oso', [OFR_CARNE_OSO], PAL2, [0.5, 0.5]);
  add('globo', [GLOBO], PAL2, [0.5, 1]);
  add('globo_lena', GLOBO_LENA, PAL2, [0.5, 1]);
  add('astilla', [ASTILLA], PAL2, [0.5, 0.5]);
  // Nieve de la zona 5: la lágrima de savia (8 frames de 3×16, pivote arriba), los pinos nevados y las huellas.
  add('lagrima', LAGRIMA, PAL2, [0, 0]);
  add('pino_nevado', [ARBOL], PAL_ZONA[5], [0.5, 46 / 48]);
  add('huella_jugador', [['q']], PAL2, [0.5, 0.5]);
  add('huella_oso', [['qq', 'qq']], PAL2, [0.5, 0.5]);
  return out;
}

export { fromRows };
