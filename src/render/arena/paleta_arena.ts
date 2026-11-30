// Paleta de la arena y variantes por zona (arte-v2 §1.1 y §1.2). Sin Phaser.
import { PAL } from '../paleta';

/** Las 24 claves de siempre más las 10 nuevas de arte-v2 §1.1 (34 en total). */
export const PAL_ARENA: Record<string, string> = {
  ...PAL,
  j: '#e4e9ee', // nieve
  q: '#aab6c6', // nieve en sombra
  A: '#3a68c9', // azul puerta (solo la puerta del pecho del jefe y la de la cabaña)
  Q: '#7ea4ec', // luz de puerta
  F: '#454a5a', // fierro pavonado (la escopeta)
  C: '#d6c7ab', // corteza clara
  D: '#9b8b76', // corteza clara en sombra
  G: '#6b6470', // rama gris
  M: '#3f7a5c', // musgo viejo
  L: '#a7d0c0', // liquen
};

/** Claves del entorno que cambian por zona; el resto (protagonista, carne, monedas, UI) no se toca nunca. */
export const CLAVES_ENTORNO = ['h', 'l', 'g', 'n', 'v', 'u', 'r', 'm', 't', 'o', 'c'] as const;

export type ZonaId = 1 | 2 | 3 | 4 | 5 | 6;

/** Sustituciones por zona (tabla de arte-v2 §1.2). Z1 es la base. */
export const CAMBIOS_ZONA: Record<ZonaId, Record<string, string>> = {
  1: {},
  2: { h: '#b8cf5e', l: '#6a9142', g: '#3a6343', v: '#587340', u: '#8a6a44' },
  3: { h: '#a3b856', l: '#567a3c', v: '#4f5d37', u: '#6e5038' },
  4: {
    h: '#7fa064', l: '#3f6b4c', g: '#24463f', n: '#14282a', v: '#364f3e', u: '#5f4c44',
    r: '#b0805a', m: '#7a5238', t: '#d6b98a', o: '#d98a52',
  },
  5: {
    h: '#7f9a83', l: '#46685a', g: '#2a4448', n: '#172530', v: '#2f4044', u: '#4e4a58',
    r: '#9c7e6e', m: '#6a5056', t: '#c2b49a', o: '#c98a6a',
  },
  6: {
    h: '#c9d2da', l: '#8fa3b0', g: '#5d6a78', n: '#3b4456', v: '#e4e9ee', u: '#aab6c6',
    r: '#a29aa6', m: '#6b6470', c: '#4a4452',
  },
};

/** Paleta completa de una zona: PAL_ARENA con las sustituciones del entorno. */
export function palZona(z: ZonaId): Record<string, string> {
  return { ...PAL_ARENA, ...CAMBIOS_ZONA[z] };
}

export const PAL_Z6: Record<string, string> = palZona(6);

/** Sustitución de los animales de nieve (arte-v2 §2.4): el contorno lavanda `z` los separa del suelo. */
export const MAPA_NIEVE: Record<string, string> = {
  c: 'q', m: 'j', r: 'x', t: 'x', p: 'q', s: 'j', e: 'j', d: 'q', w: 'x', u: 'q', k: 'z',
};
