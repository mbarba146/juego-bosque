// Acto VI-b · El hilo (encargo V12g; montaje V15 lote 08): P6.8–P6.11, de vuelta al claro. El giro: el atado era el visitante.
// Lo común del encuadre está en acto6_b1.ts; P6.8, en acto6_b5.ts; P6.9, en acto6_b4.ts; P6.10, en acto6_b3.ts; P6.11, en acto6_b2.ts.
import type { Plano } from '../nucleo/tipos';
import { plano, TIEMPOS } from './tiempos';
import { dibujarP68 } from './acto6_b5';
import { dibujarP611 } from './acto6_b2';
import { dibujarP610 } from './acto6_b3';
import { dibujarP69 } from './acto6_b4';

/**
 * Instantes clave (p) de cada plano: P6.8 el primer tirón (el hilo recto, ella arrancada hacia él) · el segundo
 * arrastre (tendida, resbala; él camina como si nada) · el aro que sale con dos dedos; P6.9 tira de su hilo a dos manos
 * · el cuadro partido · la mano tendida y él que la mira; P6.10 la cena en oro · la bufanda · derecho y con la camisa
 * roja; P6.11 se deshace · la mancha vacía con el aro · la muñeca desnuda. Todos fuera de los últimos 600 ms y de
 * cualquier fundido.
 */
export const CLAVES_6B: Record<string, number[]> = {
  'P6.8': [0.14, 0.28, 0.6], 'P6.9': [0.17, 0.5, 0.82], 'P6.10': [0.2, 0.5, 0.88], 'P6.11': [0.3, 0.54, 0.76],
};
const ms = (id: string): number => TIEMPOS.find(t => t.id === id)!.ms;
const claves = (id: string): { claves: number[] } => ({ claves: CLAVES_6B[id].map(p => Math.round(p * ms(id))) });
export const PLANOS_6B: Plano[] = [
  plano('P6.8', 'claro', dibujarP68, claves('P6.8')),
  plano('P6.9', 'claro', dibujarP69, claves('P6.9')),
  plano('P6.10', 'claro', dibujarP610, claves('P6.10')),
  plano('P6.11', 'claro', dibujarP611, claves('P6.11')),
];
