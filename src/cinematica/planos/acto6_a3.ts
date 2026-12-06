// Acto VI · El hambre (encargo V12f; V15 lote 10, R14), tercera parte: P6.4 (sed y frío, el contraplano de P3.4).
// V15 (R15): P6.5 se retiró (era abstracto); lo que contaba, el hilo que aviva la brasa, abre ahora P6.6.
import type { Lienzo } from '../nucleo/tipos';
import { pegar, rect } from '../nucleo/bufer';
import { luzBase, luzCaja, luzRedonda } from '../nucleo/luz';
import { entre, paso } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { lumbre, luzLumbre, type OpcionesLumbre } from '../efectos/lumbre';
import { vahoUno } from '../efectos/vaho_humo';
import { ALMOHADA, CAMA, HOGAR, HUECO_VENTANA, interior, SUELO_Y, type EstadoInterior } from '../escenarios/cabana';
import { luciaNina, type OpcionesNina } from '../personajes/familia';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, caballero, type OpcionesNegro } from '../personajes/negro';
import { venado } from '../personajes/venado';
import { subir, vineta6 } from './acto6_a_comun';

// ── P6.4 · 5 s · M lateral, interior (viñeta) ──────────────────────────────────────────────────────
// Se ve: en cuanto el hombre le da la espalda, la figura negra agarra el vaso con las dos manos, que le
//   tiemblan, y bebe de un trago; se abraza a sí misma y tirita. Cuando el hombre se vuelve, la figura ya está
//   derecha, con el vaso sostenido con dos dedos.
// Se entiende: no pedía por cortesía: tenía sed y frío de verdad, y lo escondía.
// V15 (R14): general (los dos de frente; él le da la espalda) → cerrado (×2) sobre el visitante, grande, a la izquierda y DE
//   ESPALDAS al hombre (mira a la lumbre, que es la luz que manda): agarra el vaso a dos manos y bebe de golpe, tirita →
//   general: el hombre se vuelve y el visitante ya está derecho, con el vaso entre dos dedos. Aire entre los dos.
/** Golpes (ms): los dos de frente · el hombre le da la espalda · corte a cerrado: agarra el vaso en el regazo · bebe de un trago · vacío · lo deja en el suelo y se abraza, tirita · se endereza en 2 cuadros · corte a general · el hombre se vuelve. */
export const G64 = {
  espalda: 450, cerrado: 750, bebe: 1100, vacio: 1450, deja: 1700, tirita: 1800, derecho: [3250, 3330], general: 3450, vuelve: 3550,
  quita: [900, 1500, 2100, 2700],
};
/** Encuadre cerrado: la lumbre a la izquierda, el visitante en medio y la espalda del hombre asomando por la derecha. */
export const CERRADO_64 = { x: 68, y: 318 };
const CASA: EstadoInterior = { t: 0, afuera: 'ventisca', mesa: 'no', mantas: 4, lena: 0, estante: false, escarcha: 0.6, puerta: 0, primerTermino: false };
/** Dónde se sienta (el ancla `asiento`; no se mueve aunque se vuelva): la cara y el vaso, ante la boca negra del hogar. */
const ASIENTO = 60, PISO_V = SUELO_Y + 8, HOMBRE_X = 116, VENADO_64 = { x: 100, y: SUELO_Y + 6 };
const VISITA: OpcionesNegro = { filo: -1, filoClave: 'd' };
const EL: OpcionesLenador = { pose: 'manta', cuadro: 0, espejo: true, ojos: 'neutro' };
const HIJA: OpcionesNina = { pose: 'en_cama', cuadro: 0, espejo: true, mejillas: 'palida' };
const LLAMA: OpcionesLumbre = { tamano: 1, roja: true };
/** El vaso, claro contra el saco negro: borde `j`/`a`, brillo `x`, agua `f`. Vacío, se ve el saco a través. */
const VASO_CLARO = ['j....j', 'a....a', 'affffa', 'axfffa', 'axfffa', 'affffa', 'affffa', 'affffa', '.aaaa.'];
const VASO_CLARO_VACIO = ['j....j', 'a....a', 'a....a', 'ax...a', 'ax...a', 'a....a', 'a....a', 'a....a', '.aaaa.'];

