// Acto III (encargo V12c), segunda parte: P3.3 (el agua, plano detalle de V11a) y P3.4 (la manta).
import type { Lienzo } from '../nucleo/tipos';
import { camX, camY, pegar, punto, rect, sprite } from '../nucleo/bufer';
import { ALTO, ANCHO } from '../nucleo/tipos';
import { luzRedonda } from '../nucleo/luz';
import { acercar } from '../nucleo/zoom';
import { vahoUno } from '../efectos/vaho_humo';
import { dibujar as dibujarVaso } from '../detalles/d_vaso';
import { primerTermino, SUELO_Y } from '../escenarios/cabana';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { caballero, MANTA, type OpcionesNegro, type Pose } from '../personajes/negro';
import { objeto } from '../personajes/objetos_2';
import { venado } from '../personajes/venado';
import { DE_PIE } from './acto3_a';
import { ALZA, casa, lumbreTrato, luzNina, NEGRO, VENADO } from './acto3_luz';

// ── P3.3 · 4 s · D ─────────────────────────────────────────────────────────────────────────────────
// Se ve: una mano curtida llena un vaso con agua de una jarra. Se lo acerca a una mano enguantada de negro,
//   de puño blanco, que lo toma con dos dedos.
// Se entiende: pidió agua y se la dieron.
/** Golpes: los de `TIEMPOS_VASO` (el chorro · lleno · se acerca · la pinza · lo toma). El detalle trae su luz; va volteado (r1). */
export function dibujarP33(l: Lienzo, t: number): void {
  dibujarVaso(l, t);
  voltear(l);
}

/** Voltea el cuadro en horizontal, en el sitio (V15 r1: en el acto III el visitante está a la izquierda y el hombre a la
 *  derecha, y los detalles P3.3 y P3.8 traen la manga roja por la izquierda: volteados, respetan el eje de los generales). */
export function voltear(l: Lienzo): void {
  for (let y = 0; y < ALTO; y++) for (let a = y * ANCHO, b = a + ANCHO - 1; a < b; a++, b--) {
    const v = l.pix[a], n = l.luz[a];
    l.pix[a] = l.pix[b]; l.pix[b] = v; l.luz[a] = l.luz[b]; l.luz[b] = n;
  }
}

/**
 * El banquito del visitante (V15 B10; corta: sin travesaño, que con las dos patas rectas se leía como una letra): taburete
 * de tres patas en tres cuartos, las dos de delante abiertas hacia fuera y la de atrás, más corta, entre ellas.
 */
export function banquito(l: Lienzo): void {
  const x = NEGRO.x - 24, y = NEGRO.y - 1, h = SUELO_Y - y;
  rect(l, x + 7, y + 2, 2, h - 4, 'c');                                    // la pata de atrás
  for (let j = 2; j < h; j++) { const d = j > (h + 1) >> 1 ? 1 : 0; rect(l, x + 2 - d, y + j, 2, 1, 'c'); rect(l, x + 12 + d, y + j, 2, 1, 'c'); }
  rect(l, x, y, 16, 2, 'r'); rect(l, x, y, 16, 1, 't');
}
const PUNTA = new Uint8Array(10);
/** corta C: una pose propia del acto (no está en `POSES_CABALLERO`), pintada como `caballero`: sin espejo, filo y manta. */
function suelta(l: Lienzo, p: Pose, x: number, y: number, o: OpcionesNegro): Pose {
  for (let k = 0; k < (o.manta ? 2 : 1); k++) {
    const q = k ? MANTA : p, s = sprite(q.m), x0 = x - q.ax, y0 = y - q.ay;
    pegar(l, q.m, x0, y0);
    if (o.filo === -1) for (let v = 0; v < s.h; v++) for (let u = 0; u < s.w; u++) if (s.pix[v * s.w + u] && (u === 0 || !s.pix[v * s.w + u - 1])) punto(l, x0 + u, y0 + v, o.filoClave ?? 'p');
  }
  return p;
}
/**
 * El visitante sentado en su banquito: la pose, `ALZA` px más arriba, y sus espinillas alargadas hasta los zapatos en el
 * suelo (con el filo de la lumbre y el pliegue). Las puntas de los zapatos de la pose alzada no se pintan. Devuelve la Pose.
 */
