// Fichas de los objetos y del conejo de madera (encargo V07). Sin rótulos: el orden está en el informe.
import { rect } from '../nucleo/bufer';
import { paso } from '../nucleo/ruido';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { CLAVES } from '../nucleo/paleta_cine';
import { fondoDoble } from './elenco_fichas';
import { luciaNina } from './familia';
import { anclasLenador, lenador } from './lenador';
import { CONEJO_DIBUJO, CONEJO_MADERA } from './objetos';
import { objeto, pajaro, posteRayas, type NombreObjeto } from './objetos_2';

/** Una matriz ampliada `n` veces (solo para mirar el dibujo de cerca en la lámina; en los planos no se amplía nada). */
function ampliada(l: Lienzo, m: string[], x: number, y: number, n: number): void {
  m.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (CLAVES.includes(f[i])) rect(l, x + i * n, y + j * n, n, n, f[i]); });
}
const FILA_1: NombreObjeto[] = ['conejo', 'papel_doblado', 'papel', 'atado', 'atado_lena', 'moneda', 'moneda_gris'];
const FILA_2: NombreObjeto[] = ['plato', 'plato_lleno', 'vaso', 'vaso_vacio', 'conejo_dibujo', 'escopeta'];
const X_1 = [14, 34, 58, 86, 110, 134, 148], X_2 = [14, 36, 56, 70, 92, 140];

export const FICHAS_OBJETOS: Fichas = {
  /** Todos, sobre nieve y sobre pared. Fila 1: conejo, papel doblado, carta, atado, atado de leña, moneda, moneda gris.
   *  Fila 2: plato, plato lleno, vaso, vaso vacío, conejito dibujado, escopeta. Fila 3: pala, cruz, postes con 0, 7, 13 y 20 rayas, pájaro (3 cuadros). */
  objetos: (l, t) => {
    fondoDoble(l);
    for (const y0 of [0, 224]) {
      rect(l, 6, y0 + 51, 195, 2, 'D'); rect(l, 6, y0 + 101, 195, 2, 'D'); rect(l, 6, y0 + 201, 195, 2, 'D');
      FILA_1.forEach((n, i) => objeto(l, n, X_1[i], y0 + 50));
      FILA_2.forEach((n, i) => objeto(l, n, X_2[i], y0 + 100));
      objeto(l, 'pala', 14, y0 + 200); objeto(l, 'cruz', 40, y0 + 200);
      [0, 7, 13, 20].forEach((n, i) => posteRayas(l, 70 + i * 24, y0 + 200, n));
      objeto(l, 'conejo', 142, y0 + 149);
      for (let c = 0; c < 3; c++) pajaro(l, 170 + c * 12, y0 + 130 + c * 8, [0, 1, 2][c]);
      pajaro(l, 180, y0 + 180, paso(t, 125, 4));
    }
  },
  /** El conejo de madera ×8; el conejito de la firma ×6; y a tamaño real: suelto, sobre el poste, en la palma del leñador de V04 (su propio conejo) y con la niña. */
  conejo: (l) => {
    fondoDoble(l);
    ampliada(l, CONEJO_MADERA, 12, 60, 8);
    ampliada(l, CONEJO_DIBUJO, 122, 100, 6);
    for (const y0 of [0, 224]) {
      if (y0) { rect(l, 6, y0 + 201, 195, 2, 'D'); }
      else continue;
      objeto(l, 'conejo', 14, y0 + 200); objeto(l, 'conejo', 34, y0 + 200, { espejo: true });
      posteRayas(l, 60, y0 + 200, 20); objeto(l, 'conejo', 60, y0 + 149);
      const o = { pose: 'ofrecer_conejo', cuadro: 2 } as const;
      lenador(l, 100, y0 + 200, o);
      lenador(l, 150, y0 + 200, { pose: 'tender_mano', cuadro: 2 });
      const a = anclasLenador(150, y0 + 200, { pose: 'tender_mano', cuadro: 2 });
      objeto(l, 'conejo', a.palmaX, a.palmaY - 1);
      luciaNina(l, 188, y0 + 200, { pose: 'conejo', cuadro: 0, espejo: true });
    }
  },
};
