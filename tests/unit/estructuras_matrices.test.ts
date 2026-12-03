// Las matrices de las estructuras (B6) están bien formadas y cada pieza del layout tiene dibujo.
import { describe, expect, it } from 'vitest';
import layout from '../../data/mundo_layout.json';
import { PAL2 } from '../../src/render/paleta';
import { mostrador } from '../../src/render/sprites';
import { MATRICES, sinToldo, tamano } from '../../src/render/estructuras/matrices';

const piezas = layout.structures.piezas as Record<string, { matriz?: string; sprite?: string }>;

describe('matrices de las estructuras', () => {
  it('todas las filas miden lo mismo, usan solo claves de la paleta y no pasan de 48 px', () => {
    for (const [k, rows] of Object.entries(MATRICES)) {
      for (const r of rows) {
        expect(r.length, `${k}: ancho`).toBe(rows[0].length);
        for (const c of r) if (c !== '.') expect(PAL2[c], `${k}: clave ${c}`).toBeDefined();
      }
      const [w, h] = tamano(rows);
      expect(w, k).toBeLessThanOrEqual(48);
      expect(h, k).toBeLessThanOrEqual(48);
    }
  });

  it('cada pieza del layout usa una matriz que existe o un sprite ya hecho', () => {
    for (const [id, p] of Object.entries(piezas)) {
      if (p.matriz) expect(MATRICES[p.matriz], id).toBeDefined();
      else expect(p.sprite, id).toBeTruthy();
    }
  });

  it('ninguna matriz usa el amarillo (y): es solo de Lucía y ella no mandó construir nada', () => {
    for (const [k, rows] of Object.entries(MATRICES)) expect(rows.join(''), `${k} usa y`).not.toContain('y');
  });

  it('el listón de las piezas de empleado es el rojo del toldo (e), no el amarillo', () => {
    const conListon = Object.values(piezas).filter(p => p.matriz && /liston|banderines/.test(p.matriz));
    expect(conListon.length).toBeGreaterThan(0);
    for (const p of conListon) expect(MATRICES[p.matriz!].join('')).toContain('e');
  });

  it('el mostrador sin toldo es el mismo dibujo recortado: pierde exactamente las filas del toldo', () => {
    const m = mostrador();
    const filas = layout.structures.toldo_filas;
    const s = sinToldo(m, filas);
    expect(s.length).toBe(m.length - filas + 1);
    expect(s.slice(1)).toEqual(m.slice(filas));
    expect(s[0]).toMatch(/^[.k]+$/);
    expect(tamano(s)[0]).toBe(tamano(m)[0]);
  });
});
