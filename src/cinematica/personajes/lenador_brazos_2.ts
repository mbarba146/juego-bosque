// Brazos del leñador, segunda parte (encargo V04): la manta, el cinturón, la mano al pecho, la tabla, la
// muñeca, inclinarse y el abrazo. Mismas reglas que `lenador_brazos.ts`.
import { brazos, COLGANDO, type Brazos, type Gesto, type Objeto } from './lenador_brazos';
import { caja, hueso, pon } from './lenador_trazo';

const serie = (g: Gesto[]): Brazos[] => g.map(brazos);

/** La manta, ya quitada, colgando de las manos. */
const mantaEnMano: Objeto = (g, hx, hy) => {
  for (let j = 0; j < 21; j++) {
    const x0 = hx - 9 + (j < 2 ? 1 : 0), w = 15 - (j < 2 ? 2 : 0) + (j > 12 ? 1 : 0);
    caja(g, x0, hy - 2 + j, w, 1, j === 15 || j === 16 ? 'C' : 'D');
    if (j > 2) { pon(g, hx - 5 - (j > 11 ? 1 : 0), hy - 2 + j, 'u'); pon(g, hx + 1 + (j > 8 ? 1 : 0), hy - 2 + j, 'u'); }
  }
  caja(g, hx - 9, hy, 1, 19, 'u');
  for (let x = -9; x < 7; x += 2) pon(g, hx + x, hy + 19, 'u');
};
/**
 * El cinturón suelto: una tira de 3 px (`m` con el lomo `t`) de la mano hacia (dx, dy). Con `hebilla`, la
 * hebilla va en la mano; sin ella, la mano tira del cabo libre (la hebilla ya está en el muslo).
 */
const cinto = (dx: number, dy: number, hebilla = true): Objeto => (g, hx, hy) => {
  hueso(g, hx, hy + 1, hx + dx, hy + dy, 3, 'm');
  hueso(g, hx, hy + 1, hx + dx, hy + dy, 1, 't');
  pon(g, hx + dx, hy + dy, 'c');
  if (hebilla) { caja(g, hx - 1, hy - 1, 3, 3, 't'); pon(g, hx, hy, 'c'); }
};

/** Quitarse la manta (6): la lleva, encoge los hombros, la levanta, la trae al frente, la entrega, queda en camisa. */
export const B_MANTA = serie([
  { c: COLGANDO }, { c: [2, 6, 4, 1], l: [2, 6, 4, 1] }, { c: [3, 5, 7, 0], l: [2, 6, 5, 2] },
  { c: [5, 5, 11, 1], l: [4, 5, 9, 1], obj: mantaEnMano }, { c: [6, 4, 14, 2], l: [5, 4, 12, 2], obj: mantaEnMano },
  { c: COLGANDO },
]);
/**
 * Cinturón (6), sentado: manos a la hebilla, lo saca, lo alza (cuelga largo), rodea el muslo, APRIETA (el codo
 * sube por detrás del hombro y la tira queda tensa del muslo al puño) y se asienta con el cabo en la mano.
 */
export const B_CINTO = serie([
  { c: [1, 8, 5, 12], l: [0, 8, -2, 12] },
  { c: [3, 8, 10, 11], l: [0, 8, -2, 12], obj: cinto(-10, 2) },
  { c: [4, 6, 10, 3], l: [1, 8, 5, 12], obj: cinto(1, 14) },
  { c: [5, 8, 11, 13], l: [1, 8, 5, 13] },
  { c: [-7, -4, 1, 3], l: [1, 8, 5, 13], obj: cinto(7, 12, false) },
  { c: [5, 7, 11, 8], l: [1, 8, 5, 13], obj: cinto(-1, 6), encima: true },
]);
/** La pierna al banquito (4): la ayuda a subir por la corva, alcanza la caña, tira del pantalón y lo deja en la rodilla. */
export const B_PIERNA = serie([
  { c: [3, 8, 9, 12], l: [2, 8, 8, 13] }, { c: [6, 7, 13, 12], l: [5, 8, 12, 13] },
  { c: [6, 7, 12, 12], l: [5, 8, 11, 13] }, { c: [2, 8, 6, 13], l: [1, 8, 4, 13] },
]);
/** El gorro en la mano, contra el pecho: copa `c` y vuelta `r`, como el de la cabeza. */
const gorro: Objeto = (g, hx, hy) => {
  caja(g, hx - 4, hy - 4, 8, 4, 'c'); caja(g, hx - 3, hy - 5, 6, 1, 'c'); caja(g, hx - 5, hy, 10, 2, 'r');
  caja(g, hx - 2, hy - 4, 2, 1, 'r'); pon(g, hx - 5, hy + 1, 'm');
};
/** Quitarse el gorro (3): la mano sube al gorro, lo baja al pecho, y vuelve a bajar ya con el gorro puesto. */
export const B_GORRO = serie([{ c: [8, -2, 13, -10] }, { c: [-2, 7, 3, 8], obj: gorro, encima: true }, { c: [3, 6, 7, 2] }]);
/** Mano al pecho (3): sube la mano, la apoya en el pecho, y así se queda mientras mira alrededor. */
export const B_PECHO = serie([{ c: [0, 8, 4, 12] }, { c: [-2, 7, 4, 5] }, { c: [-2, 7, 4, 6] }]);
/** Poner la tabla (3): la trae a la cintura, la baja inclinándose, la suelta. La tabla la pone el plano en las palmas. */
export const B_TABLA = serie([
  { c: [2, 8, 8, 10], l: [1, 8, 6, 10] }, { c: [4, 8, 10, 13], l: [3, 8, 8, 13] }, { c: [3, 8, 7, 12], l: [2, 8, 5, 12] },
]);
/** Mirarse la muñeca (3): la sube, la gira hacia la cara. */
export const B_MUNECA = serie([{ c: COLGANDO }, { c: [2, 8, 8, 6] }, { c: [3, 7, 9, 2] }]);
/** Braceo al caminar (8; V15 B25): 2 px a cada lado, el brazo de cerca opuesto a la pierna de cerca. */
export const B_BRACEO = serie([-2, -1, 0, 1, 2, 1, 0, -1].map((d): Gesto => ({ c: [d >> 1, 8, 1 + d, 15], l: [-(d >> 1), 8, -d, 13] })));
/** Inclinarse a mirar: al final apoya la mano en el muslo. */
export const B_APOYO = brazos({ c: [1, 8, 4, 14] });
/** Abrazo (6): toma aire, abre, alcanza, rodea, aprieta, se asienta. El brazo de cerca va con `capa: 'brazo'`. */
export const B_ABRAZO = serie([
  { c: [-2, 8, -3, 15], l: [0, 8, 1, 14] }, { c: [3, 7, 9, 12], l: [4, 5, 10, 0] },
  { c: [6, 5, 14, 6], l: [6, 3, 13, -3] }, { c: [7, 5, 15, 3], l: [6, 5, 13, 8] },
  { c: [7, 6, 13, 1], l: [6, 6, 12, 9] }, { c: [7, 6, 14, 2], l: [6, 6, 12, 8] },
]);
