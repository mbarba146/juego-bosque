// Arte: las matrices de sprites están bien formadas (src/render/sprites.ts, design/arte.md §3).
import { describe, expect, it } from 'vitest';
import { PAL_ARENA } from '../../src/render/arena/paleta_arena';
import { PAL, PAL_BRUMA } from '../../src/render/paleta';
import { allSprites } from '../../src/render/sprites';

describe('sprites', () => {
  const sprites = allSprites();

  it('todas las filas de un frame miden lo mismo', () => {
    for (const s of sprites) {
      for (const [i, f] of s.frames.entries()) {
        const w = f[0].length;
        expect(f.every(r => r.length === w), `${s.key} frame ${i}`).toBe(true);
      }
    }
  });

  it('todos los frames de un sprite miden lo mismo', () => {
    for (const s of sprites) {
      const w = s.frames[0][0].length, h = s.frames[0].length;
      expect(s.frames.every(f => f.length === h && f[0].length === w), s.key).toBe(true);
    }
  });

  it('cada carácter existe en la paleta del sprite', () => {
    for (const s of sprites) {
      for (const f of s.frames) for (const r of f) for (const ch of r) {
        expect(ch === '.' || ch in s.pal, `${s.key}: '${ch}'`).toBe(true);
      }
    }
  });

  it('las claves de textura no se repiten', () => {
    const keys = sprites.map(s => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('la paleta tiene 24 colores y la bruma no agrega claves nuevas', () => {
    expect(Object.keys(PAL).length).toBe(24);
    expect(Object.keys(PAL_BRUMA).sort()).toEqual(Object.keys(PAL).sort());
  });

  it('el árbol mide 32×48 y el protagonista 16×20 como pide el arte', () => {
    const tree = sprites.find(s => s.key === 'arbol_pino_z1')!;
    const prota = sprites.find(s => s.key === 'prota')!;
    expect([tree.frames[0][0].length, tree.frames[0].length]).toEqual([32, 48]);
    expect([prota.frames[0][0].length, prota.frames[0].length]).toEqual([16, 20]);
  });

  it('toda clave que está en la paleta del mundo y en la de la arena tiene el mismo color', () => {
    const comunes = Object.keys(PAL).filter(k => k in PAL_ARENA);
    expect(comunes.length).toBeGreaterThan(0);
    for (const k of comunes) expect(PAL_ARENA[k].toLowerCase(), `clave ${k}`).toBe(PAL[k].toLowerCase());
  });
});
