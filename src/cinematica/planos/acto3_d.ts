// Acto III (encargo V12c; V15 lote 12), cuarta parte: P3.7 (el vaho de la niña) y P3.8 (el apretón, plano detalle de V11a).
import type { Lienzo } from '../nucleo/tipos';
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzRedonda } from '../nucleo/luz';
import { acercar } from '../nucleo/zoom';
import { resplandorPecho } from '../efectos/dorado';
import { dibujar as dibujarApreton } from '../detalles/d_apreton';
import { primerTermino } from '../escenarios/cabana';
import { anclasLenador, lenador, matrizLenador, type Matriz, type OpcionesLenador } from '../personajes/lenador';
import { CABEZAS } from '../personajes/lenador_cabeza';
import { CADERA_SENTADO } from '../personajes/lenador_piernas';
import { ancla, type OpcionesNegro } from '../personajes/negro';
import { venado } from '../personajes/venado';
import { banquito, vasoPiso, visita, voltear } from './acto3_b';
import { bancoHombre, bordeCalido, casa, HOMBRE, lumbreTrato, luzNina, NEGRO, serio, vahoNina, VENADO } from './acto3_luz';

// ── P3.7 · 4 s · M lateral, cerrado ────────────────────────────────────────────────────────────────
// Se ve: el hombre mira a la niña. Pasa un vaho; el siguiente tarda mucho y, cuando llega, es apenas un punto.
//   El ojo de la niña sigue abierto, mirándolo. El hombre respira hondo y se pone de pie.
// Se entiende: la niña sigue viva, pero le queda muy poco; él decide.
/**
 * Golpes (ms), todo en cerrado ×2 sobre él y la cama: sentado donde acabó P3.6, vuelto hacia la cama (de nuca) · un
 * vaho claro contra la pared oscura · espera de 1,7 s (la niña parpadea una vez) · el vaho mínimo, un punto de 2 × 2 ·
 * respira hondo (el pecho sube 1 px) · se encoge (anticipación) · de pie, de cara al visitante, que sigue con la mano tendida.
 */
export const G37 = { vaho: 150, parpadea: [1450, 1600], gira: 1850, minimo: 2750, hondo: [2900, 3250], encoge: 3300, pie: 3450, firme: 3600 };
/** Fuerza de los dos vahos: una nube clara y luego un solo punto de 2 × 2 (fuerza < 1: nunca menos de 2 px). */
export const VAHOS_7 = [2, 0.8];
/** El punto que va al centro en el cerrado: él abajo, la cara de la niña arriba, la mano tendida que entra por la izquierda. */
export const CERCA_7 = { x: 131, y: 318 };
const VISITA: OpcionesNegro = { filo: -1, filoClave: 'd', manta: true };
const EL: OpcionesLenador = { pose: 'de_pie', cuadro: 0, espejo: true, ojos: 'neutro' };
const NUCA_EL: OpcionesLenador = { pose: 'sentado', mira: 'nuca', espejo: true };
/** Sentado de nuca, como matriz partida en la cadera: el torso sube o se encoge sin que se muevan los pies. */
const NUCA: Matriz = matrizLenador(NUCA_EL);
const ANCHO_N = NUCA.m[0].length, CORTE = NUCA.ay - CADERA_SENTADO;
const ABAJO: OpcionesPegar = { espejo: true, recorte: { x: 0, y: CORTE - 1, w: ANCHO_N, h: NUCA.m.length - CORTE + 1 } };
const ARRIBA: OpcionesPegar = { espejo: true, recorte: { x: 0, y: 0, w: ANCHO_N, h: CORTE } };
/** De pie: dónde quedan sus pies (r1: se alza desde su banquito con medio paso al frente, para no taparle la cara a la niña;
 *  P3.9 lo vuelve a poner aquí). */
export const DE_PIE_7 = { x: HOMBRE.x + 10, y: HOMBRE.y + 5 };

/** r1: la misma figura con la cara a medio perfil hacia la cama (nariz y barba asoman): la cabeza de perfil, volteada en su caja. */
const GIRA: string[] = (() => {
  const P = matrizLenador({ pose: 'sentado', mira: 'perfil' }).m, N = CABEZAS.nuca.joven.m, C = CABEZAS.perfil.joven.m;
  const w = N[0].length, h = N.length;
  let hx = -1, hy = -1;
  for (let y = 0; hx < 0 && y + h <= NUCA.m.length; y++) for (let x = 0; hx < 0 && x + w <= ANCHO_N; x++)
    if (N.every((f, j) => [...f].every((c, i) => c === '.' || NUCA.m[y + j][x + i] === c))) { hx = x; hy = y; }
  return NUCA.m.map((f, y) => [...f].map((c, x) => {
    const i = w - 1 - (x - hx), j = y - hy;
    return j >= 0 && j < h && i >= 0 && i < w && C[j][i] !== '.' ? P[y][hx + i] : c;
  }).join(''));
})();

