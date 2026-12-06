// El leñador a escala M (40 × 60 de pie), por piezas (encargo V04). API para los ensambladores:
//   lenador(l, x, y, { edad, pose, cuadro, mira, ojos, lazada, espejo, capa }) → caja ocupada
//   anclasLenador(x, y, opciones) → dónde quedan la muñeca, las palmas, el pecho y los ojos
//   matrizLenador(opciones) → la figura entera como matriz (para `mascara`, `sombraPared` y `contraluz`)
// (x, y) = el punto del suelo entre los pies. Mira a la derecha; `espejo` lo voltea.
import { pegar, punto, type OpcionesPegar } from '../nucleo/bufer';
import type { Pieza } from '../nucleo/figura';
import { emi } from '../nucleo/paleta_cine';
import type { Caja, Lienzo } from '../nucleo/tipos';
import { CABEZAS, PARCHES, SIN_GORRO, type Ojos, type Vista } from './lenador_cabeza';
import { CADERA_PIE, CADERA_SENTADO } from './lenador_piernas';
import { CICLICAS, POSES, type Pose } from './lenador_poses';
import { INCLINA_MAX, MANTA, TORSOS, VIVO } from './lenador_torso';
import { pon, tabla, type Edad } from './lenador_trazo';

export { FICHAS } from './lenador_fichas';
export { POSES, type Pose } from './lenador_poses';
export type { Edad, Ojos, Vista };

export interface OpcionesLenador {
  /** 'viejo' = barba gris, encorvado, camisa desteñida. 'erguido' = barba gris, derecho, camisa roja viva. */
  edad?: Edad;
  pose?: Pose;
  /** Las poses cíclicas (caminar, cargar, de_pie) dan la vuelta; las demás se quedan en su último cuadro. */
  cuadro?: number;
  /** Vista de la cabeza. Si no se da, la que pida el cuadro (casi siempre 'perfil'). */
  mira?: Vista;
  ojos?: Ojos;
  /** El aro emisivo del hilo en la muñeca derecha (P3.8 a P6.8): 3 × 2, abierto por abajo. */
  lazada?: boolean;
  espejo?: boolean;
  /** 'fondo' = todo menos el brazo de cerca; 'brazo' = solo ese brazo (para abrazar a alguien en medio). */
  capa?: 'todo' | 'fondo' | 'brazo';
  /** V15 A3: camisa y barba conservan su color (emisivo atenuado) aunque el ambiente lo apague todo (`gris`). */
  color?: boolean;
  remapa?: Uint8Array;
  emisivo?: boolean;
  disuelve?: number;
  /** Si se da, la caja ocupada se escribe aquí. */
  caja?: Caja;
}
export interface Anclas {
  /** Muñeca del brazo de cerca (donde va la lazada) y centro de cada palma. */
  munecaX: number; munecaY: number; palmaX: number; palmaY: number; lejosX: number; lejosY: number;
  /** Centro del pecho (de donde salen las luces) y centro de los ojos. */
  pechoX: number; pechoY: number; ojosX: number; ojosY: number;
}

const SIN: OpcionesLenador = {};
const CAJA: Caja = { x: 0, y: 0, w: 0, h: 0 };
const ANCLAS: Anclas = { munecaX: 0, munecaY: 0, palmaX: 0, palmaY: 0, lejosX: 0, lejosY: 0, pechoX: 0, pechoY: 0, ojosX: 0, ojosY: 0 };
const OP: OpcionesPegar = {};
// Lista de trabajo de una sola llamada (piezas con su esquina, sin voltear, respecto a los pies).
const PZ: string[][] = [], PX: number[] = [0, 0, 0, 0, 0, 0, 0, 0], PY: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
let n = 0, lazada = 0;
const A = { mx: 0, my: 0, px: 0, py: 0, lx: 0, ly: 0, cx: 0, cy: 0, ox: 0, oy: 0 };

function mete(p: Pieza, x: number, y: number): void { PZ[n] = p.m; PX[n] = x - p.ax; PY[n] = y - p.ay; n++; }

