// Acto VI-b (montaje V15 lote 08; V15 corta A), cuarta parte: P6.9 en cerrado (×2) y con el cuadro partido. La frase:
// él se quitó el aro con dos dedos; ella, suelta de él, tira del suyo a dos manos y no puede: la raíz es suya.
import { ALTO, ANCHO, type Lienzo } from '../nucleo/tipos';
import { crearLienzo } from '../nucleo/bufer';
import { luzRedonda } from '../nucleo/luz';
import { entre } from '../nucleo/ruido';
import { acercar, partir } from '../nucleo/zoom';
import { hilo } from '../efectos/dorado';
import { copos } from '../efectos/nieve';
import { claroM } from '../escenarios/claro';
import { dibujar as detalle, TIEMPOS_LAZADA, type OpcionesLazada } from '../detalles/d_lazada';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, hambriento, type OpcionesNegro } from '../personajes/negro';
import { ENCUADRE_CLARO as E } from './acto0';
import { aroNieve, ARO, COPOS_CLARO, escopetaNieve, hiloClaro, NEGRO_TRAS, QUIETOS, recta, TIRADA } from './acto6_b1';

// ── P6.9 · 7 s · M lateral cerrado, D y cuadro partido ──────────────────────────────────────────────────
// Se ve: la figura, tendida donde la dejó el arrastre, alza la cabeza y mira el aro vacío en la nieve. Se pone de
//   rodillas, agarra su propio hilo con las dos manos y tira: el hilo se tensa y no sale. Detalle: sus manos tiran,
//   la carne del pecho cede y las raíces no. Cuadro partido: arriba, el aro suelto en la nieve; abajo, el hilo tenso
//   clavado en su pecho. Baja la cabeza. Luego tiende el brazo largo, con la palma abierta, desde el suelo y temblando.
//   El hombre mira la mano. No la toma: se da la vuelta.
// Se entiende: el atado era la figura, no el hombre; lo comprende, ofrece otro trato y ya no hay trato.
/**
 * Golpes (ms): CERRADO sobre los dos (el encuadre del final de P6.8): alza la cabeza, mira el aro y se arrodilla (3
 * cuadros) · un tirón de 4 cuadros (agarra, tira, tira más, cede) · DETALLE de la raíz (1,4 s, `d_raiz`): tira dos
 * veces y la carne cede, las raíces no · PARTIDO 1,2 s · CERRADO: la cabeza baja · tiende la mano temblando; él la
 * mira 0,8 s · se da la vuelta en 3 cuadros.
 */
export const G69 = {
  alza: [300, 650], tiron: 900, raiz: [1600, 3000], partido: [3000, 4200], tiende: 5000, mira: 5500,
  vuelta: [6300, 6450, 6600],
};
/** Inicio (ms, desde el tirón) de sus 4 cuadros y su fin: agarra 120, tira 200, tira más 240 (sostenido), cede 120. */
export const TIRON_69 = [0, 120, 320, 560, 680];
/** La tensión del detalle de la raíz (0..1) en cada tramo de su 1,4 s: tira, afloja un poco, tira más fuerte, sostiene. */
const TENSION = [[0, 0.35], [250, 1], [600, 1], [800, 0.35], [1000, 1], [1400, 1]] as const;
/** Encuadre cerrado (punto de pantalla que se amplía ×2): los dos y el aro entre ellos (el mismo del final de P6.8). */
export const FIGURA_69 = { cx: 111, cy: 322 }, DOS_69 = FIGURA_69;
/** Cuadro partido: fila de la raya y cuánto se corre cada detalle (arriba sube el aro; abajo baja el pecho). */
export const PARTIDO_69 = { corte: 223, sube: 168, baja: 132 };
const POSE_TIRON = ['tirar_hilo_1', 'tirar_hilo_2', 'tirar_hilo_2', 'tirar_hilo_1'];

const NEGRO: OpcionesNegro = { traje: 2, brasa: 1, periodo: 900 };
const EL: OpcionesLenador = { edad: 'viejo', espejo: true };
const SUELTO: OpcionesLazada = { vista: 'muneca', fondo: 'claro' }, CLAVADO: OpcionesLazada = { vista: 'raiz', brasa: 1, tension: 1, manos: true };
const TIRA: OpcionesLazada = { vista: 'raiz', brasa: 1, tension: 0, manos: true };
const OTRO = crearLienzo();
/** El tramo tenso del último cuadro (mundo): del pecho a las manos. Lo leen las pruebas. */
export const TRAMO_69 = { x0: 0, y0: 0, x1: 0, y1: 0, tenso: false };

