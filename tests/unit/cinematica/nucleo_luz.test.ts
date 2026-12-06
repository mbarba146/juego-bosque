// Núcleo de la cinemática (encargo V01), segunda parte: luz, figura, azar, fichas, presupuesto y código limpio.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PAL2 } from '../../../src/render/paleta';
import {
  bandas, capa, crearLienzo, elipse, limpiar, linea, mascara, pegar, punto, rect, sprite, tramado,
} from '../../../src/cinematica/nucleo/bufer';
import { figura, type Piezas } from '../../../src/cinematica/nucleo/figura';
import { contraluz, iris, luzBase, luzRedonda, sombraPared, vineta } from '../../../src/cinematica/nucleo/luz';
import { FICHAS } from '../../../src/cinematica/nucleo/muestra';
import {
  AMBIENTE_IDS, CLAVES, TABLAS, aRGBA, crearTabla, emi, idx, remapa, siluetaDe,
} from '../../../src/cinematica/nucleo/paleta_cine';
import { azar, entraSale, entre, paso, ruido1, suave } from '../../../src/cinematica/nucleo/ruido';
import { ALTO, ANCHO, EMISIVO, type Lienzo } from '../../../src/cinematica/nucleo/tipos';

const BLOQUE = ['eeee', 'eeee', 'eeee', 'eeee'];
const pintados = (l: Lienzo): number => l.pix.reduce((n, v) => n + (v ? 1 : 0), 0);
const en = (l: Lienzo, x: number, y: number): number => l.pix[y * ANCHO + x];
/** Color "#rrggbb" del píxel i de una salida RGBA. */
const hex = (s: Uint8ClampedArray, i: number): string =>
  '#' + [s[i * 4], s[i * 4 + 1], s[i * 4 + 2]].map(v => v.toString(16).padStart(2, '0')).join('');

describe('luz', () => {
  it('luzRedonda solo sube la luz; la sombra de pared la baja 2 niveles; la viñeta solo oscurece', () => {
    const l = crearLienzo();
    luzBase(l, 1);
    luzRedonda(l, 100, 200, 60);
    expect(l.luz[200 * ANCHO + 100]).toBe(4);
    expect(l.luz[200 * ANCHO + 180]).toBe(1);
    expect(Math.min(...l.luz)).toBe(1);
    luzBase(l, 4);
    sombraPared(l, BLOQUE, 50, 50, { escala: 3 });
    expect(l.luz[56 * ANCHO + 56]).toBe(2); // centro de la sombra de 12 × 12
    expect(l.luz[50 * ANCHO + 49]).toBe(4);
    expect(l.luz[62 * ANCHO + 56]).toBe(4);
    luzBase(l, 3);
    vineta(l, 104, 224, 40, 40);
    expect(l.luz[224 * ANCHO + 104]).toBe(3);
    expect(l.luz[0]).toBe(0);
  });

  it('contraluz deja el personaje oscuro con un filo del lado de la luz; el iris tapa con negro emisivo', () => {
    const l = crearLienzo();
    luzBase(l, 3);
    contraluz(l, BLOQUE, 10, 10, 1);
    expect([l.luz[10 * ANCHO + 10], l.luz[10 * ANCHO + 13], l.luz[10 * ANCHO + 14]]).toEqual([1, 4, 3]);
    iris(l, 104, 224, 30);
    expect(en(l, 0, 0)).toBe(idx('k') | EMISIVO);
    expect(en(l, 104, 224)).toBe(0);
    iris(l, 104, 224, 0);
    expect(pintados(l)).toBe(ANCHO * ALTO);
  });
});

describe('figura', () => {
  const P: Piezas = {
    piernas: { m: ['b.b', 'b.b'], ax: 1, ay: 1, cadera: [1, 0] },
    torso: { m: ['eee', 'eee', 'eee'], ax: 1, ay: 3, cuello: [1, 0], hombro: [2, 0] },
    cabeza: { m: ['ss', 'ss'], ax: 0, ay: 2, ojos: [1, 0] },
    ojos: { m: ['k'], ax: 0, ay: 0 },
    brazos: { m: ['www'], ax: 0, ay: 0 },
  };
  it('arma las piezas por sus anclas y devuelve la caja ocupada', () => {
    const l = crearLienzo();
    const c = { ...figura(l, P, 50, 100) };
    expect(c).toEqual({ x: 49, y: 94, w: 5, h: 7 });
    expect([en(l, 49, 100), en(l, 50, 100), en(l, 51, 100)]).toEqual([idx('b'), 0, idx('b')]); // pies en y
    expect(en(l, 50, 98)).toBe(idx('e'));
    expect([en(l, 50, 94), en(l, 51, 94)]).toEqual([idx('s'), idx('k')]); // cabeza y ojo
    expect([en(l, 51, 96), en(l, 53, 96)]).toEqual([idx('w'), idx('w')]); // el brazo tapa el torso
  });
  it('con espejo, la figura y su caja se voltean alrededor de x', () => {
    const l = crearLienzo(), mia = { x: 0, y: 0, w: 0, h: 0 };
    expect(figura(l, P, 50, 100, { espejo: true, caja: mia })).toBe(mia);
    expect(mia).toEqual({ x: 47, y: 94, w: 5, h: 7 });
    expect([en(l, 49, 94), en(l, 47, 96)]).toEqual([idx('k'), idx('w')]);
    expect(figura(l, P, 50, 100, { torsoDy: -1, cabezaDy: 2 })).toMatchObject({ y: 95, h: 6 });
  });
});

