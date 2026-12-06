// P6.5 · El pecho por dentro (encargo V11b). El saco negro abierto, el hueco del pecho y, al fondo, la brasa
// casi apagada. El hilo dorado llega por la manga y baja al hueco; tres luces corren por él y caen dentro:
// la brasa pasa de «baja» a «viva» en 4 pasos y alumbra el saco por dentro. Los hombros se aflojan 2 px.
import { limpiar, pegar, rect, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda, parpadeo } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre } from '../nucleo/ruido';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { hebra, muestrea } from './d_b_comun';
import { brasaGrande, HUECO, pecho } from './d_pecho_piezas';

const SACO = pecho(false);
const ALTO_HOMBROS = 124;
const ARRIBA: OpcionesPegar = { recorte: { x: 0, y: 0, w: 207, h: ALTO_HOMBROS } };
const ABAJO: OpcionesPegar = { recorte: { x: 0, y: ALTO_HOMBROS, w: 207, h: 448 - ALTO_HOMBROS } };

/** El hilo, de la manga (borde izquierdo) al borde del hueco y de ahí a la brasa. Puntos ya muestreados. */
export const HILO_PECHO: number[] = muestrea([0, 136, 26, 160, 50, 170, HUECO.x - 34, HUECO.y - 46, HUECO.x - 26, HUECO.y - 22, HUECO.x - 10, HUECO.y - 6, HUECO.x - 1, HUECO.y - 1]);
/** Por dónde llega el hilo, por dónde entra en el hueco y la brasa. */
export const ANCLAS = { manga: { x: 0, y: 136 }, entra: { x: HUECO.x - 34, y: HUECO.y - 46 }, brasa: { x: HUECO.x, y: HUECO.y } };
/** Momentos (ms) del plano de 4 s: el hilo llega; cada luz sale de la manga y cae en la brasa; los hombros bajan. */
export const TIEMPOS_PECHO = { hilo: 0, hiloFin: 600, luces: 700, cadaLuz: 600, viaje: 700, hombros: 2900, fin: 4000 };
const T = TIEMPOS_PECHO;
/** Radio de la luz de la brasa en cada paso. */
export const RADIO_BRASA = [44, 70, 110, 250];

export interface OpcionesPecho {
  /** 0..3: paso de la brasa (0 baja … 3 viva). Sin él, sube con cada luz que cae. */
  paso?: number;
  /** 0..1: cuánto hilo hay. */
  hilo?: number;
  /** Posición 0..1 de cada luz sobre el hilo (fuera de 0..1 no se pinta). */
  luces?: readonly number[];
  /** 0..2: px que han bajado los hombros. */
  hombros?: number;
}
const LUCES = [0, 0, 0];
const Y = emi('y'), X = emi('x'), TT = emi('t');

export function dibujar(l: Lienzo, t: number, o: OpcionesPecho = {}): void {
  let caidas = 0;
  for (let i = 0; i < 3; i++) {
    const sale = T.luces + i * T.cadaLuz;
    LUCES[i] = t < sale ? -1 : (t - sale) / T.viaje;
    if (LUCES[i] >= 1) caidas++;
  }
  const paso = o.paso ?? caidas, luces = o.luces ?? LUCES;
  const hombros = Math.round(o.hombros ?? (t < T.hombros ? 0 : t < T.hombros + 160 ? 1 : 2));
  limpiar(l, 'k');
  pegar(l, SACO, 0, ALTO_HOMBROS, ABAJO);
  pegar(l, SACO, 0, hombros, ARRIBA);
  const n = HILO_PECHO.length >> 1, hasta = Math.round((o.hilo ?? entre(t, T.hilo, T.hiloFin)) * n);
  brasaGrande(l, HUECO.x, HUECO.y, paso, t);
  hebra(l, HILO_PECHO, 0, hasta, t);
  for (const u of luces) {                                    // las luces: las mismas tres del apretón
    if (u < 0 || u >= 1 || u * n > hasta) continue;
    const k = Math.floor(u * n), x = HILO_PECHO[k * 2], y = HILO_PECHO[k * 2 + 1];
    rect(l, x - 4, y - 1, 10, 4, TT); rect(l, x - 1, y - 4, 4, 10, TT);
    rect(l, x - 3, y - 1, 8, 4, Y); rect(l, x - 1, y - 3, 4, 8, Y); rect(l, x - 1, y - 1, 4, 4, X);
  }
  // Al caer cada luz, un fogonazo corto; con la tercera, la brasa prende de golpe.
  let golpe = 0;
  if (o.paso === undefined) for (let i = 0; i < 3; i++) { const e = t - (T.luces + i * T.cadaLuz + T.viaje); if (e >= 0 && e < 140) golpe = i === 2 ? 60 : 18; }
  luzBase(l, 0);
  luzRedonda(l, HUECO.x, HUECO.y, 120, 1);                    // lo justo para adivinar el saco
  luzRedonda(l, HUECO.x, HUECO.y, RADIO_BRASA[Math.max(0, Math.min(3, paso))] + golpe + (paso > 0 ? parpadeo(t) : 0));
}

export const FICHAS: Fichas = {
  /** t en ms (0..4000): llega el hilo, caen tres luces, la brasa prende y los hombros bajan. */
  pecho(l, t) { dibujar(l, t); },
};
