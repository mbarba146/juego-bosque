import { describe, expect, it } from 'vitest';
import { vidaCritica, vistaARayas } from '../../../src/ui/combate/vista';

describe('vistaARayas', () => {
  it('jefe lleno: 20 rayas, la última tiene toda su opacidad', () => {
    const r = vistaARayas({ rayasJefe: 20, rayasTotal: 20, restoRaya: 1 });
    expect(r).toHaveLength(20);
    expect(r[19]).toEqual({ estado: 'actual', opacidad: 1 });
    expect(r.slice(0, 19).every(x => x.estado === 'llena' && x.opacidad === 1)).toBe(true);
  });
  it('la raya actual se aclara con el daño y el resto queda vacío', () => {
    const r = vistaARayas({ rayasJefe: 5, rayasTotal: 20, restoRaya: 0.5 });
    expect(r[4].estado).toBe('actual');
    expect(r[4].opacidad).toBeCloseTo(0.625);
    expect(r[5].estado).toBe('vacia');
    expect(r.filter(x => x.estado === 'vacia')).toHaveLength(15);
  });
  it('sin rayas todo está vacío y los valores raros se acotan', () => {
    expect(vistaARayas({ rayasJefe: 0, rayasTotal: 20, restoRaya: 0 }).every(x => x.estado === 'vacia')).toBe(true);
    const r = vistaARayas({ rayasJefe: 99, rayasTotal: 20, restoRaya: 7 });
    expect(r).toHaveLength(20);
    expect(r[19].opacidad).toBe(1);
  });
});

describe('vidaCritica', () => {
  it('por debajo del 25 % y vivo', () => {
    expect(vidaCritica(2, 10)).toBe(true);
    expect(vidaCritica(3, 10)).toBe(false);
    expect(vidaCritica(0, 10)).toBe(false);
  });
});
