// Acto II (encargo V12b): P2.1–P2.7, el invierno.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ACTO_2, CLAVES_2, LUMBRE_2 } from '../../../src/cinematica/planos/acto2';
import { CERCA_24, TUMBA_24 } from '../../../src/cinematica/planos/acto2_a';
import { CAMA_CERCA } from '../../../src/cinematica/planos/acto2_b';
import { CAMA_25, G25 } from '../../../src/cinematica/planos/acto2_c';
import { G27 } from '../../../src/cinematica/planos/acto2_e';
import { TIEMPOS } from '../../../src/cinematica/planos/tiempos';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_2.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const Y = idx('y'), PIEL = idx('s'), VERDE = idx('M');
/** Píxeles que cambian (color, o luz) entre dos instantes dentro de una caja. */
const cambia = (id: string, ta: number, tb: number, x0: number, y0: number, x1: number, y1: number, luz = false): number => {
  const a = pinta(plano(id), ta), b = pinta(plano(id), tb);
  return cuenta(a, (v, j) => en(j, x0, y0, x1, y1) && (luz ? a.luz[j] !== b.luz[j] : v !== b.pix[j]));
};

describe('acto II: la tabla', () => {
  it('son los 7 planos de tiempos.ts, en orden, con su duración y su salida sin tocar (33 s tras V15: P2.6 dura 7)', () => {
    const tabla = TIEMPOS.filter(t => t.acto === 2);
    expect(ACTO_2.map(p => p.id)).toEqual(tabla.map(t => t.id));
    ACTO_2.forEach((p, i) => {
      expect(p.ms, p.id).toBe(tabla[i].ms);
      expect(p.salida, p.id).toEqual(tabla[i].salida);
      expect(p.ambiente, p.id).toBe('helada');
    });
    expect(ACTO_2.reduce((n, p) => n + p.ms, 0)).toBe(33000);
  });
  it('cada plano declara 2 o 3 instantes clave (ms), fuera de los últimos 600 ms y del fundido de salida; P2.7 marca los tres golpes', () => {
    for (const p of ACTO_2) {
      expect(p.claves, p.id).toEqual(CLAVES_2[p.id]);
      expect(CLAVES_2[p.id].length, p.id).toBeGreaterThanOrEqual(2);
      expect(CLAVES_2[p.id].length, p.id).toBeLessThanOrEqual(3);
      const fin = p.ms - Math.max(600, p.salida?.ms ?? 0);
      for (const c of CLAVES_2[p.id]) { expect(c, p.id).toBeGreaterThanOrEqual(0); expect(c, p.id).toBeLessThan(fin); }
    }
    expect(plano('P2.7').sonidos).toEqual(G27.toques.map(e => ({ en: e, id: 'golpe' })));
    expect(G27.toques[1] - G27.toques[0]).toBe(500); expect(G27.toques[2] - G27.toques[1]).toBe(500);
  });
});

describe('acto II: cada plano', () => {
  for (const p of ACTO_2) {
    it(`${p.id}: humo en p = 0, 0,5 y 1 (pinta más del 60 %) y es determinista`, () => {
      const otro = crearLienzo();
      for (const q of [0, 0.5, 1]) {
        const a = pinta(p, q * p.ms);
        expect(cuenta(a, v => v !== 0) / a.pix.length, `${p.id} p=${q}`).toBeGreaterThan(0.6);
        pinta(p, 0.37 * p.ms, otro);                                  // otro instante en medio: no debe quedar estado
        const b = pinta(p, q * p.ms, otro);
        expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j]), `${p.id} p=${q}`).toBe(0);
      }
    });
    it(`${p.id}: en los instantes clave, la piel y el amarillo quedan en la zona segura`, () => {
      for (const q of CLAVES_2[p.id]) {
        const l = pinta(p, q);
        const fuera = cuenta(l, (v, j) => ((v & ~EMISIVO) === PIEL || v === Y) && (fil(j) < SEGURA_Y0 || fil(j) > SEGURA_Y1));
        expect(fuera, `${p.id} p=${q}`).toBe(0);
      }
    });
  }
});