/** Qué hace el visitante a los `t` ms: pose, si mira a la lumbre (de espaldas al hombre) y dónde está el vaso. */
function visitante(t: number): { pose: string; espalda: boolean; vaso: 0 | 1 | 2 | 3 } {   // vaso: 0 suelo, 1 lleno, 2 vacío, 3 apretado al pecho
  if (t < G64.cerrado) return SAL.pose = 'sentado_vaso', SAL.espalda = false, SAL.vaso = 1, SAL;
  if (t < G64.derecho[0]) {
    SAL.espalda = true;
    if (t < G64.bebe) { SAL.pose = 'tirita_a'; SAL.vaso = 3; }                                        // lo agarra a dos manos, contra el pecho
    else if (t < G64.deja) { SAL.pose = 'bebe'; SAL.vaso = t < G64.vacio ? 1 : 2; }
    else if (t < G64.tirita) { SAL.pose = 'sentado'; SAL.vaso = 0; }
    else { SAL.pose = paso(t, 83, 2) ? 'tirita_b' : 'tirita_a'; SAL.vaso = 0; SAL.espalda = false; }   // se encoge hacia la pared: el vaho, sobre oscuro
    return SAL;
  }
  SAL.espalda = false; SAL.pose = t < G64.derecho[1] ? 'sentado' : 'sentado_vaso'; SAL.vaso = t < G64.derecho[1] ? 0 : 2;
  return SAL;
}
const SAL: { pose: string; espalda: boolean; vaso: 0 | 1 | 2 | 3 } = { pose: '', espalda: false, vaso: 0 };

export function dibujarP64(l: Lienzo, t: number): void {
  CASA.t = t;
  interior(l, CASA);
  luciaNina(l, ALMOHADA.x + 3, CAMA.y, HIJA);
  rect(l, ASIENTO - 10, PISO_V - 6, 20, 6, 'm'); rect(l, ASIENTO - 10, PISO_V - 6, 20, 1, 'r');   // su banquito
  venado(l, 'tendido', VENADO_64.x, VENADO_64.y);
  // el hombre, al fondo: de frente; le da la espalda (mira a la cama) y se quita la manta; se vuelve con ella en las manos
  const deEspaldas = t >= G64.espalda && t < G64.vuelve;
  let k = 0;
  while (k < 4 && t >= G64.quita[k]) k++;
  EL.espejo = !deEspaldas; EL.cuadro = k; EL.mira = deEspaldas ? 'nuca' : 'perfil';
  lenador(l, HOMBRE_X, SUELO_Y, EL);
  // el visitante: compuesto mientras lo miran; a solas, de espaldas al hombre, con ansia; tiemblan las manos al agarrar y beber
  const v = visitante(t), esp = v.espalda, solo = esp && t < G64.vacio;   // tiemblan al agarrar y al beber
  const dx = solo ? paso(t, 83, 2) * (esp ? -1 : 1) : 0;
  VISITA.espejo = esp; VISITA.filo = esp ? 1 : -1;                                                 // el filo de lumbre, siempre del lado del fuego
  const x = ASIENTO + (esp ? -15 : 15) + dx;
  const q = caballero(l, v.pose, x, PISO_V, VISITA);
  if (v.pose === 'bebe') {                                                                          // el trago: el borde en los labios, el agua se acaba
    const b = ancla(q, 'boca', x, PISO_V, esp), gx = b[0] - 7, gy = b[1] - 1, n = Math.round(6 * (1 - entre(t, G64.bebe + 80, G64.vacio)));
    pegar(l, VASO_CLARO_VACIO, gx, gy);
    if (n > 0) rect(l, gx + 1, gy + 8 - n, 4, n, 'f');
  } else if (v.vaso === 3) {                                                                        // claro contra el saco negro
    const c = ancla(q, 'pecho', x, PISO_V, esp);
    pegar(l, VASO_CLARO, c[0] - 6, c[1] - 5);
  } else if (v.vaso === 1 || v.vaso === 2) {                                                        // en la mano que actúa
    const m = ancla(q, 'mano', x, PISO_V, esp);
    pegar(l, v.vaso === 1 ? VASO_CLARO : VASO_CLARO_VACIO, m[0] - 3, m[1] - 8);
  } else if (v.vaso === 0) pegar(l, VASO_CLARO_VACIO, ASIENTO - 26, PISO_V - 9);                    // vacío, en el suelo
  luzBase(l, 2);
  luzRedonda(l, HOGAR.x, HOGAR.y - 8, 150, 3);
  luzLumbre(l, HOGAR.x, HOGAR.y - 8, 70, t);                                                        // la lumbre manda: radio 70, como en P3.2
  lumbre(l, HOGAR.x, HOGAR.y, t, LLAMA);
  luzCaja(l, HUECO_VENTANA.x, HUECO_VENTANA.y, HUECO_VENTANA.w, HUECO_VENTANA.h, 3);
  if (v.pose.startsWith('tirita')) {                                                                // tirita: el aliento se le escapa en vahos cortos
    const b = ancla(q, 'boca', x, PISO_V, esp);
    vahoUno(l, b[0] + 2, b[1], (t - G64.tirita) % 520, 2, 1);
  }
  if (t >= G64.cerrado && t < G64.general) acercar(l, CERRADO_64.x, CERRADO_64.y);
  else subir(l);
  vineta6(l);
}
