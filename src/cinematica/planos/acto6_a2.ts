// Acto VI · El hambre (encargo V12f; V15 lote 10, B14), segunda parte: P6.3, el disfraz (el contraplano de los tres golpes de P2.7).
import type { Lienzo } from '../nucleo/tipos';
import { bandas, rect, tramado } from '../nucleo/bufer';
import { luzBase, luzCaja, luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, paso } from '../nucleo/ruido';
import { golpe } from '../tiempo/camara';
import { copos, polvoNieve, type OpcionesCopos } from '../efectos/nieve';
import { arboles } from '../escenarios/cabana';
import { ancla, caballero, hambriento, sombraSube, type OpcionesNegro, type Pose } from '../personajes/negro';
import { venado, type OpcionesVenado } from '../personajes/venado';
import { acercar } from '../nucleo/zoom';
import { subir, vineta6 } from './acto6_a_comun';

// ── P6.3 · 5 s · M lateral (viñeta) ────────────────────────────────────────────────────────────────
// Se ve: la figura chica hunde las manos en su propia sombra sobre la nieve y la levanta: la sombra toma forma
//   de venado. Con lo que queda de sombra se envuelve como con un abrigo y se estira hasta ser alta, recta y de
//   traje. Las rodillas todavía le tiemblan. Levanta el puño y golpea la puerta tres veces.
// Se entiende: el venado y la elegancia eran un disfraz hecho con lo último que tenía; es el mismo instante de
//   los tres golpes.
// V15 (B14): la sombra ya no anda suelta: es un charco a sus pies; hunde las manos en él y la alza (sale de ahí), le sube
//   por las piernas y lo envuelve (`envuelve_1..3`, lote 03), y lo que sobra se le junta en el hombro: el venado. Luego se
//   endereza (`estiron_4/5`) y toca con `toca_1/2`. Las rodillas le tiemblan 1 px entre golpe y golpe. Sin las cortinas de
//   la ventisca (bordes rectos): copos-raya.
/** Golpes (ms): hunde las manos (en general) · `cerrado`: CORTE a ×2 · la alza (la sombra sube de sus pies a sus manos) · lo envuelve
 * (3 cuadros) · se endereza (2) y carga el venado ya hecho · CORTE a general, con la puerta · tres golpes cada 500 · espera. */
export const G63 = { hunde: 450, cerrado: [1000, 3100], alza: [1000, 1400], envuelve: [1400, 1650, 1900], estira: [2150, 2400, 2650], golpes: [3350, 3850, 4350] };
const PISO = 350, X_BULTO = 110, X_PUERTA = 124, JAMBA = 158;
/** Dónde va cada paso de la transformación (x del pie): se levanta mientras avanza hacia la puerta, ~5 px por cuadro. */
const PASOS = [X_BULTO, 112, 115, 118, 121, X_PUERTA];
/** V15 ronda 1: el cerrado ×2 de la transformación, sin nada cortado por la viñeta: el charco a sus pies (hasta y 331 de pantalla),
 *  la cabeza de sombra que le cuelga en `envuelve_3` (x 27) y, de pie, cabeza y venado (la cabeza en y 134: de pie mide 192 px y no
 *  caben a la vez los pies y la regla de y ≥ 150). La puerta queda fuera: los golpes van en general. */
export const CERRADO_63 = { x: 113, y: 300 };
const RAIDO: OpcionesNegro = { traje: 2, filo: 1, filoClave: 'F' }, TRAJE: OpcionesNegro = { filo: 1, filoClave: 'F' };
const VEN: OpcionesVenado = { sombra: 0, espejo: true };   // la cabeza cuelga a su espalda, como en `envuelve_3`
const RACHA: OpcionesCopos = { cantidad: 110, viento: 120, rayas: true, capas: 3 };
const T = emi('t'), Y = emi('y');
// FALTA: no hay fachada de la cabaña a escala M. Va una pared de troncos con su puerta, hecha con rectángulos.
//   Pedido a V08: `fachada(l, e)` a escala M (puerta vista por fuera, alero con nieve), para sustituir esta función.
function fachada(l: Lienzo, t: number): void {
  for (let y = 196; y < PISO; y += 7) { rect(l, JAMBA - 12, y, 80, 7, 'p'); rect(l, JAMBA - 12, y, 80, 1, 'c'); rect(l, JAMBA - 12 + ((y >> 1) & 3), y + 6, 80, 1, 'k'); }
  rect(l, JAMBA - 16, 188, 80, 9, 'f'); tramado(l, JAMBA - 16, 195, 80, 3, 'f', 'F', 8);       // el alero, cargado de nieve
  rect(l, JAMBA - 2, 236, 44, 114, 'k');                                                          // el marco
  rect(l, JAMBA + 1, 239, 38, 111, 'c');
  for (let x = JAMBA + 8; x < JAMBA + 38; x += 8) rect(l, x, 239, 1, 111, 'p');                   // tablas
  rect(l, JAMBA + 1, 262, 38, 3, 'p'); rect(l, JAMBA + 1, 322, 38, 3, 'p'); rect(l, JAMBA + 5, 296, 3, 6, 'k');
  const vivo = paso(t, 190, 3);                                                                   // la lumbre de adentro, por las rendijas
  rect(l, JAMBA + 1, 348, 38, 2, T); rect(l, JAMBA + 6 + vivo * 9, 348, 8, 1, Y); rect(l, JAMBA, 300 - vivo * 3, 1, 40 + vivo * 3, T);
  tramado(l, JAMBA - 6, 350, 50, 5, '.', T, 5);                                                   // y cae en la nieve del umbral
}

