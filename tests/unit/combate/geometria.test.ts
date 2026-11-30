import { describe, expect, it } from 'vitest';
import {
  distancia, limitarALaArena, normalizar, puntoEnCirculo, puntoEnCono, puntoEnFranja, puntoEnRect,
  rayoContraCirculo, rayoContraRect, rotar, sacarDeCirculo, sacarDeRect,
} from '../../../src/game/combate/geometria';

const O = { x: 0, y: 0 };

describe('geometría del combate', () => {
  it('distancia y normalizar', () => {
    expect(distancia(O, { x: 3, y: 4 })).toBe(5);
    expect(normalizar({ x: 0, y: 10 })).toEqual({ x: 0, y: 1 });
    expect(normalizar(O)).toEqual({ x: 0, y: 0 });
  });

  it('rotar 90° lleva x hacia y', () => {
    const r = rotar({ x: 1, y: 0 }, 90);
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeCloseTo(1);
  });

  it('círculo: el borde cuenta, fuera no', () => {
    expect(puntoEnCirculo(O, 5, { x: 5, y: 0 })).toBe(true);
    expect(puntoEnCirculo(O, 5, { x: 5.01, y: 0 })).toBe(false);
  });

  it('cono de 180°: la mitad delantera entra, incluido el borde lateral; la trasera no', () => {
    const dir = { x: 1, y: 0 };
    expect(puntoEnCono(O, dir, 10, 180, { x: 5, y: 0 })).toBe(true);
    expect(puntoEnCono(O, dir, 10, 180, { x: 0, y: 5 })).toBe(true);
    expect(puntoEnCono(O, dir, 10, 180, { x: 0, y: -5 })).toBe(true);
    expect(puntoEnCono(O, dir, 10, 180, { x: -1, y: 0 })).toBe(false);
    expect(puntoEnCono(O, dir, 10, 180, { x: 11, y: 0 })).toBe(false);
  });

  it('cono estrecho: respeta el ángulo', () => {
    const dir = { x: 1, y: 0 };
    expect(puntoEnCono(O, dir, 10, 24, { x: 5, y: 1 })).toBe(true);
    expect(puntoEnCono(O, dir, 10, 24, { x: 5, y: 2 })).toBe(false);
  });

  it('franja inclinada', () => {
    const a = O;
    const b = { x: 10, y: 10 };
    expect(puntoEnFranja(a, b, 4, { x: 5, y: 5 })).toBe(true);
    expect(puntoEnFranja(a, b, 4, { x: 5, y: 5 + 2 * Math.SQRT2 })).toBe(true); // justo en el borde
    expect(puntoEnFranja(a, b, 4, { x: 5, y: 9 })).toBe(false);
    expect(puntoEnFranja(a, b, 4, { x: -3, y: -3 })).toBe(false);
    expect(puntoEnFranja(a, b, 4, { x: 13, y: 13 })).toBe(false);
  });

  it('rectángulo', () => {
    expect(puntoEnRect({ x: 10, y: 10 }, 4, 2, { x: 12, y: 11 })).toBe(true);
    expect(puntoEnRect({ x: 10, y: 10 }, 4, 2, { x: 12.1, y: 10 })).toBe(false);
  });

  it('rayo contra círculo: impacto, roce, fallo y espalda', () => {
    expect(rayoContraCirculo(O, { x: 1, y: 0 }, { x: 10, y: 0 }, 2)).toBeCloseTo(8);
    expect(rayoContraCirculo(O, { x: 1, y: 0 }, { x: 10, y: 2 }, 2)).toBeCloseTo(10); // roza
    expect(rayoContraCirculo(O, { x: 1, y: 0 }, { x: 10, y: 2.1 }, 2)).toBeNull();
    expect(rayoContraCirculo(O, { x: -1, y: 0 }, { x: 10, y: 0 }, 2)).toBeNull();
    expect(rayoContraCirculo({ x: 10, y: 0 }, { x: 1, y: 0 }, { x: 10, y: 0 }, 2)).toBe(0);
  });

  it('rayo contra rectángulo: impacto, roce y fallo', () => {
    const c = { x: 10, y: 0 };
    expect(rayoContraRect(O, { x: 1, y: 0 }, c, 4, 4)).toBeCloseTo(8);
    expect(rayoContraRect({ x: 0, y: 2 }, { x: 1, y: 0 }, c, 4, 4)).toBeCloseTo(8); // roza el borde
    expect(rayoContraRect({ x: 0, y: 2.1 }, { x: 1, y: 0 }, c, 4, 4)).toBeNull();
    expect(rayoContraRect(O, { x: -1, y: 0 }, c, 4, 4)).toBeNull();
    expect(rayoContraRect(O, { x: 1, y: 1 }, c, 4, 4)).toBeNull();
    expect(rayoContraRect(O, normalizar({ x: 10, y: 1 }), c, 4, 4)).toBeCloseTo(Math.hypot(8, 0.8));
  });

  it('sacarDeCirculo empuja al borde y no toca lo que ya está fuera', () => {
    expect(sacarDeCirculo({ x: 1, y: 0 }, O, 5)).toEqual({ x: 5, y: 0 });
    expect(sacarDeCirculo({ x: 9, y: 0 }, O, 5)).toEqual({ x: 9, y: 0 });
    expect(sacarDeCirculo(O, O, 5)).toEqual({ x: 0, y: 5 });
    expect(sacarDeCirculo({ x: 1, y: 0 }, O, 5, 2)).toEqual({ x: 7, y: 0 });
  });

  it('sacarDeRect sale por el lado más cercano', () => {
    expect(sacarDeRect({ x: 9, y: 0 }, O, 20, 10)).toEqual({ x: 10, y: 0 });
    expect(sacarDeRect({ x: 0, y: 4 }, O, 20, 10)).toEqual({ x: 0, y: 5 });
    expect(sacarDeRect({ x: 0, y: -4 }, O, 20, 10, 2)).toEqual({ x: 0, y: -7 });
    expect(sacarDeRect({ x: 30, y: 0 }, O, 20, 10)).toEqual({ x: 30, y: 0 });
  });

  it('limitarALaArena recorta al radio', () => {
    expect(limitarALaArena({ x: 3, y: 4 }, 10)).toEqual({ x: 3, y: 4 });
    const p = limitarALaArena({ x: 30, y: 40 }, 10);
    expect(p.x).toBeCloseTo(6);
    expect(p.y).toBeCloseTo(8);
  });
});
