import { describe, expect, it } from 'vitest';
import { asignarBoton, type Disposicion } from '../../../src/ui/combate/asignar';

const D: Disposicion = {
  xMin: 207, yMin: 537, imanPt: 60,
  botones: [
    { id: 'disparar', cx: 346, cy: 806, r: 42 },
    { id: 'rodar', cx: 276, cy: 744, r: 34 },
    { id: 'frasco', cx: 276, cy: 682, r: 28 },
  ],
};

describe('asignarBoton', () => {
  it('un toque dentro del botón lo elige', () => {
    expect(asignarBoton(346, 806, D)).toBe('disparar');
    expect(asignarBoton(276, 744, D)).toBe('rodar');
  });
  it('a 59 pt del borde entra', () => {
    expect(asignarBoton(346 + 42 + 59, 806, D)).toBe('disparar');
  });
  it('a 61 pt del borde no entra', () => {
    expect(asignarBoton(346 + 42 + 61, 806, D)).toBeNull();
  });
  it('entre dos botones gana el más cercano', () => {
    // dentro del círculo de rodar, a 4 pt del borde del frasco
    expect(asignarBoton(276, 712, D)).toBe('rodar');
    expect(asignarBoton(276, 655, D)).toBe('frasco');
  });
  it('fuera de la zona derecha no asigna nada', () => {
    expect(asignarBoton(200, 806, D)).toBeNull();
    expect(asignarBoton(346, 500, D)).toBeNull();
  });
});
