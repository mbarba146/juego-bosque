// Acto III (encargo V12c), primera parte: P3.1 (la puerta) y P3.2 (la comida espera).
import type { Lienzo } from '../nucleo/tipos';
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzRedonda, parpadeo } from '../nucleo/luz';
import { entre, paso } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { nieveEntra } from '../efectos/nieve';
import { HUECO_PUERTA, primerTermino, PUERTA, SUELO_Y } from '../escenarios/cabana';
import { lenador, matrizLenador, type Matriz, type OpcionesLenador, type Pose } from '../personajes/lenador';
import { ancla, caballero, type OpcionesNegro } from '../personajes/negro';
import { astasVenado, venado, type OpcionesVenado } from '../personajes/venado';
import { PADRE_6, PARED_6 } from './acto2_d';
import { sombraEstirada } from './acto2_luz';
import { casa, lumbreTrato, luzNina, luzVano, VENADO } from './acto3_luz';

// ── P3.1 · 5 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la puerta se abre hacia dentro. Contra la ventisca blanca se recorta una figura negra muy alta y
//   delgada, de traje, con un venado al hombro; las astas se dibujan contra la nieve. Su cara es un óvalo claro
//   con dos puntos. Se inclina un poco, como pidiendo permiso. El hombre baja el hacha y se hace a un lado.
// Se entiende: un desconocido elegante pide entrar; trae comida.
/**
 * Golpes (ms) (V15 B26): empieza como acabó P2.7, sentado con el hacha baja · la puerta, en 4 cuadros, y la corriente casi
 * apaga la lumbre: en lo oscuro él vuelve a alzar el hacha · la figura, quieta contra la ventisca · reverencia en 3 · él baja el
 * hacha en 3 y la deja en el piso · se pone de pie (la pierna, ya tapada) · ella se endereza · él se aparta · pausa.
 */
export const G31 = {
  puerta: [400, 1000], apaga: [450, 900], reverencia: [2200, 2400, 2600], endereza: [3350, 3500],
  baja: [2550, 2700, 2850], suelta: 3000, levanta: 3200, aparta: [3700, 4400],
};
type Paso = readonly [desde: number, pose: Pose, cuadro: number];
/** Él, cuadro a cuadro, hasta ponerse de pie: lo de P2.7 (`hacha_baja` 1), el hacha en alto, bajarla, soltarla. */
const PASOS_31: readonly Paso[] = [
  [0, 'hacha_baja', 1], [G31.apaga[0] + 200, 'hacha_alzada', 2],
  [G31.baja[0], 'hacha_alzada', 1], [G31.baja[1], 'hacha_baja', 0], [G31.baja[2], 'hacha_baja', 1], [G31.suelta, 'tomar_hacha', 0],
];
const FIGURAS: Matriz[] = PASOS_31.map(([, pose, cuadro]) => matrizLenador({ pose, cuadro }));
const DE_PIE_M = matrizLenador({ pose: 'de_pie', cuadro: 0 }), CAMINA: Matriz[] = [0, 1, 2, 3, 4, 5, 6, 7].map(cuadro => matrizLenador({ pose: 'caminar', cuadro }));
/** El banquito de las poses de la pierna (sus 13 × 8 px de abajo a la derecha) y el hacha que deja en el piso, como en P2.6. */
const BANQUITO = matrizLenador({ pose: 'pierna_banquito', cuadro: 0 }), ANCHO_B = BANQUITO.m[0].length;
const SOLO_BANQUITO: OpcionesPegar = { recorte: { x: ANCHO_B - 13, y: BANQUITO.m.length - 8, w: 13, h: 8 } };
const HACHA_PISO: string[] = (() => {
  const m = matrizLenador({ pose: 'tomar_hacha', cuadro: 0 }), f = m.m.slice(m.ay - 18, m.ay - 2).map(r => r.slice(0, 16));
  const metal = (x: number, y: number): boolean => 'mia'.includes(f[y]?.[x] ?? '.');
  return f.map((r, y) => [...r].map((c, x) => 'mia'.includes(c) || (c === 'k' && (metal(x - 1, y) || metal(x + 1, y) || metal(x, y - 1) || metal(x, y + 1))) ? c : '.').join(''));
})();
const VISITA_X = PUERTA.x - 2, DE_PIE_X = PADRE_6.x + 10, ATRAS = 14;
const EL: OpcionesLenador = { pose: 'hacha_baja', cuadro: 1, ojos: 'angustia' };
const VISITA: OpcionesNegro = { espejo: true }, SOMBRA_K: OpcionesVenado = { sombra: 0, sinAstas: true };

