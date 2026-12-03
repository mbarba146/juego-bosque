import { describe, expect, it } from 'vitest';
import { crearMonte } from '../../../src/game/osos/monte';
import { etiquetaBarra, vistaDeMonte } from '../../../src/ui/monte/vista';
import { data } from '../ayuda';

describe('vistaDeMonte', () => {
  it('arma la misma vista que la arena, sin jefe', () => {
    const m = crearMonte(data);
    const v = vistaDeMonte(m.jugador, data.combate);
    expect(v).toMatchObject({ vida: 100, vidaMax: 100, stamina: 4, staminaMax: 4, cartuchos: 2, cartuchosMax: 2, rayasTotal: 0, fase: '' });
    expect(v.faltaStamina).toEqual({ rodar: 0, disparar: 0 });
  });

  it('con poca stamina falta la fracción del costo de rodar', () => {
    const m = crearMonte(data);
    m.jugador.stamina = 10;
    const v = vistaDeMonte(m.jugador, data.combate);
    expect(v.faltaStamina.rodar).toBeCloseTo((data.combate.jugador.rodada_costo - 10) / data.combate.jugador.rodada_costo, 5);
    expect(v.stamina).toBeCloseTo(0.4, 5);
  });

  it('la etiqueta del lector de pantalla usa los rótulos que le pasan', () => {
    const v = { vida: 80, vidaMax: 100, cartuchos: 1, cartuchosMax: 2, frascos: 3 };
    expect(etiquetaBarra(v, { vida: 'V', cartuchos: 'C', frascos: 'F' })).toBe('V 80/100. C 1/2. F 3');
  });
});
