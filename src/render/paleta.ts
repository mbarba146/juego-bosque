// Paleta de 24 colores de design/arte.md §2 y su variante de bruma (zonas profundas).
// Sin Phaser: la usan el dibujo y los iconos del HUD.

export const PAL: Record<string, string> = {
  k: '#1a1220', p: '#3b2433', c: '#5a3626', m: '#8b5a37', r: '#c4874e', t: '#e8c27a',
  s: '#f0b58e', w: '#fbecc8', d: '#9e2f3b', e: '#d9574a', o: '#f08a3c', y: '#f7c548',
  n: '#1d3330', g: '#2e5541', l: '#55803f', h: '#9fbf52', u: '#7a5b3e', v: '#4a6438',
  i: '#7e7a86', a: '#c9c6cf', f: '#8fa3b0', b: '#2c3a55', z: '#5d5a7e', x: '#fff8ec',
};

/** Cambios de color de la variante de bruma: el entorno se desatura hacia el azul. */
export const BRUMA: Record<string, string> = {
  h: '#7f9a83', l: '#46685a', g: '#2a4448', n: '#172530', v: '#3a4c4a', u: '#5e5560',
  r: '#9c7e6e', m: '#6a5056', t: '#c2b49a', o: '#c98a6a',
};

export const PAL_BRUMA: Record<string, string> = { ...PAL, ...BRUMA };

/** Roble (zona 2): mismo dibujo del árbol con copas más amarillas. */
export const PAL_ROBLE: Record<string, string> = {
  ...PAL, h: '#c9c25a', l: '#8f9b3f', g: '#55703a',
};

/** Hex "#rrggbb" a número 0xrrggbb. */
export function hexNum(hex: string): number {
  return parseInt(hex.slice(1), 16);
}

/** Las 10 claves nuevas de design/arte-v2.md §1.1 y la `N` de la vuelta 3 (35 colores en total). */
export const PAL_NUEVOS: Record<string, string> = {
  j: '#e4e9ee', q: '#aab6c6', A: '#3a68c9', Q: '#7ea4ec', F: '#454a5a',
  C: '#d6c7ab', D: '#9b8b76', G: '#6b6470', M: '#3f7a5c', L: '#a7d0c0',
  // Vuelta 3 (osos-v3 §10.1): nieve teñida al pie de los árboles blancos, donde cae la savia.
  N: '#e7b9b9',
};

/** Paleta completa de la vuelta 2: las 24 de la maqueta más las 10 nuevas. */
export const PAL2: Record<string, string> = { ...PAL, ...PAL_NUEVOS };

/** Sustituciones de las claves del entorno por zona (arte-v2 §1.2). La zona 1 es la paleta base. */
const ZONA_CAMBIOS: Record<number, Record<string, string>> = {
  1: {},
  2: { h: '#b8cf5e', l: '#6a9142', g: '#3a6343', v: '#587340', u: '#8a6a44' },
  3: { h: '#a3b856', l: '#567a3c', v: '#4f5d37', u: '#6e5038' },
  4: { h: '#7fa064', l: '#3f6b4c', g: '#24463f', n: '#14282a', v: '#364f3e', u: '#5f4c44', r: '#b0805a', m: '#7a5238', t: '#d6b98a', o: '#d98a52' },
  // Zona 5 nevada (osos-v3 §10.3): suelo #c9d2da, sombra #aab6c6, piedra #5d6a78 y luz #e4e9ee; los cálidos se quedan para el cuero y la madera.
  5: { h: '#e4e9ee', l: '#aab6c6', g: '#5d6a78', n: '#3b4456', v: '#c9d2da', u: '#aab6c6', r: '#9c7e6e', m: '#6a5056', t: '#c2b49a', o: '#c98a6a' },
  6: { h: '#c9d2da', l: '#8fa3b0', g: '#5d6a78', n: '#3b4456', v: '#e4e9ee', u: '#aab6c6', r: '#a29aa6', m: '#6b6470', c: '#4a4452' },
};

/** Paleta del entorno de cada zona (1 a 6). El protagonista, la carne, las monedas y la interfaz usan siempre PAL2. */
export const PAL_ZONA: Record<number, Record<string, string>> = Object.fromEntries(
  Object.entries(ZONA_CAMBIOS).map(([z, c]) => [Number(z), { ...PAL2, ...c }]),
);
