// Cabeza del leñador, 18 × 16, mirando a la derecha (encargo V04). Gorro café `c` con vuelta `r`, como el
// sprite del juego. La barba va en claves provisionales (1 oscura, 2 clara) y se tiñe por edad.
import type { Cabeza, Pieza } from '../nucleo/figura';
import { porEdad, type Edad } from './lenador_trazo';

/** Perfil: un ojo, nariz que sobresale, barba que avanza en el mentón. */
const PERFIL: string[] = [
  '......kkkkkk......',
  '....kkcccccckk....',
  '...kccrrcccccck...',
  '..kcccccccccccck..',
  '.krrrrrrrrrrrrrrk.',
  '.kmmrrrrrrrrrrrrk.',
  '..k11ssssssssssk..',
  '..k11sssssssssssk.',
  '..k11ssssssssssssk',
  '..k112sssosssssk..',
  '..k1122ss222221k..',
  '..k11222222kk22k..',
  '...k112222222221k.',
  '...k11122222222k..',
  '....kk11122222k...',
  '......kkkkkkkk....',
];

/** Tres cuartos: dos ojos, mejillas con rubor, barba entera. */
const TRES: string[] = [
  '......kkkkkk......',
  '....kkcccccckk....',
  '...kccrrcccccck...',
  '..kcccccccccccck..',
  '.krrrrrrrrrrrrrrk.',
  '.kmmrrrrrrrrrrrrk.',
  '..k1ssssssssssssk.',
  '..k1ssssssssssssk.',
  '..k1ssssssrsssssk.',
  '..k1osssssrrssosk.',
  '..k1122222222221k.',
  '..k1122222kk2221k.',
  '..k1112222222211k.',
  '...k11122222211k..',
  '....kk1112221kk...',
  '......kkkkkkk.....',
];

/**
 * La barba del viejo (V15 A3): más larga, avanza y cuelga 2 px sobre el pecho, con su contorno `k`. Es lo que lo
 * separa de un alma por silueta. Sustituye las filas 12 en adelante de la cabeza.
 */
const BARBA_PERFIL: string[] = [
  '...k112222222221k.',
  '...k1112222222221k',
  '....k111222222221k',
  '.....kk1122222221k',
  '.......kk1222222k.',
  '.........kkkkkkk..',
];
const BARBA_TRES: string[] = [
  '..k1112222222211k.',
  '...k11122222211k..',
  '...k1112222221k...',
  '....k11222221k....',
  '.....kk1222kk.....',
  '.......kkkk.......',
];
const vieja = (m: string[], barba: string[]): string[] => [...m.slice(0, 12), ...barba];

/** Sin gorro (V15 A8): el pelo, corto y con entradas, en lugar de las 6 filas del gorro. */
const PELO: string[] = [
  '..................',
  '..................',
  '.....kkkkkkkk.....',
  '...kk11111111kk...',
  '..k1112111111ssk..',
  '..k11111111sssssk.',
];
const pelada = (m: string[]): string[] => [...PELO, ...m.slice(6)];

/** De espaldas: gorro, pelo en mechones que cae sobre el cuello (no una banda lisa: V15 B10), orejas y nuca. */
const NUCA: string[] = [
  '......kkkkkk......',
  '....kkcccccckk....',
  '...kccccccrrcck...',
  '..kcccccccccccck..',
  '..kcccccccccccck..',
  '..kcccccccccccck..',
  '.krrrrrrrrrrrrrrk.',
  '.kmmrrrrrrrrrrmmk.',
  '.ks1211121112111sk',
  '..k1211121112111k.',
  '..k1121112111211k.',
  '...k112k121k211k..',
  '....kkksssskkk....',
  '......kssssk......',
  '......kssrsk......',
  '......kkkkkk......',
];

export type Vista = 'perfil' | 'tres' | 'nuca';
export type Ojos = 'neutro' | 'sonrie' | 'angustia' | 'vacio' | 'llanto' | 'cerrados';
export const OJOS: Ojos[] = ['neutro', 'sonrie', 'angustia', 'vacio', 'llanto', 'cerrados'];

/** Joven con su barba corta; viejo y erguido, con la barba larga. */
function conBarba(c: Cabeza, barba: string[]): Record<Edad, Cabeza> {
  const larga = porEdad({ ...c, m: vieja(c.m, barba) });
  return { joven: porEdad(c).joven, viejo: larga.viejo, erguido: larga.erguido };
}
// Ancla = centro de la base del cuello. `ojos` = esquina del parche.
export const CABEZAS: Record<Vista, Record<Edad, Cabeza>> = {
  perfil: conBarba({ m: PERFIL, ax: 8, ay: 15, ojos: [10, 6] }, BARBA_PERFIL),
  tres: conBarba({ m: TRES, ax: 8, ay: 15, ojos: [5, 6] }, BARBA_TRES),
  nuca: porEdad({ m: NUCA, ax: 8, ay: 15 }),
};

/** Las mismas cabezas con el gorro quitado (`quitar_gorro`). */
export const SIN_GORRO: Record<'perfil' | 'tres', Record<Edad, Cabeza>> = {
  perfil: conBarba({ m: pelada(PERFIL), ax: 8, ay: 15, ojos: [10, 6] }, BARBA_PERFIL),
  tres: conBarba({ m: pelada(TRES), ax: 8, ay: 15, ojos: [5, 6] }, BARBA_TRES),
};

// Parches de perfil, 5 × 4 (ceja, ojo, ojera, mejilla). 'Q' = lágrima. '.' deja ver la piel.
const P: Record<Ojos, string[]> = {
  neutro: ['.111.', '..wk.', '..7..', '.....'],
  sonrie: ['.....', '..kk.', '.k..k', '..o..'],
  angustia: ['...11', '.11k.', '..wk.', '..7..'],
  vacio: ['.....', '..k..', '.....', '.....'],
  llanto: ['...11', '.11..', '.kkk.', '..Q..', '..Q..'],
  cerrados: ['.111.', '.....', '.kkk.', '.....'],
};
// Parches de tres cuartos, 10 × 4: dos ojos.
const T: Record<Ojos, string[]> = {
  neutro: ['.111..111.', '..wk...wk.', '..7....7..', '..........'],
  sonrie: ['..........', '..kk...kk.', '.k..k.k..k', '..........'],
  angustia: ['...11.11..', '.11k...k11', '..wk...wk.', '..7....7..'],
  vacio: ['..........', '..k.....k.', '..........', '..........'],
  llanto: ['...11.11..', '.11.....11', '.kkk..kkk.', '..Q.....Q.', '..Q.......'],
  cerrados: ['.111..111.', '..........', '.kkk..kkk.', '..........'],
};

function parches(tabla: Record<Ojos, string[]>): Record<Ojos, Record<Edad, Pieza>> {
  const r = {} as Record<Ojos, Record<Edad, Pieza>>;
  for (const o of OJOS) r[o] = porEdad({ m: tabla[o], ax: 0, ay: 0 });
  return r;
}
export const PARCHES: Record<'perfil' | 'tres', Record<Ojos, Record<Edad, Pieza>>> = { perfil: parches(P), tres: parches(T) };
