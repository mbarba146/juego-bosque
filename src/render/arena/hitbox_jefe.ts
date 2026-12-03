// Hitbox y sombra del jefe en el dibujo. Sin Phaser: se prueba en Vitest.
// El radio de cada fase vive en data/combate.json (`jefe.fases[].hitbox_radio_px`); aquí se repite para dibujar y una
// prueba (sprites_arena.test.ts) comprueba que coincida. El centro (cx, cy) es relativo a los pies de la pose: la
// posición lógica del jefe está en sus pies (como en el HTML de revisión, parado sobre la mancha), así que es (0, 0).

export interface HitboxJefe { radio: number; cx: number; cy: number }
export const HITBOX_JEFE: Record<1 | 2 | 3, HitboxJefe> = {
  1: { radio: 12, cx: 0, cy: -14 },
  2: { radio: 14, cx: 0, cy: -16 },
  3: { radio: 7, cx: 0, cy: -9 },
};

/** Sombra bajo los pies, en px (ancho x alto): elipse `p` en F1 (14 x 4) y F3 (12 x 3). En F2 es `sombra_cuernos`. */
export const SOMBRA_JEFE: Record<1 | 3, { w: number; h: number }> = { 1: { w: 14, h: 4 }, 3: { w: 12, h: 3 } };
