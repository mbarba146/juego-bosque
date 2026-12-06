// Encuadre cerrado y cuadro partido (V15 lote 01, fila R1) y viñeta ovalada (R13).
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar, rect } from '../../../src/cinematica/nucleo/bufer';
import { emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import { acercar, acercarA, partir } from '../../../src/cinematica/nucleo/zoom';
import { vinetaRecuerdo } from '../../../src/cinematica/tiempo/transiciones';

const en = (l: Lienzo, x: number, y: number): number => l.pix[y * ANCHO + x];
const cuenta = (l: Lienzo, v: number): number => l.pix.reduce((n, p) => n + (p === v ? 1 : 0), 0);

describe('acercar', () => {
  it('un píxel en (cx, cy) acaba en un bloque de 2 × 2 en el centro, con su luz y su bit emisivo', () => {
    const l = crearLienzo();
    limpiar(l, 'b', 1);
    l.pix[300 * ANCHO + 60] = emi('y'); l.luz[300 * ANCHO + 60] = 3;
    acercar(l, 60, 300);
    const bloque = [[103, 224], [104, 224], [103, 225], [104, 225]];
    for (const [x, y] of bloque) expect([en(l, x, y), l.luz[y * ANCHO + x]], `${x},${y}`).toEqual([emi('y'), 3]);
    expect(cuenta(l, emi('y'))).toBe(4);
    for (const [x, y] of [[102, 224], [105, 225], [103, 223], [104, 226]]) expect([en(l, x, y), l.luz[y * ANCHO + x]]).toEqual([idx('b'), 1]);
  });

  it('todo mide el doble y conserva las distancias al punto: un rectángulo de 10 × 6 pasa a 20 × 12', () => {
    const l = crearLienzo();
    limpiar(l, 'k', 4);
    rect(l, 70, 290, 10, 6, 'e'); // su esquina queda a (+10, −10) del punto
    acercar(l, 60, 300);
    expect(cuenta(l, idx('e'))).toBe(20 * 12);
    expect([en(l, 123, 204), en(l, 122, 204), en(l, 123, 203), en(l, 142, 215), en(l, 143, 215), en(l, 142, 216)])
      .toEqual([idx('e'), idx('k'), idx('k'), idx('e'), idx('k'), idx('k')]);
  });

  it('acercarA deja el punto donde se le pide; fuera del lienzo repite el borde y no lanza', () => {
    const l = crearLienzo();
    limpiar(l, 'b', 2);
    l.pix[0] = idx('w');
    acercarA(l, 0, 0, 50, 336);
    expect([en(l, 50, 336), en(l, 51, 337), en(l, 52, 336), en(l, 50, 338)]).toEqual([idx('w'), idx('w'), idx('b'), idx('b')]);
    expect(cuenta(l, idx('w'))).toBe(52 * 338); // la esquina se estira hasta el borde: x 0..51, y 0..337
    for (const [x, y] of [[-900, -900], [900, 900], [103.4, 223.6]]) expect(() => acercar(l, x, y)).not.toThrow();
  });

  it('es pura (mismo lienzo → mismo resultado) y cuesta menos de 1 ms', () => {
    const a = crearLienzo(), b = crearLienzo();
    for (let i = 0; i < a.pix.length; i++) { a.pix[i] = b.pix[i] = (i * 7) % 36; a.luz[i] = b.luz[i] = i % 5; }
    acercar(a, 80, 310); acercar(b, 0, 0); b.pix.set(a.pix); b.luz.set(a.luz); // el búfer del módulo no guarda nada
    const c = crearLienzo();
    for (let i = 0; i < c.pix.length; i++) { c.pix[i] = (i * 7) % 36; c.luz[i] = i % 5; }
    acercar(c, 80, 310);
    expect(Buffer.compare(Buffer.from(c.pix), Buffer.from(a.pix))).toBe(0);
    expect(Buffer.compare(Buffer.from(c.luz), Buffer.from(a.luz))).toBe(0);
    for (let i = 0; i < 30; i++) acercar(c, 80, 310);
    let mejor = Infinity;
    for (let tanda = 0; tanda < 10; tanda++) {
      const t0 = performance.now();
      for (let i = 0; i < 30; i++) acercar(c, 60 + i, 300);
      mejor = Math.min(mejor, (performance.now() - t0) / 30);
    }
    console.log(`[presupuesto] acercar: ${mejor.toFixed(3)} ms en la mejor tanda de 30`);
    expect(mejor).toBeLessThan(1);
  });
});

describe('partir', () => {
  it('arriba queda el lienzo, abajo el otro, y entre los dos una raya k emisiva de 2 px', () => {
    const l = crearLienzo(), o = crearLienzo();
    limpiar(l, 'e', 4); limpiar(o, 'b', 1);
    partir(l, o, 224);
    expect(cuenta(l, idx('e'))).toBe(224 * ANCHO);
    expect(cuenta(l, idx('k') | EMISIVO)).toBe(2 * ANCHO);
    expect(cuenta(l, idx('b'))).toBe((ALTO - 226) * ANCHO);
    expect([en(l, 0, 223), en(l, 0, 224), en(l, 206, 225), en(l, 0, 226)]).toEqual([idx('e'), emi('k'), emi('k'), idx('b')]);
    expect([l.luz[223 * ANCHO], l.luz[226 * ANCHO]]).toEqual([4, 1]);
    expect(() => { partir(l, o, -5); partir(l, o, 9999); }).not.toThrow();
  });
});

describe('viñeta ovalada', () => {
  const pintar = (ry?: number): Lienzo => {
    const l = crearLienzo();
    limpiar(l, 'e', 4);
    vinetaRecuerdo(l, 103, 224, 100, 24, ry);
    return l;
  };
  it('sin ry es el círculo de siempre', () => {
    const a = pintar(), b = pintar(100);
    expect(Buffer.compare(Buffer.from(a.pix), Buffer.from(b.pix))).toBe(0);
    expect(en(a, 103, 224 + 110)).toBe(emi('k'));
  });
  it('con ry 140: se ve hasta 140 px arriba y abajo del centro, 100 a los lados, y la luz cae hacia el borde', () => {
    const l = pintar(140);
    expect([en(l, 103, 224), l.luz[224 * ANCHO + 103]]).toEqual([idx('e'), 4]);
    expect([en(l, 103, 224 - 136), en(l, 103, 224 + 136), en(l, 103 - 97, 224), en(l, 103 + 97, 224)]).toEqual(Array(4).fill(idx('e')));
    expect([en(l, 103, 224 - 146), en(l, 103, 224 + 146), en(l, 30, 110), en(l, 176, 338)]).toEqual(Array(4).fill(emi('k')));
    expect(l.luz[(224 + 100) * ANCHO + 103]).toBe(4);          // lo que el círculo ya oscurecía, el óvalo lo deja ver
    expect(l.luz[(224 + 132) * ANCHO + 103]).toBeLessThan(3);
    expect(l.luz[224 * ANCHO + 103 + 94]).toBeLessThan(3);
    const visibles = l.pix.length - cuenta(l, emi('k'));
    expect(visibles / (Math.PI * 100 * 140)).toBeGreaterThan(0.97);
    expect(visibles / (Math.PI * 100 * 140)).toBeLessThan(1.06);
  });
});
