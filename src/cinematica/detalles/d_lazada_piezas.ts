// Piezas de P6.8 (V15 lote 04, R8): el antebrazo del leñador viejo con la mano relajada y la otra mano, que
// toma el aro con el índice y el pulgar. Receta de `manos-trucos.md`: los dedos son UNA masa con surcos de
// sombra (sin contorno entre ellos), el encuadre corta las mangas, y de la pinza solo actúan dos dedos.
// V15 corta A: las dos manos son de CARNE y del mismo hombre: el tono de piel de su cara (`s`, no el beige-madera de
// antes), sin nudillos rayados, puño rojo en las dos, y la que quita entra desde la derecha, del mismo lado del cuerpo.
import { cicatriz, manga } from './d_mano';
import { UNA } from './d_tipos';
import { cadena, masa, raya, tela, type Capsula, type Punto, type Tela, type Tonos } from './d_trazo';

/** La piel de su cara (la del sprite: `s`), con luz `w` y sombra `r`: carne, no madera. */
const PIEL: Tonos = { luz: 'w', base: 's', sombra: 'r', linea: 'k' };
/** La camisa roja del leñador: lo único rojo del cuadro. */
const MANGA: Tonos = { luz: 'e', base: 'd', sombra: 'p', linea: 'k' }, PUNO: Tonos = { luz: 'e', base: 'e', sombra: 'd', linea: 'k' };

/** Dedos juntos: cápsulas paralelas que nacen de la línea de nudillos (centro `o`), hacia `dir`. */
function dedos(o: Punto, dir: number, ancho: number, largos: readonly number[], abre = 0): Capsula[] {
  const n = largos.length, paso = ancho / n, r = paso * 0.62, px = -Math.sin(dir), py = Math.cos(dir), c: Capsula[] = [];
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2, x = o[0] + px * k * paso, y = o[1] + py * k * paso, a = dir + abre * k;
    c.push([x, y, r, x + Math.cos(a) * largos[i], y + Math.sin(a) * largos[i], r * 0.9]);
  }
  return c;
}
/** El surco entre dos dedos vecinos: una raya de sombra que no llega ni al nudillo ni a la punta. */
function surcos(t: Tela, c: readonly Capsula[], tono: string, desde: number, hasta: number): void {
  for (let i = 0; i + 1 < c.length; i++) {
    const a = c[i], b = c[i + 1], x0 = (a[0] + b[0]) / 2, y0 = (a[1] + b[1]) / 2, x1 = (a[3] + b[3]) / 2, y1 = (a[4] + b[4]) / 2;
    raya(t, x0 + (x1 - x0) * desde, y0 + (y1 - y0) * desde, x0 + (x1 - x0) * hasta, y0 + (y1 - y0) * hasta, tono);
  }
}
/** Uña en la punta de una cápsula-dedo. */
function una(t: Tela, c: Capsula): void {
  const dx = c[3] - c[0], dy = c[4] - c[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  masa(t, [[c[3] - ux * 4, c[4] - uy * 4, c[5] * 0.5, c[3] + ux * 3, c[4] + uy * 3, c[5] * 0.56]], UNA);
}

/** La tela del brazo se pega en (0, BRAZO_Y). MUNECA (pantalla): el tramo de piel entre el puño y el dorso. */
export const BRAZO_Y = 120, MUNECA = { x: 151, y: 222 };
/**
 * La mano derecha del leñador, dorso a la vista (con su cicatriz), relajada, dedos hacia la izquierda y algo
 * caídos. El antebrazo entra por la derecha con la manga roja; el borde del cuadro lo corta.
 */
export const BRAZO: Tela = (() => {
  const t = tela(207, 200), y = MUNECA.y - BRAZO_Y, d = dedos([106, y + 4], Math.PI - 0.1, 50, [40, 46, 43, 33], -0.035);
  masa(t, [[176, y - 1, 18, 150, y, 19], [150, y, 19, 116, y + 2, 26], ...d], PIEL);   // muñeca fina: el aro le queda holgado
  surcos(t, d, PIEL.sombra, 0.25, 0.75);
  for (const c of d) una(t, c);
  cicatriz(t, [132, y - 10], [114, y + 4], PIEL);
  const p: Punto[] = [[128, y + 18], [110, y + 30], [94, y + 34]];                          // el pulgar, pegado a la palma
  masa(t, cadena(p, [11, 8.5, 7]), PIEL);
  una(t, [p[1][0], p[1][1], 8, p[2][0], p[2][1], 7]);
  manga(t, 186, y - 1, Math.PI, 24, 60, MANGA, PUNO, 8, 4);                               // el puño empieza en x 174
  return t;
})();

/** `frente`: lo que va por DELANTE del hilo (el pulgar). `ancla`: el punto donde los dos dedos tienen el hilo. */
export interface Pieza { t: Tela; frente: Tela; ancla: Punto }
/**
 * La otra mano del mismo hombre: entra desde la DERECHA (del lado de su cuerpo, como el brazo del aro), por encima,
 * casi horizontal: la manga roja con su puño, el dorso, tres dedos recogidos en un solo bulto y los dos que actúan.
 * El índice, de una pieza (sin articulaciones de muñeco), entra en el aro (el hilo le pasa por delante) y el pulgar
 * lo aprieta por fuera. `abierta`: el mismo índice y el pulgar separado (nada de dedos en uve).
 */
function pinza(abierta: boolean): Pieza {
  const t = tela(300, 150), frente = tela(300, 150), A: Punto = [22, 118];
  const recogidos: Capsula[] = [[74, 112, 8, 66, 121, 7.5], [86, 110, 8.5, 79, 120, 8], [98, 106, 8, 92, 116, 7.5]];
  masa(t, [[70, 101, 19, 112, 88, 21], ...recogidos], PIEL);                        // el dorso y los dedos recogidos
  surcos(t, recogidos, PIEL.sombra, 0.3, 0.9);
  masa(t, [[64, 103, 8.5, A[0] + 4, A[1] - 3, 6]], PIEL);                           // el índice: un solo tramo que se afina
  una(t, [64, 103, 8.5, A[0] + 4, A[1] - 3, 6]);
  manga(t, 116, 87, Math.PI - 0.3, 23, 190, MANGA, PUNO, 8, 4);                     // la manga sube hacia la derecha y sale del cuadro
  const p: Punto[] = abierta ? [[72, 116], [56, 128], [46, 131]] : [[72, 116], [48, 128], [30, 126]];   // suelta: el pulgar se recoge
  masa(frente, cadena(p, [9.5, 8, 6.5]), PIEL);
  una(frente, [p[1][0], p[1][1], 8, p[2][0], p[2][1], 6.5]);
  return { t, frente, ancla: A };
}
export const PINZA = pinza(false), PINZA_ABRE = pinza(true);
