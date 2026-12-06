// Fichas de lámina de la lumbre y la nieve (encargo V10) para `scripts/cine-lamina.mjs`.
import { limpiar, rect } from '../nucleo/bufer';
import { luzBase } from '../nucleo/luz';
import type { Fichas } from '../nucleo/tipos';
import { HOGAR, interior, type EstadoInterior } from '../escenarios/cabana';
import { brasas, llama, lumbre, luzLumbre, prender, radioPrender } from './lumbre';

const CUARTO: EstadoInterior = { t: 0, afuera: 'nevada' };
const ROJA = { tamano: 3, roja: true };
const GRANDE = { tamano: 3 };

export const FICHAS_A: Fichas = {
  /** Los 4 tamaños sobre negro y sobre nieve; abajo, la variante roja y prender en 4 momentos. */
  lumbre_4(l, t) {
    limpiar(l, 'k');
    rect(l, 0, 150, 207, 100, 'j');
    for (let i = 0; i < 4; i++) {
      lumbre(l, 26 + i * 50, 120, t, { tamano: i });
      lumbre(l, 26 + i * 50, 235, t, { tamano: i });
      llama(l, 26 + i * 50, 300, t, i, true);
      brasas(l, 26 + i * 50, 300, 8 + i * 3, t, 0.3 + i * 0.2);
      prender(l, 26 + i * 50, 400, t, i / 3, 2);
    }
  },
  /** La llama grande muy de cerca, para ver los 6 cuadros (úsese con --t 0,125,250,375,500,625). */
  llama_cuadros(l, t) {
    limpiar(l, 'p');
    lumbre(l, 60, 200, t, GRANDE);
    lumbre(l, 150, 200, t, ROJA);
    lumbre(l, 60, 300, t);
    lumbre(l, 110, 300, t, { tamano: 1 });
    lumbre(l, 150, 300, t, { tamano: 0 });
  },
  /** El cuarto con la lumbre: el radio de la luz cambia. Con --ambiente lumbre. */
  luz_parpadeo(l, t) {
    limpiar(l);
    CUARTO.t = t;
    interior(l, CUARTO);
    lumbre(l, HOGAR.x, HOGAR.y, t);
    luzBase(l, 1);
    luzLumbre(l, HOGAR.x, HOGAR.y - 8, 90, t);
  },
  /** La lumbre que prende: t de 0 a 3000 recorre los pasos. */
  luz_prende(l, t) {
    limpiar(l);
    CUARTO.t = t;
    interior(l, CUARTO);
    const p = t / 3000;
    prender(l, HOGAR.x, HOGAR.y, t, p, 2);
    luzBase(l, 0);
    luzLumbre(l, HOGAR.x, HOGAR.y - 8, 90 * radioPrender(p), t);
  },
};
