// El purgatorio de la cinemática (encargo V09): API para los ensambladores de planos.
//   puesto(l, e)        → el puesto, M lateral, 420 px (actos IV–V, P6.7, P7.1). Con `cam.x`.
//   linde(l, e)         → el puesto + la niebla del sur en `pared` o `vaho` (P4.4, P4.8, P5.1, P7.2).
//   puestoLejos(l, e)   → el puesto entero a escala L (P4.6).
//   afuera(l, e)        → el sur, real: M (P7.3–P7.5) o L con la tumba y la grúa (P7.6).
//   bosqueAdentro(l)    → L cenital de 207 × 950 (P5.3). Con `cam.y`.
//   claro(l, e)         → la arena vacía: L cenital (P0.1, P5.4–P5.6, P6.1) o M lateral (P0.2, P6.6–P6.11).
// Todos pintan a plena luz y sin personajes, llamas ni partículas. Orden: escenario → personajes →
// luz (`luzBase` del ambiente) → emisivos. Los objetos de estado se crean fuera de `dibujar`.
import type { Lienzo } from '../nucleo/tipos';
import { claroL, claroM, type Centro } from './claro';

export { fondoPuesto, sueloPuesto, ANCHO_PUESTO, HORIZONTE, PERIODO, PISO, type Estacion } from './puesto_fondo';
export { arbolHueco, hogarPuesto, pilaPuesto, poste, tocon } from './puesto_piezas';
export { mostrador, tabla, ALTO_MOSTRADOR, ALTO_TABLA } from './puesto_mostrador';
export {
  puesto, troncosFrente, CAM_LENA, CAM_PUESTO, CONEJO, FILA, HOGAR_PUESTO, HUECO, LENO_RAJADO, MOSTRADOR,
  NIEBLA_X, POSTE, TOCON_CORTAR, TRAVELLING, type EstadoPuesto,
} from './puesto';
export { linde, niebla, CAM_LINDE, MOJON, type EstadoLinde, type ModoNiebla, type Quien } from './linde';
export { puestoLejos, FILA_L, MOSTRADOR_L, NIEBLA_L, POSTE_L, SENDA_L, type EstadoLejos } from './puesto_lejos';
export { afueraM, arbolReal, sombraLarga, PISO_SUR, SOL_M } from './afuera';
export { afuera, chalEnCruz, flores, GRUA, SENDA_SUR_Y, SOL_L, TUMBA, type EstadoSur } from './afuera_lejos';
export { bosqueAdentro, sendaX, ALTO_BOSQUE, ESCOPETA, LISTON, PAPELES, VIAJE } from './bosque_adentro';
export {
  claroL, claroM, ESCALA_CLARO, MANCHA, MANCHA_M, NORTE_CLARO, PISO_CLARO, RADIO_CLARO, SUR_CLARO, type Centro,
} from './claro';
export { FICHAS } from './purgatorio_fichas_3';

export interface EstadoClaro {
  /** `L` cenital (por defecto) o `M` lateral. */
  vista?: 'L' | 'M';
  /** `mancha` (por defecto), `lena` (la leña sin prender de P5.4) o `nada`. */
  centro?: Centro;
}
/** El claro, en cualquiera de sus dos vistas. */
export function claro(l: Lienzo, e: EstadoClaro = {}): void {
  if (e.vista === 'M') claroM(l, e.centro ?? 'mancha'); else claroL(l, e.centro ?? 'mancha');
}