export function visita(l: Lienzo, pose: string | Pose, o: OpcionesNegro): Pose {
  const x = NEGRO.x, y = NEGRO.y, ox = camX(l), oy = camY(l), pix = l.pix;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) PUNTA[j * 5 + i] = pix[(y - 1 + j - oy) * ANCHO + x + 6 + i - ox];
  const p = typeof pose === 'string' ? caballero(l, pose, x, y, o) : suelta(l, pose, x, y, o);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) pix[(y - 1 + j - oy) * ANCHO + x + 6 + i - ox] = PUNTA[j * 5 + i];
  const filo = o.filo === -1 ? (o.filoClave ?? 'p') : 'k';
  rect(l, x - 3, y + 1, 9, ALZA - 2, 'k'); rect(l, x + 1, y + 1, 1, ALZA - 2, 'p'); rect(l, x - 3, y + 1, 1, ALZA - 2, filo);
  rect(l, x - 3, SUELO_Y - 1, 14, 2, 'k'); rect(l, x - 3, SUELO_Y - 1, 1, 2, filo);
  return p;
}
/** El vaso, en el piso junto a su banco, cuando la mano que lo sostiene está ocupada en un gesto. */
export function vasoPiso(l: Lienzo, lleno = true): void {
  objeto(l, lleno ? 'vaso' : 'vaso_vacio', NEGRO.x - 30, SUELO_Y + 2);
}

// ── P3.4 · 4 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la figura negra se sienta en un banco: por primera vez queda más baja que el hombre. Señala la manta
//   que el hombre lleva sobre los hombros. El hombre se la quita y se la pone a la figura; él queda en camisa.
// Se entiende: pidió una manta y el hombre le dio la suya.
/**
 * Golpes (ms), todo en cerrado ×2 sobre los dos: se sienta en 3 en su banquito · pausa con el vaso · señala la manta y
 * sostiene · el hombre se la quita en 4 cuadros · se la echa encima · queda en camisa: un vaho.
 */
export const G34 = { sienta: [250, 450, 650], senala: [1100, 1900], quita: [2100, 2350, 2600, 2850], pone: 3150, vaho: 3350 };
/** El cerrado de P3.4: el visitante sentado, ya más bajo que el hombre, y la manta que pasa de uno a otro. */
export const CERCA_34 = { x: 106, y: 304 };
const VISITA: OpcionesNegro = { filo: -1, filoClave: 'd' };
const EL: OpcionesLenador = { pose: 'manta', cuadro: 0, espejo: true, ojos: 'neutro' };

export function dibujarP34(l: Lienzo, t: number): void {
  casa(l, t);
  banquito(l);
  let k = 0;
  while (k < 4 && t >= G34.quita[k]) k++;
  if (t >= G34.pone) k = 5;
  EL.cuadro = k; EL.ojos = t >= G34.senala[0] && k === 0 ? 'angustia' : 'neutro';
  lenador(l, DE_PIE.hombre, SUELO_Y, EL);
  const senala = t >= G34.senala[0] && t < G34.senala[1];
  const pose = t < G34.sienta[0] ? 'de_pie' : t < G34.sienta[1] ? 'sentarse_1' : t < G34.sienta[2] ? 'sentarse_2' : senala ? 'senala_fondo' : 'sentado_vaso';
  VISITA.manta = t >= G34.pone; VISITA.vaso = pose === 'sentado_vaso' ? 'lleno' : undefined;
  if (t < G34.sienta[2]) caballero(l, pose, NEGRO.x, SUELO_Y, VISITA);          // de pie y sentándose: los pies en el suelo
  else visita(l, pose, VISITA);
  if (pose !== 'sentado_vaso') vasoPiso(l);
  venado(l, 'tendido', VENADO.x, VENADO.y);
  primerTermino(l);
  lumbreTrato(l, t, 76, 1);
  luzNina(l, 2);
  luzRedonda(l, DE_PIE.hombre - 4, SUELO_Y - 40, 26, 3);                  // la manta que cambia de hombros, a la vista
  if (t >= G34.vaho) {                                                    // sin manta, el frío: exhala
    const a = anclasLenador(DE_PIE.hombre, SUELO_Y, EL);
    vahoUno(l, a.ojosX - 6, a.ojosY + 5, t - G34.vaho, 3, -1);
  }
  acercar(l, CERCA_34.x, CERCA_34.y);
}