export function dibujarP31(l: Lienzo, t: number): void {
  const abre = Math.round(3 * entre(t, G31.puerta[0], G31.puerta[1]));
  casa(l, t, abre, true, 5);
  // él: sentado como en P2.7; alza el hacha en lo oscuro, la baja tras la reverencia, la deja y se pone de pie; al final se aparta
  const pe = entre(t, G31.aparta[0], G31.aparta[1]), sentado = t < G31.levanta;
  let hx = PADRE_6.x, hy = PADRE_6.y, s = DE_PIE_M;
  if (sentado) {
    const k = pasoEn(t);
    EL.pose = PASOS_31[k][1]; EL.cuadro = PASOS_31[k][2]; EL.mira = 'tres'; s = FIGURAS[k];
  } else {
    pegar(l, BANQUITO.m, PADRE_6.x - BANQUITO.ax + ANCHO_B - 13, PADRE_6.y - 8, SOLO_BANQUITO);
    pegar(l, HACHA_PISO, PADRE_6.x - 17, PADRE_6.y - 18);
    EL.pose = pe <= 0 || pe >= 1 ? 'de_pie' : 'caminar'; EL.cuadro = EL.pose === 'de_pie' ? 0 : 7 - (Math.floor(pe * 8) & 7); EL.mira = undefined;
    hx = DE_PIE_X - Math.round(pe * ATRAS); hy = SUELO_Y; s = EL.pose === 'de_pie' ? DE_PIE_M : CAMINA[EL.cuadro];
  }
  lenador(l, hx, hy, EL);
  // el visitante llena el vano: quieto, y luego la reverencia
  let pose = 'carga', cx = 0, cy = 0;
  if (t >= G31.reverencia[0] && t < G31.endereza[1]) {
    pose = t < G31.reverencia[1] ? 'reverencia_1' : t < G31.reverencia[2] ? 'reverencia_2' : t < G31.endereza[0] ? 'reverencia_3' : 'reverencia_1';
  }
  if (abre === 3) {
    const p = caballero(l, pose, VISITA_X, PUERTA.y, VISITA), c = ancla(p, 'cabeza', VISITA_X, PUERTA.y, true);
    cx = c[0]; cy = c[1];
    const h = ancla(p, 'hombro', VISITA_X, PUERTA.y, true);
    venado(l, 'hombro', h[0] + 3, h[1], SOMBRA_K);
    astasVenado(l, h[0] + 8, h[1] - 9, SOMBRA_K);              // la cabeza del venado cuelga a su espalda: las astas, contra la nieve
  }
  primerTermino(l);
  // contraluz: la corriente casi apaga la lumbre y vuelve; lo más claro del cuadro es el vano
  const sopla = t >= G31.apaga[0] && t < G31.apaga[1];
  lumbreTrato(l, t, sopla ? 14 : 30, sopla ? -1 : 0);
  if (!sopla) {
    luzRedonda(l, 112, 250, 84 + parpadeo(t, 5), 3);                    // el teatro de sombras de P2.6–P2.7 sigue en la pared
    luzRedonda(l, hx - 2, hy - 24, 34, 3);
  }
  luzVano(l, abre);
  luzNina(l, 3, 16);
  if (cy > 0) luzRedonda(l, cx, cy + 7, 5, 3);                            // su cara, un óvalo claro, también al inclinarse
  if (abre > 0) nieveEntra(l, HUECO_PUERTA.x + 6, SUELO_Y - 2, t, entre(t, G31.puerta[0], 2600), -1, 70);
  // su sombra en la pared, la de P2.6–P2.7 (`PARED_6`), que lo sigue; con la lumbre casi apagada no hay sombra
  const sx = PARED_6.x + Math.round((hx - PADRE_6.x) * PARED_6.ex) - Math.round(s.ax * PARED_6.ex);
  if (!sopla) sombraEstirada(l, s.m, sx, PARED_6.y, PARED_6.ex, PARED_6.ey, 3, false, PARED_6.tope);
}
function pasoEn(t: number): number {
  let k = 0;
  while (k + 1 < PASOS_31.length && t >= PASOS_31[k + 1][0]) k++;
  return k;
}

