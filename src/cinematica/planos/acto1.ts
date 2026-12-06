// Acto I · La lumbre (encargo V12a): la familia feliz. Los planos están en acto1_a.ts … acto1_c.ts; la luz y
// las sombras de pared, en acto1_luz.ts; las tres estampas (las usan V12d y V12g), en acto1_estampas.ts.
import type { Plano } from '../nucleo/tipos';
import { plano } from './tiempos';
import { dibujarP11, dibujarP12 } from './acto1_a';
import { dibujarP13, dibujarP14 } from './acto1_b';
import { dibujarP15 } from './acto1_c';

export const ACTO_1: Plano[] = [
  plano('P1.1', 'lumbre', dibujarP11),
  plano('P1.2', 'lumbre', dibujarP12),
  plano('P1.3', 'lumbre', dibujarP13),
  plano('P1.4', 'lumbre', dibujarP14),
  plano('P1.5', 'lumbre', dibujarP15),
];
/** Instantes clave (p) de cada plano: zona segura y capturas oficiales. */
export const CLAVES_1: Record<string, number[]> = {
  'P1.1': [0.05, 0.8], 'P1.2': [0.3, 0.72, 0.95], 'P1.3': [0.2, 0.6, 0.95], 'P1.4': [0.3, 0.65, 0.9], 'P1.5': [0.15, 0.7],
};
export { cuadroEstampa, fuenteEstampa, INSTANTE_ESTAMPA, RECORTE_ESTAMPA, RECUERDOS, type Recuerdo } from './acto1_estampas';
