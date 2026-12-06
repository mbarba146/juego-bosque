// Fichas del purgatorio, segunda parte (encargo V09): el afuera, bosque adentro y el claro.
import { limpiar } from '../nucleo/bufer';
import type { Fichas } from '../nucleo/tipos';
import { PISO_SUR } from './afuera';
import { afuera, GRUA, SENDA_SUR_Y, TUMBA, type EstadoSur } from './afuera_lejos';
import { bosqueAdentro, ESCOPETA, LISTON, PAPELES, VIAJE } from './bosque_adentro';
import { claroL, claroM, MANCHA, MANCHA_M, NORTE_CLARO, PISO_CLARO, SUR_CLARO, type Centro } from './claro';
import { linde } from './linde';
import { bloque, marca, tope } from './purgatorio_fichas';

const S: EstadoSur = { t: 0 };

export const FICHAS_AFUERA: Fichas = {
  /** El encuadre M de P7.3–P7.5. t = 1: con dos muñecos de 40 × 60 y 36 × 58. */
  afuera(l, t) {
    limpiar(l); S.t = 0; S.escala = 'M';
    afuera(l, S);
    if (tope(t, 1)) { bloque(l, 84, PISO_SUR, 40, 60, 'e'); bloque(l, 132, PISO_SUR, 36, 58, 'z'); }
  },
  /** t = 0..2: tres instantes de la grúa de P7.6 (con las flores abriendo). t = 3: escala, con sprites de 16 × 20. */
  afuera_grua(l, t) {
    const i = tope(t, 3);
    limpiar(l); S.t = i * 500; S.escala = 'L'; S.flores = [1, 3, 4, 4][i]; S.tumba = S.chal = undefined;
    l.cam.y = i === 3 ? 0 : Math.round((GRUA * i) / 2);
    afuera(l, S);
    if (i === 3) {
      bloque(l, TUMBA.x + 14, SENDA_SUR_Y, 16, 20, 'e'); bloque(l, TUMBA.x + 32, SENDA_SUR_Y, 14, 20, 'z');
      marca(l, TUMBA);
    }
    l.cam.y = 0;
  },
  /** t = 0..4: las flores de la tumba, paso a paso (encuadre bajado para verla al centro). */
  tumba_flores(l, t) {
    limpiar(l); S.t = t * 500; S.escala = 'L'; S.flores = tope(t, 4); S.tumba = S.chal = undefined;
    l.cam.y = 110; l.cam.x = -10;
    afuera(l, S);
    l.cam.y = 0; l.cam.x = 0;
  },
  /** t = 0: el puesto (pintado). t = 1: el afuera (real). Para verlos lado a lado. */
  pintado_vs_real(l, t) {
    limpiar(l);
    if (tope(t, 1) === 0) { l.cam.x = 190; linde(l, { t: 0, mostrador: 2, niebla: 'vaho' }); l.cam.x = 0; }
    else { S.t = 0; S.escala = 'M'; afuera(l, S); }
  },
};
export const FICHAS_BOSQUE: Fichas = {
  /** t = 0..2: los tres tramos (verde, viejo, nieve). t = 3..5: lo mismo con el sprite de 16 × 20 y las marcas. */
  bosque_adentro(l, t) {
    const i = tope(t, 5);
    limpiar(l);
    l.cam.y = Math.round(VIAJE.de + ((VIAJE.a - VIAJE.de) * (i % 3)) / 2);
    bosqueAdentro(l);
    if (i >= 3) {
      for (const p of PAPELES) { bloque(l, p.x, p.y, 16, 20, 'e'); marca(l, p); }
      marca(l, LISTON); marca(l, ESCOPETA);
    }
    l.cam.y = 0;
  },
};
const CENTROS: Centro[] = ['mancha', 'lena', 'nada', 'mancha'];
export const FICHAS_CLARO: Fichas = {
  /** t = 0..2: con la mancha, con la leña sin prender y vacío. t = 3: escala (sprites de 16 × 20 y el jefe de 32 × 40). */
  claro_L(l, t) {
    const i = tope(t, 3);
    limpiar(l); claroL(l, CENTROS[i]);
    if (i === 3) { bloque(l, SUR_CLARO.x, SUR_CLARO.y, 16, 20, 'e'); bloque(l, MANCHA.x, MANCHA.y + 4, 22, 30, 'k'); marca(l, NORTE_CLARO); }
  },
  /** t = 0..2: igual, de lado. t = 3: escala (40 × 60 y el hambriento de 36 × 52 sobre la mancha). */
  claro_M(l, t) {
    const i = tope(t, 3);
    limpiar(l); claroM(l, CENTROS[i]);
    if (i === 3) { bloque(l, 150, PISO_CLARO, 40, 60, 'e'); bloque(l, MANCHA_M.x, PISO_CLARO + 2, 36, 52, 'k'); marca(l, MANCHA_M); }
  },
};
export const FICHAS: Fichas = { ...FICHAS_AFUERA, ...FICHAS_BOSQUE, ...FICHAS_CLARO };
