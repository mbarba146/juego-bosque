// Acto II (encargo V12b; V15 lote 07), cuarta parte: P2.6, la pierna. Lo común con P2.7 (acto2_e.ts) también
// vive aquí: la cabaña de noche, la niña dormida, el hombre en el banco y su sombra en la pared.
import { idx } from '../nucleo/paleta_cine';
import { ANCHO, EMISIVO, type Lienzo } from '../nucleo/tipos';
import { camX, camY, pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzCaja, luzRedonda, parpadeo } from '../nucleo/luz';
import { acercar } from '../nucleo/zoom';
import { vaho, type OpcionesVaho } from '../efectos/vaho_humo';
import { dibujar as inserto, type OpcionesPierna } from '../detalles/d_pierna';
import { BANCO_1, HUECO_VENTANA, interior, primerTermino, type EstadoInterior } from '../escenarios/cabana';
import { luciaNina, type OpcionesNina } from '../personajes/familia';
import { lenador, matrizLenador, type Matriz, type OpcionesLenador, type Pose } from '../personajes/lenador';
import { NINA_CAMA, SIN_CAJA } from './acto2_c';
import { LUMBRE_2, lumbreFria, sombraEstirada } from './acto2_luz';

/** Sentado en el banco de junto a la lumbre, de cara a la cama y a la puerta: la lumbre le queda a la espalda. */
export const PADRE_6 = { x: BANCO_1.x + 9, y: BANCO_1.y + 14 };
/** Encuadres cerrados (×2): el punto que va al centro de la pantalla. Cabeza y manos, entre y 150 y 300 de pantalla. */
export const CERCA_6 = { x: 100, y: 300 }, ARRIBA_6 = { x: 100, y: 276 };
/** La sombra en la pared en P2.6–P2.7 (V15): dónde caen sus pies, cuánto crece (ancho, alto) y la fila donde acaba la pared. */
export const PARED_6 = { x: 96, y: 292, ex: 1.4, ey: 1.4, tope: 292 };
/** La sombra de antes de V15, que sigue usando P3.1 (acto3_a.ts) hasta que el lote 12 lo remonte con `PARED_6`. */
export const SOMBRA = { x: 96, y: 284, ex: 2.1, ey: 2.5 };
/** La pantorrilla desnuda, respecto a sus pies (poses del banquito): es lo más claro del cuadro. */
export const PANTORRILLA = { dx: 24, dy: -13, desde: 1500 };

type Paso = readonly [desde: number, pose: Pose, cuadro: number];
// ── P2.6 · 7 s · M lateral cerrado y D ─────────────────────────────────────────────────────────────
// Se ve: el hombre mira a la niña dormida y luego la olla vacía. Apoya el talón en un banquito, se sube el
//   pantalón: la pantorrilla desnuda. Se aprieta el cinturón encima de la rodilla. Toma el hacha. Detalle: el
//   filo se posa en la piel, midiendo, y se levanta. De vuelta: alza el hacha sobre su pierna; la sombra también.
// Se entiende: va a cortarse la pierna para darle de comer a la niña.
/** Golpes (ms): general (la niña, la olla) · cerrado · inserto `d_pierna` (1,5 s) · cerrado con el hacha arriba, hasta el corte seco. */
export const G26 = { olla: 500, cerca: 1000, inserto: 4000, vuelve: 5500 };
/** El hombre cuadro a cuadro: pierna al banquito (5) · cinturón (6, el 4 aprieta) · toma el hacha (3) · la alza (3) y la sostiene. */
export const PASOS_26: readonly Paso[] = [
  [0, 'sentado', 0],
  [1000, 'pierna_banquito', 0], [1160, 'pierna_banquito', 1], [1320, 'pierna_banquito', 2], [1500, 'pierna_banquito', 3], [1720, 'pierna_banquito', 4],
  [2150, 'cinturon', 0], [2320, 'cinturon', 1], [2490, 'cinturon', 2], [2660, 'cinturon', 3], [2830, 'cinturon', 4], [3250, 'cinturon', 5],
  [3450, 'tomar_hacha', 0], [3630, 'tomar_hacha', 1], [3810, 'tomar_hacha', 2],
  [G26.vuelve, 'hacha_alzada', 1], [G26.vuelve + 160, 'hacha_alzada', 2], [G26.vuelve + 320, 'hacha_alzada', 3],
];
/** Las siluetas de cada paso, hechas una vez al cargar (la sombra de la pared es la de la pose). */
const FIGURAS: Matriz[] = PASOS_26.map(([, pose, cuadro]) => matrizLenador({ pose, cuadro }));
const TOMA = PASOS_26.findIndex(([, pose]) => pose === 'tomar_hacha');
/** El banquito de la pose (sus 13 × 8 px de abajo a la derecha): en el plano general, antes de subir la pierna. */
const BANQUITO = matrizLenador({ pose: 'pierna_banquito', cuadro: 0 });
const SOLO_BANQUITO: OpcionesPegar = { recorte: { x: BANQUITO.m[0].length - 13, y: BANQUITO.m.length - 8, w: 13, h: 8 } };
/** El hacha apoyada junto al banco, a la vista hasta que la toma: la de `tomar_hacha` 0 sin la mano (filas −18..−3, 16 columnas). */
const HACHA_SUELO: string[] = (() => {
  const m = matrizLenador({ pose: 'tomar_hacha', cuadro: 0 }), f = m.m.slice(m.ay - 18, m.ay - 2).map(r => r.slice(0, 16));
  const metal = (x: number, y: number): boolean => 'mia'.includes(f[y]?.[x] ?? '.');
  return f.map((r, y) => [...r].map((c, x) => 'mia'.includes(c) || (c === 'k' && (metal(x - 1, y) || metal(x + 1, y) || metal(x, y - 1) || metal(x, y + 1))) ? c : '.').join(''));
})();
type Paso2 = ((l: Lienzo, t: number) => void) | null;
/**
 * Qué lleva la escena además del hombre: radio e inclinación de la llama, el banquito suelto (general), el hacha apoyada,
 * la pantorrilla encendida, la niña (pálida, ojo abierto) y dos pasos del plano: tras el decorado y tras las luces.
 */
