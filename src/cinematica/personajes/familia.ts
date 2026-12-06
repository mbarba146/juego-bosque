// La familia a escala M (encargo V05). API para los ensambladores:
//   luciaNina(l, x, y, { pose, cuadro, ojos, punta, mejillas, espejo }) → caja ocupada
//   luciaAdulta(l, x, y, { …, emisivo: true })   (emisivo = "sin teñir": el ambiente gris no toca sus colores)
//   esposa(l, x, y, { pose, cuadro, ojos })      chal(l, x, y, modo, cuadro)      bufandaPunta(l, x, y, cuadro)
//   anclasFamilia(quien, x, y, opciones) → mano, la otra mano, nudo de la bufanda, ojo y coronilla
// (x, y) = el suelo entre los pies. Miran a la derecha; `espejo` las voltea.
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { remapa } from '../nucleo/paleta_cine';
import type { Caja, Lienzo } from '../nucleo/tipos';
import { PUNTAS } from './bufanda';
import { CHAL } from './chal';
import { OJOS_ESPOSA } from './esposa';
import { ESPOSA_TODO } from './esposa_2';
import type { Cuadro } from './familia_trazo';
import { OJOS_ADULTA } from './lucia_adulta';
import { ADULTA_TODO } from './lucia_adulta_2';
import { OJOS_NINA } from './lucia_nina';
import { NINA_TODO } from './lucia_nina_2';

export { FICHAS } from './familia_fichas';
export { VAIVEN } from './bufanda';
export type PoseNina = keyof typeof NINA_TODO;
export type PoseAdulta = keyof typeof ADULTA_TODO;
export type PoseEsposa = keyof typeof ESPOSA_TODO;
export type OjosNina = keyof typeof OJOS_NINA;
export type OjosAdulta = keyof typeof OJOS_ADULTA;
export type OjosEsposa = keyof typeof OJOS_ESPOSA;
export const POSES_NINA: Record<PoseNina, Cuadro[]> = NINA_TODO;
export const POSES_ADULTA: Record<PoseAdulta, Cuadro[]> = ADULTA_TODO;
export const POSES_ESPOSA: Record<PoseEsposa, Cuadro[]> = ESPOSA_TODO;
export type OpcionesNina = OpcionesFamilia<PoseNina, OjosNina>;
export type OpcionesAdulta = OpcionesFamilia<PoseAdulta, OjosAdulta>;
export type OpcionesEsposa = OpcionesFamilia<PoseEsposa, OjosEsposa>;
export type Quien = 'nina' | 'adulta' | 'esposa';
/** Las poses que dan la vuelta; las demás se quedan en su último cuadro. */
export const CICLICAS: ReadonlySet<string> = new Set(['de_pie', 'correr', 'caminar', 'andar', 'mover_olla', 'comer', 'toser']);

/** Mejillas de la niña: sin color (hambre, P2.5) y encendidas (cuando come, P3.10). */
const MEJILLAS = { normal: undefined, palida: remapa({ N: 'C', s: 'w' }), color: remapa({ N: 'e' }) };

export interface OpcionesFamilia<P extends string = string, O extends string = string> {
  pose?: P;
  cuadro?: number;
  ojos?: O;
  /** Cuadro de la punta de la bufanda (0..6, ver `bufanda.ts`); −1 = no pintarla. Por defecto 0. */
  punta?: number;
  mejillas?: keyof typeof MEJILLAS;
  espejo?: boolean;
  /** Color puro: ni la luz ni el tinte del ambiente la tocan (Lucía adulta entre los grises). */
  emisivo?: boolean;
  remapa?: Uint8Array;
  disuelve?: number;
  caja?: Caja;
}
export interface AnclasFamilia {
  manoX: number; manoY: number; lejosX: number; lejosY: number; nudoX: number; nudoY: number;
  ojoX: number; ojoY: number; coronillaX: number; coronillaY: number;
}
const TABLAS: Record<Quien, Record<string, Cuadro[]>> = { nina: NINA_TODO, adulta: ADULTA_TODO, esposa: ESPOSA_TODO };
const PARCHES: Record<Quien, Record<string, string[]>> = { nina: OJOS_NINA, adulta: OJOS_ADULTA, esposa: OJOS_ESPOSA };
const SIN: OpcionesFamilia<never, never> = {}, OP: OpcionesPegar = {};
const CAJA: Caja = { x: 0, y: 0, w: 0, h: 0 };
const ANCLAS: AnclasFamilia = { manoX: 0, manoY: 0, lejosX: 0, lejosY: 0, nudoX: 0, nudoY: 0, ojoX: 0, ojoY: 0, coronillaX: 0, coronillaY: 0 };
let x0 = 0, y0 = 0, x1 = 0, y1 = 0;

