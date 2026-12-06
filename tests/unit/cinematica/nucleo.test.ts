// Núcleo de la cinemática (encargo V01): búfer, paleta por ambientes, luz, figura y azar.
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

describe('búfer: recorte en los bordes', () => {
  it('pegar medio sprite fuera no lanza y solo escribe la parte que cae dentro', () => {
    const casos: [number, number, number, number][] = [ // x, y, píxeles esperados, índice de uno de ellos
      [-2, -2, 4, 0], [ANCHO - 2, -2, 4, ANCHO - 1], [-2, ALTO - 2, 4, (ALTO - 1) * ANCHO],
      [ANCHO - 2, ALTO - 2, 4, ANCHO * ALTO - 1], [-2, 100, 8, 100 * ANCHO], [ANCHO - 1, 100, 4, 101 * ANCHO - 1],
      [-4, 10, 0, -1], [ANCHO, 10, 0, -1], [10, -4, 0, -1], [10, ALTO, 0, -1], [-999, 9999, 0, -1],
    ];
    for (const [x, y, n, i] of casos) {
      const l = crearLienzo();
      expect(() => pegar(l, BLOQUE, x, y), `(${x}, ${y})`).not.toThrow();
      expect(pintados(l), `(${x}, ${y})`).toBe(n);
      if (i >= 0) expect(l.pix[i]).toBe(idx('e'));
    }
  });

  it('un sprite que sale por la derecha no reaparece por la izquierda de la fila siguiente', () => {
    const l = crearLienzo();
    pegar(l, BLOQUE, ANCHO - 1, 50);
    for (let y = 49; y < 56; y++) expect(en(l, 0, y)).toBe(0);
  });

  it('las formas y las luces fuera de rango no lanzan ni se desbordan de fila', () => {
    const l = crearLienzo();
    expect(() => {
      rect(l, -50, -50, 60, 60, 'k'); rect(l, 200, 440, 500, 500, 'k'); rect(l, 500, 500, 10, 10, 'k');
      tramado(l, -3, -3, 9, 9, 'k', 'w', 8); tramado(l, 204, 445, 9, 9, 'k', 'w', 8);
      elipse(l, 0, 0, 30, 30, 'k'); elipse(l, 206, 447, 30, 30, 'k');
      linea(l, -100, -100, 400, 600, 'k'); punto(l, -1, 5, 'k'); punto(l, 207, 5, 'k');
      bandas(l, -20, 500, 'bzf'); luzRedonda(l, -10, -10, 60); luzRedonda(l, 220, 460, 60);
      sombraPared(l, BLOQUE, -5, -5, { escala: 3 }); sombraPared(l, BLOQUE, 200, 440, { escala: 3 });
      contraluz(l, BLOQUE, -2, -2, 1); vineta(l, 0, 0, 10); iris(l, 500, 500, 20);
    }).not.toThrow();
    const m = crearLienzo();
    rect(m, 200, 10, 50, 1, 'k');
    expect(pintados(m)).toBe(7);
    expect(en(m, 0, 11)).toBe(0);
  });

  it('recorte, espejo, remapa, emisivo y disuelve', () => {
    const S = ['ek', 'wb'];
    const l = crearLienzo();
    pegar(l, S, 10, 10, { espejo: true });
    expect([en(l, 10, 10), en(l, 11, 10), en(l, 10, 11), en(l, 11, 11)]).toEqual(['k', 'e', 'b', 'w'].map(idx));
    limpiar(l);
    pegar(l, S, 10, 10, { recorte: { x: 1, y: 0, w: 1, h: 2 } });
    expect([en(l, 10, 10), en(l, 10, 11), en(l, 11, 10)]).toEqual([idx('k'), idx('b'), 0]);
    limpiar(l);
    pegar(l, S, 10, 10, { remapa: remapa({ e: 'd' }), emisivo: true });
    expect(en(l, 10, 10)).toBe(idx('d') | EMISIVO);
    expect(en(l, 11, 10)).toBe(idx('k') | EMISIVO);
    limpiar(l);
    pegar(l, S, 10, 10, { remapa: siluetaDe('k') });
    expect(en(l, 10, 11)).toBe(idx('k'));
    limpiar(l);
    pegar(l, BLOQUE, 0, 0, { disuelve: 8 });
    expect(pintados(l)).toBe(8);
    limpiar(l);
    pegar(l, BLOQUE, 0, 0, { disuelve: 16 });
    expect(pintados(l)).toBe(0);
  });

  it('sprite: tiene memoria y rechaza matrices mal hechas', () => {
    expect(sprite(BLOQUE)).toBe(sprite(BLOQUE));
    expect(mascara(BLOQUE)).toBe(mascara(sprite(BLOQUE)));
    expect(() => sprite(['ee', 'e'])).toThrow(/fila 1/);
    expect(() => sprite(['e?'])).toThrow(/'\?'/);
    expect(sprite(['e. '])).toMatchObject({ w: 3, h: 1 });
  });

  it('la cámara desplaza por capas con un factor de parallax entero', () => {
    const l = crearLienzo();
    l.cam.x = 5; l.cam.y = 2;
    punto(l, 20, 20, 'e');
    capa(l, 0.5); // round(2.5) = 3, round(1) = 1
    punto(l, 20, 20, 'b');
    capa(l, 0);
    punto(l, 20, 20, 'w');
    expect([en(l, 15, 18), en(l, 17, 19), en(l, 20, 20)]).toEqual(['e', 'b', 'w'].map(idx));
    limpiar(l);
    expect(l.par).toBe(1);
  });
});

