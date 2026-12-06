// Fichas de lámina del vaho y los humos (encargo V10).
import { limpiar, rect } from '../nucleo/bufer';
import { luzBase, luzCaja } from '../nucleo/luz';
import type { Fichas } from '../nucleo/tipos';
import { ALMOHADA, HOGAR, interior, type EstadoInterior } from '../escenarios/cabana';
import { lumbre, luzLumbre } from './lumbre';
import { astillas, humo, humoNegro, vaho, vahoPulso, vahoUno, virutas } from './vaho_humo';

const HELADA: EstadoInterior = { t: 0, afuera: 'ventisca', escarcha: 0.5, mantas: 4, lena: 1, estante: false };
const CHICA = { tamano: 1 };
const GRIS = { tipo: 'gris' as const, deriva: -18, alto: 70 };
const NEGRO = { tipo: 'negro' as const, deriva: 8, alto: 50 };
const POCO = { fuerza: 0.45, alto: 40 };

export const FICHAS_C: Fichas = {
  /**
   * El pulso que se apaga, en el cuarto helado: la boca de la niña en ALMOHADA. t de 0 a 12 000: los
   * vahos se espacian (de 1,6 s a 4 s) y se achican. Arriba, los tamaños 3, 2, 1 y 0,4 en sus 3 tiempos.
   */
  vaho_pulso(l, t) {
    limpiar(l);
    HELADA.t = t; interior(l, HELADA);
    lumbre(l, HOGAR.x, HOGAR.y, t, CHICA);
    luzBase(l, 1);
    luzLumbre(l, HOGAR.x, HOGAR.y - 6, 60, t);
    vahoPulso(l, ALMOHADA.x - 3, ALMOHADA.y - 2, t, 1600, 4000, 9000, 2, 0.4, -1);
    rect(l, 20, 70, 170, 50, 'p'); luzCaja(l, 20, 70, 170, 50, 1);
    for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) vahoUno(l, 30 + f * 44 + k * 13, 105, 150 + k * 300, [3, 2, 1, 0.4][f]);
  },
  /** Vaho regular de dos personas, desfasado (izquierda fuerza 3, derecha 1). */
  vaho(l, t) {
    limpiar(l, 'b');
    luzBase(l, 2);
    vaho(l, 60, 200, t, { fuerza: 3, intervalo: 1800 });
    vaho(l, 140, 200, t, { fuerza: 1, intervalo: 1800, desfase: 500, dir: -1 });
  },
  /** Humo claro, de carbonera, escaso y negro; abajo, el humo negro de la figura que se va (t / 3000). */
  humos(l, t) {
    limpiar(l, 'f');
    rect(l, 0, 250, 207, 198, 'm');
    humo(l, 30, 230, t); humo(l, 85, 230, t, GRIS); humo(l, 130, 230, t, POCO); humo(l, 175, 230, t, NEGRO);
    rect(l, 40, 360, 14, 60, 'k'); rect(l, 140, 360, 14, 60, 'k');
    humoNegro(l, 47, 420, t, 0.25 + (t % 3000) / 6000, 20, 14, 60);
    humoNegro(l, 147, 420, t, 0.6 + (t % 3000) / 8000, 20, 14, 60);
  },
  /** Virutas de la talla (arriba) y astillas del hachazo (abajo; t = ms desde el golpe). */
  virutas(l, t) {
    limpiar(l, 'p');
    rect(l, 40, 150, 16, 6, 'r'); virutas(l, 56, 150, t); rect(l, 120, 150, 16, 6, 'r'); virutas(l, 136, 150, t, 8, 1, 40, true);
    rect(l, 30, 320, 150, 60, 'c'); rect(l, 90, 300, 26, 20, 'm');
    astillas(l, 103, 300, t); astillas(l, 150, 320, t - 150, 9, -1, 12, true);
  },
};
