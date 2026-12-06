// Acto V · Las cartas (encargo V12e): la hija adulta esconde cartas firmadas con un conejo; él las encuentra al
// talar, despierta, sube bosque adentro hasta la nieve, descuelga su escopeta, llama al hombre de negro con
// lumbre y carne, rechaza su mano y pelea. Los planos están en acto5_a.ts … acto5_d.ts.
import type { Plano } from '../nucleo/tipos';
import { plano } from './tiempos';
import { dibujarP51 } from './acto5_a';
import { dibujarP52 } from './acto5_b';
import { dibujarP53 } from './acto5_c';
import { dibujarP54, dibujarP55, G55 } from './acto5_d';
import { dibujarP56, G56 } from './acto5_e';

export const ACTO_5: Plano[] = [
  plano('P5.1', 'gris', dibujarP51),
  plano('P5.2', 'gris', dibujarP52),
  plano('P5.3', 'gris', dibujarP53),
  plano('P5.4', 'claro', dibujarP54),
  plano('P5.5', 'claro', dibujarP55, { sonidos: [{ en: G55.disparo, id: 'disparo' }] }),
  plano('P5.6', 'claro', dibujarP56, { sonidos: G56.disparos.map(en => ({ en, id: 'disparo' })) }),
];
/** Instantes clave (p) de cada plano: zona segura y capturas oficiales. */
export const CLAVES_5: Record<string, number[]> = {
  'P5.1': [0.12, 0.38, 0.9],
  'P5.2': [0.12, 0.42, 0.7],
  'P5.3': [0.07, 0.5, 0.9],
  'P5.4': [0.3, 0.7, 0.95], 'P5.5': [0.6, 0.8, 0.9], 'P5.6': [0.2, 0.4, 0.62],
};
export { G51, HIJA_51 } from './acto5_a';
export { G52, PADRE_52 } from './acto5_b';
export { G53, PARADAS } from './acto5_c';
export { CLARO_5, G54, G55 } from './acto5_d';
export { G56, PIES_56 } from './acto5_e';