function cuadroDe(quien: Quien, o: OpcionesFamilia): Cuadro {
  const t = TABLAS[quien], pose = o.pose ?? 'de_pie', lista = t[pose] ?? t.de_pie;
  const k = Math.max(0, Math.floor(o.cuadro ?? 0));
  return lista[CICLICAS.has(pose) ? k % lista.length : Math.min(k, lista.length - 1)];
}
/** Pega una matriz cuya esquina está a (dx, dy) de (x, y) sin voltear, y agranda la caja. */
function pon(l: Lienzo, m: string[], x: number, y: number, dx: number, dy: number, esp: boolean): void {
  const w = m[0].length, px = esp ? x - dx - w + 1 : x + dx, py = y + dy;
  pegar(l, m, px, py, OP);
  if (px < x0) x0 = px;
  if (py < y0) y0 = py;
  if (px + w > x1) x1 = px + w;
  if (py + m.length > y1) y1 = py + m.length;
}
function prepara(o: OpcionesFamilia): boolean {
  OP.espejo = o.espejo === true; OP.emisivo = o.emisivo; OP.disuelve = o.disuelve;
  OP.remapa = o.remapa ?? MEJILLAS[o.mejillas ?? 'normal'];
  return OP.espejo;
}

/** Pinta un cuadro ya elegido (lo usan también los dúos de `familia_duos.ts`). */
export function pintaCuadro(l: Lienzo, c: Cuadro, parches: Record<string, string[]>, x: number, y: number, o: OpcionesFamilia): Caja {
  const esp = prepara(o), caja = o.caja ?? CAJA;
  x = Math.floor(x); y = Math.floor(y);
  x0 = 1e9; y0 = 1e9; x1 = -1e9; y1 = -1e9;
  pon(l, c.m, x, y, -c.ax, -c.ay, esp);
  const ojos = o.ojos === undefined || !c.ojos ? undefined : parches[o.ojos];
  if (ojos) pon(l, ojos, x, y, c.ojo[0], c.ojo[1], esp);
  const punta = c.punta ? (o.punta ?? 0) : -1;
  if (punta >= 0) { const p = PUNTAS[punta % PUNTAS.length]; pon(l, p.m, x, y, c.nudo[0] - p.ax, c.nudo[1] - p.ay, esp); }
  caja.x = x0; caja.y = y0; caja.w = x1 - x0; caja.h = y1 - y0;
  return caja;
}
const pinta = (quien: Quien, l: Lienzo, x: number, y: number, o: OpcionesFamilia): Caja => pintaCuadro(l, cuadroDe(quien, o), PARCHES[quien], x, y, o);

export function luciaNina(l: Lienzo, x: number, y: number, o: OpcionesNina = SIN): Caja {
  return pinta('nina', l, x, y, o);
}
export function luciaAdulta(l: Lienzo, x: number, y: number, o: OpcionesAdulta = SIN): Caja {
  return pinta('adulta', l, x, y, o);
}
export function esposa(l: Lienzo, x: number, y: number, o: OpcionesEsposa = SIN): Caja {
  return pinta('esposa', l, x, y, o);
}
/** La punta suelta (p. ej. sobre el hombro de él en el abrazo): (x, y) = el nudo, de `anclasFamilia`. */
export function bufandaPunta(l: Lienzo, x: number, y: number, cuadro = 0, o: OpcionesFamilia = SIN): void {
  const p = PUNTAS[Math.max(0, cuadro) % PUNTAS.length], esp = prepara(o);
  pon(l, p.m, Math.floor(x), Math.floor(y), -p.ax, -p.ay, esp);
}
/**
 * El chal como objeto. `cae` (5 cuadros, P2.3): (x, y) = el piso donde queda, bajo el borde de la cama.
 * `viento` (4, cíclico, P2.4 y P7.6): (x, y) = el nudo en la cruz; ondea hacia +x.
 */
export function chal(l: Lienzo, x: number, y: number, modo: 'cae' | 'viento', cuadro = 0, o: OpcionesFamilia = SIN): void {
  const lista = CHAL[modo], k = Math.max(0, Math.floor(cuadro));
  const p = lista[modo === 'viento' ? k % lista.length : Math.min(k, lista.length - 1)], esp = prepara(o);
  pon(l, p.m, Math.floor(x), Math.floor(y), -p.ax, -p.ay, esp);
}
/** Puntos de enganche en coordenadas del mundo. OJO: sin `sal`, devuelve un objeto que se reutiliza. */
export function anclasFamilia(quien: Quien, x: number, y: number, o: OpcionesFamilia = SIN, sal: AnclasFamilia = ANCLAS): AnclasFamilia {
  const c = cuadroDe(quien, o), s = o.espejo ? -1 : 1;
  x = Math.floor(x); y = Math.floor(y);
  sal.manoX = x + s * c.mano[0]; sal.manoY = y + c.mano[1]; sal.lejosX = x + s * c.manoL[0]; sal.lejosY = y + c.manoL[1];
  sal.nudoX = x + s * c.nudo[0]; sal.nudoY = y + c.nudo[1]; sal.ojoX = x + s * c.ojo[0]; sal.ojoY = y + c.ojo[1];
  sal.coronillaX = x + s * c.coronilla[0]; sal.coronillaY = y + c.coronilla[1];
  return sal;
}
