// El chal verde como objeto (encargo V05): `M` con luz `L` y fleco. Resbala de la cama al piso (5 cuadros,
// P2.3) y ondea atado a la cruz (4 cuadros, P2.4 y P7.6).
import type { Pieza } from '../nucleo/figura';
import { caja, contorno, pieza, pon, tabla, type Tabla } from './lenador_trazo';

const OX = 20, OY = 34;
/** Un paño: filas [x, ancho] apiladas hacia arriba desde `base` (px sobre el piso), con luz arriba y fleco abajo. */
function pano(base: number, filas: readonly (readonly [number, number])[], fleco: boolean): Pieza {
  const g: Tabla = tabla(40, 40), n = filas.length;
  filas.forEach(([x, w], j) => {
    const y = OY - 1 - base - (n - 1 - j);
    caja(g, OX + x, y, w, 1, 'M');
    if (j === 0) caja(g, OX + x + 1, y, Math.max(1, w - 3), 1, 'L');          // el doblez de arriba
    else if (j % 3 === 2 && w > 4) pon(g, OX + x + 2 + (j % 2), y, 'L');
    if (fleco && j === n - 1) for (let i = 0; i < w; i += 2) pon(g, OX + x + i, y, 'L');
  });
  contorno(g);
  return pieza(g, OX, OY);
}
const col = (x: number, w: number, n: number): [number, number][] => Array.from({ length: n }, () => [x, w] as [number, number]);

/**
 * Resbala (5). Ancla = el piso donde queda. La cama de V08 tiene el colchón unos 21 px sobre el piso:
 * 0 tendido sobre el borde de la cama · 1 ya cuelga medio cuerpo · 2 en el aire, doblándose · 3 toca el piso
 * y se arruga · 4 quieto: un montón bajo y ancho con una esquina doblada.
 */
const CAE: Pieza[] = [
  pano(15, [[-7, 14], [-7, 14], [-7, 14], [-6, 12], [-5, 10], [-5, 10], [-5, 10], [-5, 10]], true),
  pano(9, [[-6, 10], [-6, 11], [-6, 11], ...col(-5, 10, 9)], true),
  pano(3, [[-3, 6], [-4, 8], [-5, 10], [-5, 11], [-6, 12], [-6, 12], [-5, 11], [-5, 10], [-4, 9], [-4, 8]], true),
  pano(0, [[-2, 5], [-4, 9], [-6, 12], [-7, 14], [-7, 15], [-8, 16]], false),
  pano(0, [[1, 5], [-5, 12], [-8, 16], [-9, 18]], false),
];

/** Ondea (4, cíclico). Ancla = el nudo en la cruz. Una banda de 6 px que sale hacia +x; la onda corre hacia la punta. */
function onda(fase: number): Pieza {
  const g: Tabla = tabla(40, 40);
  caja(g, OX - 2, OY - 3, 4, 5, 'M'); pon(g, OX - 1, OY - 2, 'L');             // el nudo
  for (let i = 0; i < 15; i++) {
    const dy = Math.round(Math.sin(((i - fase * 3.75) / 15) * Math.PI * 2) * (1 + i / 6)) + (i > 9 ? 1 : 0);
    const alto = i < 12 ? 6 : 6 - (i - 11);
    caja(g, OX + 2 + i, OY - 3 + dy, 1, alto, 'M');
    if (i % 4 === (fase + 1) % 4) pon(g, OX + 2 + i, OY - 3 + dy, 'L');
    if (i >= 12) pon(g, OX + 2 + i, OY - 3 + dy + alto - 1, 'L');             // el fleco de la punta
  }
  contorno(g);
  return pieza(g, OX, OY);
}

export const CHAL: Record<'cae' | 'viento', Pieza[]> = { cae: CAE, viento: [onda(0), onda(1), onda(2), onda(3)] };
