// Escala L (lejos): adaptador de los sprites DEL JUEGO para los paisajes, el montaje del puesto y la pelea
// (encargo V07). Todo sale de `src/render/**`, sin copiar ni editar: aquí solo hay transformaciones puras de esas
// matrices (el hacha al hombro y en el golpe, la escopeta colgada, las tablas de gris y de sombra) y, desde V15 A5,
// las de `lejos_2.ts` para que el elenco L sea el de M: leñador con gorro y barba (y `viejo`: canoso y encorvado),
// Lucía castaña con trenzas, de espaldas con la escopeta al hombro y agachado.
//
//   lejos(l, 'lenador_caminar', x, y, { cuadro: paso(t, 150, 3) });      // (x, y) = los pies
//   lejos(l, 'cliente_0', x, y, { cuadro, gris: true, espejo: true });    // la gente gris de lejos
//   lejos(l, 'venado', x, y, { sombra: true });                           // el venado de sombra
//   lejos(l, 'lenador_espaldas', x, y, { cuadro, viejo: true });          // el viejo de espaldas, escopeta al hombro
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { remapa } from '../nucleo/paleta_cine';
import type { Lienzo } from '../nucleo/tipos';
import { ARTE, MAPA_SOMBRA } from '../../render/arena/matrices_umbral_indice';
import { DISPARO, ESCOPETA_ESPALDA, ESCOPETA_OBJETO, RODADA, VISTAS } from '../../render/arena/matrices_prota';
import { ARBOL_BLANCO } from '../../render/matrices_v3';
import { PAL2 } from '../../render/paleta';
import { allSprites } from '../../render/sprites';
import { agachado, espaldasEscopeta, lenadorL, luciaL, type EdadL } from './lejos_2';

export interface SpriteLejos { f: string[][]; ax: number; ay: number }

const DEFS = new Map(allSprites().map((d) => [d.key, d]));
/** Un sprite del juego por su clave, con el pivote que usa el juego. */
function juego(clave: string): SpriteLejos {
  const d = DEFS.get(clave);
  if (!d) throw new Error(`lejos: el juego no tiene el sprite ${clave}`);
  const w = d.frames[0][0].length, h = d.frames[0].length;
  return { f: d.frames, ax: Math.round(d.origin[0] * w), ay: Math.round(d.origin[1] * h) - 1 };
}
const pose = (...ids: string[]): SpriteLejos => ({ f: ids.map((id) => ARTE[id].filas), ax: ARTE[ids[0]].px, ay: ARTE[ids[0]].py });
const suelta = (f: string[][], ax: number, ay: number): SpriteLejos => ({ f, ax, ay });

/** Gira una matriz un cuarto de vuelta (para colgar la escopeta y tumbar el hacha). */
function gira(m: string[]): string[] {
  const h = m.length, w = m[0].length, out: string[] = [];
  for (let x = 0; x < w; x++) { let fila = ''; for (let y = h - 1; y >= 0; y--) fila += m[y][x]; out.push(fila); }
  return out;
}
/** Pone `b` sobre `a` con su esquina en (dx, dy), en un lienzo con `arriba` filas de más y `ancho` columnas. */
function monta(a: string[], b: string[], dx: number, dy: number, arriba: number, ancho: number): string[] {
  const g = Array.from({ length: arriba + a.length }, () => Array<string>(ancho).fill('.'));
  a.forEach((f, y) => { for (let x = 0; x < f.length; x++) g[y + arriba][x] = f[x]; });
  b.forEach((f, y) => { for (let x = 0; x < f.length; x++) if (f[x] !== '.' && g[y + dy + arriba]) g[y + dy + arriba][dx + x] = f[x]; });
  return g.map((f) => f.join(''));
}
const PROTA = juego('prota'), HACHA = juego('hacha').f[0];
/** Talar (2): el hacha en alto y el hacha tumbada en el golpe. El cuerpo es el del juego; el juego gira el hacha, aquí va ya girada. */
const TALAR: string[][] = [monta(PROTA.f[0], HACHA, 12, -5, 5, 24), monta(PROTA.f[1], gira(HACHA), 14, 7, 5, 24)];
/** El leñador del juego tal cual, antes de ponerle gorro y barba. */
const LENADOR = {
  lenador_caminar: PROTA,                                              // 3: quieto, paso A, paso B
  lenador_talar: suelta(TALAR, PROTA.ax, PROTA.ay + 5),                // 2 (las dos miden lo mismo: 5 filas más arriba)
  lenador_vistas: suelta(VISTAS, 8, 19),                               // 5 vistas del combate: frente, espaldas, perfil, dos pasos de perfil
  lenador_escopeta: suelta(ESCOPETA_ESPALDA, 8, 19),                   // 3: de frente, con la escopeta a la espalda
  lenador_espaldas: suelta(espaldasEscopeta(VISTAS[1], PROTA.f), 8, 19),   // 3: de espaldas andando, con la escopeta al hombro
  lenador_agachado: suelta([agachado(VISTAS[2])], 8, 17),              // 1: agachado de perfil (encender la lumbre)
  lenador_disparo: suelta(DISPARO, 12, 23),                            // 6
  lenador_rodar: suelta(RODADA, 8, 19),                                // 3
} satisfies Record<string, SpriteLejos>;
type NombreLenador = keyof typeof LENADOR;
const edad = (e: EdadL): Record<NombreLenador, SpriteLejos> => Object.fromEntries(
  Object.entries(LENADOR).map(([n, s]) => [n, { ...s, f: s.f.map((m) => lenadorL(m, e)) }]),
) as Record<NombreLenador, SpriteLejos>;
/** Lucía L, castaña y con trenzas (dos de niña; una de muchacha y de mujer). */
const lucia = (clave: string, trenzas: 1 | 2): SpriteLejos => { const s = juego(clave); return { ...s, f: s.f.map((m) => luciaL(m, trenzas)) }; };
/** El leñador viejo de cada pose: canoso (nunca vuelve al castaño) y encorvado. Se pide con `viejo: true`. */
export const VIEJO_L: Readonly<Record<NombreLenador, SpriteLejos>> = edad('viejo');

