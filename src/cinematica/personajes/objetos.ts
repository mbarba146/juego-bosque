// Objetos de la cinemática a escala M (encargo V07), matrices escritas a mano. El más importante es el
// conejo de madera (nogal oscuro): 12 × 14, de perfil, dos orejas largas y la cola redonda; es el mismo conejito de la
// firma de las cartas (`CONEJO_A`, del juego), tallado. Ninguno lleva `y`: la moneda es `t`/`o`.
// El vaso y el plato son los de V06 (se importan, no se copian) para que no haya dos vasos distintos.
import { CONEJO_A } from '../../render/sprites';
import { PLATO } from './negro_hambriento';
import { VASO, VASO_VACIO } from './negro_caballero_2';

/** Conejo de madera, 12 × 14, mira a +x. Nogal oscuro (V15-manos): `c` con luz `m` y sombra `p`; la cola `m`, un ojo de 1 px. */
export const CONEJO_MADERA: string[] = [
  '......kk.kk.',
  '.....kmkkmk.',
  '.....kmkkck.',
  '.....kckkck.',
  '.....kckkpk.',
  '....kkmmmmk.',
  '...kmmmmmkmk',
  '.kkkmmccccpk',
  'kmmkmccccpk.',
  'kmmkccccppk.',
  '.kkcccccppk.',
  '.kccpcccppk.',
  '.kppkkkpppk.',
  '..kk...kkk..',
];
/** El conejito dibujado (cartas): el mismo trazo que la firma del juego, solo la línea, en lápiz `p`. 12 × 10. */
export const CONEJO_DIBUJO: string[] = CONEJO_A.map((f) => f.replace(/[^.k]/g, '.').replace(/k/g, 'p'));

/** Papel doblado en dos, 9 × 7: se ve el doblez al medio. */
export const PAPEL_DOBLADO: string[] = [
  '.kkkkkkk.',
  'kxxxxxxak',
  'kxxxxxaCk',
  'kCCCCCCDk',
  'kxxxxxxak',
  'kaaaaaaCk',
  '.kkkkkkk.',
];
/** El atado de la niña, 12 × 11: un paño `C` anudado arriba, con su remiendo. */
export const ATADO: string[] = [
  '....k..k....',
  '...kCkkCk...',
  '...kCCCDk...',
  '....kuuk....',
  '..kkCCCCkk..',
  '.kCCCCCCCDk.',
  'kCCxCCCCCDDk',
  'kCCCCCuuCDDk',
  'kCCCCCuuDDDk',
  '.kDDDDDDDDk.',
  '..kkkkkkkk..',
];
/** Atado de leña, 16 × 8: tres leños de largo distinto, con el corte claro a la vista y dos vueltas de cuerda (P4.5). */
export const ATADO_LENA: string[] = [
  '..kkkkkkkkkkkk..',
  '.kttmummmmummck.',
  '.ktkkukkkkukkkk.',
  'kttrrurrrrurrrck',
  'kttmmummmmummmck',
  'kkkkkukkkkukkkk.',
  '.kttmummmmummk..',
  '..kkkkkkkkkkk...',
];
/** Moneda, 6 × 6, de frente: `t` con sombra `o` y un brillo `x`. `MONEDA_GRIS` para la de la gente gris. */
export const MONEDA: string[] = [
  '.kkkk.',
  'kttttk',
  'ktxtok',
  'kttook',
  'ktoook',
  '.kkkk.',
];
export const MONEDA_GRIS: string[] = MONEDA.map((f) => f.replace(/t/g, 'a').replace(/o/g, 'i').replace(/x/g, 'a').replace(/k/g, 'F'));
/** Plato con un trozo de carne asada, 11 × 6 (el plato de V06 con la pieza encima). */
export const PLATO_LLENO: string[] = [
  '...kkkkk...',
  '..kmrrrmk..',
  '..kmmmmck..',
  ...PLATO,
];
/** Cruz de palos, 15 × 28: dos ramas atadas con cuerda `u`. Ancla abajo, al centro. */
export const CRUZ: string[] = [
  '......kkk......',
  '......kmk......',
  '......kmk......',
  '......krk......',
  '......kmk......',
  '......kmk......',
  '.kkkkkkukkkkkk.',
  'kmmrmmuuummmmck',
  'kccmccucucccck.',
  '.kkkkkkukkkkk..',
  ...Array.from({ length: 16 }, (_, i) => (i % 5 === 2 ? '......krk......' : i === 9 ? '......kmkk.....' : '......kmk......')),
  '......kck......',
  '......kkk......',
];
/** Pájaro, 11 × 7, 3 cuadros (ala arriba, tendida, abajo). Vuela a +x. Gris: repite el vuelo sin color. */
export const PAJARO: string[][] = [
  ['...FF......', '...FFF.....', '....FFF.FF.', 'FF.FFFFFFFD', '.FFFFFFFF..', '...iiii....', '...........'],
  ['...........', '...........', '..FFFFF.FF.', 'FFFFFFFFFFD', '.FFFFFFFF..', '...iiii....', '...........'],
  ['...........', '...........', '........FF.', 'FF.FFFFFFFD', '.FFFFFFFF..', '...FFFi....', '....FF.....'],
];
export { PLATO, VASO, VASO_VACIO };
