// Filas de la ofrenda (R8d): una por recurso del costo, con su ícono, lo pagado, lo que pide y la pista de dónde sale.
// Lógica pura, sin Phaser: la dibuja ofrenda_vista.ts y la comprueban las pruebas.
import { ICONO_OFRENDA } from './matrices_ofrenda';

export interface FilaOfrenda {
  clave: string;
  tex: string;
  paid: number;
  need: number;
  completo: boolean;
  pista: string;
}

export function filasOfrenda(items: Record<string, number>, paid: Record<string, number>, pistas: Record<string, string>): FilaOfrenda[] {
  return Object.entries(items).map(([clave, need]) => {
    const p = Math.min(need, paid[clave] ?? 0);
    return { clave, tex: ICONO_OFRENDA[clave] ?? 'tronco', paid: p, need, completo: p >= need, pista: pistas[clave] ?? '' };
  });
}