/** Pose de la figura en el instante t (fuera de los detalles). Siempre en `NEGRO_TRAS`, donde la dejó el arrastre. */
function figura(t: number): string {
  const g = G69;
  if (t < g.alza[0]) return 'cae_bruces_2';
  if (t < g.alza[1]) return 'cae_bruces_3';
  if (t < g.tiron) return 'mira_abajo';
  if (t < g.raiz[0]) { const d = t - g.tiron; return d >= TIRON_69[4] ? 'tirar_hilo_1' : POSE_TIRON[d < TIRON_69[1] ? 0 : d < TIRON_69[2] ? 1 : d < TIRON_69[3] ? 2 : 3]; }
  return t < g.tiende ? 'cabeza_baja' : 'tiende_suelo';
}
/** La tensión del detalle, `d` ms después de empezar. */
export function tensionP69(d: number): number {
  for (let k = 1; k < TENSION.length; k++) if (d < TENSION[k][0]) return TENSION[k - 1][1] + (TENSION[k][1] - TENSION[k - 1][1]) * entre(d, TENSION[k - 1][0], TENSION[k][0]);
  return 1;
}

const FLOJO: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
/** De los puños al aro, el resto del hilo cuelga y se tiende flojo en la nieve, con una curva de sobra. */
function flojo(l: Lienzo, t: number, mx: number, my: number): void {
  const s = E.PISO + 4, ax = TIRADA.x - ARO.rx, h = FLOJO;
  h[0] = mx; h[1] = my; h[2] = mx + 4; h[3] = my + 7; h[4] = mx + 2; h[5] = my + 15;          // cuelga en panza, no a plomo
  h[6] = (mx + ax) / 2; h[7] = s + 3; h[8] = ax - 5; h[9] = s - 1; h[10] = ax; h[11] = TIRADA.y;
  hilo(l, h, 1, t);
}

/** Corre las filas del lienzo `dy` px (+ abajo, − arriba). Lo que queda al descubierto se tapa después. */
function correFilas(l: Lienzo, dy: number): void {
  const n = ANCHO * Math.abs(dy), tot = ANCHO * ALTO;
  if (dy > 0) { l.pix.copyWithin(n, 0, tot - n); l.luz.copyWithin(n, 0, tot - n); }
  else { l.pix.copyWithin(0, n, tot); l.luz.copyWithin(0, n, tot); }
}

function partido(l: Lienzo, t: number): void {
  const p = PARTIDO_69, d = t - G69.partido[0];
  detalle(l, TIEMPOS_LAZADA.fin + d, SUELTO);       // arriba: el último cuadro del aro, ya tirado, y la mano libre
  correFilas(l, -p.sube);
  detalle(OTRO, d, CLAVADO);                        // abajo: sus manos tiran del hilo, clavado con raíces en su pecho
  correFilas(OTRO, p.baja);
  partir(l, OTRO, p.corte);
}

export function dibujarP69(l: Lienzo, t: number): void {
  const g = G69;
  TRAMO_69.tenso = false;
  if (t >= g.partido[0] && t < g.partido[1]) { partido(l, t); return; }
  if (t >= g.raiz[0] && t < g.raiz[1]) { TIRA.tension = tensionP69(t - g.raiz[0]); detalle(l, t - g.raiz[0], TIRA); return; }
  claroM(l, 'mancha');
  escopetaNieve(l);
  const pose = figura(t), x = NEGRO_TRAS;
  NEGRO.t = t; NEGRO.tiembla = t >= g.tiende;
  const q = hambriento(l, pose, x, E.PISO, NEGRO);
  // él: mira; baja la cabeza a la mano tendida; se da la vuelta
  // (la vuelta acaba de perfil hacia la derecha, de espaldas a ella: el cuadro de nuca se salta, ver informe del lote 08)
  EL.espejo = true; EL.ojos = undefined;
  if (t < g.vuelta[0]) { EL.pose = 'de_pie'; const m = t >= g.mira; EL.cuadro = m ? 1 : 0; EL.ojos = m ? 'cerrados' : undefined; }
  else if (t < g.vuelta[2]) { EL.pose = 'espalda'; EL.cuadro = t < g.vuelta[1] ? 0 : 1; }
  else { EL.pose = 'de_pie'; EL.cuadro = 0; EL.espejo = false; }
  lenador(l, E.LENADOR_X, E.PISO, EL);
  copos(l, QUIETOS, COPOS_CLARO);
  const c = ancla(q, 'pecho', x, E.PISO), cx = c[0], cy = c[1];
  luzRedonda(l, cx, cy, 12);
  aroNieve(l, t);
  if (q.anclas.manos) {
    // tira: del pecho a los puños el hilo va RECTO y tenso; de los puños al aro, flojo por la nieve
    const m = ancla(q, 'manos', x, E.PISO), mx = m[0], my = m[1];
    flojo(l, t, mx, my);
    recta(l, t, cx + 2, cy, mx, my);
    luzRedonda(l, (cx + mx) / 2, (cy + my) / 2, 8);
    TRAMO_69.x0 = cx + 2; TRAMO_69.y0 = cy; TRAMO_69.x1 = mx; TRAMO_69.y1 = my; TRAMO_69.tenso = true;
  } else hiloClaro(l, t, cx, cy, TIRADA.x - ARO.rx, TIRADA.y, 1);
  if (t >= g.tiende) { const h = ancla(q, 'mano', x, E.PISO); luzRedonda(l, h[0], h[1], 10); }
  acercar(l, FIGURA_69.cx, FIGURA_69.cy);
}
/** Para las pruebas: la pose de la figura en t (fuera de los detalles). */
export const poseP69 = (t: number): string => figura(t);
