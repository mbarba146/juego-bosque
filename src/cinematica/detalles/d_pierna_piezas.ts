// Piezas de P2.6, inserto D (V15 lote 04, R5): la pierna del leñador joven tendida sobre el banquito y su hacha.
// Todo se pinta una vez, al cargar. La pierna va casi horizontal: la rodilla arriba a la derecha (con el pantalón
// enrollado y el cinturón apretado encima), la pantorrilla desnuda en el centro (lo más claro del cuadro) y el
// talón, con la bota, sobre el banquito a la izquierda. El hacha es la del leñador, de perfil: hoja en abanico
// con el filo abajo, el ojo y el mango, que sale del cuadro por la derecha.
import { emi, idx } from '../nucleo/paleta_cine';
import { ALTO, ANCHO, BAYER } from '../nucleo/tipos';
import { masa, raya, tela, type Capsula, type Tela, type Tonos } from './d_trazo';

/** Piel del leñador joven a la luz de la lumbre: lo más claro del cuadro. */
const PIEL: Tonos = { luz: 'w', base: 's', sombra: 'r', linea: 'c' };
/** El pantalón azul del leñador joven (`b`, sombra `F` en el plano) y la vuelta enrollada, que enseña el revés. */
const PANTALON: Tonos = { luz: 'F', base: 'b', sombra: 'k', linea: 'k' }, VUELTA: Tonos = { luz: 'z', base: 'F', sombra: 'b', linea: 'k', filo: 'f' };
const CUERO: Tonos = { luz: 't', base: 'r', sombra: 'm', linea: 'k' }, BOTA: Tonos = { luz: 'c', base: 'p', sombra: 'k', linea: 'k' };
const MADERA: Tonos = { luz: 'r', base: 'm', sombra: 'c', linea: 'k' };

/** La pantorrilla: del pie de la rodilla al tobillo (centro de la cara de arriba, la espinilla, en `ESPINILLA`). */
const PANTORRILLA: Capsula[] = [
  [150, 188, 20, 122, 194, 23], [122, 196, 24, 88, 203, 20], [88, 203, 20, 54, 209, 14], [54, 209, 14, 32, 214, 12],
];
/** Dónde se posa el filo: la espinilla, a media pantorrilla. */
export const ESPINILLA = { x: 100, y: 178 };
export const RODILLA = { x: 152, y: 180 }, CINTURON = { x: 194, y: 162 }, BANQUITO = { x: 27, y: 238 };

