// Los 54 planos en orden: junta los ocho actos. Nadie más que V03 toca este archivo.
import type { Plano } from '../nucleo/tipos';
import { ACTO_0 } from './acto0';
import { ACTO_1 } from './acto1';
import { ACTO_2 } from './acto2';
import { ACTO_3 } from './acto3';
import { ACTO_4 } from './acto4';
import { ACTO_5 } from './acto5';
import { ACTO_6 } from './acto6';
import { ACTO_7 } from './acto7';

export const PLANOS: Plano[] = [
  ...ACTO_0, ...ACTO_1, ...ACTO_2, ...ACTO_3, ...ACTO_4, ...ACTO_5, ...ACTO_6, ...ACTO_7,
];
