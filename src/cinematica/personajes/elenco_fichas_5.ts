// Ficha de la escala L (encargo V07): todos los sprites del juego que usa la cinemática, cuadro por cuadro.
import { limpiar, rect, tramado } from '../nucleo/bufer';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { lejos, LEJOS, NOMBRES_LEJOS, type NombreLejos, type OpcionesLejos } from './lejos';

const GRISES: ReadonlySet<NombreLejos> = new Set<NombreLejos>(['cliente_0', 'cliente_1', 'cliente_2']);
const O: OpcionesLejos = {};
/** Todos, en fila y con salto de renglón. Los clientes salen dos veces (con color y en gris) y el venado también de sombra. */
function todos(l: Lienzo): void {
  let x = 4, y = 30, alto = 0;
  const pon = (n: NombreLejos, mas: OpcionesLejos) => {
    const s = LEJOS[n];
    for (let c = 0; c < s.f.length; c++) {
      const w = s.f[c][0].length, h = s.f[c].length;
      if (x + w > 203) { x = 4; y += alto + 4; alto = 0; }
      O.cuadro = c; O.gris = mas.gris; O.sombra = mas.sombra; O.espejo = false;
      lejos(l, n, x + s.ax, y + s.ay, O);
      x += w + 2; alto = Math.max(alto, h);
    }
  };
  for (const n of NOMBRES_LEJOS) {
    pon(n, {});
    if (GRISES.has(n)) pon(n, { gris: true });
    if (n === 'venado' || n === 'conejo' || n === 'jabali') pon(n, { sombra: true });
  }
}
export const FICHAS_LEJOS: Fichas = {
  lejos_nieve: (l) => { limpiar(l, 'j'); tramado(l, 0, 0, 207, 448, 'j', 'q', 2); todos(l); },
  lejos_pasto: (l) => { limpiar(l, 'l'); tramado(l, 0, 0, 207, 448, 'l', 'h', 3); rect(l, 0, 440, 207, 8, 'g'); todos(l); },
};
