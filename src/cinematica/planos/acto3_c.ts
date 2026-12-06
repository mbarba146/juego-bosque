// Acto III (encargo V12c), tercera parte: P3.5 (la sombra con astas) y P3.6 (la oferta: los tres gestos).
import { ANCHO, type Lienzo } from '../nucleo/tipos';
import { idx } from '../nucleo/paleta_cine';
import { luzRedonda, parpadeo } from '../nucleo/luz';
import { entre, mezcla, suave } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { latido, resplandorPecho } from '../efectos/dorado';
import { estampa } from '../efectos/estampa';
import { primerTermino } from '../escenarios/cabana';
import { anclasLenador, lenador, matrizLenador, type Matriz, type OpcionesLenador } from '../personajes/lenador';
import { ancla, POSES_CABALLERO, sombraAstas, type OpcionesNegro } from '../personajes/negro';
import { trazaCaballero } from '../personajes/negro_caballero';
import { venado } from '../personajes/venado';
import { sombraEstirada } from './acto2_luz';
import { banquito, vasoPiso, visita } from './acto3_b';
import { bancoHombre, casa, HOMBRE, lumbreTrato, luzNina, NEGRO, vahoNina, VENADO } from './acto3_luz';
import { fuenteEstampa } from './acto1_estampas';

const VISITA: OpcionesNegro = { filo: -1, filoClave: 'd', manta: true };
const EL: OpcionesLenador = { pose: 'sentado', espejo: true, ojos: 'neutro' };

// ── P3.5 · 5 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: los dos sentados frente a la lumbre con el venado en medio. La figura negra, envuelta en la manta,
//   sostiene el vaso. En la pared, la sombra del hombre es pequeña; la de la figura crece hasta el techo y le
//   salen astas largas. El hombre mira el fuego y no la ve. El ojo de la niña, bajo las mantas, sí.
// Se entiende: el visitante no es un hombre.
/** Golpes (ms): quietos · la sombra sube 80 px en 3 s · las astas se ramifican en 5 pasos · el ojo de la niña se abre · se sostiene. */
export const G35 = { crece: [700, 3700], astas: [1700, 2200, 2700, 3200, 3700], ojo: 2400 };
/** La sombra del visitante: dónde caen sus pies en la pared y de cuánto a cuánto crece. */
export const SOMBRA_5 = { x: 92, base: 304, tope: 292, ex: [1.3, 1.75], ey: [1.55, 2.9] };
const SENTADO_N = POSES_CABALLERO.sentado, SENTADO_H: Matriz = matrizLenador({ pose: 'sentado' });

export function dibujarP35(l: Lienzo, t: number): void {
  const ojo = t >= G35.ojo;
  casa(l, t, 0, ojo);
  banquito(l);
  VISITA.vaso = 'lleno';
  visita(l, 'sentado_vaso', VISITA);
  venado(l, 'tendido', VENADO.x, VENADO.y);
  bancoHombre(l);
  EL.ojos = 'neutro'; EL.mira = undefined; EL.espejo = true;
  lenador(l, HOMBRE.x, HOMBRE.y, EL);
  primerTermino(l);
  const c = suave(entre(t, G35.crece[0], G35.crece[1]));
  lumbreTrato(l, t, Math.round(mezcla(76, 90, c)), 2);
  luzRedonda(l, 104, 196, 118 + parpadeo(t, 5), 3);                       // la pared, pantalla de las sombras
  // las sombras: la del hombre, chica y quieta; la del visitante sube hasta las vigas y le salen astas
  sombraEstirada(l, SENTADO_H.m, 158, SOMBRA_5.tope + 6, 1, 1, 2, true, SOMBRA_5.tope);
  const s = SENTADO_N, ex = mezcla(SOMBRA_5.ex[0], SOMBRA_5.ex[1], c), ey = mezcla(SOMBRA_5.ey[0], SOMBRA_5.ey[1], c);
  const x0 = SOMBRA_5.x - Math.round(s.ax * ex), a = s.anclas.cabeza;
  sombraEstirada(l, s.m, x0, SOMBRA_5.base, ex, ey, 3, false, SOMBRA_5.tope);
  let n = 0;
  while (n < 5 && t >= G35.astas[n]) n++;
  sombraAstas(l, n, x0 + Math.round(a[0] * ex), SOMBRA_5.base - Math.round((s.m.length - a[1]) * ey) + 2, c > 0.55 ? 3 : 2, 3);
  luzNina(l, ojo ? 4 : 2, ojo ? 15 : 13);
}

// ── P3.6 · 6 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la figura negra señala el venado; luego señala a la niña, cuyo vaho es mínimo; luego abre la palma
//   hacia el pecho del hombre. Bajo la camisa del hombre, a la altura del corazón, se enciende un resplandor
//   dorado que antes no se veía y asoma una luz redonda con el conejo dentro (la de los recuerdos del acto IV).
//   La figura la señala y cierra la mano; la luz vuelve a meterse en el pecho. En su cara, una sonrisa pequeña.
// Se entiende: ofrece el venado para salvar a la niña y a cambio quiere algo que el hombre lleva dentro.
/**
 * Golpes (ms). Tres gestos de 1,2 s, cada uno con su pausa (vuelve a la pose quieta); los ojos del hombre van
 * antes que el gesto siguiente. 1: el dedo baja al venado · 2: el brazo largo, por encima del hombre, a la niña
 * (él vuelve la cara; ella exhala un vaho mínimo) · 3: la palma abierta hacia su pecho: el resplandor late y sale
 * la luz-recuerdo (corta C) · la señala con el dedo · cierra la mano, y la luz se vuelve a meter · la mano tendida
 * y la sonrisa, y el resplandor se queda encendido.
 */
