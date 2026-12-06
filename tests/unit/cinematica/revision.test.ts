// Piezas puras del HTML de revisión (encargo V03b): el reloj del panel, los instantes de una hoja de
// contacto y el registro de fichas. Lo que toca el DOM se comprueba en Chrome (docs/informes-v4/V03b.md).
import { describe, expect, it } from 'vitest';
import { crearLienzo } from '../../../src/cinematica/nucleo/bufer';
import { TIEMPOS, tiempoDe } from '../../../src/cinematica/planos/tiempos';
import { reloj } from '../../../src/cinematica/revision/controles';
import { fichaDe, nombresDeFichas } from '../../../src/cinematica/revision/fichas';
import { instantesDeHoja } from '../../../src/cinematica/revision/hoja';
import { inicioDe, planoEn } from '../../../src/cinematica/tiempo/linea_tiempo';

describe('reloj del panel', () => {
  it('escribe minutos, segundos con dos cifras y décimas', () => {
    expect(reloj(0)).toBe('0:00.0');
    expect(reloj(93_400)).toBe('1:33.4');
    expect(reloj(277_000)).toBe('4:37.0');
  });
  it('no redondea hacia arriba ni baja de cero', () => {
    expect(reloj(59_999)).toBe('0:59.9');
    expect(reloj(-5)).toBe('0:00.0');
  });
});

describe('instantes de una hoja de contacto', () => {
  it('van del primer ms al último del plano, en orden y sin salirse de él', () => {
    for (const t of TIEMPOS.filter(x => x.ms > 0)) {
      const ts = instantesDeHoja(t.id, 6), ini = inicioDe(t.id);
      expect(ts).toHaveLength(6);
      expect(ts[0]).toBe(ini);
      expect(ts[5]).toBe(ini + t.ms - 1);
      for (let i = 1; i < ts.length; i++) expect(ts[i]).toBeGreaterThan(ts[i - 1]);
      for (const ms of ts) expect(planoEn(ms).plano.id).toBe(t.id);   // nunca enseña el plano siguiente
    }
  });
  it('con un solo cuadro enseña la mitad del plano', () => {
    expect(instantesDeHoja('P3.8', 1)).toEqual([inicioDe('P3.8') + tiempoDe('P3.8').ms / 2]);
  });
  it('un id que no existe lanza', () => {
    expect(() => instantesDeHoja('P9.9', 6)).toThrow(/P9\.9/);
  });
});

describe('registro de fichas', () => {
  it('cada nombre es grupo.nombre, no se repite y se puede dibujar', () => {
    const nombres = nombresDeFichas(), l = crearLienzo();
    expect(nombres.length).toBeGreaterThan(20);
    expect(new Set(nombres).size).toBe(nombres.length);
    for (const n of nombres) {
      expect(n).toMatch(/^[a-z]+\.\w+$/);
      expect(() => fichaDe(n)(l, 0)).not.toThrow();
    }
  });
  it('una ficha que no existe lanza y dice cuáles hay', () => {
    expect(() => fichaDe('lenador.no_existe')).toThrow(/lenador\.caminar/);
    expect(() => fichaDe('sin_punto')).toThrow(/No hay una ficha/);
  });
});