/** La pierna entera con el banquito: una tela del tamaño del cuadro. */
export const PIERNA: Tela = (() => {
  const t = tela(ANCHO, ALTO);
  for (let y = 238; y < 330; y++) for (let x = 0; x < 56; x++) {            // el banquito: asiento y dos patas con travesaño
    const asiento = y < 248, pata = (x >= 6 && x < 13) || (x >= 40 && x < 47), trav = y >= 296 && y < 301 && x >= 6 && x < 47;
    if (!asiento && !pata && !trav) continue;
    t.pix[y * ANCHO + x] = idx(y === 238 || (pata && (x === 6 || x === 40)) ? 'r' : y === 247 || x === 12 || x === 46 ? 'c' : 'm');
  }
  raya(t, 2, 243, 50, 243, 'c', false);
  masa(t, [[166, 178, 22, 232, 150, 26]], PANTALON);                         // el muslo, con el pantalón
  for (const d of [-1, 1]) for (let j = 0; j < 4; j++) raya(t, 194 + d * (4 + j * 3), 140 + j * 2, 194 + d * (6 + j * 3), 150 + j * 4, 'k');   // el paño fruncido por el cinturón
  masa(t, [[152, 184, 19, 166, 176, 21], ...PANTORRILLA], PIEL);              // rodilla y pantorrilla
  masa(t, [[154, 174, 7, 161, 171, 7]], { luz: 'w', base: 's', sombra: 's', linea: '' });   // la rótula: un brillo, sin contorno
  raya(t, 132, 211, 96, 220, 'r'); raya(t, 131, 212, 100, 220, 'r');        // la panza de la pantorrilla, en sombra
  masa(t, [[160, 152, 6, 180, 198, 6], [167, 148, 5, 187, 194, 5]], VUELTA);   // la vuelta del pantalón enrollado, en dos pliegues
  raya(t, 163, 151, 182, 196, 'b'); raya(t, 168, 147, 188, 192, 'k');
  for (let j = 0; j < 5; j++) raya(t, 158 + j * 4, 154 + j * 9, 161 + j * 4, 155 + j * 9, 'z');
  masa(t, [[184, 138, 5, 204, 186, 5]], CUERO);                              // el cinturón, apretado encima de la rodilla
  for (let y = 132; y < 145; y++) for (let x = 178; x < 189; x++) {          // la hebilla: un marco de hierro
    const borde = y === 132 || y === 144 || x === 178 || x === 188, marco = y < 135 || y > 141 || x < 181 || x > 185;
    t.pix[y * ANCHO + x] = idx(borde ? 'k' : marco ? (y < 136 || x < 181 ? 'a' : 'i') : 'r');
  }
  masa(t, [[46, 212, 14, 24, 219, 15], [24, 219, 15, 17, 225, 12], [18, 222, 12, 12, 192, 8]], BOTA);   // la bota: caña, talón abajo, punta arriba
  for (let y = 228; y < 238; y++) for (let x = 7; x < 22; x++) t.pix[y * ANCHO + x] = idx(x === 7 || y === 228 ? 'k' : 'p');   // el tacón, sobre el asiento
  raya(t, 42, 199, 44, 226, 'k'); raya(t, 43, 199, 45, 226, 'c');            // el borde de la caña
  const BOTA_I = [idx('k'), idx('p'), idx('c')], vacio = (x: number, y: number): boolean => x < 0 || t.pix[y * ANCHO + x] === 0;
  for (let y = 180; y < 238; y++) for (let x = 0; x < 58; x++) {            // el filo de la lumbre: vivo del lado del fuego, tenue en suela y tacón
    const i = y * ANCHO + x;
    if (!BOTA_I.includes(t.pix[i])) continue;
    if (vacio(x + 1, y) || vacio(x, y - 1)) t.pix[i] = emi('o'); else if (vacio(x - 1, y) || vacio(x, y + 1)) t.pix[i] = emi('r');
  }
  return t;
})();

/** El hacha, girada para que el filo quede paralelo a la espinilla. Origen = el centro del filo. */
const GIRO = -0.33, CU = Math.cos(GIRO), SU = Math.sin(GIRO);
export const HACHA_O = { x: 40, y: 140 };
export const HACHA: Tela = (() => {
  const t = tela(262, 168), K = idx('k');
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    const dx = x - HACHA_O.x, dy = y - HACHA_O.y, u = dx * CU + dy * SU, v = dx * SU - dy * CU, b = BAYER[(y & 3) * 4 + (x & 3)];
    const filo = 2.6 * (u / 21) * (u / 21), ancho = v < 27 ? 21 - 12 * Math.pow(Math.max(0, v) / 27, 0.8) : 9;
    let c = '';
    if (u > -5 && v > 28 && v < 38) c = v < 29.5 || v > 36.5 ? 'k' : v < 31.5 ? 'r' : v > 35 ? 'c' : 'm';   // el mango, por el ojo
    if (v >= filo && v < 44 && Math.abs(u) <= ancho && !(v > 39 && Math.hypot(u, v - 39) > 9)) {           // la hoja, el ojo y el cotillo
      const lado = Math.abs(u) > ancho - 1.2 || v < filo + 1 || (v > 39 && Math.hypot(u, v - 39) > 8);
      c = lado ? 'k' : v < filo + 3.2 ? 'a' : v < filo + 5 ? (b < 8 ? 'a' : 'i') : u < -ancho + 3.5 ? 'a' : u > ancho - 4 ? 'F' : 'i';
      if (!lado && v > 30 && v < 37 && Math.abs(u) < 5) c = u < 0 ? 'F' : 'k';   // la cuña del mango dentro del ojo
    }
    if (c) t.pix[y * t.w + x] = c === 'k' ? K : idx(c);
  }
  return t;
})();
/** Un punto del filo (u = −21..21 a lo largo; `dv` px hacia dentro de la hoja) en coordenadas de la tela del hacha. */
export function enFilo(u: number, dv = 1.5): [number, number] {
  const v = 2.6 * (u / 21) * (u / 21) + dv;
  return [Math.round(HACHA_O.x + u * CU + v * SU), Math.round(HACHA_O.y + u * SU - v * CU)];
}