export const G36 = {
  venado: [350, 1550], nina: [2000, 3200], pecho: [3650, 4850], late: 3900, ofrece: 5150,
  senala: 4270, cierra: 4600, suelta: 5000, sale: [3950, 4200], vuelve: [4650, 4900],
};
/** La luz-recuerdo del pecho: radio (dibujo) y recorte de la estampa del conejo, cerrado sobre orejas y manitas. */
export const R_MARCA = 8;
const RECORTE_MARCA = { x: 66, y: 196, w: 72, h: 72 };
/** Los dos tiempos nuevos del gesto 3, con el brazo de `palma_pecho`: el dedo hacia la luz y el puño que la pide. */
const SENT = { sent: 1, inc: 6, mira: 1 } as const;
export const SENALA_PECHO = trazaCaballero({ ...SENT, bd: [60, 48, 'dedo'], bi: [-1, 8, 'puno', 'ik'] });
export const CIERRA_PECHO = trazaCaballero({ ...SENT, bd: [60, 48, 'puno'], bi: [-1, 8, 'puno', 'ik'] });
/** El cerrado (F1): los dos, el venado entre ellos y la cara de la niña arriba; manos y cabezas entre y 150 y 300. */
export const CERCA_36 = { x: 116, y: 322 };
const QUIETO: OpcionesNegro = { filo: -1, filoClave: 'd', manta: true };

const K = idx('k'), FILO = idx('a');
const figura = (v: number): boolean => v === K || v === FILO;
/** La palma abierta hacia él (gesto 3): su canto de este lado y las yemas, claros, para que no se pierda contra lo oscuro. */
function filoPalma(l: Lienzo, x: number, y: number): void {
  const pix = l.pix;
  for (let v = y - 7; v <= y + 4; v++) for (let u = x - 5; u <= x + 5; u++) {
    const i = v * ANCHO + u;
    if (pix[i] === K && (!figura(pix[i + 1]) || !figura(pix[i - ANCHO]))) pix[i] = FILO;
  }
}

export function dibujarP36(l: Lienzo, t: number): void {
  const g = t >= G36.ofrece ? 4 : t >= G36.pecho[0] && t < G36.suelta ? 3 : t >= G36.nina[0] && t < G36.nina[1] ? 2 : t >= G36.venado[0] && t < G36.venado[1] ? 1 : 0;
  casa(l, t, 0, true);
  banquito(l);
  vasoPiso(l);
  const palma = g === 3 && t < G36.senala, g3 = palma ? 'palma_pecho' : t < G36.cierra ? SENALA_PECHO : CIERRA_PECHO;
  const pose = visita(l, g === 1 ? 'senala_abajo' : g === 2 ? 'senala_fondo' : g === 3 ? g3 : g === 4 ? 'ofrece' : 'sentado', QUIETO);
  const m = ancla(pose, 'mano', NEGRO.x, NEGRO.y), mx = m[0], my = m[1];
  if (palma) filoPalma(l, mx, my);
  venado(l, 'tendido', VENADO.x, VENADO.y);
  bancoHombre(l);
  // el hombre: mira el venado; vuelve la cara hacia la cama; se mira el pecho
  const aNina = t >= G36.nina[0] + 150 && t < G36.pecho[0] - 100;
  EL.mira = aNina ? 'nuca' : undefined; EL.espejo = true;
  EL.ojos = t >= G36.pecho[0] ? 'angustia' : 'neutro';
  lenador(l, HOMBRE.x, HOMBRE.y, EL);
  primerTermino(l);
  lumbreTrato(l, t, 90, 2);
  luzRedonda(l, 104, 196, 118 + parpadeo(t, 5), 2);
  // la luz acompaña cada gesto: lo señalado es lo más claro del cuadro mientras dura
  if (g === 1) luzRedonda(l, VENADO.x + 4, VENADO.y - 8, 30, 4);
  if (g >= 3) luzRedonda(l, mx + 1, my, 11, 3);                            // la palma negra se recorta contra un poco de claridad
  luzNina(l, g === 2 ? 4 : 2, g === 2 ? 20 : 13);
  if (g === 2) vahoNina(l, t - G36.nina[0] - 350, 1);
  const a = anclasLenador(HOMBRE.x, HOMBRE.y, EL);
  const f = t < G36.late ? 0 : Math.max(latido(t, G36.late, 2, 600), t >= G36.late + 250 ? 0.45 : 0);
  resplandorPecho(l, a.pechoX, a.pechoY, f, 6);
  // corta C: lo que brilla es suyo de dentro: la luz-recuerdo (el oro y la estampa del acto IV) asoma, y se vuelve a meter
  const k = suave(entre(t, G36.sale[0], G36.sale[1])) * (1 - suave(entre(t, G36.vuelve[0], G36.vuelve[1])));
  if (k > 0) estampa(l, a.pechoX - 3, a.pechoY - 1, mezcla(3, R_MARCA, k), fuenteEstampa('conejo'), t, RECORTE_MARCA);
  acercar(l, CERCA_36.x, CERCA_36.y);
}
