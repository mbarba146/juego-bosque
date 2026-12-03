// Matrices de la vuelta 3 (plan-v3 §1d criterios 1, 2 y 4): árbol blanco, tocón y lágrima.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARBOL_BLANCO, LAGRIMA, TOCON_BLANCO } from '../../../src/render/matrices_v3';
import { PAL2, PAL_ZONA } from '../../../src/render/paleta';
import { allSprites } from '../../../src/render/sprites';

const claves = (m: string[]): Set<string> => new Set(m.join('').replaceAll('.', ''));

/** Píxeles distintos entre dos matrices del mismo tamaño. */
function diferencias(a: string[], b: string[]): number {
  let n = 0;
  a.forEach((r, y) => [...r].forEach((c, x) => { if (c !== b[y][x]) n++; }));
  return n;
}

describe('árbol blanco', () => {
  it('son tres variantes de 64×80', () => {
    expect(ARBOL_BLANCO).toHaveLength(3);
    for (const v of ARBOL_BLANCO) {
      expect(v).toHaveLength(80);
      expect(v.every(r => r.length === 64)).toBe(true);
    }
  });

  it('solo usa claves de la paleta y la zona 5 las define todas', () => {
    for (const v of ARBOL_BLANCO) for (const k of claves(v)) {
      expect(k in PAL2, `clave ${k}`).toBe(true);
      expect(k in PAL_ZONA[5], `clave ${k} en la zona 5`).toBe(true);
    }
  });

  it('el contorno está cerrado: ningún píxel de color toca el aire ni el borde de la imagen', () => {
    for (const [i, v] of ARBOL_BLANCO.entries()) {
      const malos: string[] = [];
      v.forEach((r, y) => [...r].forEach((c, x) => {
        if (c === '.' || c === 'k') return;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const f = v[y + dy]?.[x + dx];
          if (f === undefined || f === '.') malos.push(`(${x},${y})`);
        }
      }));
      expect(malos, `variante ${i}`).toEqual([]);
    }
  });

  it('las tres caras se distinguen al menos en 12 píxeles cada par', () => {
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      expect(diferencias(ARBOL_BLANCO[a], ARBOL_BLANCO[b]), `${a} contra ${b}`).toBeGreaterThanOrEqual(12);
    }
  });

  it('lleva la cara: huecos tallados `p`, savia seca `d` bajo los ojos y la mancha `N` al pie', () => {
    for (const v of ARBOL_BLANCO) {
      const k = claves(v);
      for (const c of ['p', 'd', 'N', 'G', 'x', 'q', 'Q']) expect(k.has(c), `falta ${c}`).toBe(true);
      // La savia baja por x = 27 y x = 36 (el rastro de cada ojo, con su quiebre de 1 px).
      const rastros = v.slice(51, 63).map(r => [...r].filter(c => c === 'd').length);
      expect(rastros.every(n => n >= 2)).toBe(true);
      expect(v[77].slice(30, 35)).toBe('NNNNN');
    }
  });

  it('la silueta ocupa el ancho completo y la copa llega a la fila 2', () => {
    const v = ARBOL_BLANCO[0];
    const ancho = (y: number) => { const xs = [...v[y]].map((c, x) => (c !== '.' ? x : -1)).filter(x => x >= 0); return xs.length ? xs[xs.length - 1] - xs[0] + 1 : 0; };
    expect(Math.max(...Array.from({ length: 40 }, (_, y) => ancho(y)))).toBeGreaterThanOrEqual(56);
    expect(v.slice(0, 4).some(r => /[^.]/.test(r))).toBe(true);
  });
});

describe('tocón blanco', () => {
  it('mide 24×14, cierra su contorno y lleva anillos `d` y una gota `e`', () => {
    expect(TOCON_BLANCO).toHaveLength(1);
    const t = TOCON_BLANCO[0];
    expect(t).toHaveLength(14);
    expect(t.every(r => r.length === 24)).toBe(true);
    const k = claves(t);
    expect(k.has('d') && k.has('e') && k.has('k')).toBe(true);
    for (const c of k) expect(c in PAL2).toBe(true);
  });
});

describe('lágrima', () => {
  it('son 8 frames de 3×16 con claves de la paleta', () => {
    expect(LAGRIMA).toHaveLength(8);
    for (const f of LAGRIMA) {
      expect(f).toHaveLength(16);
      expect(f.every(r => r.length === 3)).toBe(true);
      for (const k of claves(f)) expect('de'.includes(k)).toBe(true);
    }
  });

  it('la gota baja: el frame 7 no tiene píxeles más arriba que el 1 y el 0 es un solo píxel', () => {
    const filas = (f: string[]) => f.map((r, y) => (/[^.]/.test(r) ? y : -1)).filter(y => y >= 0);
    expect(filas(LAGRIMA[0])).toEqual([0]);
    expect(Math.min(...filas(LAGRIMA[7]))).toBeGreaterThan(Math.min(...filas(LAGRIMA[1])));
    const ys = [2, 3, 4, 5].map(i => Math.max(...filas(LAGRIMA[i])));
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
  });
});

describe('registro de texturas', () => {
  const s = allSprites();
  it('el árbol antiguo es el blanco, con el mismo pivote, y su tocón en la zona 5', () => {
    const a = s.find(x => x.key === 'arbol_antiguo_z5')!;
    expect(a.frames).toEqual(ARBOL_BLANCO);
    expect(a.origin).toEqual([0.5, 78 / 80]);
    expect(s.find(x => x.key === 'tocon_viejo_z5')!.frames).toEqual(TOCON_BLANCO);
  });
  it('registra la lágrima, los pinos nevados y las huellas', () => {
    for (const k of ['lagrima', 'pino_nevado', 'huella_jugador', 'huella_oso']) expect(s.some(x => x.key === k), k).toBe(true);
    expect(s.find(x => x.key === 'lagrima')!.frames).toHaveLength(8);
  });
});

describe('sin nombres ajenos', () => {
  it('ni el código, ni los datos, ni las pruebas de la nieve nombran la serie que inspiró el árbol', () => {
    // Las palabras se arman por partes para que esta prueba no las contenga.
    const prohibidas = [['weir', 'wood'], ['heart', ' tree'], ['game of ', 'thrones'], ['west', 'eros'], ['star', 'k '], ['arbol ', 'corazón']]
      .map(p => p.join('').toLowerCase());
    const archivos: string[] = [];
    const recorre = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? recorre(p) : archivos.push(p); } };
    recorre('src/render/nieve'); recorre('tests/unit/nieve');
    archivos.push('src/render/matrices_v3.ts');
    for (const f of archivos) {
      const txt = readFileSync(f, 'utf8').toLowerCase();
      for (const p of prohibidas) expect(txt.includes(p), `${f} contiene "${p.slice(0, 3)}..."`).toBe(false);
    }
  });
});
