// Acto VI · El hambre. Dueño: V12f (P6.1–P6.7, en acto6_a*.ts). P6.8–P6.11 son de V12g (`PLANOS_6B`, en acto6_b.ts).
import type { Plano } from '../nucleo/tipos';
import { plano, TIEMPOS } from './tiempos';
import { dibujarP61, dibujarP62 } from './acto6_a';
import { dibujarP63, G63 } from './acto6_a2';
import { dibujarP64 } from './acto6_a3';
import { dibujarP66 } from './acto6_a4';
import { dibujarP67 } from './acto6_a5';
import { PLANOS_6B } from './acto6_b';

/** Instantes clave (p) de cada plano de V12f: zona segura y capturas oficiales. Van también en el plano, en ms (como en PLANOS_6B). */
export const CLAVES_6A: Record<string, number[]> = {
  'P6.1': [0.3, 0.6, 0.85], 'P6.2': [0.3, 0.6, 0.85], 'P6.3': [0.24, 0.5, 0.67], 'P6.4': [0.27, 0.45, 0.8],
  'P6.6': [0.18, 0.4, 0.9], 'P6.7': [0.15, 0.4, 0.66],
};
const ms = (id: string): number => TIEMPOS.find(t => t.id === id)!.ms;
const claves = (id: string): { claves: number[] } => ({ claves: CLAVES_6A[id].map(p => Math.round(p * ms(id))) });

export const ACTO_6: Plano[] = [
  plano('P6.1', 'claro', dibujarP61, claves('P6.1')),
  plano('P6.2', 'ascua', dibujarP62, claves('P6.2')),
  plano('P6.3', 'ascua', dibujarP63, { sonidos: G63.golpes.map(en => ({ en, id: 'golpe' })), ...claves('P6.3') }),
  plano('P6.4', 'ascua', dibujarP64, claves('P6.4')),
  // (P6.5 se retiró en V15 y su fila se borró en V15 corta A: de P6.4 se pasa a P6.6.)
  plano('P6.6', 'ascua', dibujarP66, claves('P6.6')),
  plano('P6.7', 'ascua', dibujarP67, claves('P6.7')),
  ...PLANOS_6B,
];