/** Calcula qué piezas van y dónde. Orden: brazo de lejos, piernas, torso, brazo de cerca, manta, cabeza, ojos. */
function armar(o: OpcionesLenador): void {
  const edad = o.edad ?? 'joven', pose = o.pose ?? 'de_pie', lista = POSES[pose];
  const k = Math.max(0, Math.floor(o.cuadro ?? 0));
  const c = lista[CICLICAS.has(pose) ? k % lista.length : Math.min(k, lista.length - 1)];
  const viejo = edad === 'viejo' ? 1 : 0;
  const inc = Math.min(INCLINA_MAX, (c.inc ?? 0) + viejo * 2), dy = c.dy ?? 0;
  const cadera = -(c.sent ? CADERA_SENTADO : CADERA_PIE), hy = cadera - 18 + dy + (inc >> 2);
  const cab = c.cab, vista = o.mira ?? c.vista ?? 'perfil', capa = o.capa ?? 'todo';
  const hx = -4 + inc, kx = 1 + inc + (cab ? cab[0] : 0) + (viejo && vista !== 'nuca' ? 1 : 0);
  const ky = cadera - 20 + dy + viejo + (inc >> 1) + (cab ? cab[1] : 0);
  n = 0;
  if (capa !== 'brazo') {
    mete(c.b.lejos[edad], hx + 7, hy - 1);
    mete(c.p[edad], 0, cadera);
    mete(TORSOS[c.t ?? 'frente'][inc][edad], 0, cadera + dy);
  }
  if (capa !== 'fondo') mete(c.b.cerca[edad], hx, hy);
  if (capa !== 'brazo') {
    if (c.manta) mete(MANTA, inc + c.manta[0], cadera - 21 + dy + c.manta[1]);
    const cz = (c.sinGorro && vista !== 'nuca' ? SIN_GORRO[vista] : CABEZAS[vista])[edad];
    mete(cz, kx, ky);
    if (vista !== 'nuca' && cz.ojos) {
      mete(PARCHES[vista][o.ojos ?? c.ojos ?? 'neutro'][edad], kx - cz.ax + cz.ojos[0], ky - cz.ay + cz.ojos[1]);
    }
  }
  lazada = o.lazada ? (c.laz ?? 1) : 0;
  A.mx = hx + c.b.muneca[0]; A.my = hy + c.b.muneca[1]; A.px = hx + c.b.palma[0]; A.py = hy + c.b.palma[1];
  A.lx = hx + 7 + c.b.palmaLejos[0]; A.ly = hy - 1 + c.b.palmaLejos[1];
  A.cx = 1 + (inc >> 1); A.cy = cadera - 12 + dy; A.ox = kx + (vista === 'tres' ? 2 : 5); A.oy = ky - 8;
}

export function lenador(l: Lienzo, x: number, y: number, o: OpcionesLenador = SIN): Caja {
  armar(o);
  x = Math.floor(x); y = Math.floor(y);
  const esp = o.espejo === true, c = o.caja ?? CAJA;
  OP.espejo = esp; OP.remapa = o.remapa ?? (o.color ? VIVO : undefined); OP.emisivo = o.emisivo; OP.disuelve = o.disuelve;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) {
    const m = PZ[i], w = m[0].length, px = esp ? x - PX[i] - w + 1 : x + PX[i], py = y + PY[i];
    pegar(l, m, px, py, OP);
    if (px < x0) x0 = px;
    if (py < y0) y0 = py;
    if (px + w > x1) x1 = px + w;
    if (py + m.length > y1) y1 = py + m.length;
  }
  if (lazada && !o.remapa && (o.capa ?? 'todo') !== (lazada === 1 ? 'fondo' : 'brazo')) {
    const lx = lazada === 1 ? A.mx : A.lx, ly = lazada === 1 ? A.my : A.ly, s = esp ? -1 : 1;
    // V15 B6: un aro abierto de 3 × 2 alrededor de la muñeca (nunca un nudo suelto sobre el torso).
    const ax = x + s * lx, ay = y + ly + 1, am = emi('y');
    punto(l, ax - 1, ay, am); punto(l, ax, ay, emi('t')); punto(l, ax + 1, ay, am); punto(l, ax - 1, ay + 1, am); punto(l, ax + 1, ay + 1, am);
  }
  c.x = x0; c.y = y0; c.w = x1 - x0; c.h = y1 - y0;
  return c;
}

/** Puntos de enganche, en coordenadas del mundo. OJO: sin `sal`, devuelve un objeto que se reutiliza. */
export function anclasLenador(x: number, y: number, o: OpcionesLenador = SIN, sal: Anclas = ANCLAS): Anclas {
  armar(o);
  const s = o.espejo ? -1 : 1;
  x = Math.floor(x); y = Math.floor(y);
  sal.munecaX = x + s * A.mx; sal.munecaY = y + A.my; sal.palmaX = x + s * A.px; sal.palmaY = y + A.py;
  sal.lejosX = x + s * A.lx; sal.lejosY = y + A.ly; sal.pechoX = x + s * A.cx; sal.pechoY = y + A.cy;
  sal.ojosX = x + s * A.ox; sal.ojosY = y + A.oy;
  return sal;
}

export interface Matriz { m: string[]; ax: number; ay: number }
const MATRICES = new Map<string, Matriz>();
/**
 * La figura entera como una sola matriz (mirando a la derecha) y su ancla (los pies). Con memoria por
 * edad, pose, cuadro, vista, ojos y capa. Pídela FUERA de `dibujar` o guárdala: la primera vez asigna.
 */
export function matrizLenador(o: OpcionesLenador = SIN): Matriz {
  const clave = [o.edad, o.pose, o.cuadro, o.mira, o.ojos, o.capa].join('|');
  let r = MATRICES.get(clave);
  if (r) return r;
  armar(o);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, PX[i]); y0 = Math.min(y0, PY[i]);
    x1 = Math.max(x1, PX[i] + PZ[i][0].length); y1 = Math.max(y1, PY[i] + PZ[i].length);
  }
  const g = tabla(x1 - x0, y1 - y0);
  for (let i = 0; i < n; i++) {
    PZ[i].forEach((fila, j) => { for (let q = 0; q < fila.length; q++) if (fila[q] !== '.') pon(g, PX[i] - x0 + q, PY[i] - y0 + j, fila[q]); });
  }
  r = { m: g.map((f) => f.join('')), ax: -x0, ay: -y0 };
  MATRICES.set(clave, r);
  return r;
}
