// Fichas del purgatorio, tercera parte (encargo V09): el puesto de lejos, y todas reunidas en `FICHAS`.
import { limpiar } from '../nucleo/bufer';
import type { Fichas } from '../nucleo/tipos';
import { FILA_L, MOSTRADOR_L, POSTE_L, puestoLejos, SENDA_L, type EstadoLejos } from './puesto_lejos';
import { bloque, FICHAS as PARTE_1, marca, tope } from './purgatorio_fichas';
import { FICHAS as PARTE_2 } from './purgatorio_fichas_2';

const E: EstadoLejos = { t: 0 };
const RAYAS = [1, 9, 20, 20], LENA = [1, 2, 4, 4];

export const FICHAS_LEJOS: Fichas = {
  /** t = 0..2: los tres tamaños de P4.6 (tabla, toldo, anexos). t = 3: escala, con sprites de 16 × 20. */
  puesto_lejos(l, t) {
    const i = tope(t, 3);
    limpiar(l); E.mostrador = Math.min(3, i + 1); E.rayas = RAYAS[i]; E.lena = LENA[i];
    puestoLejos(l, E);
    if (i < 3) return;
    bloque(l, MOSTRADOR_L.x - 34, SENDA_L, 16, 20, 'e');
    for (const f of FILA_L) bloque(l, f.x, f.y, 14, 20, 'i');
    marca(l, POSTE_L); marca(l, MOSTRADOR_L);
  },
};
export const FICHAS: Fichas = { ...PARTE_1, ...PARTE_2, ...FICHAS_LEJOS };
