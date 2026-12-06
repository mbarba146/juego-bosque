// Lote 06 de V15 (escenarios): árboles reales del afuera (A6) y ramas del claro (B20). Las demás filas, en escenarios_v15_b.test.ts.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import { AIRE_ABRAZO, afueraM, arbolReal, ARBOLES_M } from '../../../src/cinematica/escenarios/afuera';
import { ANGULO_MAX } from '../../../src/cinematica/escenarios/afuera_arbol';
import { claroM } from '../../../src/cinematica/escenarios/claro';
import { FICHAS } from '../../../src/cinematica/escenarios/lote06_fichas';

const pinta = (f: (l: Lienzo) => void): Lienzo => { const l = crearLienzo(); limpiar(l); f(l); return l; };
function cuenta(l: Lienzo, x: number, y: number, w: number, h: number, si: (v: number) => boolean): number {
  let n = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < ANCHO && si(l.pix[j * ANCHO + i])) n++;
  return n;
}
const P = idx('p'), C = idx('c'), T = idx('t'), K = idx('k'), J = idx('j'), X = idx('x'), Z = idx('z');
const madera = (v: number): boolean => v === P || v === C || v === T || v === K;
/** Columnas de madera en la fila y: [primera, última] o null. */
function tramo(l: Lienzo, y: number, x0 = 0, x1 = ANCHO): [number, number] | null {
  let a = -1, b = -1;
  for (let x = x0; x < x1; x++) if (madera(l.pix[y * ANCHO + x])) { if (a < 0) a = x; b = x; }
  return a < 0 ? null : [a, b];
}

describe('V15 A6: árboles, no postes de luz', () => {
  it('ninguna rama entra en el aire del abrazo (x 70–140, a la altura del pecho), ni árbol por árbol ni en el afuera entero', () => {
    const a = AIRE_ABRAZO;
    expect(a.x).toBeLessThanOrEqual(70); expect(a.x + a.w).toBeGreaterThanOrEqual(140);
    for (const [x, y, w, alto, tipo, s] of ARBOLES_M) {
      const l = pinta(lz => arbolReal(lz, x, y, w, alto, tipo, s));
      expect(cuenta(l, a.x, a.y, a.w, a.h, v => v !== 0 && v !== Z), `árbol ${s}`).toBe(0);
    }
    expect(cuenta(pinta(afueraM), a.x, a.y, a.w, a.h, v => v === P)).toBe(0);
  });
  it('el tronco se afina hacia arriba y se tuerce por tramos (un poste sería recto y parejo)', () => {
    for (const s of [431, 419, 557]) {
      const l = pinta(lz => arbolReal(lz, 90, 420, 8, 260, 0, s));
      const ancho = (y: number): number => { const r = tramo(l, y, 60, 130); return r ? r[1] - r[0] + 1 : 0; };
      expect(ancho(414), `${s}`).toBeGreaterThan(ancho(344) + 1);            // pie más grueso que 70 px más arriba (aún sin ramas)
      const centros = new Set<number>();
      for (let y = 414; y > 340; y -= 6) { const r = tramo(l, y, 60, 130); if (r) centros.add(Math.round((r[0] + r[1]) / 2)); }
      expect(centros.size, `${s}`).toBeGreaterThanOrEqual(3);              // el eje se corre
    }
  });
  it('la copa se abre: las ramas llegan lejos del tronco, a ambos lados, y nunca a 90°', () => {
    expect(ANGULO_MAX).toBeLessThan(Math.PI / 2 - 0.3);
    const l = pinta(lz => arbolReal(lz, 100, 420, 8, 260, 0, 431));
    let izq = ANCHO, der = 0;
    for (let y = 150; y < 330; y++) { const r = tramo(l, y); if (r) { izq = Math.min(izq, r[0]); der = Math.max(der, r[1]); } }
    expect(104 - izq).toBeGreaterThan(40); expect(der - 104).toBeGreaterThan(40);
  });
  it('la nieve va en montones sobre las ramas, no en losas: ninguna tira blanca de más de 8 px (las de antes medían 20–40)', () => {
    for (const [tipo, s] of [[0, 431], [2, 433], [1, 443]] as const) {
      const l = pinta(lz => arbolReal(lz, 90, 420, 6, 200, tipo, s));
      let blancos = 0, tira = 0, peor = 0;
      for (let y = 150; y < 416; y++) {
        tira = 0;
        for (let x = 0; x < ANCHO; x++) {
          const v = l.pix[y * ANCHO + x], b = v === J || v === X;
          if (b) blancos++;
          tira = b ? tira + 1 : 0; peor = Math.max(peor, tira);
        }
      }
      expect(blancos, `tipo ${tipo}`).toBeGreaterThan(30);
      expect(peor, `tipo ${tipo}`).toBeLessThanOrEqual(8);
    }
  });
  it('cada semilla da otro árbol', () => {
    const a = pinta(lz => arbolReal(lz, 90, 420, 6, 200, 0, 431)), b = pinta(lz => arbolReal(lz, 90, 420, 6, 200, 0, 432));
    expect(a.pix.reduce((n, v, i) => n + (v !== b.pix[i] ? 1 : 0), 0)).toBeGreaterThan(300);
  });
  it('las fichas del lote se pintan iguales dos veces', () => {
    for (const [nombre, ficha] of Object.entries(FICHAS)) for (const t of [0, 1, 2, 3, 4, 5]) {
      const a = pinta(lz => ficha(lz, t)), b = pinta(lz => ficha(lz, t));
      expect(a.pix.every((v, i) => v === b.pix[i]), `${nombre} ${t}`).toBe(true);
    }
  });
});

describe('V15 B20: las ramas del claro', () => {
  it('cada tronco de delante tiene sus propias astas: el contorno de sus ramas no es copia del de al lado', () => {
    const l = pinta(lz => claroM(lz, 'nada'));
    /** Píxeles `k` (contorno de rama) alrededor del tronco con pie en x = tx, fuera del tronco (23 px de ancho). */
    const ramas = (tx: number): Set<string> => {
      const r = new Set<string>();
      for (let y = 0; y < 330; y++) for (let dx = -40; dx < 40; dx++) {
        if (Math.abs(dx) > 12 && l.pix[y * ANCHO + tx + dx] === K) r.add(`${dx},${y}`);
      }
      return r;
    };
    const a = ramas(50), b = ramas(112);
    const otra = (p: Set<string>, q: Set<string>): number => [...p].filter(k => !q.has(k)).length + [...q].filter(k => !p.has(k)).length;
    expect(a.size).toBeGreaterThan(20); expect(b.size).toBeGreaterThan(20);
    expect(otra(a, b)).toBeGreaterThan(30);
  });
});
