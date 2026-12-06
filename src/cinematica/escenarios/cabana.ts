// La cabaña de la cinemática (encargo V08): API para los ensambladores de planos.
//   interior(l, estado)  → decorado fijo de los actos I–III y de P6.4 (vista lateral, escala M)
//   exterior(l, estado)  → el encuadre de P1.1, P2.1, P4.1 y P6.2 (escala L), con parallax
// Los dos pintan a plena luz y sin personajes ni llama: después van los personajes, y al final la luz
// (`luzBase` del ambiente + `luzRedonda` en `HOGAR`). Todo es función del estado: nada se guarda.
import type { Lienzo } from '../nucleo/tipos';
import { arquitectura, primerTermino, type EstadoInterior } from './cabana_interior';
import { muebles } from './cabana_muebles';

export { HUECO_PUERTA, HUECO_VENTANA, PARED_Y, primerTermino, type EstadoInterior } from './cabana_interior';
export { ALMOHADA, BANCO_1, BANCO_2, CAMA, HOGAR, MESA, MESA_LUMBRE, PUERTA, SUELO_Y } from './cabana_muebles';
export { escarcha, vista, type Afuera, type EstadoAfuera } from './cabana_ventana';
export { tumba } from './cabana_arroyo';
export type { Tiempo } from './cabana_exterior';
export {
  arboles, exterior, PANEO, PUERTA_EXT, SENDA_Y, TUMBA, VENTANA_EXT, type EstadoExterior,
} from './cabana_exterior_2';
export { FICHAS } from './cabana_fichas';

/**
 * El interior completo. Si los personajes deben quedar detrás de las siluetas del primer término, pasa
 * `primerTermino: false` y llama a `primerTermino(l)` después de pegarlos.
 */
export function interior(l: Lienzo, e: EstadoInterior): void {
  arquitectura(l, e);
  muebles(l, e);
  if (e.primerTermino ?? true) primerTermino(l);
}
