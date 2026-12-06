// Fichas del exterior de la cabaña (encargo V08). `t` es el número de estado, no un tiempo.
import { limpiar, rect } from '../nucleo/bufer';
import type { Fichas } from '../nucleo/tipos';
import type { Tiempo } from './cabana_exterior';
import { exterior, PANEO, PUERTA_EXT, SENDA_Y, type EstadoExterior } from './cabana_exterior_2';

const TIEMPOS: Tiempo[] = ['otono', 'ventisca', 'noche', 'copiado'];
const CAIDA = [0, 0, 0.35, 0.7, 1, 1];
const X: EstadoExterior = { tiempo: 'otono', t: 0 };
function limpia(): void {
  X.lena = X.carbonera = X.hielo = X.rama = X.tumba = X.puerta = X.ventana = undefined;
}
const tope = (t: number, n: number): number => Math.min(n, Math.max(0, Math.floor(t)));

export const FICHAS_EXTERIOR: Fichas = {
  /** t = 0..3: otoño, ventisca, noche y copiado. El mismo lugar. */
  exterior_4(l, t) {
    limpiar(l);
    limpia(); X.tiempo = TIEMPOS[tope(t, 3)]; X.t = 700;
    exterior(l, X);
  },
  /** t = 0..3: cuatro instantes del paneo vertical de P1.1, de las copas a la cabaña. */
  exterior_paneo(l, t) {
    limpiar(l);
    limpia(); X.tiempo = 'otono'; X.t = t * 1600;
    l.cam.y = Math.round(PANEO * (1 - tope(t, 3) / 3));
    exterior(l, X);
    l.cam.y = 0;
  },
  /** t = 0..5: el hielo en sus pasos (0 = agua) y, de paso, la rama: entera, cayendo y en el suelo. */
  arroyo_rama(l, t) {
    limpiar(l);
    const i = tope(t, 5);
    limpia(); X.tiempo = 'ventisca'; X.t = 0; X.hielo = i; X.rama = CAIDA[i];
    l.cam.y = 60;                                           // encuadre bajo: el arroyo al centro
    exterior(l, X);
    l.cam.y = 0;
  },
  /** t = 0..2: la tumba con 0, 3 y 6 de nieve. */
  tumba(l, t) {
    limpiar(l);
    limpia(); X.tiempo = 'ventisca'; X.t = 0; X.tumba = tope(t, 2) * 3;
    l.cam.y = 40;
    exterior(l, X);
    l.cam.y = 0;
  },
  /** Proporciones a escala L: un sprite de 16 × 20 de prueba en la puerta abierta y otro en la senda. */
  exterior_escala(l) {
    limpiar(l);
    limpia(); X.tiempo = 'copiado'; X.t = 0; X.puerta = true;
    exterior(l, X);
    rect(l, PUERTA_EXT.x - 8, PUERTA_EXT.y - 20, 16, 20, 'e');
    rect(l, 150, SENDA_Y - 20, 16, 20, 'b');
  },
};