describe('acto II: lo que cuenta cada plano', () => {
  it('la lumbre se achica plano a plano (radios del guion: 60 en P2.2, 36 en P2.5) y lo alumbrado junto al hogar también (en los generales)', () => {
    const r = Object.values(LUMBRE_2).map(v => v.radio);
    expect(r[0]).toBe(60); expect(LUMBRE_2['P2.5'].radio).toBe(36);
    for (let i = 1; i < r.length; i++) expect(r[i]).toBeLessThan(r[i - 1]);
    const claro = (id: string, t0: number): number => {                // media de 8 parpadeos seguidos
      let n = 0;
      for (let k = 0; k < 8; k++) { const l = pinta(plano(id), t0 + k * 125); n += cuenta(l, (_, j) => en(j, 0, 250, 62, 400) && l.luz[j] >= 3); }
      return n / 8;
    };
    const n = [claro('P2.2', 0), claro('P2.6', 0)];      // los dos en su general (luego cierran ×2); P2.3 y P2.5 (V15) no entran: van cerrados
    for (let i = 1; i < n.length; i++) expect(n[i], `paso ${i}`).toBeLessThan(n[i - 1]);
  });
  it('P2.1: el hielo cierra el arroyo y la rama cae', () => {
    expect(cambia('P2.1', 100, 2500, 0, 340, ANCHO, 380)).toBeGreaterThan(400);      // el agua azul pasa a hielo
    expect(cambia('P2.1', 2300, 3900, 140, 190, 195, 320)).toBeGreaterThan(60);      // la rama ya no está en su sitio
  });
  it('P2.3 (en el cerrado ×2 de la cama, V15): el chal verde empieza sobre la cama y acaba en el piso; después, en la cama ya no se mueve nada', () => {
    const c = CAMA_CERCA, sx = (x: number): number => 103 + 2 * (x - c.x), sy = (y: number): number => 224 + 2 * (y - c.y);
    const verdeY = (t: number): number[] => {
      const l = pinta(plano('P2.3'), t), ys: number[] = [];
      l.pix.forEach((v, j) => { if (v === VERDE && en(j, sx(95), sy(280), sx(165), sy(340))) ys.push(fil(j)); });
      return ys;
    };
    const antes = verdeY(500), fin = verdeY(3900);
    expect(antes.length).toBeGreaterThan(40); expect(Math.max(...antes)).toBeLessThan(sy(318));
    expect(fin.length).toBeGreaterThan(40); expect(Math.min(...fin)).toBeGreaterThan(sy(320));
    expect(cambia('P2.3', 500, 1400, sx(112), sy(300), sx(135), sy(330))).toBeGreaterThan(80);   // la mano que cae
    expect(cambia('P2.3', 2000, 3900, sx(130), sy(286), sx(153), sy(306))).toBe(0);              // la madre y su boca: ni un vaho más (a x 153 ya asoma él)
    const aliento = cambia('P2.3', 2000, 2400, sx(114), sy(290), sx(134), sy(306)) + cambia('P2.3', 2000, 2900, sx(114), sy(290), sx(134), sy(306));
    expect(aliento).toBeGreaterThan(0);                                                          // la niña sí respira
  });
  it('P2.4 (en el cerrado ×2, V15): el chal verde en la cruz se mueve y la bufanda amarilla está', () => {
    const c = CERCA_24, sx = (x: number): number => 103 + 2 * (x - c.x), sy = (y: number): number => 224 + 2 * (y - c.y);
    const l = pinta(plano('P2.4'), 3000), caja = [sx(TUMBA_24.x - 4), sy(TUMBA_24.y - 52), sx(TUMBA_24.x + 30), sy(TUMBA_24.y - 28)] as const;
    expect(cuenta(l, (v, j) => v === VERDE && en(j, ...caja))).toBeGreaterThan(30);
    expect(cuenta(l, v => v === Y)).toBeGreaterThan(8);
    expect(cambia('P2.4', 3000, 3140, ...caja)).toBeGreaterThan(10);
  });
  it('P2.5 (V15): cuatro vistas por corte (olla, estante, hogar y cama), y el último vaho de la niña todavía se ve (2 px o más)', () => {
    for (const c of [G25.estante, G25.hogar, G25.cama]) expect(cambia('P2.5', c - 20, c + 20, 0, 56, ANCHO, 392), 'corte ' + c).toBeGreaterThan(20000);
    const c = CAMA_25, sx = (x: number): number => 103 + 2 * (x - c.x), sy = (y: number): number => 224 + 2 * (y - c.y);
    expect(cambia('P2.5', 4600, 4900, sx(120), sy(275), sx(142), sy(296))).toBeGreaterThanOrEqual(2);
  });
});

describe('acto II: reglas', () => {
  const dir = join(__dirname, '../../../src/cinematica/planos');
  const mios = readdirSync(dir).filter(f => /^acto2(_\w+)?\.ts$/.test(f));
  it('archivos de 200 líneas como máximo (7 como mucho: V15 añadió acto2_e), sin azar del sistema, fechas ni texto', () => {
    expect(mios.length).toBeLessThanOrEqual(7);
    for (const f of mios) {
      const txt = readFileSync(join(dir, f), 'utf8');
      expect(txt.split('\n').length, f).toBeLessThanOrEqual(200);
      expect(/Math\.random|Date\.|fillText|performance\.now/.test(txt), f).toBe(false);
    }
  });
  it('no queda ningún FALTA (el del hacha corta lo cerró el lote 02 de V15: hachaLarga)', () => {
    const n = mios.reduce((s, f) => s + (readFileSync(join(dir, f), 'utf8').match(/\/\/ FALTA:/g) ?? []).length, 0);
    expect(n).toBe(0);
  });
  it('presupuesto: 300 cuadros repartidos por el acto, media de menos de 4 ms (la prueba deja holgura ×2)', () => {
    const l = crearLienzo();
    for (const p of ACTO_2) pinta(p, 100, l);
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) { const p = ACTO_2[i % ACTO_2.length]; pinta(p, (((i * 37) % 100) / 100) * p.ms, l); }
    const media = (performance.now() - t0) / 300;
    console.log(`V12b presupuesto: ${media.toFixed(2)} ms por cuadro`);
    expect(media).toBeLessThan(8);
  });
});
