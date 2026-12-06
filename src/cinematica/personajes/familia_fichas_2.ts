// Fichas de la familia, segunda parte (encargo V05): la cama, el chal y las pruebas de lectura.
import { bandas, limpiar, rect } from '../nucleo/bufer';
import { siluetaDe } from '../nucleo/paleta_cine';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { chal, esposa, luciaNina, type OpcionesEsposa } from './familia';

const NEGRO = siluetaDe('k');
function fondo(l: Lienzo): void {
  limpiar(l);
  bandas(l, 0, 448, 'ffzzff', 10);
}
/** Una cama de prueba (la de verdad es de V08): colchón a 21 px del piso, cabecera a la izquierda. */
function cama(l: Lienzo, x: number, y: number): void {
  rect(l, x - 4, y - 34, 3, 34, 'c'); rect(l, x + 50, y - 26, 3, 26, 'c');
  rect(l, x - 1, y - 21, 51, 5, 'C'); rect(l, x - 1, y - 16, 51, 5, 'm'); rect(l, x - 1, y - 11, 51, 1, 'c');
  rect(l, x - 1, y - 27, 12, 6, 'j');
}

export const FICHAS_2: Fichas = {
  /** Arriba, tose (2). En medio, el brazo que cae (3) con la niña y el chal resbalando. Abajo, las siluetas. */
  brazo_cae(l) {
    fondo(l);
    for (let i = 0; i < 2; i++) { cama(l, 14 + i * 100, 80); esposa(l, 14 + i * 100, 59, { pose: 'toser', cuadro: i }); }
    for (let i = 0; i < 3; i++) {
      const x = 8 + i * 68, o: OpcionesEsposa = { pose: 'brazo_cae', cuadro: i };
      rect(l, x - 6, 190, 66, 2, 'D');
      cama(l, x, 190);
      esposa(l, x, 169, o);
      if (i > 0) chal(l, x + 22, 190, 'cae', i * 2);
      luciaNina(l, x + 47, 190, { pose: 'sostener_mano', cuadro: i ? 1 : 0, espejo: true });
      cama(l, x, 300);
      esposa(l, x, 279, { ...o, remapa: NEGRO });
      esposa(l, x, 390, { ...o, remapa: NEGRO });
    }
  },
  /** Arriba, resbala de la cama al piso (5). Abajo, ondea atado a una cruz (4). */
  chal(l) {
    fondo(l);
    for (let i = 0; i < 5; i++) {
      const x = 22 + i * 40;
      rect(l, x - 16, 150, 34, 2, 'D'); rect(l, x - 14, 129, 30, 4, 'C'); rect(l, x - 14, 133, 30, 3, 'm');
      chal(l, x, 150, 'cae', i);
    }
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * 50;
      rect(l, x - 10, 300, 30, 2, 'D'); rect(l, x - 1, 268, 3, 32, 'u'); rect(l, x - 7, 276, 15, 3, 'u');
      chal(l, x, 277, 'viento', i);
      rect(l, x - 1, 388, 3, 32, 'u'); rect(l, x - 7, 396, 15, 3, 'u');
      chal(l, x, 397, 'viento', i, { remapa: NEGRO });
    }
  },
};