/** La figura: bulto que hunde las manos en su sombra y la alza; la sombra lo envuelve; se endereza; toca. */
function figuraP63(l: Lienzo, t: number): void {
  const env = G63.envuelve, est = G63.estira;
  let q: Pose, x = X_BULTO, n = -1;
  if (t < env[0]) {
    if (t < G63.alza[0]) sombraSube(l, X_BULTO + 12, PISO + 1, 0);              // su sombra, un charco a sus pies
    else sombraSube(l, X_BULTO + 14, PISO + 1, 2 + entre(t, G63.alza[0], G63.alza[1]) * 4);   // sale del charco y sube a sus manos
    q = hambriento(l, t < G63.hunde ? 'rodillas_a' : t < G63.alza[0] ? 'hunde' : 'alza', X_BULTO, PISO, RAIDO);
  } else if (t < est[0]) {                                                          // le sube por las piernas; el venado, en el hombro
    const k = t < env[1] ? 0 : t < env[2] ? 1 : 2;
    x = PASOS[k]; q = caballero(l, `envuelve_${k + 1}`, x, PISO, TRAJE);
  } else {
    const k = t < est[1] ? 3 : t < est[2] ? 4 : 5;
    for (let i = 0; i < 3; i++) if (t >= G63.golpes[i] - 200 && t < G63.golpes[i] + 180) n = i;   // recoge el puño 200 ms antes; pega; vuelve
    x = PASOS[k] + (k === 5 && n < 0 ? paso(t, 83, 2) : 0);                       // de pie, le tiemblan (1 px)
    const pose = k < 5 ? `estiron_${k + 1}` : n < 0 ? 'carga' : t >= G63.golpes[n] - 30 && t < G63.golpes[n] + 100 ? 'toca_2' : 'toca_1';
    q = caballero(l, pose, x, PISO, TRAJE);
    VEN.sombra = k - 2;                                                             // de sombra a venado de verdad
    const h = ancla(q, 'hombro', x, PISO);
    venado(l, 'hombro', h[0] + 3, h[1], VEN);
  }
}
/** El mundo de P6.3 sin encuadre; con `figura` en falso, sin la figura ni su sombra (el fondo exacto, para las pruebas). */
export function escenaP63(l: Lienzo, t: number, figura = true): void {
  let cx = 0;
  for (const g of G63.golpes) cx += golpe(t, g, 150, 1, 3);
  l.cam.x = cx;
  arboles(l, 'noche');
  bandas(l, 330, 420, 'fffF', 10);
  for (let i = 0; i < 14; i++) tramado(l, (i * 53) % 190, 336 + ((i * 29) % 60), 14 + (i % 4) * 5, 2, '.', 'F', 7);
  fachada(l, t);
  if (figura) figuraP63(l, t);
  luzBase(l, 3);
  luzCaja(l, JAMBA - 12, 188, 80, 170, 3);
  luzRedonda(l, JAMBA + 20, 352, 26);
  copos(l, t, RACHA);
  for (const g of G63.golpes) { polvoNieve(l, JAMBA + 20, 197, t - g, 9, 50, 9 + g); if (t >= g && t < g + 90) rect(l, JAMBA - 1, 268, 2, 2, emi('j')); }
  l.cam.x = 0;
}
/** El encuadre: general (subido) o, en `G63.cerrado`, ×2 por corte; luego la viñeta. */
export function encuadreP63(l: Lienzo, t: number): void {
  if (t >= G63.cerrado[0] && t < G63.cerrado[1]) acercar(l, CERRADO_63.x, CERRADO_63.y); else subir(l);
  vineta6(l);
}
export function dibujarP63(l: Lienzo, t: number): void {
  escenaP63(l, t);
  encuadreP63(l, t);
}
