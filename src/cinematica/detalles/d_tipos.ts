// Materiales y manos que comparten los planos detalle (encargo V11): tonos de piel, mangas, guante.
// La mano del leñador se define en `d_talla.ts` (MANO_LENADOR); aquí van las demás.
import type { PoseMano, TipoMano } from './d_mano';
import type { Tonos } from './d_trazo';

export const UNA: Tonos = { luz: 'w', base: 'w', sombra: 's', linea: 'm' };
/** Guante del hombre de negro: `k` liso, sin contorno; solo un filo `G` del lado de la luz separa los dedos. */
export const GUANTE: Tonos = { luz: 'k', base: 'k', sombra: 'k', linea: '', filo: 'G' };
export const PUNO_BLANCO: Tonos = { luz: 'x', base: 'x', sombra: 'a', linea: '' };
export const SACO: Tonos = { luz: 'k', base: 'k', sombra: 'k', linea: '', filo: 'G' };
export const MADERA: Tonos = { luz: 't', base: 'r', sombra: 'm', linea: 'k', brillo: 'w' };
/**
 * El conejo de madera (V15-manos): nogal oscuro. Se separa de la piel por valor (la piel es clara), no es blanco
 * (los árboles con cara) ni amarillo (Lucía). El mismo en todas las escalas: luz `m`, base `c`, sombra `p`.
 */
export const NOGAL: Tonos = { luz: 'm', base: 'c', sombra: 'p', linea: 'k', filo: 'r' };
export const HIERRO: Tonos = { luz: 'i', base: 'F', sombra: 'k', linea: 'k', brillo: 'a' };

/** La mano enguantada: larga y fina, sin uñas, sin nudillos, sin contorno. */
export const MANO_NEGRA: TipoMano = {
  piel: GUANTE, ancho: 36, palma: 40, dedo: 1.25, grosor: 0.125, unas: null, nudillos: false, arrugas: false, cicatriz: null,
};
/** La mano de la niña: chica, redonda y clara. */
export const MANO_NINA: TipoMano = {
  piel: { luz: 'w', base: 's', sombra: 'r', linea: 'k' }, ancho: 24, palma: 20, dedo: 0.9, grosor: 0.13,
  unas: null, nudillos: false, arrugas: false, cicatriz: null,
};

/** Mano abierta y relajada sobre una superficie, vista desde arriba. */
export const ABIERTA: PoseMano = {
  dedos: [[-0.16, -0.12, -0.1], [-0.02, 0, 0.02], [0.1, 0.12, 0.14], [0.26, 0.3, 0.34]],
  pulgar: [-0.95, -0.55],
};
