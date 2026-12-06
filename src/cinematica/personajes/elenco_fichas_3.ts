// Fichas del árbol con cara y del alma que echa raíces (encargo V07).
import { bandas, limpiar, rect, tramado } from '../nucleo/bufer';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { alma } from './almas';
import { arbolCara, type Cara } from './arbol_cara';
import { almaRaiz, raicesPies } from './almas_raiz';
import { lenador } from './lenador';

/** Nieve con el bosque helado al fondo: donde están los árboles con cara. */
export function fondoNieve(l: Lienzo, piso: number): void {
  limpiar(l);
  bandas(l, 0, piso, 'ffqq', 8);
  rect(l, 0, piso, 207, 448 - piso, 'j');
  tramado(l, 0, piso, 207, 3, 'j', 'q', 8);
}

export const FICHAS_ARBOL: Fichas = {
  /** Arriba las tres caras (lágrima en los cuadros 1, 4 y ya seca); abajo el del sombrero, llorando, junto a un alma y al leñador, y los tres del fondo. */
  arbol: (l, t) => {
    fondoNieve(l, 200);
    rect(l, 0, 214, 207, 12, 'q'); bandas(l, 226, 420, 'ffqq', 8); rect(l, 0, 420, 207, 28, 'j');
    ([0, 1, 2] as Cara[]).forEach((c, i) => arbolCara(l, 36 + i * 67, 202, { cara: c, lagrima: [1, 4, 8][i] }));
    ([0, 1, 2] as Cara[]).forEach((c, i) => arbolCara(l, 14 + i * 20, 418 - i * 3, { fondo: true, cara: c, lagrima: i === 1 ? 8 : -1 }));
    arbolCara(l, 110, 422, { sombrero: true, lagrima: Math.floor(t / 125) % 9 });
    alma(l, 'sombrero', 160, 422, { pies: 'enteros' });
    lenador(l, 190, 422, { edad: 'viejo', espejo: true });
  },
  /** El del sombrero con los pies blancos y con raíces (3 tamaños), quieto y haciendo el gesto; al lado, uno sin raíces. */
  raices: (l) => {
    fondoNieve(l, 200);
    rect(l, 0, 214, 207, 12, 'q'); bandas(l, 226, 400, 'zzff', 8); rect(l, 0, 400, 207, 48, 'f');
    for (const y of [200, 400]) {
      alma(l, 'sombrero', 24, y);
      for (let n = 0; n < 3; n++) {
        const x = 70 + n * 48;
        alma(l, 'sombrero', x, y, { pies: 'enteros', pose: y > 300 ? 'gesto' : 'de_pie', cuadro: n + 1, espejo: y > 300 });
        raicesPies(l, x, y, n, { espejo: y > 300 });
      }
    }
  },
  /** Los 7 pasos de persona a árbol: arriba 0–3, abajo 4–6 y un intermedio encadenado (2,5). */
  persona_a_arbol: (l) => {
    fondoNieve(l, 200);
    rect(l, 0, 214, 207, 12, 'q'); bandas(l, 226, 420, 'ffqq', 8); rect(l, 0, 420, 207, 28, 'j');
    for (let n = 0; n < 4; n++) almaRaiz(l, 28 + n * 50, 202, n);
    for (let n = 4; n < 7; n++) almaRaiz(l, 34 + (n - 4) * 60, 422, n);
    almaRaiz(l, 190, 422, 2.5);
  },
};
