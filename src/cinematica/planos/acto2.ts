// Acto II · El invierno (encargo V12b): el arroyo se congela, la madre muere, se acaban la comida y la leña,
// y el padre se amarra el cinturón. Los planos están en acto2_a.ts … acto2_e.ts; la luz, en acto2_luz.ts.
import type { Plano } from '../nucleo/tipos';
import { plano } from './tiempos';
import { dibujarP21, dibujarP24 } from './acto2_a';
import { dibujarP22, dibujarP23 } from './acto2_b';
import { dibujarP25 } from './acto2_c';
import { dibujarP26 } from './acto2_d';
import { dibujarP27, G27 } from './acto2_e';

/** Instantes clave (ms) de cada plano, para las capturas de revisión: fuera de los últimos 600 ms y del fundido de salida. */
export const CLAVES_2: Record<string, number[]> = {
  'P2.1': [1200, 2480], 'P2.2': [600, 1600, 3800], 'P2.3': [400, 2200, 3300], 'P2.4': [800, 3000],
  'P2.5': [600, 2350, 3300], 'P2.6': [2000, 4600, 6200], 'P2.7': [1320, 2200, 3200],
};
const de = (id: string): { claves: number[] } => ({ claves: CLAVES_2[id] });
export const ACTO_2: Plano[] = [
  plano('P2.1', 'helada', dibujarP21, de('P2.1')),
  plano('P2.2', 'helada', dibujarP22, de('P2.2')),
  plano('P2.3', 'helada', dibujarP23, de('P2.3')),
  plano('P2.4', 'helada', dibujarP24, de('P2.4')),
  plano('P2.5', 'helada', dibujarP25, de('P2.5')),
  plano('P2.6', 'helada', dibujarP26, de('P2.6')),
  plano('P2.7', 'helada', dibujarP27, { ...de('P2.7'), sonidos: G27.toques.map(en => ({ en, id: 'golpe' })) }),
];
export { LUMBRE_2 } from './acto2_luz';
