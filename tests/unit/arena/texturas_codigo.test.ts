// Rejillas por código: tamaño pedido, el llenado cambia el dibujo y el contorno es `d`.
import { describe, expect, it } from 'vitest';
import {
  ALFAS_NIEBLA, anilloNiebla, avisoRayado, copo, trazoPerdigon, zonaCobija, type FormaAviso,
} from '../../../src/render/arena/texturas_codigo';

const formas: FormaAviso[] = ['circulo', 'semicirculo', 'cono', 'franja'];
const cuenta = (filas: string[], ch: string) => filas.join('').split(ch).length - 1;

describe('avisoRayado', () => {
  it('mide lo pedido para cada forma', () => {
    for (const f of formas) {
      const g = avisoRayado(f, 64, 40, 0.5);
      expect(g.length, f).toBe(40);
      expect(g.every(r => r.length === 64), f).toBe(true);
    }
  });

  it('llenado 0 y llenado 1 difieren: sin alcanzar todo es `q`, en el golpe todo es `e`', () => {
    for (const f of formas) {
      const v = avisoRayado(f, 64, 40, 0), l = avisoRayado(f, 64, 40, 1);
      expect(v, f).not.toEqual(l);
      expect(cuenta(v, 'o') + cuenta(v, 'e'), f).toBe(0);
      expect(cuenta(l, 'q') + cuenta(l, 'o'), f).toBe(0);
      expect(cuenta(l, 'e'), f).toBeGreaterThan(0);
    }
  });

  it('el llenado crece sin bajar y el contorno es `d`, nunca `x`', () => {
    for (const f of formas) {
      let antes = -1;
      for (const n of [0, 0.3, 0.7, 1]) {
        const g = avisoRayado(f, 64, 40, n);
        const alc = cuenta(g, 'o') + cuenta(g, 'e');
        expect(alc, `${f} ${n}`).toBeGreaterThanOrEqual(antes);
        antes = alc;
        expect(cuenta(g, 'x')).toBe(0);
        expect(cuenta(g, 'd')).toBeGreaterThan(0);
      }
    }
  });

  it('avanza en escalones: dos llenados dentro del mismo escalón de 4 px dan lo mismo', () => {
    expect(avisoRayado('circulo', 64, 40, 0.31)).toEqual(avisoRayado('circulo', 64, 40, 0.34));
  });

  it('el contorno de 2 px es más grueso que el de 1 px', () => {
    const dos = cuenta(avisoRayado('circulo', 64, 40, 0, 's', 2), 'd');
    const uno = cuenta(avisoRayado('circulo', 64, 40, 0, 's', 1), 'd');
    expect(dos).toBeGreaterThan(uno);
  });

  it('el semicírculo cambia de lado según la dirección', () => {
    expect(avisoRayado('semicirculo', 64, 40, 0, 'n')).not.toEqual(avisoRayado('semicirculo', 64, 40, 0, 's'));
  });
});

describe('zonaCobija, anillo, perdigón y copo', () => {
  it('la cobija mide 48×30 y los dos frames de respiración difieren', () => {
    const a = zonaCobija(0), b = zonaCobija(1);
    expect([a[0].length, a.length]).toEqual([48, 30]);
    expect(a).not.toEqual(b);
    expect(cuenta(a, 'l')).toBeGreaterThan(0);
    expect(cuenta(a, 't')).toBeGreaterThan(0);
  });

  it('el anillo de niebla tiene 4 escalones y nada dentro del claro', () => {
    const g = anilloNiebla(120, 16);
    expect(g.length).toBe(272);
    expect(g.every(r => r.length === 272)).toBe(true);
    expect(ALFAS_NIEBLA.length).toBe(4);
    for (const c of ['1', '2', '3', '4']) expect(cuenta(g, c), c).toBeGreaterThan(0);
    expect(g[136][136]).toBe('.');
    expect(cuenta(g, '0') + cuenta(g, '5')).toBe(0);
  });

  it('el trazo de perdigón es una línea sin huecos y el frame 1 pinta un píxel sí y otro no', () => {
    const t0 = trazoPerdigon(0, 0, 10, 4, 0), t1 = trazoPerdigon(0, 0, 10, 4, 1);
    expect(t0.filas.length).toBe(5);
    expect(t0.filas[0].length).toBe(11);
    expect(cuenta(t0.filas, 'x')).toBe(11);
    expect(cuenta(t1.filas, 't')).toBe(6);
    expect(t0.filas[0][0]).toBe('x');
    expect(t0.filas[4][10]).toBe('x');
  });

  it('el trazo hacia la izquierda y arriba da la esquina correcta', () => {
    const t = trazoPerdigon(10, 8, 4, 2, 0);
    expect([t.x, t.y]).toEqual([4, 2]);
    expect(t.filas[6][6]).toBe('x');
  });

  it('el copo mide 3×3', () => {
    const c = copo();
    expect([c.length, c[0].length]).toEqual([3, 3]);
  });
});
