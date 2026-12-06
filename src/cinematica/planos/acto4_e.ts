// Acto IV (encargo V12d), quinta parte: P4.7, el alma que echa raíces y se vuelve árbol con cara; y la mano del leñador.
import { ANCHO, EMISIVO, type Lienzo } from '../nucleo/tipos';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { idx } from '../nucleo/paleta_cine';
import { paso } from '../nucleo/ruido';
import { dibujar as manoCorteza } from '../detalles/d_mano_corteza';
import { FILA, PISO, puesto, type EstadoPuesto } from '../escenarios/purgatorio';
import { alma, anclasAlma, hiloGris, type OpcionesAlma } from '../personajes/almas';
import { almaRaiz, raicesPies } from '../personajes/almas_raiz';
import { arbolCara, type OpcionesArbol } from '../personajes/arbol_cara';

// ── P4.7 · 5 s · M lateral y D ─────────────────────────────────────────────────────────────────────
// Se ve: el hombre gris del sombrero de ala tiene ahora los pies blancos y con raíces. Se transforma despacio
//   en un árbol blanco con su cara y un nudo con la forma del sombrero; de los ojos le baja savia roja. Detrás,
//   en la nieve, muchos árboles iguales, cada uno con una cara distinta. Corte a la mano del leñador sobre el
//   mostrador: las yemas de sus dedos son blancas y con veta de corteza, y su lazada dorada está ya medio gris.
// Se entiende: los árboles con cara fueron gente como él; le falta poco para acabar igual.
/** Golpes (ms): los pies echan raíces (3 niveles) · de persona a árbol en 1,5 s (7 pasos) · quieto · la savia baja (8 cuadros) · CORTE · la mano: la corteza avanza. */
export const G47 = { raices: [150, 400, 650], arbol: [800, 2300], savia: 2450, cada: 80, corte: 3150 };
export const CAM_47 = FILA[2].x - 103;
const SITIO: EstadoPuesto = { t: 0, mostrador: 3, rayas: 20, lena: 6, estacion: 'nieve' };
/** El del sombrero, al centro y con aire alrededor; delante y detrás, otros dos, que siguen con su gesto sin mirarlo. */
export const SOMBRERO_47 = { x: FILA[2].x, y: PISO };
const GRIS: OpcionesAlma = { espejo: true }, EL: OpcionesAlma = { espejo: true, pies: 'enteros', pose: 'de_pie' };
const ARBOL: OpcionesArbol = { sombrero: true, espejo: true }, FONDO: OpcionesArbol = { fondo: true };
/** Los del fondo: x (mundo), cara y si va en espejo. Ninguno repite cara con su vecino. */
const BOSQUE: readonly (readonly [number, 0 | 1 | 2, boolean])[] = [[210, 0, false], [240, 2, true], [366, 1, false], [398, 0, true]];
const D = idx('d');

export function dibujarP47(l: Lienzo, t: number): void {
  const g = G47;
  if (t >= g.corte) { manoCorteza(l, (t - g.corte) * 2); return; }               // el detalle: 1,85 s; la corteza avanza al doble
  l.cam.x = CAM_47;
  SITIO.t = t;
  puesto(l, SITIO);
  for (const [x, cara, esp] of BOSQUE) { FONDO.cara = cara; FONDO.espejo = esp; FONDO.lagrima = 8; arbolCara(l, x, PISO - 6, FONDO); }
  GRIS.pose = 'gesto'; GRIS.cuadro = paso(t, 250, 4);
  for (const [quien, i] of [['panoleta', 0], ['muchacho', 4]] as const) {
    alma(l, quien, FILA[i].x, PISO, GRIS);
    const a = anclasAlma(quien, FILA[i].x, PISO, GRIS);
    hiloGris(l, a.munecaX, a.munecaY, a.munecaX - 90, a.munecaY + 5, 6);
  }
  const { x, y } = SOMBRERO_47;
  if (t < g.arbol[0]) {
    alma(l, 'sombrero', x, y, EL);
    if (t >= g.raices[0]) raicesPies(l, x, y, t < g.raices[1] ? 0 : t < g.raices[2] ? 1 : 2, EL);
  } else if (t < g.arbol[1]) almaRaiz(l, x, y, ((t - g.arbol[0]) / (g.arbol[1] - g.arbol[0])) * 6, EL);
  else {
    ARBOL.lagrima = t < g.savia ? -1 : Math.min(8, Math.floor((t - g.savia) / g.cada));
    arbolCara(l, x, y, ARBOL);
  }
  luzBase(l, 2);                                                // el fondo, apagado; la luz, sobre él
  luzRedonda(l, x, y - 56, 84);
  // la savia es lo único rojo del cuadro: no se tiñe de gris
  const sx = x - CAM_47;
  for (let sy = y - 140; sy < y; sy++) for (let c = Math.max(0, sx - 32); c < Math.min(ANCHO, sx + 32); c++) {
    if (l.pix[sy * ANCHO + c] === D) l.pix[sy * ANCHO + c] = D | EMISIVO;
  }
}