export const ESC = { radio: 32, inclina: 0, banquito: false, hacha: false, piel: false, palida: true, ojo: false, decorado: null as Paso2, luz: null as Paso2 };

const CASA: EstadoInterior = { t: 0, afuera: 'ventisca', mesa: 'no', mantas: 5, lena: 0, estante: false, escarcha: 0.6, primerTermino: false };
const HIJA: OpcionesNina = { pose: 'en_cama', cuadro: 0, espejo: true, remapa: SIN_CAJA.palida };
export const EL_6: OpcionesLenador = { pose: 'sentado', cuadro: 0, ojos: 'angustia' };
const V_NINA: OpcionesVaho = { intervalo: 1600, fuerza: 1.4, dir: -1, desfase: 300 };
const D_PIERNA: OpcionesPierna = { espejo: true };   // la rodilla a la izquierda y el pie a la derecha, como en el plano

/** Índice del paso que toca en `t`. */
export function pasoEn(pasos: readonly Paso[], t: number): number {
  let k = 0;
  while (k + 1 < pasos.length && t >= pasos[k + 1][0]) k++;
  return k;
}

/** La noche por la ventana (emisiva en el decorado), apagada a luz 1: que no compita con la piel. */
function apagarVentana(l: Lienzo): void {
  const v = HUECO_VENTANA, x0 = Math.max(0, v.x - camX(l) - 1), x1 = Math.min(ANCHO, v.x - camX(l) + v.w + 1);
  for (let y = v.y - camY(l); y < v.y - camY(l) + v.h; y++) for (let i = y * ANCHO + x0, f = y * ANCHO + x1; i < f; i++) l.pix[i] &= ~EMISIVO;
  luzCaja(l, v.x, v.y, v.w, v.h, 1);
}

const PIEL = idx('s'), FILO = idx('w') | EMISIVO;
/** La pantorrilla desnuda, encendida por la lumbre (como en el inserto): piel en color puro y un filo `w` arriba. */
function encender(l: Lienzo): void {
  const x0 = PADRE_6.x + PANTORRILLA.dx - 8 - camX(l), y0 = PADRE_6.y + PANTORRILLA.dy - 3 - camY(l), pix = l.pix;
  for (let x = x0; x < x0 + 16; x++) for (let y = y0, arriba = true; y < y0 + 7; y++) {
    const i = y * ANCHO + x;
    if ((pix[i] & ~EMISIVO) !== PIEL) { arriba = true; continue; }
    pix[i] = arriba ? FILO : PIEL | EMISIVO; arriba = false;
  }
}

