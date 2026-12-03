// La hitbox del jefe cae dentro del cuerpo dibujado: lo que se ve tocar debe pegar.
import { describe, expect, it } from 'vitest';
import { HITBOX_JEFE } from '../../../src/render/arena/hitbox_jefe';
import { ARTE } from '../../../src/render/arena/matrices_umbral_indice';

const IDLE = { 1: 'f1.idle_a', 2: 'f2.idle_a', 3: 'f3.idle_a' } as const;

describe('HITBOX_JEFE: el círculo cae dentro del dibujo', () => {
  for (const fase of [1, 2, 3] as const) {
    it(`F${fase}: el círculo, con el centro cy píxeles sobre los pies, queda entero en filas opacas del idle`, () => {
      const p = ARTE[IDLE[fase]], h = HITBOX_JEFE[fase];
      const opaca = (fila: number) => fila >= 0 && fila < p.filas.length && /[^.]/.test(p.filas[fila]);
      const centro = p.py + h.cy; // fila del centro (los pies están en la fila py)
      for (let f = Math.floor(centro - h.radio); f <= Math.ceil(centro + h.radio - 1); f++) {
        expect(opaca(f), `fila ${f} (pies en ${p.py}, centro en ${centro})`).toBe(true);
      }
    });
  }
  it('el centro queda por encima de los pies (el dibujo baja, la posición lógica no cambia)', () => {
    for (const fase of [1, 2, 3] as const) expect(HITBOX_JEFE[fase].cy).toBeLessThan(0);
  });
});
