// resumenCarga y piezas apiladas (plan-v3 §1c, criterio 5).
import { describe, expect, it } from 'vitest';
import { piezasApiladas, resumenCarga } from '../../src/game/acopio';

describe('resumenCarga', () => {
  it('con el aviso de lleno (max 2) nunca hay más de 2 elementos, para que "lleno" sea el tercero', () => {
    for (const items of [['a', 'b', 'c'], ['a', 'a', 'b', 'c', 'd'], ['a']]) {
      const r = resumenCarga(items, 2);
      expect(r.fichas.length + (r.mas > 0 ? 1 : 0)).toBeLessThanOrEqual(2);
    }
  });

  it('vacío: sin fichas', () => {
    expect(resumenCarga([], 3)).toEqual({ fichas: [], mas: 0 });
  });

  it('ordena de más a menos piezas', () => {
    const r = resumenCarga(['a', 'b', 'b', 'c', 'c', 'c'], 3);
    expect(r.fichas).toEqual([{ item: 'c', n: 3 }, { item: 'b', n: 2 }, { item: 'a', n: 1 }]);
    expect(r.mas).toBe(0);
  });

  it('el empate es estable: manda quien apareció primero', () => {
    const r = resumenCarga(['x', 'y', 'z', 'y', 'x', 'z'], 3);
    expect(r.fichas.map(f => f.item)).toEqual(['x', 'y', 'z']);
    expect(resumenCarga(['z', 'x', 'y'], 3).fichas.map(f => f.item)).toEqual(['z', 'x', 'y']);
  });

  it('con más tipos que sitios, el último sitio es "+N" con las piezas que no caben', () => {
    const r = resumenCarga(['a', 'a', 'a', 'b', 'b', 'c', 'd'], 3);
    expect(r.fichas).toEqual([{ item: 'a', n: 3 }, { item: 'b', n: 2 }]);
    expect(r.mas).toBe(2);
  });

  it('en la carreta (máximo 2) con tres tipos', () => {
    const r = resumenCarga(['a', 'a', 'b', 'c'], 2);
    expect(r.fichas).toEqual([{ item: 'a', n: 2 }]);
    expect(r.mas).toBe(2);
  });

  it('si los tipos caben justo no hay "+N"', () => {
    expect(resumenCarga(['a', 'b', 'c'], 3).mas).toBe(0);
  });
});

describe('piezasApiladas', () => {
  it('vacía 0; 1–6, 2; 7–13, 3; 14–20, 4', () => {
    expect([0, 1, 6, 7, 13, 14, 20].map(piezasApiladas)).toEqual([0, 2, 2, 3, 3, 4, 4]);
  });
});
