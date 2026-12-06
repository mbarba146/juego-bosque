// Todas las fichas de lámina de los efectos (encargo V10):
//   node scripts/cine-lamina.mjs --modulo src/cinematica/efectos/fichas.ts --lista
import type { Fichas } from '../nucleo/tipos';
import { FICHAS_A } from './fichas_a';
import { FICHAS_B } from './fichas_b';
import { FICHAS_C } from './fichas_c';
import { FICHAS_D } from './fichas_d';
import { FICHAS_E } from './fichas_e';

export const FICHAS: Fichas = { ...FICHAS_A, ...FICHAS_B, ...FICHAS_C, ...FICHAS_D, ...FICHAS_E };
