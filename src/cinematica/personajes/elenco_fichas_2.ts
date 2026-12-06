// Fichas de la gente gris (encargo V07): la rejilla de los tres cuerpos, las poses y la fila en su sitio.
import { bandas, limpiar, rect } from '../nucleo/bufer';
import { siluetaDe } from '../nucleo/paleta_cine';
import { paso } from '../nucleo/ruido';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { alma, anclasAlma, hiloGris, lazadaCae, QUIENES, type OpcionesAlma, type PoseAlma } from './almas';
import { lenador } from './lenador';
import { luciaAdulta } from './familia';

const NEGRO = siluetaDe('k');
/** El fondo donde viven: el lila apagado del puesto en `gris`, con una franja de nieve. */
export function fondoGris(l: Lienzo): void {
  limpiar(l);
  bandas(l, 0, 448, 'qqffzz', 10);
}
function tira(l: Lienzo, pose: PoseAlma, y: number, n: number, mas: OpcionesAlma = {}): void {
  QUIENES.forEach((q, fila) => {
    rect(l, 6, y + fila * 66, 195, 1, 'D');
    for (let c = 0; c < n; c++) alma(l, q, 26 + c * (n > 4 ? 24 : 50), y + fila * 66, { pose, cuadro: c, ...mas });
  });
}

export const FICHAS_ALMAS: Fichas = {
  /** 3 cuerpos × 4 cuadros del gesto común: las columnas son idénticas en gesto. Abajo, las siluetas. */
  almas: (l) => {
    fondoGris(l);
    tira(l, 'gesto', 76, 4);
    tira(l, 'gesto', 76 + 198, 4, { remapa: NEGRO, lazada: false });
  },
  /** La moneda y el atado (4), volver la cabeza (2) y la jalada (2), con su hilo. */
  almas_poses: (l) => {
    fondoGris(l);
    tira(l, 'moneda', 76, 4);
    QUIENES.forEach((q, fila) => {
      const y = 274 + fila * 66;
      rect(l, 6, y, 195, 1, 'D');
      for (let c = 0; c < 2; c++) {
        alma(l, q, 26 + c * 44, y, { pose: 'volver', cuadro: c, lazada: c === 0 });
        const o: OpcionesAlma = { pose: 'jalada', cuadro: c };
        alma(l, q, 120 + c * 44, y, o);
        const a = anclasAlma(q, 120 + c * 44, y, o);
        hiloGris(l, a.munecaX, a.munecaY, a.munecaX + 30, a.munecaY - 2, 0, false);
      }
      const a = anclasAlma(q, 70, y, { pose: 'volver', cuadro: 1 });
      lazadaCae(l, a.munecaX + 6, a.munecaY, fila, y);
    });
  },
  /** Caminar (8 cuadros en una fila) y de pie, con los pies deshechos. */
  almas_caminar: (l) => {
    fondoGris(l);
    tira(l, 'caminar', 76, 8);
    tira(l, 'de_pie', 274, 2);
  },
  /** En su sitio: la fila en gris mirando a la izquierda, el gesto a la vez, el hilo hacia el bosque; junto a ellos, los vivos. */
  almas_fila: (l, t) => {
    fondoGris(l);
    rect(l, 0, 300, 207, 148, 'f');
    const c = paso(t, 250, 4);
    QUIENES.forEach((q, i) => {
      const x = 70 + i * 34, o: OpcionesAlma = { pose: 'gesto', cuadro: c, espejo: true };
      alma(l, q, x, 300, o);
      const a = anclasAlma(q, x, 300, o);
      hiloGris(l, a.munecaX, a.munecaY, a.munecaX - 70, a.munecaY + 8, 6);
    });
    lenador(l, 22, 300, { edad: 'viejo', pose: 'de_pie' });
    luciaAdulta(l, 180, 300, { espejo: true, emisivo: true });
  },
};
