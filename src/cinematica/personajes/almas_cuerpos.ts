// Los tres cuerpos de la gente gris (encargo V07): el hombre del sombrero de ala, la mujer de pañoleta y el
// muchacho. Se arman con el mismo constructor que Lucía y la esposa (`arma`, de V05) para que el contorno,
// el sombreado y la escala sean los de la familia; después todo pasa a gris: contorno `F`, piel `a`.
// Solo `i` `a` `G` `z` `F` `D`, y `q` en los ojos: un hueco `G` con dos píxeles pálidos, sin pupila.
import { caja, pon } from './lenador_trazo';
import { arma, testa, type Capa, type Cuadro, type Estilo, type Gesto, type Testa } from './familia_trazo';

export type Quien = 'sombrero' | 'panoleta' | 'muchacho';
export const QUIENES: Quien[] = ['sombrero', 'panoleta', 'muchacho'];

const SOMBRERO: string[] = [
  '......FFFFFFF......',
  '.....FGGGGGGGF.....',
  '.....FGGGGGGGF.....',
  '.....FiiiiiiiF.....',
  '.FFFFFGGGGGGGFFFFF.',
  'FGGGGGGGGGGGGGGGGGF',
  '.FFFFFFFFFFFFFFFFF.',
  '.....FiaaaaaaaF....',
  '.....FiaaaFFFFF....',
  '.....FiaaaGqqGaF...',
  '.....FiaaaaaaaaF...',
  '.....FiaaaaiiiF....',
  '......FiaaaaaF.....',
  '.......FFFFFF......',
];
const PANOLETA: string[] = [
  '....FFFFFF.....',
  '..FFDDDDDDFF...',
  '.FDDDDDDDDDDF..',
  'FDDDDDDDDDDDDF.',
  'FDDDDDDDaaaaaF.',
  'FDDDDDaaFFFFaF.',
  'FDDDDaaaGqqGaaF',
  'FDDDDaaaaaaaaF.',
  'FiDDDaaaaaaaaF.',
  '.FiDDaaaaaiaF..',
  '.FiDDDaaaaaF...',
  '..FiDDDDDDF....',
  '...FFiDDDF.....',
  '.....FFFF......',
];
const MUCHACHO: string[] = [
  '.....F.FF......',
  '...FFGFGGFF....',
  '..FGGGiGGGGF...',
  '.FGGiGGGGGGGF..',
  '.FGGGGGaaGaaF..',
  '.FGGGaaaFFFFF..',
  '.FGGaaaaGqqGaF.',
  '.FGiaaaaaaaaF..',
  '..FGaaaaaaaaF..',
  '..FiaaaaaiaF...',
  '...FaaaaaaF....',
  '....FFFFFF.....',
];
/** La misma cabeza vuelta hacia atrás (P7.1: vuelven la cabeza para verlo pasar). */
function vuelta(t: Testa): Testa {
  const w = t.m[0].length;
  return { ...t, m: t.m.map((f) => [...f].reverse().join('')), ax: w - 1 - t.ax };
}
const TESTAS: Record<Quien, Testa> = {
  sombrero: testa({ m: SOMBRERO, ax: 9, ay: 13, ojos: [11, 9] }),
  panoleta: testa({ m: PANOLETA, ax: 7, ay: 13, ojos: [9, 6] }),
  muchacho: testa({ m: MUCHACHO, ax: 7, ay: 11, ojos: [9, 6] }),
};
export const TESTAS_VUELTAS: Record<Quien, Testa> = {
  sombrero: vuelta(TESTAS.sombrero), panoleta: vuelta(TESTAS.panoleta), muchacho: vuelta(TESTAS.muchacho),
};

/** El saco del sombrero: la abertura de delante, dos botones y el bolsillo. */
const saco: Capa = (t, c) => {
  for (let j = 2; j < 20; j += 1) pon(t, c.sx + 3 - (j > 14 ? 1 : 0), c.sy + j, 'F');
  pon(t, c.sx + 1, c.sy + 9, 'i'); pon(t, c.sx + 1, c.sy + 14, 'i');
  caja(t, c.cx - 4, c.cy + 1, 4, 1, 'F');
};
/** El delantal de la mujer, la cinta a la cintura y las puntas de la pañoleta sobre los hombros. */
const delantal: Capa = (t, c) => {
  caja(t, c.cx - 1, c.cy + 1, 6, 12, 'G'); caja(t, c.cx, c.cy + 1, 4, 11, 'a');
  caja(t, c.cx - 6, c.cy - 1, 12, 1, 'F');
  caja(t, c.sx - 3, c.sy + 2, 8, 2, 'D');
};
/** El muchacho: un tirante y el cinto. */
const tirantes: Capa = (t, c) => {
  for (let j = 1; j < 16; j++) pon(t, c.sx + 1, c.sy + j, 'F');
  caja(t, c.cx - 5, c.cy - 1, 10, 1, 'F');
};
export const ESTILOS: Record<Quien, Estilo> = {
  sombrero: {
    cad: 26, torso: 20, mh: 7, mc: 6, tela: 'G', sombra: 'F', falda: { largo: 7, vuelo: 7 }, faldaTela: 'G', faldaSombra: 'F',
    manga: 'G', mangaS: 'F', piel: 'a', gb: 4, gm: 4, media: 'z', gp: 4, bota: 'F', botaLuz: 'i',
    cabeza: TESTAS.sombrero, pelo: 'i', peloLuz: 'a', bufanda: 0, ropa: saco,
  },
  panoleta: {
    cad: 25, torso: 19, mh: 7, mc: 6, tela: 'i', sombra: 'G', falda: { largo: 19, vuelo: 9 }, faldaTela: 'i', faldaSombra: 'G',
    manga: 'i', mangaS: 'G', piel: 'a', gb: 4, gm: 4, media: 'G', gp: 4, bota: 'F', botaLuz: 'i',
    cabeza: TESTAS.panoleta, pelo: 'D', peloLuz: 'a', bufanda: 0, ropa: delantal,
  },
  muchacho: {
    cad: 23, torso: 17, mh: 6, mc: 5, tela: 'z', sombra: 'F', falda: { largo: 2, vuelo: 5 }, faldaTela: 'z', faldaSombra: 'F',
    manga: 'z', mangaS: 'F', piel: 'a', gb: 3, gm: 4, media: 'G', gp: 4, bota: 'F', botaLuz: 'i',
    cabeza: TESTAS.muchacho, pelo: 'G', peloLuz: 'i', bufanda: 0, ropa: tirantes,
  },
};

/** Un cuadro de un alma, ya en gris. `muneca` = dónde va la lazada (respecto a los pies). */
export interface CuadroAlma extends Cuadro { muneca: readonly [number, number] }

const BRAZO = [0, 7, 1, 14] as const;
/** Arma un cuadro y lo pasa a gris: el contorno `k` a `F` y la mano de lejos `r` a `i`. */
export function gris(quien: Quien, q: Gesto = {}): CuadroAlma {
  const e = ESTILOS[quien], c = q.c ?? BRAZO;
  const cuadro = arma(e, { c: BRAZO, l: [0, 7, 0, 13], ...q });
  const m = cuadro.m.map((f) => f.replace(/k/g, 'F').replace(/r/g, 'i'));
  const muneca: [number, number] = [(q.inc ?? 0) - 1 + c[2], -(q.cad ?? e.cad) - e.torso + (q.dy ?? 0) + 3 + c[3]];
  return { ...cuadro, m, muneca };
}
