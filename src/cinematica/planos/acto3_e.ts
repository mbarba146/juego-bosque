// Acto III (encargo V12c), quinta parte: P3.9 (se va) y P3.10 (el verde tapa la nieve).
import type { Lienzo } from '../nucleo/tipos';
import { rect } from '../nucleo/bufer';
import { luzCaja, luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, mezcla, paso, suave } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { nieveEntra } from '../efectos/nieve';
import { humoNegro, vaho, type OpcionesVaho } from '../efectos/vaho_humo';
import { BANCO_1, HOGAR, HUECO_PUERTA, HUECO_VENTANA, interior, MESA, primerTermino, PUERTA, SUELO_Y, type EstadoInterior } from '../escenarios/cabana';
import { anclasFamilia, luciaNina, type OpcionesNina } from '../personajes/familia';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, caballero, disolver, POSES_CABALLERO, type OpcionesNegro } from '../personajes/negro';
import { objeto } from '../personajes/objetos_2';
import { espeton, venado } from '../personajes/venado';
import { BAJA_15 } from './acto1_c';
import { banquito, vasoPiso } from './acto3_b';
import { DE_PIE_7 } from './acto3_d';
import { casa, lumbreTrato, luzNina, luzVano, NEGRO, VENADO } from './acto3_luz';

// ── P3.9 · 4 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la figura negra, de pie y otra vez altísima, inclina la cabeza y sale por la puerta. En la ventisca se
//   deshace como humo. La puerta se cierra sola. Dentro quedan el venado, la manta doblada en el banco y el vaso
//   vacío en el piso. En el pecho de la figura, al salir, brilla un punto dorado.
// Se entiende: se fue por donde vino, dejó el venado y se llevó la luz.
/** Golpes (ms): de pie, inclina la cabeza · va hacia la puerta, que se abre · en el vano se deshace en 8 pasos · la puerta
 *  se cierra sola · él se mira la muñeca. Todo antes del fundido de salida (800 ms, desde 3200). */
export const G39 = { inclina: [250, 700], va: [800, 1800], abre: [900, 1300], humo: [1850, 2500], cierra: [2550, 2850], muneca: [2850, 2950, 3050] };
/** Él, de pie a la derecha de las astas del venado tendido (B26: antes se paraba encima), donde acabó P3.7 (r1). */
export const EL_39 = DE_PIE_7;
const VISITA: OpcionesNegro = { filo: -1, filoClave: 'd' };
const EL: OpcionesLenador = { pose: 'de_pie', lazada: true, ojos: 'neutro' };
const EN_VANO = POSES_CABALLERO.sale_1, ORO = emi('y'), ORO_2 = emi('t');

// FALTA: no hay objeto "manta doblada" (pedido a V07): son tres franjas con los colores de la manta de V04.
/** La manta, doblada sobre el banco bajo. */
function mantaDoblada(l: Lienzo): void {
  const x = NEGRO.x - 24, y = NEGRO.y - 6;                               // sobre el tablero del banquito
  rect(l, x, y, 18, 5, 'D'); rect(l, x, y + 2, 18, 1, 'C'); rect(l, x, y + 4, 18, 1, 'u'); rect(l, x + 17, y, 1, 5, 'u');
}

export function dibujarP39(l: Lienzo, t: number): void {
  const abre = t < G39.cierra[0] ? Math.round(3 * entre(t, G39.abre[0], G39.abre[1])) : 3 - Math.round(3 * entre(t, G39.cierra[0], G39.cierra[1]));
  casa(l, t, abre, true);
  banquito(l); mantaDoblada(l); vasoPiso(l, false);
  const va = entre(t, G39.va[0], G39.va[1]), x = Math.round(mezcla(NEGRO.x + 6, PUERTA.x, va)), y = Math.round(mezcla(SUELO_Y, PUERTA.y, va));
  const h = entre(t, G39.humo[0], G39.humo[1]);
  let px = 0, py = 0;
  if (h <= 0) {
    const pose = t >= G39.inclina[0] && t < G39.inclina[1] ? 'inclina' : va <= 0 ? 'de_pie' : va < 1 ? (paso(t, 170, 2) ? 'sale_2' : 'sale_1') : 'sale_1';
    const p = ancla(caballero(l, pose, x, y, VISITA), 'pecho', x, y);
    px = p[0]; py = p[1];
    luzRedonda(l, px, py - 22, 8, 3);                                     // la cara, pálida, arriba de la luz de la lumbre
  } else if (h < 1) {
    disolver(l, EN_VANO, x, y, Math.round(h * 8), 'humo', 1);
    const p = ancla(EN_VANO, 'pecho', x, y);
    px = p[0] + Math.round(h * 5); py = p[1] - Math.round(h * 4);
  }
  venado(l, 'tendido', VENADO.x, VENADO.y);
  // el hombre: de pie donde cerró el trato, con la lazada en la muñeca; lo sigue con la cara y al final se la mira
  let k = -1;
  while (k < 2 && t >= G39.muneca[k + 1]) k++;
  EL.espejo = x < EL_39.x; EL.pose = k < 0 ? 'de_pie' : 'mirar_muneca'; EL.cuadro = Math.max(0, k);
  lenador(l, EL_39.x, EL_39.y, EL);
  primerTermino(l);
  lumbreTrato(l, t, 80, 1);
  luzVano(l, abre);
  luzNina(l, 3, 15);
  if (abre > 0) nieveEntra(l, HUECO_PUERTA.x + 6, SUELO_Y - 2, t, 0.6, -1, 50);
  if (h > 0) humoNegro(l, x, y, t, h, 20, 20, 74);
  if (py > 0 && h < 0.85) {                                               // el punto dorado que se lleva en el pecho
    luzRedonda(l, px, py, 9, 3);
    rect(l, px - 1, py - 1, 2, 2, ORO); rect(l, px - 2, py - 1, 1, 2, ORO_2); rect(l, px + 1, py - 1, 1, 2, ORO_2);
    rect(l, px - 1, py - 2, 2, 1, ORO_2); rect(l, px - 1, py + 1, 2, 1, ORO_2);
  }
}

