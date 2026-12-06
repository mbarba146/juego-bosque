// Acto I (encargo V12a), segunda parte: P1.3 (el conejo, plano detalle de V11a) y P1.4 (la bufanda).
import { ALTO, ANCHO, BAYER, type Lienzo } from '../nucleo/tipos';
import { luzRedonda, parpadeo, vineta } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { paso } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { dibujar as talla, TIEMPOS_TALLA } from '../detalles/d_talla';
import { interior, primerTermino, SUELO_Y, type EstadoInterior } from '../escenarios/cabana';
import { anudar, type OpcionesDuo } from '../personajes/familia_duos';
import { limpiaAux, lumbreHogar, AUX, SILUETA, sombras } from './acto1_luz';

// ── P1.3 · 5 s · D ─────────────────────────────────────────────────────────────────────────────────
// Se ve: manos grandes tallan con una navaja un trozo de madera; caen virutas. La madera ya tiene dos orejas
//   largas: es un conejo. Las manos grandes lo ponen en dos manos pequeñas, que lo aprietan.
// Se entiende: el padre le hace un juguete a su hija. (Estampa 1: el conejo.)
/** Golpes (ms), los de V11a: 3 pasadas de navaja · giro del conejo · entrega · las manitas aprietan · pausa. */
export const G13 = TIEMPOS_TALLA;
export function dibujarP13(l: Lienzo, t: number): void {
  talla(l, t);                                                // fondo, manos, virutas y su propia luz
}

// ── P1.4 · 5 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la mujer, agachada, le da dos vueltas al cuello de la niña con una bufanda amarilla, se la anuda y
//   le besa la frente. La niña abraza el conejo de madera.
// Se entiende: la bufanda es de la niña y se la puso su madre. (Estampa 2: la bufanda.)
/**
 * Golpes (ms): inicio de cada cuadro de `anudar` (trae, 1.ª vuelta, 2.ª, nudo, aprieta, manos en los hombros) y del
 * beso (se inclina, besa). V15 lote 11 (A13): la general solo mientras trae la bufanda; a la 1.ª vuelta, cerrado ×2.
 */
export const G14 = [0, 650, 1250, 1850, 2450, 2850, 3650, 3900];
/** El cerrado (F1) sobre las dos: cabezas hacia y 190–210 de pantalla; el resto de la casa, casi negro. */
export const CERRADO_14 = { desde: G14[1], cx: 171, cy: 330 };
/** La niña, ante la puerta cerrada (fondo liso: la bufanda es lo más vivo); la ventana queda arriba a la izquierda. */
export const NINA_14 = { x: 183, y: SUELO_Y };
const CASA: EstadoInterior = { t: 0, afuera: 'atardecer', primerTermino: false };
const SOMBRA: OpcionesDuo = { remapa: SILUETA }, DUO: OpcionesDuo = {};
const K = idx('k'), FILO = emi('w');

/** En el beso, un filo de luz de la lumbre en el contorno entre las dos cabezas (si no, se funden en una mancha). */
function filoBeso(l: Lienzo, x: number, y: number): void {
  for (let yy = y - 38; yy <= y - 28; yy++) for (let xx = x - 7; xx <= x - 5; xx++) if (l.pix[yy * 207 + xx] === K) l.pix[yy * 207 + xx] = FILO;
}

/** Fuera del óvalo (pantalla) de las dos, la casa se va a negro: tramado a `k`, del todo a `borde` px del óvalo. */
function aNegro(l: Lienzo, cx: number, cy: number, r: number, borde: number): void {
  for (let sy = 0, i = 0; sy < ALTO; sy++) {
    const fila = (sy & 3) * 4, dy = (sy - cy) * 1.15;
    for (let sx = 0; sx < ANCHO; sx++, i++) {
      const d = Math.hypot(sx - cx, dy) - r;
      if (d > 0 && BAYER[fila + (sx & 3)] < Math.min(16, Math.round((d * 16) / borde))) { l.pix[i] = K; l.luz[i] = 0; }
    }
  }
}

/**
 * `p` lo pasa siempre el reproductor. La estampa 2 (acto1_estampas) llama sin él y recibe el cuadro SIN el cerrado:
 * su recorte y la silueta en `AUX` están en coordenadas del mundo.
 */
export function dibujarP14(l: Lienzo, t: number, p?: number): void {
  let k = 0;
  while (k < 7 && t >= G14[k + 1]) k++;
  CASA.t = t;
  interior(l, CASA);
  DUO.vaiven = paso(t, 260, 4);                                    // la punta de la bufanda se mece
  anudar(l, NINA_14.x, NINA_14.y, k, DUO);
  primerTermino(l);
  lumbreHogar(l, t, 230, 2, 2);
  luzRedonda(l, NINA_14.x - 12, NINA_14.y - 28, 64 + parpadeo(t));   // la lumbre les da de lleno: el plano se cierra sobre las dos
  vineta(l, NINA_14.x - 14, NINA_14.y - 40, 72, 110);
  limpiaAux(); anudar(AUX, NINA_14.x, NINA_14.y, k, SOMBRA);
  sombras(l, 1);
  if (k === 7) filoBeso(l, NINA_14.x, NINA_14.y);
  if (p === undefined || t < CERRADO_14.desde) return;
  acercar(l, CERRADO_14.cx, CERRADO_14.cy);
  vineta(l, 103, 224, 50, 22);
  aNegro(l, 103, 226, 54, 22);                                       // fuera de las dos, la casa casi negra
}
