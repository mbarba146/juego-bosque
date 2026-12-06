// Acto IV · El bosque igual pero raro (encargo V12d): el purgatorio. La copia del bosque, el olvido en dos
// pasos, la niña que cruza sola la niebla, el primer cliente gris, los veinte inviernos, el alma que echa
// raíces y la niebla que él cree pared. Los planos están en acto4_a.ts … acto4_e.ts.
import type { Plano } from '../nucleo/tipos';
import { plano } from './tiempos';
import { dibujarP41, dibujarP44 } from './acto4_a';
import { dibujarP45, dibujarP48 } from './acto4_c';
import { dibujarP46 } from './acto4_d';
import { dibujarP47 } from './acto4_e';
import { dibujarP42, dibujarP43 } from './acto4_b';

export const ACTO_4: Plano[] = [
  plano('P4.1', 'pintado', dibujarP41),
  plano('P4.2', 'pintado', dibujarP42),
  plano('P4.3', 'pintado', dibujarP43),
  plano('P4.4', 'pintado', dibujarP44),
  plano('P4.5', 'pintado', dibujarP45),
  plano('P4.6', 'pintado', dibujarP46),
  plano('P4.7', 'gris', dibujarP47),
  plano('P4.8', 'gris', dibujarP48),
];
/** Instantes clave (p) de cada plano: zona segura y capturas oficiales. */
export const CLAVES_4: Record<string, number[]> = {
  'P4.1': [0.3, 0.5, 0.7], 'P4.2': [0.36, 0.58, 0.78], 'P4.3': [0.34, 0.66, 0.95], 'P4.4': [0.2, 0.56, 0.8],
  'P4.5': [0.26, 0.32, 0.6], 'P4.6': [0.14, 0.4, 0.8], 'P4.7': [0.1, 0.58, 0.9], 'P4.8': [0.3, 0.57, 0.9],
};
export { CAM_OLVIDO, G42, G43, RADIO_ESTAMPA } from './acto4_b';
export { estado46, T_RAYA, VISITAS, type Estado46 } from './acto4_d';
