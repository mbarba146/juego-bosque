// Piernas del leñador (encargo V04; V15 lote 02): de pie, caminar (8), paso largo, sentado y la pierna tendida
// al banquito (con el pantalón recogido y con el cinturón en el muslo). Se trazan por articulaciones (cadera, rodilla, tobillo); el ancla es la cadera.
import type { Pieza } from '../nucleo/figura';
import { caja, contorno, hueso, pieza, pon, porEdad, sobre, sombrea, tabla, type Edad, type Tabla } from './lenador_trazo';

/** Altura de la cadera sobre el suelo: de pie y sentado. */
export const CADERA_PIE = 24;
export const CADERA_SENTADO = 14;

type Pata = readonly [rx: number, ry: number, tx: number, ty: number]; // rodilla y tobillo, desde la cadera
const OX = 24, OY = 6;

function pata(p: Pata, cx: number, tela: string, extra?: (g: Tabla) => void): Tabla {
  const g = tabla(64, 36), [rx, ry, tx, ty] = p;
  hueso(g, OX + cx, OY + 2, OX + rx, OY + ry, 8, tela);
  hueso(g, OX + rx, OY + ry, OX + tx, OY + ty - 1, 7, tela);
  extra?.(g);
  caja(g, OX + tx - 3, OY + ty - 1, 7, 4, 'p');          // caña de la bota
  caja(g, OX + tx - 3, OY + ty + 1, 10, 2, 'p');          // punta, hacia delante
  caja(g, OX + tx - 3, OY + ty + 1, 4, 1, 'c');          // brillo del empeine
  contorno(g);
  return g;
}

/** Dos piernas: la de atrás (lejos) en sombra y la de cerca encima, más el bloque de la cadera. */
function piernas(cerca: Pata, lejos: Pata, extra?: (g: Tabla) => void): Record<Edad, Pieza> {
  const g = pata(lejos, 3, '6');
  const c = pata(cerca, -2, '5', extra);
  sobre(g, c);
  caja(g, OX - 7, OY, 14, 4, '5');
  caja(g, OX + 5, OY, 2, 4, '6');
  for (let y = 0; y < 4; y++) { g[OY + y][OX - 8] = 'k'; g[OY + y][OX + 7] = 'k'; }
  sombrea(g, '5', '6');
  return porEdad(pieza(g, OX, OY));
}

// Ciclo de caminar de la pierna de cerca; la de lejos va 4 cuadros desfasada.
// 0 contacto delante · 1 apoyo · 2 pasa (el cuerpo sube 1 px) · 3 empuja · 4 despega · 5 recoge · 6 pasa · 7 alcanza
const CICLO: Pata[] = [
  [5, 10, 8, 20], [3, 11, 3, 20], [0, 11, -1, 20], [-2, 10, -5, 20],
  [-3, 10, -9, 18], [1, 10, -6, 15], [5, 9, 1, 16], [7, 9, 8, 17],
];

/** El banquito de delante (lo dibuja la pose): tabla de 11 px y dos patas, hasta el suelo. */
const banquito = (g: Tabla): void => {
  caja(g, OX + 27, OY + 7, 11, 2, 'm'); caja(g, OX + 27, OY + 7, 11, 1, 'r');
  caja(g, OX + 28, OY + 9, 2, 4, 'c'); caja(g, OX + 35, OY + 9, 2, 4, 'c');
};
/** El cinturón apretado en el muslo, encima de la rodilla: tira de 3 px `m` con el lomo `t` y la hebilla arriba. */
const cinto = (g: Tabla): void => {
  caja(g, OX + 7, OY - 2, 3, 8, 'm'); caja(g, OX + 8, OY - 2, 1, 8, 't');
  caja(g, OX + 7, OY - 2, 3, 3, 't'); pon(g, OX + 8, OY - 1, 'c');
};
const SENT_C: Pata = [12, 1, 12, 10], SENT_L: Pata = [14, 1, 15, 10], RECOGIDA: Pata = [11, 1, 10, 10];

/**
 * Sentado con la pierna de cerca tendida hacia el banquito (R4): rodilla y talón desde la cadera. `sube` = cuánto
 * pantalón lleva recogido (0 nada, 1 media caña, 2 hasta la rodilla: la pantorrilla queda en piel `s`, lo más claro
 * de la figura). La bota va con la punta hacia arriba. La otra pierna se recoge bajo el asiento para dejar aire.
 */
function tendida(rx: number, ry: number, tx: number, ty: number, sube: 0 | 1 | 2, tira = false): Record<Edad, Pieza> {
  const g = pata(RECOGIDA, 3, '6'), c = tabla(64, 36), corte = [tx, (rx + tx) >> 1, rx + 3][sube];
  const yEn = (x: number): number => OY + ry + ((ty - ry) * (x - rx)) / (tx - rx);
  hueso(c, OX - 2, OY + 2, OX + rx, OY + ry, 8, '5');
  hueso(c, OX + rx, OY + ry, OX + corte, yEn(corte), 6, '5');
  if (sube) {
    hueso(c, OX + corte, yEn(corte), OX + tx, OY + ty, 5, 's');
    caja(c, OX + corte - 2, Math.round(yEn(corte)) - 4, 3, 9, '6');   // la vuelta del pantalón recogido
    sombrea(c, 's', 'r');
  }
  caja(c, OX + tx, OY + ty - 3, 4, 7, 'p'); caja(c, OX + tx + 1, OY + ty - 6, 4, 4, 'p');   // bota: talón abajo, punta arriba
  caja(c, OX + tx, OY + ty - 3, 1, 4, 'c');
  if (tira) cinto(c);
  banquito(c);
  contorno(c);
  sobre(g, c);
  caja(g, OX - 7, OY, 14, 4, '5'); caja(g, OX + 5, OY, 2, 4, '6');
  for (let y = 0; y < 4; y++) { g[OY + y][OX - 8] = 'k'; g[OY + y][OX + 7] = 'k'; }
  sombrea(g, '5', '6');
  return porEdad(pieza(g, OX, OY));
}

export const PIERNAS = {
  pie: piernas([-2, 11, -3, 20], [3, 11, 4, 20]),
  /** Paso largo y plantado (inclinarse, hachazo, abrazo). */
  paso: piernas([-4, 10, -7, 20], [5, 10, 7, 20]),
  sentado: piernas(SENT_C, SENT_L),
  /** Sentado con el banquito delante, aún sin subir la pierna. */
  ante_banquito: piernas(SENT_C, SENT_L, banquito),
  /** La pierna en el aire, camino del banquito. */
  sube: tendida(11, -3, 25, -2, 0),
  tendida: tendida(13, 1, 30, 2, 0), media: tendida(13, 1, 30, 2, 1), desnuda: tendida(13, 1, 30, 2, 2),
  /** Pantorrilla desnuda y el cinturón apretado encima de la rodilla. */
  cinto: tendida(13, 1, 30, 2, 2, true),
};
export const CAMINAR: Record<Edad, Pieza>[] = CICLO.map((p, i) => piernas(p, CICLO[(i + 4) % 8]));
export type PiernasId = keyof typeof PIERNAS;