describe('tramado y bandas', () => {
  it('tramado da el patrón de Bayer 4 × 4 esperado', () => {
    const fila = (l: Lienzo, y: number): string => [0, 1, 2, 3].map(x => CLAVES[en(l, x, y) - 1]).join('');
    const l = crearLienzo();
    tramado(l, 0, 0, 4, 4, 'k', 'w', 8);
    expect([0, 1, 2, 3].map(y => fila(l, y))).toEqual(['wkwk', 'kwkw', 'wkwk', 'kwkw']);
    tramado(l, 0, 0, 4, 4, 'k', 'w', 4);
    expect([0, 1, 2, 3].map(y => fila(l, y))).toEqual(['wkwk', 'kkkk', 'wkwk', 'kkkk']);
    tramado(l, 0, 0, 4, 4, 'k', 'w', 1);
    expect([0, 1, 2, 3].map(y => fila(l, y))).toEqual(['wkkk', 'kkkk', 'kkkk', 'kkkk']);
    tramado(l, 0, 0, 4, 4, 'k', 'w', 16);
    expect(pintados(l)).toBe(16);
    expect(en(l, 3, 3)).toBe(idx('w'));
    tramado(l, 0, 0, 4, 4, '.', 'e', 8); // la clave vacía no toca lo que había
    expect([0, 1, 2, 3].map(y => fila(l, y))).toEqual(['ewew', 'wewe', 'ewew', 'wewe']);
  });

  it('bandas: franjas del mismo alto, de lado a lado, con mezcla solo entre claves distintas', () => {
    const l = crearLienzo();
    bandas(l, 0, 300, 'bzf', 8);
    expect([en(l, 0, 50), en(l, 206, 150), en(l, 100, 250)]).toEqual(['b', 'z', 'f'].map(idx));
    const mezcla = new Set<number>();
    for (let x = 0; x < ANCHO; x++) mezcla.add(en(l, x, 100));
    expect([...mezcla].sort()).toEqual([idx('b'), idx('z')].sort());
    expect(en(l, 0, 300)).toBe(0);
  });
});

describe('paleta y ambientes', () => {
  it('numera las 35 claves de la paleta del juego', () => {
    expect(CLAVES).toHaveLength(35);
    expect(new Set(CLAVES.map(idx)).size).toBe(35);
    expect([idx('.'), idx(' '), idx('?')]).toEqual([0, 0, 0]);
    expect(AMBIENTE_IDS).toEqual(['claro', 'lumbre', 'helada', 'trato', 'pintado', 'gris', 'nevado', 'ascua', 'amanecer']);
  });

  it('aRGBA usa la tabla del ambiente y el nivel de luz de cada píxel', () => {
    const l = crearLienzo(), s = new Uint8ClampedArray(ANCHO * ALTO * 4), vistos = new Set<string>();
    limpiar(l, 'e', 2);
    l.luz[1] = 4;
    for (const id of AMBIENTE_IDS) {
      aRGBA(l, id, s);
      const v = TABLAS[id][2 * 64 + idx('e')];
      expect([s[0], s[1], s[2], s[3]], id).toEqual([v & 255, (v >> 8) & 255, (v >> 16) & 255, 255]);
      expect(hex(s, 1), id).not.toBe(hex(s, 0));
      vistos.add(hex(s, 0));
    }
    expect(vistos.size).toBe(9); // los 9 ambientes dan 9 colores distintos para la misma clave
  });

  it('nivel 4 con fuerza 0 devuelve el color exacto de la paleta, con cualquier sombra', () => {
    const l = crearLienzo(), s = new Uint8ClampedArray(ANCHO * ALTO * 4);
    CLAVES.forEach((c, i) => { l.pix[i] = idx(c); });
    luzBase(l, 4);
    for (const sombra of ['#000000', '#454a5a', '#ffffff']) {
      aRGBA(l, crearTabla({ sombra, tinte: '#00ff00', fuerza: 0, luzBase: 0 }), s);
      CLAVES.forEach((c, i) => expect(hex(s, i), `${sombra} ${c}`).toBe(PAL2[c]));
    }
    aRGBA(l, crearTabla({ sombra: '#000000', tinte: '#00ff00', fuerza: 0.5, luzBase: 0 }), s);
    expect(hex(s, CLAVES.indexOf('w'))).not.toBe(PAL2.w); // con fuerza, el tinte sí cambia el color
  });

  it('emisivo ignora la luz y el tinte: sale el color puro en cualquier ambiente', () => {
    const l = crearLienzo(), s = new Uint8ClampedArray(ANCHO * ALTO * 4);
    limpiar(l, 'y', 0);
    l.pix[0] = emi('y');
    for (const id of AMBIENTE_IDS) {
      aRGBA(l, id, s);
      expect(hex(s, 0), id).toBe(PAL2.y);
      expect(hex(s, 1), id).not.toBe(PAL2.y);
    }
  });

  it('la sombra oscurece: ningún color es más claro en un nivel bajo que en el siguiente', () => {
    const lum = (v: number): number => 0.299 * (v & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * ((v >> 16) & 255);
    for (const id of AMBIENTE_IDS) for (let i = 1; i <= 35; i++) for (let n = 0; n < 4; n++) {
      expect(lum(TABLAS[id][n * 64 + i]), `${id} ${CLAVES[i - 1]} nivel ${n}`).toBeLessThanOrEqual(lum(TABLAS[id][(n + 1) * 64 + i]) + 1.5);
    }
  });
});