function sentadoNuca(l: Lienzo, x: number, y: number, sube: number, avanza: number, m: string[]): void {
  const x0 = x + NUCA.ax - ANCHO_N + 1, y0 = y - NUCA.ay;
  pegar(l, m, x0, y0 + CORTE - 1, ABAJO);
  pegar(l, m, x0 - avanza, y0 - sube, ARRIBA);
}

/** Él, sentado de nuca (respira, se encoge) o ya de pie: se pinta dos veces, en el cuadro y para sacarle el borde cálido. */
function hombre37(l: Lienzo, t: number): void {
  if (t < G37.pie) {
    const sube = t >= G37.hondo[0] && t < G37.hondo[1] ? 1 : 0, encoge = t >= G37.encoge;
    sentadoNuca(l, HOMBRE.x, HOMBRE.y, encoge ? -1 : sube, encoge ? 1 : 0, t >= G37.gira ? GIRA : NUCA.m);
  } else {
    EL.cuadro = t < G37.firme ? 1 : 0;
    lenador(l, DE_PIE_7.x, DE_PIE_7.y, EL);
  }
}

export function dibujarP37(l: Lienzo, t: number): void {
  casa(l, t, 0, t < G37.parpadea[0] || t >= G37.parpadea[1]);
  banquito(l);
  vasoPiso(l);
  const m = ancla(visita(l, 'ofrece', VISITA), 'mano', NEGRO.x, NEGRO.y), mx = m[0], my = m[1];
  serio(l, NEGRO.x, NEGRO.y);                          // la sonrisa fue solo de P3.6
  venado(l, 'tendido', VENADO.x, VENADO.y);
  bancoHombre(l);
  const sentado = t < G37.pie;
  hombre37(l, t);
  bordeCalido(l, t, hombre37, HOMBRE.x - 30, HOMBRE.y - 70, 50, 75);   // corta C: la lumbre lo perfila desde la izquierda
  primerTermino(l);
  lumbreTrato(l, t, 50, 1, 0, true);                   // silencio visual: la lumbre casi no parpadea y no alcanza la pared de la cama
  luzRedonda(l, 128, 342, 54, 1);                      // lo poco que llega abajo: la cama, él, el venado; la pared queda a oscuras
  luzRedonda(l, 126, 336, 34, 2);                      // corta C: la lumbre barre el piso y el frente de la cama (no el banquito: nada de rayas)
  luzRedonda(l, 122, 316, 20, 3);                      // y la colcha detrás de su cabeza (no la pared del vaho): él se recorta a contraluz
  luzRedonda(l, 134, 306, 24, 2);                      // la niña bajo las mantas, a media luz
  luzNina(l, 4, 13);
  luzRedonda(l, mx + 1, my, 9, 3);                     // la mano tendida, que espera
  luzRedonda(l, HOMBRE.x - 2, HOMBRE.y - 30, 22, 4);   // él, de cara a la cama y de lado a la lumbre
  luzRedonda(l, HOMBRE.x, HOMBRE.y - 36, 15, 4);       // r1: cara, gorro y hombros con forma
  if (!sentado) {                                      // de pie, de cara al trato: el resplandor vuelve a verse
    const a = anclasLenador(DE_PIE_7.x, DE_PIE_7.y, EL);
    luzRedonda(l, a.ojosX, a.ojosY, 12, 4);            // corta C: de pie, la cara sigue a plena luz
    resplandorPecho(l, a.pechoX, a.pechoY, 0.45, 6);
  }
  vahoNina(l, t - G37.vaho, VAHOS_7[0]);
  if (t >= G37.minimo) vahoNina(l, t - G37.minimo, VAHOS_7[1]);
  acercar(l, CERCA_7.x, CERCA_7.y);
}

// ── P3.8 · 6 s · D ─────────────────────────────────────────────────────────────────────────────────
// Se ve: la mano del hombre aprieta la mano enguantada. De la manga del hombre sale un hilo dorado que da dos
//   vueltas a las manos y se mete por la manga negra. En la muñeca del hombre el hilo queda como una lazada
//   suelta, sin nudo. Dentro del hilo viajan tres puntos de luz hacia la figura; al pasar el último, el brillo
//   de la manga del hombre se apaga y el puño blanco de la figura se ilumina por dentro.
// Se entiende: se cerró un trato; algo luminoso pasa del hombre a la figura.
/** Golpes: los de `TIEMPOS_APRETON` (se toman · aprietan · el hilo en 1,5 s · tres luces · el brillo cambia de dueño). Sin destello.
 *  Volteado (r1): la mano del hombre entra por la derecha, como está él en los generales. */
export function dibujarP38(l: Lienzo, t: number): void {
  dibujarApreton(l, t);
  voltear(l);
}
