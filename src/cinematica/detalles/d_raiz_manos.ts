// P6.9 · La raíz con sus manos (V15 corta A), mitad de `d_raiz.ts`: las dos manos negras de la figura agarran su
// propio hilo junto al pecho y tiran hacia fuera; la carne cede y las raíces doradas no. Brazos y puños se pintan una
// vez, una tela por cada cuarto de tensión, con los puños SOBRE el hilo de esa tensión (el hilo pasa por dentro).
import { pegar } from '../nucleo/bufer';
import type { Lienzo } from '../nucleo/tipos';
import { GUANTE } from './d_tipos';
import { cadena, masa, tela, type Punto, type Tela } from './d_trazo';

/** Esquina (pantalla) de las telas de los brazos. */
const X0 = 92, Y0 = 118;
/** Hombros y codos (pantalla) del brazo de atrás [0] y del de delante [1]; los puños van al hilo. */
const HOMBRO: Punto[] = [[126, 146], [116, 154]], CODO: Punto[] = [[154, 165], [134, 181]];
/** Dónde agarra cada puño (x de pantalla) con la tensión 0..1: tirando, los dos se van hacia fuera. */
const AGARRA = [[176, 188], [148, 158]] as const;

/** La y del hilo `pts` ([x, y, …]) en la columna `x`: la del punto más cercano. */
function yEn(pts: readonly number[], x: number): number {
  let m = 1e9, y = 0;
  for (let i = 0; i < pts.length; i += 2) { const d = Math.abs(pts[i] - x); if (d < m) { m = d; y = pts[i + 1]; } }
  return y;
}

/** Los dos brazos con la tensión `u` sobre el hilo `pts`: tubo negro con filo `G`, puño cerrado y tres garras encima. */
function brazos(pts: readonly number[], u: number): Tela {
  const t = tela(130, 140);
  for (let b = 0; b < 2; b++) {                                                    // el de atrás primero
    const fx = Math.round(AGARRA[b][0] + (AGARRA[b][1] - AGARRA[b][0]) * u), fy = yEn(pts, fx) - Y0, x = fx - X0;
    masa(t, cadena([[HOMBRO[b][0] - X0, HOMBRO[b][1] - Y0], [CODO[b][0] - X0, CODO[b][1] - Y0], [x - 4, fy - 4]], [6, 4.6, 4]), GUANTE);
    masa(t, [[x - 2, fy, 6.5, x + 3, fy + 1, 6]], GUANTE);                          // el puño, cerrado sobre el hilo
    for (let d = 0; d < 3; d++) masa(t, [[x - 3 + d * 3.5, fy - 6, 1.5, x - 1 + d * 3.5, fy + 6, 1.3]], GUANTE);   // garras que lo abrazan
  }
  return t;
}

/** Una tela por cada cuarto de tensión (0, ¼, ½, ¾, 1), hecha UNA vez con los hilos de `d_raiz`. */
export function armaManos(hilos: readonly (readonly number[])[]): Tela[] {
  return hilos.map((pts, k) => brazos(pts, k / (hilos.length - 1)));
}

/** Pega los brazos de la tensión `k` (índice de cuarto). Va después del hilo: los puños lo tapan donde lo agarran. */
export function manosTiran(l: Lienzo, telas: readonly Tela[], k: number): void {
  pegar(l, telas[Math.max(0, Math.min(telas.length - 1, k))], X0, Y0);
}
