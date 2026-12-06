// El conejo de madera a escala de detalle (encargo V11): sentado, de dos orejas largas, tallado a
// navaja. Cuatro vistas para el giro de P1.3: de perfil (mira a la izquierda), dos intermedias y de frente.
// Lo comparten `d_talla.ts` (P1.3) y, en V11b, `d_conejo_manos.ts` (P7.5).
import { NOGAL as MADERA } from './d_tipos';
import { cadena, marca, masa, raya, tela, type Tela } from './d_trazo';

const E = 1.25;                                                // tamaño: el conejo mide ~110 px con orejas
export const CONEJO_W = 70, CONEJO_H = 116;
/** Dónde se apoya (centro de la base) dentro de su tela. */
export const CONEJO_BASE = { x: 35, y: 111 };

/** Pinta el conejo con la base en (bx, by). `g` = 0 perfil … 1 de frente. `e` = escala. */
export function conejo(t: Tela, bx: number, by: number, g: number, e = E): void {
  const c = Math.cos((g * Math.PI) / 2), s = Math.sin((g * Math.PI) / 2);
  const X = (d: number): number => bx + d * e, Y = (d: number): number => by + d * e;
  const hd = -7 * c, hy = -42;                                // cabeza (en unidades del conejo)
  // Orejas: detrás de la cabeza. De perfil casi se tapan; de frente se abren en V.
  const oreja = (lado: number): void => {
    const x0 = hd + 4 * c + lado * 5 * s, x1 = x0 + 5 * c + lado * (2 + 4 * s);
    masa(t, cadena([[X(x0), Y(hy - 6)], [X(x0 + (x1 - x0) * 0.5), Y(hy - 24)], [X(x1), Y(hy - 40)]], [4.6 * e, 5 * e, 2.6 * e]), MADERA);
    for (const d of [0, 1]) raya(t, X(x0) + 1 + d, Y(hy - 12), X(x0 + (x1 - x0) * 0.8) + 1 + d, Y(hy - 33), d ? 'p' : 'c');   // el surco
  };
  oreja(1); oreja(-1);
  // Cuerpo: una pera sentada; ancas atrás (derecha de perfil).
  masa(t, [
    [X(2 * c), Y(-14), (15 + s) * e, X(c), Y(-24), (12 + s) * e],
    [X(6 * c), Y(-9), 10 * e, X(-6 * c), Y(-8), 9 * e],
  ], MADERA);
  if (c > 0.3) masa(t, [[X(15 * c), Y(-9), 4 * e, X(15 * c), Y(-9), 4 * e]], MADERA);   // la cola
  for (const lado of [-1, 1]) {                               // patas de delante: dos tacos juntos
    const px = -9 * c + lado * 5 * s + lado * 1.5 * c;
    masa(t, cadena([[X(px), Y(-22)], [X(px - c), Y(-4)]], [4 * e, 4.4 * e]), MADERA);
  }
  // Cabeza y hocico.
  masa(t, [[X(hd), Y(hy), 11 * e, X(hd), Y(hy), 11 * e], [X(hd - 5 * c), Y(hy + 3), 7.5 * e, X(hd - 9 * c), Y(hy + 4), 5.5 * e]], MADERA);
  // Ojos: una muesca de navaja; de frente, dos. Nariz y boca.
  const ojo = (d: number): void => {
    const x = Math.round(X(d)), y = Math.round(Y(hy - 3));
    for (const i of [0, 1]) for (const j of [0, 1, 2]) marca(t, x + i, y + j, 'k');
    marca(t, x, y - 1, 'p'); marca(t, x + 1, y - 1, 'p'); marca(t, x, y + 3, 'r');   // la muesca y su borde claro
  };
  ojo(hd - 2 * c + 3.5 * s);
  if (s > 0.3) ojo(hd - 5 * c - 4.5 * s);
  const nx = X(hd - 13 * c), ny = Y(hy + 3 + 3 * s);
  for (const d of [0, 1, 2]) marca(t, nx + d, ny, 'k');
  marca(t, nx + 1, ny + 1, 'k'); marca(t, nx + 1, ny + 2, 'p');
  if (s > 0.6) { marca(t, nx, ny + 3, 'p'); marca(t, nx + 2, ny + 3, 'p'); }
  // Cortes de navaja: facetas en el lomo y el pecho.
  raya(t, X(9 * c) + 2, Y(-30), X(14 * c) + 1, Y(-18), 'p');
  raya(t, X(-2), Y(-28), X(3), Y(-20), 'r');               // el corte fresco: la madera recién abierta es más clara
  raya(t, X(4), Y(-10), X(10 * c) + 2, Y(-6), 'p');
}

/** Las cuatro vistas del giro, ya pintadas. */
export const CONEJO: Tela[] = [0, 0.34, 0.67, 1].map(g => {
  const t = tela(CONEJO_W, CONEJO_H);
  conejo(t, CONEJO_BASE.x, CONEJO_BASE.y, g);
  return t;
});
