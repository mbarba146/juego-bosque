// Fichas del elenco menor para `scripts/cine-lamina.mjs` (encargo V07): venado y astas a contraluz.
import { bandas, limpiar, rect } from '../nucleo/bufer';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { ancla, caballero } from './negro';
import { FICHAS_ALMAS } from './elenco_fichas_2';
import { FICHAS_ARBOL } from './elenco_fichas_3';
import { FICHAS_OBJETOS } from './elenco_fichas_4';
import { FICHAS_LEJOS } from './elenco_fichas_5';
import { astasVenado, espeton, venado } from './venado';

/** Arriba nieve, abajo pared oscura: todo se mira sobre los dos fondos. */
export function fondoDoble(l: Lienzo): void {
  limpiar(l);
  bandas(l, 0, 224, 'jjjq', 6);
  rect(l, 0, 224, 207, 224, 'c');
  for (let x = 20; x < 207; x += 46) rect(l, x, 224, 1, 224, 'p');
}
function suelo(l: Lienzo, x: number, y: number, w: number): void {
  rect(l, x, y, w, 2, 'D');
}

export const FICHAS_VENADO: Fichas = {
  /** Las 4 versiones (al hombro, tendido, espetón, astas) y el recoloreo de sombra a venado, sobre nieve y pared. */
  venado: (l) => {
    fondoDoble(l);
    for (const y0 of [0, 224]) {
      suelo(l, 8, y0 + 60, 190);
      venado(l, 'hombro', 34, y0 + 40);
      venado(l, 'tendido', 96, y0 + 60);
      espeton(l, 164, y0 + 60);
      astasVenado(l, 190, y0 + 34);
      suelo(l, 8, y0 + 110, 190);
      for (let s = 0; s < 4; s++) venado(l, 'hombro', 28 + s * 50, y0 + 92, { sombra: s });
      suelo(l, 8, y0 + 160, 190);
      for (let s = 0; s < 3; s++) venado(l, 'tendido', 34 + s * 66, y0 + 160, { sombra: s });
      suelo(l, 8, y0 + 205, 190);
      venado(l, 'tendido', 150, y0 + 205, { espejo: true });
      venado(l, 'hombro', 50, y0 + 190, { espejo: true });
    }
  },
  /** P3.1: sobre blanco, el caballero en negro con el venado de sombra al hombro: se leen las puntas. */
  astas_contraluz: (l) => {
    limpiar(l, 'x');
    rect(l, 0, 330, 207, 118, 'j');
    const p = caballero(l, 'carga', 70, 330);
    const h = ancla(p, 'hombro', 70, 330);
    venado(l, 'hombro', h[0], h[1], { sombra: 0, espejo: true });
    const q = caballero(l, 'reverencia_2', 150, 330, { espejo: true });
    const k = ancla(q, 'hombro', 150, 330, true);
    venado(l, 'hombro', k[0], k[1], { sombra: 0 });
    astasVenado(l, 40, 120, { sombra: 0 }); astasVenado(l, 80, 120); astasVenado(l, 120, 120, { espejo: true });
  },
};
export const FICHAS: Fichas = { ...FICHAS_VENADO, ...FICHAS_ALMAS, ...FICHAS_ARBOL, ...FICHAS_OBJETOS, ...FICHAS_LEJOS };
