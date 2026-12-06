// Acto II (encargo V12b; V15 lote 07, A9 y B22), tercera parte: P2.5, el hambre. Cuatro vistas por corte: la olla y
// el estante (los dos detalles de V11a), el hogar en cerrado ×2 (él mete el último leño; la pila, vacía) y la cama en
// cerrado ×2: la cara de la niña y sus tres vahos, de mayor a menor, contra la pared oscura.
import type { Lienzo } from '../nucleo/tipos';
import { rect } from '../nucleo/bufer';
import { emi, remapa } from '../nucleo/paleta_cine';
import { acercar } from '../nucleo/zoom';
import { vahoUno } from '../efectos/vaho_humo';
import { dibujar as olla, type OpcionesOlla } from '../detalles/d_olla';
import { ALMOHADA, CAMA, HOGAR, interior, primerTermino, type EstadoInterior } from '../escenarios/cabana';
import { luciaNina, type OpcionesNina } from '../personajes/familia';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { LUMBRE_2, lumbreFria, luzOvalo } from './acto2_luz';

// ── P2.5 · 5 s · D y M ─────────────────────────────────────────────────────────────────────────────
// Se ve: un cucharón raspa una olla vacía. Un estante sin nada. El último leño entra a una lumbre mínima. La
//   niña, bajo un montón de mantas, apenas asoma la cara; sus vahos son cada vez más chicos y más lentos.
// Se entiende: no hay comida ni leña; la niña se apaga.
/**
 * Cortes (ms): la olla · el estante · el hogar · la cama. En el hogar: él, con el leño en la mano, da un paso, se agacha y
 * lo mete en la boca del hogar; el leño cae sobre la ceniza, la llama lo agradece un instante y él se endereza.
 */
export const G25 = { estante: 1100, hogar: 2000, mete: [2200, 2330], echa: 2450, prende: [2450, 2950], endereza: [2650, 2800], cama: 3000 };
/**
 * Los tres vahos de la niña (ms, fuerza): de mayor a menor y cada vez más espaciados (680 → 720 ms: el guion pide
 * 900 → 1 600, que no caben en los 2 s de la cama; se conserva que cada uno tarda más que el anterior).
 */
export const VAHOS_25: readonly (readonly [en: number, fuerza: number])[] = [[3020, 3], [3700, 2], [4420, 1]];
export const NINA_CAMA = { x: ALMOHADA.x + 3, y: CAMA.y }, PADRE_5 = { x: HOGAR.x + 26, y: 344 };
/** La boca de la niña acostada (el vaho sale de aquí hacia la izquierda y sube a la pared). */
export const BOCA_25 = { x: NINA_CAMA.x - 13, y: NINA_CAMA.y - 17 };
/** Los dos cerrados ×2: el hogar, con él delante y el sitio vacío de la leña; la cara de la niña, con la pared oscura arriba. */
export const HOGAR_CERCA = { x: 52, y: 312 }, CAMA_25 = { x: 138, y: 296 };
/** Dónde cae el leño: sobre la ceniza, bajo la llama. */
const CENIZA = { x: HOGAR.x - 6, y: HOGAR.y - 4 };
const V_OLLA: OpcionesOlla = { vista: 'olla' }, V_ESTANTE: OpcionesOlla = { vista: 'estante' };
const CASA: EstadoInterior = { t: 0, afuera: 'ventisca', mesa: 'no', mantas: 5, lena: 0, estante: false, escarcha: 0.5, primerTermino: false };
/**
 * B22, sin "caja" en la boca: la vuelta de bufanda de `en_cama` (un bloque amarillo junto a la boca) toma el color de la
 * manta, que así le llega al mentón. Las mejillas, pálidas (`palida` de familia.ts: N → C, s → w). El ojo, cerrado.
 * P2.6 y P2.7 usan las mismas tablas (`color`, cuando la cara va de cerca con el ojo abierto).
 */
export const SIN_CAJA = { palida: remapa({ N: 'C', s: 'w', y: 'D', o: 'u' }), color: remapa({ y: 'D', o: 'u' }) };
const HIJA: OpcionesNina = { pose: 'en_cama', cuadro: 0, espejo: true, remapa: SIN_CAJA.palida };
const EL: OpcionesLenador = { pose: 'inclinarse', cuadro: 0, espejo: true, ojos: 'angustia' };

/** El leño (12 × 3, corteza con su luz arriba y la punta cortada clara); `brasa`: ya en el fuego, con el borde encendido debajo. */
function leno(l: Lienzo, x: number, y: number, brasa: boolean): void {
  rect(l, x, y, 12, 3, 'm'); rect(l, x, y, 12, 1, 't'); rect(l, x, y + 2, 12, 1, 'c'); rect(l, x + 11, y, 1, 3, 'C');
  if (brasa) { rect(l, x + 1, y + 3, 10, 1, emi('o')); rect(l, x + 3, y + 2, 3, 1, emi('t')); }
}

/** El hogar: él mete el último leño. */
function hogar(l: Lienzo, t: number): void {
  CASA.t = t;
  interior(l, CASA);
  EL.cuadro = t < G25.mete[0] || t >= G25.endereza[1] ? 0 : t < G25.mete[1] || t >= G25.endereza[0] ? 1 : 2;
  rect(l, 62, 310, 2, 20, 'c'); rect(l, 90, 310, 2, 20, 'c');           // las estacas de la leña, sin un leño entre ellas
  lenador(l, PADRE_5.x, PADRE_5.y, EL);
  const a = anclasLenador(PADRE_5.x, PADRE_5.y, EL);
  if (t < G25.echa) leno(l, a.palmaX - 11, a.palmaY - 1, false);         // en la mano, la punta hacia el fuego
  else leno(l, CENIZA.x, CENIZA.y, true);
  primerTermino(l);
  const aviva = t >= G25.prende[0] && t < G25.prende[1];
  lumbreFria(l, t, LUMBRE_2['P2.5'].radio + (aviva ? 5 : 0), aviva ? 1 : LUMBRE_2['P2.5'].tamano, 1);
  luzOvalo(l, a.ojosX, a.ojosY + 2, 7, 7, 3);                          // su cara (B1)
  acercar(l, HOGAR_CERCA.x, HOGAR_CERCA.y);
}

/** La cama: la cara de la niña, a luz 3, y sus vahos contra la pared, que se queda a oscuras. */
function cama(l: Lienzo, t: number): void {
  CASA.t = t;
  interior(l, CASA);
  luciaNina(l, NINA_CAMA.x, NINA_CAMA.y, HIJA);
  primerTermino(l);
  lumbreFria(l, t, LUMBRE_2['P2.5'].radio, LUMBRE_2['P2.5'].tamano, 1);
  luzOvalo(l, NINA_CAMA.x - 20, NINA_CAMA.y - 6, 26, 9, 2);            // lo poco que se ve del montón de mantas
  luzOvalo(l, NINA_CAMA.x - 6, NINA_CAMA.y - 10, 9, 8, 3);             // su cara
  for (let i = 0; i < VAHOS_25.length; i++) vahoUno(l, BOCA_25.x, BOCA_25.y, t - VAHOS_25[i][0], VAHOS_25[i][1], -1);
  acercar(l, CAMA_25.x, CAMA_25.y);
}

export function dibujarP25(l: Lienzo, t: number): void {
  if (t < G25.estante) olla(l, t, V_OLLA);
  else if (t < G25.hogar) olla(l, 1500 + (t - G25.estante), V_ESTANTE);
  else if (t < G25.cama) hogar(l, t);
  else cama(l, t);
}