// ── P3.10 · 5 s · M lateral, general y dos cerrados ────────────────────────────────────────────────
// Se ve: carne asándose en la lumbre, que arde grande. La niña, sentada, come; le vuelve el color a las mejillas
//   y su vaho es fuerte. El hombre la mira comer. Con el último bocado, deja de nevar en la ventana y el hielo
//   del vidrio se derrite. Afuera, el verde avanza sobre la nieve de izquierda a derecha, parejo, como una mano
//   de pintura, hasta cubrirlo todo.
// Se entiende: la niña se salvó; el invierno no se va solo: algo lo tapa de golpe.
/**
 * Golpes (ms): general de la cena (1 s) · cerrado ×2 de la lumbre grande, él y ella comiendo (el último bocado) · corte al
 * cerrado ×2 de la ventana (F9: «sí, cerrado sobre la ventana»): nieva y deja de nevar · el hielo se retira · el verde cruza
 * el vidrio de izquierda a derecha · su luz llena el cuarto (la salida, blanca, sale de la ventana).
 */
export const G310 = { mesa: 1000, bocado: 1800, ventana: 2000, escampa: 2350, hielo: [2450, 3250], verde: [3250, 4350] };
/** Los dos cerrados: la cena (la lumbre a la izquierda, ella a la derecha, él en medio) y la ventana entera. */
export const MESA_310 = { x: 75, y: 318 }, VENTANA_310 = { x: HUECO_VENTANA.x + 17, y: HUECO_VENTANA.y + 25 };
const COMIDA: EstadoInterior = { t: 0, afuera: 'nevada', mesa: 'centro', mantas: 4, lena: 0, estante: false, olla: false, escarcha: 0.6, copos: undefined, pintado: 0, primerTermino: false };
const HIJA: OpcionesNina = { pose: 'comer', mejillas: 'color', ojos: 'sonrie' };
const PADRE: OpcionesLenador = { pose: 'sentado', lazada: true, ojos: 'neutro' };
const ALIENTO: OpcionesVaho = { intervalo: 1100, fuerza: 3, dir: 1, desfase: 200 };

export function dibujarP310(l: Lienzo, t: number): void {
  const general = t < G310.mesa, ventana = t >= G310.ventana;
  l.cam.y = general ? BAJA_15 : 0;
  const verde = entre(t, G310.verde[0], G310.verde[1]);
  COMIDA.t = t; COMIDA.copos = t >= G310.escampa ? 0 : undefined;
  COMIDA.escarcha = 0.6 * (1 - entre(t, G310.hielo[0], G310.hielo[1])); COMIDA.pintado = verde;
  if (general) rect(l, 0, 448, 207, BAJA_15, 'c');
  interior(l, COMIDA);

  PADRE.ojos = t >= G310.bocado ? 'sonrie' : 'neutro';
  lenador(l, BANCO_1.x, SUELO_Y, PADRE);
  const come = t < G310.bocado;
  HIJA.pose = come ? 'comer' : 'sentada'; HIJA.cuadro = come ? paso(t, 200, 4) : paso(t, 500, 2);
  luciaNina(l, MESA.x + 4, SUELO_Y, HIJA);
  objeto(l, come ? 'plato_lleno' : 'plato', MESA.x + 18, MESA.y);
  primerTermino(l);
  lumbreTrato(l, t, 120, 2, verde > 0.5 ? 2 : 1);
  espeton(l, HOGAR.x, HOGAR.y + 2);                                       // la carne, delante de la llama (si no, la llama la tapa)
  const v = HUECO_VENTANA;
  luzCaja(l, v.x, v.y, v.w, v.h, 4);
  if (verde > 0) luzRedonda(l, v.x + (v.w >> 1), v.y + (v.h >> 1), 26 + suave(verde) * 34, 4);   // la luz de la ventana empieza a llenar el cuarto
  const a = anclasFamilia('nina', MESA.x + 4, SUELO_Y, HIJA);
  vaho(l, a.ojoX + 6, a.ojoY + 4, t, ALIENTO);
  if (general) { for (let k = 0; k < 4; k++) luzCaja(l, 0, 418 + k * 8, 207, 80, 0); return; }   // el piso se pierde en lo oscuro, abajo
  if (ventana) acercar(l, VENTANA_310.x, VENTANA_310.y);
  else acercar(l, MESA_310.x, MESA_310.y);
}