export const LEJOS = {
  ...edad('joven'),
  clienta_0: lucia('clienta_0', 2), clienta_1: lucia('clienta_1', 1), clienta_2: lucia('clienta_2', 1),   // Lucía: niña, muchacha, mujer
  cliente_0: juego('cliente_0'), cliente_1: juego('cliente_1'), cliente_2: juego('cliente_2'),   // sombrero de ala, pañoleta, muchacho
  negro_f1_idle: pose('f1.idle_a', 'f1.idle_b'), negro_f1_mano_tendida: pose('f1.mano_tendida'),
  negro_f2_idle: pose('f2.idle_a', 'f2.idle_b', 'f2.idle_c'), sombra_cuernos: pose('f2.sombra_cuernos'),
  negro_f3_idle: pose('f3.idle_a', 'f3.idle_b'), negro_f3_hacha_alzada: pose('f3.hacha_alzada'),
  negro_f3_rodada: pose('f3.rodada'), negro_f3_rendido: pose('f3.rendido'),
  venado: juego('venado_z1'), conejo: juego('conejo_z1'), jabali: juego('jabali_z1'), oso: juego('oso_z1'),
  arbol_blanco: suelta(ARBOL_BLANCO, 32, 78),                          // 3 caras: dormida, abierta, torcida
  escopeta: suelta([ESCOPETA_OBJETO], 8, 4),
  escopeta_rama: suelta([gira(ESCOPETA_OBJETO)], 2, 0),                // colgada: (x, y) = la rama
  carne: juego('carne'), carta: juego('carta'),                        // V12e: el trozo de carne y la carta, del juego
} satisfies Record<string, SpriteLejos>;
export type NombreLejos = keyof typeof LEJOS;
export const NOMBRES_LEJOS = Object.keys(LEJOS) as NombreLejos[];

/** Gris por claridad: cada clave pasa a la más parecida de `F` `G` `i` `a` (la gente gris de lejos; sin empleados). */
function tablaGris(): Uint8Array {
  const luz = (hex: string): number => parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.59 + parseInt(hex.slice(5, 7), 16) * 0.11;
  const grises = ['F', 'G', 'i', 'a'], cambios: Record<string, string> = {};
  for (const [clave, hex] of Object.entries(PAL2)) {
    let mejor = 'F';
    for (const g of grises) if (Math.abs(luz(PAL2[g]) - luz(hex)) < Math.abs(luz(PAL2[mejor]) - luz(hex))) mejor = g;
    cambios[clave] = mejor;
  }
  return remapa({ ...cambios, k: 'F', c: 'G', m: 'G', e: 'a', d: 'i' });   // pelo y cinto un tono sobre el contorno; sin rubor
}
export const GRIS_L: Uint8Array = tablaGris();
/** El recoloreo de sombra del juego (`MAPA_SOMBRA`, de la fase 2 del jefe): el venado de sombra. */
export const SOMBRA_L: Uint8Array = remapa(MAPA_SOMBRA);

export interface OpcionesLejos {
  cuadro?: number;
  espejo?: boolean;
  /** En gris (clientes). La clienta de la bufanda NUNCA va en gris. */
  gris?: boolean;
  /** De sombra (venado y animales de la fase 2). */
  sombra?: boolean;
  /** El leñador viejo (canoso y encorvado), en las poses `lenador_*`; en las demás no cambia nada. */
  viejo?: boolean;
  remapa?: Uint8Array;
  emisivo?: boolean;
  disuelve?: number;
}
const SIN: OpcionesLejos = {}, OP: OpcionesPegar = {};

/** Pinta un sprite del juego a escala L: (x, y) = su pivote (los pies). Los cuadros dan la vuelta. */
export function lejos(l: Lienzo, nombre: NombreLejos, x: number, y: number, o: OpcionesLejos = SIN): void {
  const s: SpriteLejos = (o.viejo ? (VIEJO_L as Partial<Record<NombreLejos, SpriteLejos>>)[nombre] : undefined) ?? LEJOS[nombre], n = s.f.length, m = s.f[((Math.floor(o.cuadro ?? 0) % n) + n) % n];
  const esp = o.espejo === true, w = m[0].length;
  OP.espejo = esp; OP.emisivo = o.emisivo; OP.disuelve = o.disuelve;
  OP.remapa = o.remapa ?? (o.gris ? GRIS_L : o.sombra ? SOMBRA_L : undefined);
  pegar(l, m, Math.floor(x) - (esp ? w - 1 - s.ax : s.ax), Math.floor(y) - s.ay, OP);
}
