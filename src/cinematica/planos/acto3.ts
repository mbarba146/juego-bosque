// Acto III · El trato (encargo V12c): la noche del trato. Los planos están en acto3_a.ts … acto3_e.ts; el
// escenario común y la luz, en acto3_luz.ts.
import type { Plano } from '../nucleo/tipos';
import { TIEMPOS_APRETON } from '../detalles/d_apreton';
import { plano } from './tiempos';
import { dibujarP31, dibujarP32 } from './acto3_a';
import { dibujarP33, dibujarP34 } from './acto3_b';
import { dibujarP35, dibujarP36 } from './acto3_c';
import { dibujarP37, dibujarP38 } from './acto3_d';
import { dibujarP39, dibujarP310 } from './acto3_e';

export const ACTO_3: Plano[] = [
  plano('P3.1', 'trato', dibujarP31),
  plano('P3.2', 'trato', dibujarP32),
  plano('P3.3', 'trato', dibujarP33),
  plano('P3.4', 'trato', dibujarP34),
  plano('P3.5', 'trato', dibujarP35),
  plano('P3.6', 'trato', dibujarP36),
  plano('P3.7', 'trato', dibujarP37),
  plano('P3.8', 'trato', dibujarP38, { sonidos: [{ en: TIEMPOS_APRETON.aprieta, id: 'trato' }] }),
  plano('P3.9', 'trato', dibujarP39),
  plano('P3.10', 'trato', dibujarP310),
];
/** Instantes clave (p) de cada plano: zona segura y capturas oficiales. V15 lote 12 r1: P3.4, P3.5, P3.7, P3.9 y P3.10,
 *  fuera de los últimos 600 ms y de los fundidos (P3.9 funde desde 0,8). */
export const CLAVES_3: Record<string, number[]> = {
  'P3.1': [0.06, 0.4, 0.62], 'P3.2': [0.2, 0.5, 0.8], 'P3.3': [0.3, 0.7, 0.9], 'P3.4': [0.4, 0.72, 0.84],
  'P3.5': [0.3, 0.6, 0.86], 'P3.6': [0.15, 0.42, 0.72], 'P3.7': [0.14, 0.5, 0.72], 'P3.8': [0.25, 0.6, 0.97],
  'P3.9': [0.11, 0.45, 0.77], 'P3.10': [0.12, 0.34, 0.78],
};