describe('azar y tiempo', () => {
  it('azar es estable, cae en [0, 1) y no se repite entre índices ni semillas', () => {
    const a = Array.from({ length: 2000 }, (_, i) => azar(7, i));
    expect(Array.from({ length: 2000 }, (_, i) => azar(7, i))).toEqual(a);
    expect(a.every(v => v >= 0 && v < 1)).toBe(true);
    expect(new Set(a).size).toBeGreaterThan(1990);
    const media = a.reduce((s, v) => s + v, 0) / a.length;
    expect(media).toBeGreaterThan(0.45);
    expect(media).toBeLessThan(0.55);
    expect(azar(8, 3)).not.toBe(azar(7, 3));
    expect(azar(7, 0).toFixed(6)).toBe(azar(7, 0).toFixed(6));
  });
  it('suavizados, paso y entre', () => {
    expect([suave(-1), suave(0.5), suave(2)]).toEqual([0, 0.5, 1]);
    expect([entraSale(0), entraSale(0.5), entraSale(1)]).toEqual([0, 1, 0]);
    expect([paso(0, 100, 4), paso(350, 100, 4), paso(400, 100, 4), paso(-50, 100, 4)]).toEqual([0, 3, 0, 3]);
    expect([entre(0, 500, 1500), entre(1000, 500, 1500), entre(9999, 500, 1500)]).toEqual([0, 0.5, 1]);
    expect(ruido1(3, 5)).toBe(azar(3, 5));
    expect(ruido1(3, 5.5)).toBeCloseTo((azar(3, 5) + azar(3, 6)) / 2, 10);
  });
});

describe('fichas de muestra, presupuesto y código limpio', () => {
  it('las fichas son deterministas: el mismo t da el mismo búfer', () => {
    const a = crearLienzo(), b = crearLienzo();
    for (const [nombre, f] of Object.entries(FICHAS)) for (const t of [0, 333, 1250]) {
      limpiar(a); limpiar(b);
      f(b, 777); limpiar(b); // otro instante en medio no deja rastro
      f(a, t); f(b, t);
      expect(Buffer.compare(a.pix, b.pix), `${nombre} pix t=${t}`).toBe(0);
      expect(Buffer.compare(a.luz, b.luz), `${nombre} luz t=${t}`).toBe(0);
      expect(pintados(a) / (ANCHO * ALTO), nombre).toBeGreaterThan(0.3);
    }
  });

  it('presupuesto: 300 cuadros de la ficha lumbre a menos de 2 ms de media', () => {
    const l = crearLienzo(), s = new Uint8ClampedArray(ANCHO * ALTO * 4);
    for (let i = 0; i < 30; i++) { FICHAS.lumbre(l, i * 33); aRGBA(l, 'lumbre', s); } // calentar
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) { limpiar(l); FICHAS.lumbre(l, i * 33); aRGBA(l, 'lumbre', s); }
    const media = (performance.now() - t0) / 300;
    console.log(`[presupuesto] ficha lumbre + aRGBA: ${media.toFixed(3)} ms de media en 300 cuadros`);
    expect(media).toBeLessThan(2);
  });

  it('no hay Math.random, Date. ni fillText en src/cinematica', () => {
    const raiz = fileURLToPath(new URL('../../../src/cinematica', import.meta.url));
    const archivos: string[] = [];
    const andar = (d: string): void => {
      for (const n of readdirSync(d)) {
        const r = join(d, n);
        if (statSync(r).isDirectory()) { if (n !== 'revision') andar(r); } else if (/\.ts$/.test(n) && n !== 'reproductor.ts') archivos.push(r);
      }
    };
    andar(raiz);
    expect(archivos.length).toBeGreaterThan(6);
    for (const a of archivos) {
      const texto = readFileSync(a, 'utf8');
      for (const malo of ['Math.random', 'Date.', 'fillText', 'performance.now']) expect(texto.includes(malo), `${a}: ${malo}`).toBe(false);
    }
  });
});
