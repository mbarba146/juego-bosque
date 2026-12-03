// Los límites del jugador del monte salen de una función pura que comparten el paso del monte y el guardado.
import { describe, expect, it } from 'vitest';
import { newState } from '../../../src/game/estado';
import { deserialize, serialize } from '../../../src/game/guardado';
import { limitesJugadorMonte, sincronizarMejoras } from '../../../src/game/osos/limites';
import { crearCtx } from '../../../src/game/osos/campo';
import { bought, data } from '../ayuda';

const TODAS = ['escopeta', 'vida_1', 'vida_2', 'frasco_3', 'frasco_4', 'cuidar_1', 'cuidar_2', 'recarga_1', 'recarga_2'];

describe('limitesJugadorMonte (función pura)', () => {
  it('sin mejoras da la base de combate.json y con todas el máximo', () => {
    const base = limitesJugadorMonte([], data);
    expect([base.shotgun, base.vidaMax, base.frascosMax, base.multDano, base.multRecarga]).toEqual([false, 100, 2, 1, 1]);
    const max = limitesJugadorMonte(TODAS, data);
    expect(max.shotgun).toBe(true);
    expect([max.vidaMax, max.frascosMax]).toEqual([150, 4]);
    expect(max.multDano).toBeCloseTo(1.24, 10);
    expect(max.multRecarga).toBeCloseTo(0.5, 10);
  });
  it('no depende de nada fuera de sus argumentos ni toca el arreglo de compras', () => {
    const compras = ['vida_1', 'frasco_3'];
    const a = limitesJugadorMonte(compras, data);
    expect(limitesJugadorMonte(compras, data)).toEqual(a);
    expect(compras).toEqual(['vida_1', 'frasco_3']);
  });
});

describe('sincronizarMejoras (la diferencia se aplica al comprar)', () => {
  it('al comprar vida y frascos suben el máximo y lo actual en lo mismo, una sola vez', () => {
    const s = newState(data, 3);
    bought(s, ['escopeta']);
    sincronizarMejoras(s, data);
    s.monte.jugador.vida = 40;
    s.monte.jugador.frascos = 1;
    bought(s, ['vida_1', 'frasco_3']);
    for (let i = 0; i < 3; i++) sincronizarMejoras(s, data);
    expect([s.monte.jugador.vidaMax, s.monte.jugador.vida, s.monte.frascosMax, s.monte.jugador.frascos]).toEqual([125, 65, 3, 2]);
  });
  it('no usa estado oculto: dos copias del mismo estado dan lo mismo, con cualquier orden de llamadas', () => {
    const a = newState(data, 3);
    bought(a, TODAS);
    const b = structuredClone(a);
    crearCtx(a, data, 16);
    crearCtx(b, data, 16);
    crearCtx(b, data, 16);
    expect(b.monte).toEqual(a.monte);
    expect([a.monte.jugador.vidaMax, a.monte.frascosMax]).toEqual([150, 4]);
  });
  it('el guardado carga exactamente lo que el paso del monte habría dado', () => {
    const s = newState(data, 3);
    s.cards.found = Array.from({ length: 12 }, (_, i) => i + 1);
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'vendedor', 'lenador', 'cazador', 'cajera', 'carretero', 'hacha_acero', 'camino_z5', ...TODAS]);
    crearCtx(s, data, 16);
    const b = deserialize(serialize(s), data)!;
    expect(b).not.toBeNull();
    expect([b.monte.jugador.vidaMax, b.monte.jugador.vida, b.monte.frascosMax, b.monte.jugador.frascos]).toEqual(
      [s.monte.jugador.vidaMax, s.monte.jugador.vida, s.monte.frascosMax, s.monte.jugador.frascos]);
  });
});