// ── P3.2 · 4 s · M lateral (R) ─────────────────────────────────────────────────────────────────────
// Se ve: la figura negra deja el venado tendido junto a la lumbre. El hombre lo mira. La figura alza un dedo,
//   sin prisa, y hace el gesto de beber.
// Se entiende: la comida está ahí, pero primero él pide algo.
/**
 * Golpes (ms): general (lo baja del hombro en 3 cuadros · se endereza) · corte al cerrado ×2 de los dos · pausa · el dedo ·
 * pausa · la mano a la boca, sin vaso (pide de beber: el vaso llega en P3.3) · pausa.
 */
export const G32 = { deja: [300, 600, 900], suelta: 1150, cerca: 1300, dedo: [1700, 2500], bebe: [2750, 3650] };
/**
 * Dónde está cada uno en P3.2 (y al empezar P3.4): el visitante junto a la lumbre, el hombre al pie de la cama, lo bastante
 * a la izquierda para que su cabeza no se junte con la de la niña (V15 B10).
 */
export const DE_PIE = { negro: VENADO.x - 26, hombre: 114 };
/** El cerrado de P3.2: los dos de pie, cabezas y la mano que pide entre y 150 y 300 de pantalla; la niña al borde. */
export const CERCA_32 = { x: 108, y: 274 };
const VISITA_2: OpcionesNegro = { filo: -1, filoClave: 'd' };
const EL_2: OpcionesLenador = { pose: 'manta', cuadro: 0, espejo: true, ojos: 'neutro' };
const ESPEJO: OpcionesVenado = { espejo: true };

export function dibujarP32(l: Lienzo, t: number): void {
  casa(l, t);
  const x = DE_PIE.negro;
  let pose = 'carga';
  if (t >= G32.deja[0]) pose = t < G32.deja[1] ? 'dejar_1' : t < G32.deja[2] ? 'dejar_2' : t < G32.suelta ? 'dejar_3' : 'de_pie';
  if (t >= G32.dedo[0] && t < G32.dedo[1]) pose = 'dedo';
  if (t >= G32.bebe[0] && t < G32.bebe[1]) pose = 'beber';
  EL_2.ojos = t < G32.dedo[0] ? 'neutro' : 'angustia'; EL_2.cuadro = t >= G32.dedo[0] + 200 ? paso(t, 900, 2) : 0;
  lenador(l, DE_PIE.hombre, SUELO_Y, EL_2);
  const p = caballero(l, pose, x, SUELO_Y, VISITA_2);
  if (t < G32.deja[2]) {
    const h = ancla(p, pose === 'carga' ? 'hombro' : 'mano_i', x, SUELO_Y);
    venado(l, 'hombro', h[0] + 6, h[1], ESPEJO);
  } else venado(l, 'tendido', VENADO.x, VENADO.y);
  primerTermino(l);
  lumbreTrato(l, t, 70, 1);
  luzNina(l, 2);
  if (t >= G32.cerca) acercar(l, CERCA_32.x, CERCA_32.y);
}
