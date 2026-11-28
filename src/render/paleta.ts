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
