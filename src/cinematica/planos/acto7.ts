// Acto VII · El sur (encargo V12g): sale del bosque, la mujer de la bufanda es su hija, se abrazan y se van juntos.
// Sin cortes secos: P7.1 → P7.2 es un solo travelling; lo demás son fundidos. P7.1 y P7.2 están en acto7_a.ts;
// P7.3 y P7.4, en acto7_b.ts; P7.5 y P7.6, en acto7_c.ts.
import type { Plano } from '../nucleo/tipos';
import { plano } from './tiempos';
import { dibujarP71, dibujarP72 } from './acto7_a';
import { dibujarP73, dibujarP74 } from './acto7_b';
import { dibujarP75, dibujarP76 } from './acto7_c';

export const ACTO_7: Plano[] = [
  plano('P7.1', 'amanecer', dibujarP71),
  plano('P7.2', 'amanecer', dibujarP72),
  plano('P7.3', 'amanecer', dibujarP73),
  plano('P7.4', 'amanecer', dibujarP74),
  plano('P7.5', 'amanecer', dibujarP75),
  plano('P7.6', 'amanecer', dibujarP76),
];
/** Instantes clave (p) de cada plano: zona segura y capturas oficiales. */
export const CLAVES_7: Record<string, number[]> = {
  'P7.1': [0.1, 0.55, 0.9], 'P7.2': [0.3, 0.6, 0.8], 'P7.3': [0.2, 0.6, 0.9], 'P7.4': [0.15, 0.55, 0.9],
  'P7.5': [0.12, 0.52, 0.85], 'P7.6': [0.15, 0.32, 0.65],
};