/**
 * Lo común de P2.6 y P2.7: la cabaña, la niña, el hombre (`EL_6`, ya puesto) con su silueta `s`, la lumbre baja,
 * el resplandor en la pared y la sombra. `piel`: la pantorrilla desnuda recibe la luz más alta del cuadro.
 */
export function escena(l: Lienzo, t: number, s: Matriz): void {
  const { radio, inclina, piel } = ESC;
  CASA.t = t;
  interior(l, CASA);
  ESC.decorado?.(l, t);
  HIJA.cuadro = ESC.ojo ? 1 : 0; HIJA.remapa = ESC.palida ? SIN_CAJA.palida : SIN_CAJA.color;   // sin la caja amarilla en la boca (B22)
  luciaNina(l, NINA_CAMA.x, NINA_CAMA.y, HIJA);
  if (ESC.hacha) pegar(l, HACHA_SUELO, PADRE_6.x - 17, PADRE_6.y - 18);
  if (ESC.banquito) pegar(l, BANQUITO.m, PADRE_6.x - BANQUITO.ax + BANQUITO.m[0].length - 13, PADRE_6.y - 8, SOLO_BANQUITO);
  lenador(l, PADRE_6.x, PADRE_6.y, EL_6);
  primerTermino(l);
  lumbreFria(l, t, radio, inclina > 1 ? 1 : 0, 1, inclina);    // la corriente de la puerta aviva y tumba la llama
  luzRedonda(l, 112, 250, 84 + parpadeo(t, 5), 3);             // lo poco que la lumbre pone en la pared: el teatro de sombras
  luzCaja(l, 90, PARED_6.tope, 72, 38, 1);                      // la cama, en la sombra de él
  luzRedonda(l, PADRE_6.x - 4, PADRE_6.y - 22, 30, 3);          // y en él: la lumbre le da en la espalda
  apagarVentana(l);
  const esp = EL_6.espejo === true, x0 = PARED_6.x - Math.round((esp ? s.m[0].length - s.ax : s.ax) * PARED_6.ex);
  sombraEstirada(l, s.m, x0, PARED_6.y, PARED_6.ex, PARED_6.ey, 3, esp, PARED_6.tope);
  sombraEstirada(l, s.m, PADRE_6.x + 39, PADRE_6.y + 1, 1.8, 0.35, 2, esp, 448);   // su sombra en el piso, más allá del banquito (tapa el otro banco)
  luzRedonda(l, PADRE_6.x + 6, PADRE_6.y - 42, 9, 3);           // la cara, a luz 3: el ojo k se lee (B1)
  if (piel) { luzRedonda(l, PADRE_6.x + PANTORRILLA.dx, PADRE_6.y + PANTORRILLA.dy, 13, 4); encender(l); }
  ESC.luz?.(l, t);
  vaho(l, NINA_CAMA.x - 13, NINA_CAMA.y - 17, t, V_NINA);
}

export function dibujarP26(l: Lienzo, t: number): void {
  if (t >= G26.inserto && t < G26.vuelve) { inserto(l, t - G26.inserto, D_PIERNA); return; }
  const k = pasoEn(PASOS_26, t), [, pose, cuadro] = PASOS_26[k], general = t < G26.cerca;
  EL_6.pose = pose; EL_6.cuadro = cuadro; EL_6.mira = undefined;
  EL_6.espejo = general && t >= G26.olla;                      // en el general mira la cama y luego la olla
  EL_6.ojos = pose === 'cinturon' && cuadro === 4 ? 'cerrados' : pose === 'hacha_alzada' ? 'neutro' : 'angustia';
  ESC.radio = LUMBRE_2['P2.6'].radio; ESC.inclina = 0; ESC.banquito = general; ESC.hacha = t < PASOS_26[TOMA][0]; ESC.piel = t >= PANTORRILLA.desde;
  ESC.palida = true; ESC.ojo = false; ESC.decorado = null; ESC.luz = null;
  escena(l, t, FIGURAS[k]);
  if (general) return;
  if (t < G26.inserto) acercar(l, CERCA_6.x, CERCA_6.y);
  else acercar(l, ARRIBA_6.x, ARRIBA_6.y);                     // con el hacha arriba: más pared, para la sombra entera
}
