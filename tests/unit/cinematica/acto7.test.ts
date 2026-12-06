// Acto VI-b y acto VII (encargo V12g): P6.8–P6.11 (el hilo, el giro) y P7.1–P7.6 (el sur, el reencuentro).
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ACTO_6 } from '../../../src/cinematica/planos/acto6';
import { CLAVES_6B, PLANOS_6B } from '../../../src/cinematica/planos/acto6_b';
import { G68 } from '../../../src/cinematica/planos/acto6_b5';
import { G69 } from '../../../src/cinematica/planos/acto6_b4';
import { CERRADO_611, G611 } from '../../../src/cinematica/planos/acto6_b2';
import { G610, ORDEN_610, RADIO_REDUCIDO } from '../../../src/cinematica/planos/acto6_b3';
import { ACTO_7, CLAVES_7 } from '../../../src/cinematica/planos/acto7';
import { CAM_NIEBLA, G71, PISO_7 } from '../../../src/cinematica/planos/acto7_a';
import { G75, G76, GRUA_76 } from '../../../src/cinematica/planos/acto7_c';
import { TIEMPOS } from '../../../src/cinematica/planos/tiempos';
import { AJUSTES } from '../../../src/cinematica/tiempo/camara';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const MIOS = [...PLANOS_6B, ...ACTO_7], CLAVES: Record<string, number[]> = { ...CLAVES_6B, ...CLAVES_7 };
const plano = (id: string): Plano => MIOS.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const emi = (c: string): number => idx(c) | EMISIVO;
const PIEL = idx('s'), Y = idx('y'), K = idx('k'), ORO = [emi('p'), emi('o'), emi('t'), emi('x')], HILO = [emi('t'), emi('y'), emi('x'), emi('o')];
const VERDES = ['h', 'l', 'g', 'M', 'v'].map(idx), ROJO = idx('e');
const TOTAL = ANCHO * 448;
/** Instantes clave que son plano DETALLE (la piel llena el cuadro a propósito): no se les pide zona segura. */
const DETALLE: Record<string, number[]> = { 'P6.8': [0.6], 'P6.9': [0.5], 'P7.4': [0.15, 0.55, 0.9] };
afterEach(() => { AJUSTES.reducido = false; });

describe('V12g: la tabla', () => {
  it('PLANOS_6B son P6.8–P6.11 y cierran el acto VI; el acto VII trae sus 6 planos; duraciones y salidas sin tocar', () => {
    expect(PLANOS_6B.map(p => p.id)).toEqual(['P6.8', 'P6.9', 'P6.10', 'P6.11']);
    expect(ACTO_6.slice(6)).toEqual(PLANOS_6B);                                          // V15 corta A: sin la fila de P6.5
    expect(ACTO_6.map(p => p.id)).toEqual(TIEMPOS.filter(t => t.acto === 6).map(t => t.id));
    const tabla = TIEMPOS.filter(t => t.acto === 7);
    expect(ACTO_7.map(p => p.id)).toEqual(tabla.map(t => t.id));
    for (const p of MIOS) { const t = TIEMPOS.find(x => x.id === p.id)!; expect(p.ms, p.id).toBe(t.ms); expect(p.salida, p.id).toEqual(t.salida); }
    expect(MIOS.reduce((n, p) => n + p.ms, 0)).toBe(27000 + 36000); // V15: P6.8 dura 8 y P6.9, 7
    for (const p of ACTO_7) expect(p.ambiente, p.id).toBe('amanecer');
    for (const p of MIOS) { expect(CLAVES[p.id].length, p.id).toBeGreaterThanOrEqual(2); expect(CLAVES[p.id].length, p.id).toBeLessThanOrEqual(3); }
  });
  it('en el acto VII no hay cortes secos: la única salida «corte» (P7.1) empalma con P7.2 píxel a píxel', () => {
    expect(ACTO_7.filter(p => p.salida.tipo === 'corte').map(p => p.id)).toEqual(['P7.1']);
    const a = pinta(plano('P7.1'), 6000), b = pinta(plano('P7.2'), 0);
    expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j])).toBe(0);
  });
  it('mis archivos no pasan de 200 líneas y ya no queda ningún `// FALTA:`', () => {
    const dir = new URL('../../../src/cinematica/planos/', import.meta.url);
    let faltas = 0;
    for (const f of ['acto6_b.ts', 'acto6_b1.ts', 'acto6_b2.ts', 'acto6_b3.ts', 'acto6_b4.ts', 'acto6_b5.ts', 'acto7.ts', 'acto7_a.ts', 'acto7_b.ts', 'acto7_c.ts', 'acto7_d.ts']) {
      const s = readFileSync(new URL(f, dir), 'utf8');
      expect(s.split('\n').length, f).toBeLessThanOrEqual(200);
      faltas += s.split('// FALTA:').length - 1;
    }
    expect(faltas).toBe(0);                                                                // V15 lote 11: ya se quita el gorro (P7.6)
  });
});

describe('V12g: cada plano', () => {
  for (const p of MIOS) {
    it(`${p.id}: humo en p = 0, 0,5 y 1 (pinta más del 60 %), es determinista y no deja estado`, () => {
      const otro = crearLienzo();
      for (const q of [0, 0.5, 1]) {
        const a = pinta(p, q * p.ms);
        expect(cuenta(a, v => v !== 0) / a.pix.length, `${p.id} p=${q}`).toBeGreaterThan(0.6);
        pinta(p, 0.37 * p.ms, otro);
        const b = pinta(p, q * p.ms, otro);
        expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j]), `${p.id} p=${q}`).toBe(0);
      }
    });
    it(`${p.id}: en los instantes clave (no de detalle), la piel queda en la zona segura`, () => {
      for (const q of CLAVES[p.id]) {
        if (DETALLE[p.id]?.includes(q)) continue;
        const l = pinta(p, q * p.ms);
        // V15 lote 11: en el cerrado del amanecer (P7.3, P7.5) la franja `s` del cielo (y su trama) sube por encima de y 56;
        // una fila cuyo `s` va de un lado a otro del cuadro (más de 150 px) es cielo, no piel: dos caras a ×2 no abarcan 100
        const cielo = (j: number): boolean => {
          let a = -1, b = -1;
          for (let x = 0, i = fil(j) * ANCHO; x < ANCHO; x++, i++) if ((l.pix[i] & ~EMISIVO) === PIEL) { if (a < 0) a = x; b = x; }
          return b - a > 150;
        };
        expect(cuenta(l, (v, j) => (v & ~EMISIVO) === PIEL && (fil(j) < SEGURA_Y0 || fil(j) > SEGURA_Y1) && !cielo(j)), `${p.id} p=${q}`).toBe(0);
      }
    });
  }
  it('presupuesto: 300 cuadros repartidos por los 10 planos, media por debajo de 12 ms con la máquina cargada (meta en Node: 4)', () => {
    const l = crearLienzo();
    for (const p of MIOS) for (const q of [0.3, 0.6, 0.9]) pinta(p, q * p.ms, l);          // calienta (fuentes de los destellos, sprites)
    const t0 = performance.now();
    let n = 0;
    for (const p of MIOS) for (let k = 0; k < 30; k++, n++) pinta(p, (k / 30) * p.ms, l);
    const media = (performance.now() - t0) / n;
    console.log(`V12g: ${n} cuadros, media ${media.toFixed(2)} ms`);
    expect(media).toBeLessThan(12);
  });
});

describe('V12g: lo que cuenta cada plano', () => {
  const hilo = (l: Lienzo, x0: number, x1: number): number => cuenta(l, (v, j) => HILO.includes(v) && en(j, x0, 300, x1, 362));
  it('P6.8: el hilo no se ve al empezar y crece de la figura (izquierda) al hombre (derecha) en 0,6 s; luego, el detalle del aro', () => {
    const p = plano('P6.8');
    expect(hilo(pinta(p, 0), 76, 110)).toBe(0);                    // (a la izquierda de 76 está la brasa; de 112 en adelante, el aro de su muñeca)
    const medio = pinta(p, (G68.hilo[0] + G68.hilo[1]) / 2);
    expect(hilo(medio, 76, 92)).toBeGreaterThan(10); expect(hilo(medio, 100, 110)).toBe(0);
    expect(hilo(pinta(p, G68.hilo[1] + 50), 100, 110)).toBeGreaterThan(4);
    expect(G68.hilo[1] - G68.hilo[0]).toBe(600); expect(G68.corte).toBeLessThanOrEqual(1500);    // general ≤ 1,5 s (F1)
    const antes = pinta(p, G68.detalle - 50), det = pinta(p, G68.detalle + 100);          // el detalle es OTRA imagen, con el aro en grande
    expect(cuenta(det, (v, j) => v !== antes.pix[j]) / TOTAL).toBeGreaterThan(0.5);
    expect(cuenta(det, v => HILO.includes(v))).toBeGreaterThan(3 * cuenta(antes, v => HILO.includes(v)));
    // tras el detalle: el aro, en la nieve y cerrado; él ya no lleva nada en la muñeca
    const tras = pinta(p, G68.tras + 300);
    expect(cuenta(tras, v => HILO.includes(v))).toBeGreaterThan(40);
    expect(cuenta(pinta(plano('P6.9'), G69.raiz[0] + 100), v => (v & ~EMISIVO) === K) / TOTAL).toBeGreaterThan(0.5);   // P6.9: el pecho negro, de cerca
  });
  it('P6.10: tres vuelos y tres destellos a pantalla completa, en orden cena, bufanda, conejo; al final, la camisa roja', () => {
    const p = plano('P6.10');
    expect(ORDEN_610).toEqual(['cena', 'bufanda', 'conejo']);
    expect(G610.vuelo + G610.destello).toBe(G610.ciclo); expect(G610.fin).toBeLessThan(p.ms - 500);
    const oro = (t: number): number => cuenta(pinta(p, t), v => ORO.includes(v)) / TOTAL, vistos: number[] = [];
    for (let n = 0; n < 3; n++) {
      const t0 = G610.inicio + n * G610.ciclo;
      expect(oro(t0 + G610.vuelo / 2), `vuelo ${n}`).toBeLessThan(0.02);
      expect(oro(t0 + G610.vuelo + G610.destello / 2), `destello ${n}`).toBeGreaterThan(0.99);
      vistos.push(cuenta(pinta(p, t0 + G610.vuelo + G610.destello / 2), v => v === ORO[3]));
    }
    expect(new Set(vistos).size).toBe(3);                                                  // tres cuadros distintos
    const rojo = (t: number): number => cuenta(pinta(p, t), (v, j) => v === ROJO && en(j, 130, 290, 190, 350));
    expect(rojo(6900)).toBeGreaterThan(rojo(200) + 10);
  });
  it('P6.10 con movimiento reducido: no hay destello; cada recuerdo es una estampa quieta de radio 60 al centro', () => {
    AJUSTES.reducido = true;
    const p = plano('P6.10');
    for (let n = 0; n < 3; n++) {
      const l = pinta(p, G610.inicio + n * G610.ciclo + G610.vuelo + G610.destello / 2);
      const dentro = cuenta(l, (v, j) => ORO.includes(v) && Math.hypot(col(j) - 103, fil(j) - 224) <= RADIO_REDUCIDO);
      expect(dentro / (Math.PI * RADIO_REDUCIDO ** 2), `estampa ${n}`).toBeGreaterThan(0.9);
      expect(cuenta(l, (v, j) => ORO.includes(v) && Math.hypot(col(j) - 103, fil(j) - 224) > RADIO_REDUCIDO + 6 && fil(j) < 290), `estampa ${n}`).toBeLessThan(40);
    }
  });
  it('P6.11: la figura se deshace del todo y no queda ningún objeto; los copos, quietos, vuelven a caer', () => {
    const p = plano('P6.11'), C = CERRADO_611, g = G611;
    // un rectángulo del mundo, en pantalla: en el cerrado (×2 por corte, de g.corte a g.sur[0]) se amplía alrededor de C
    const zona = (t: number, x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => t >= g.corte && t < g.sur[0]
      ? [103 + 2 * (x0 - C.cx), 224 + 2 * (y0 - C.cy), 103 + 2 * (x1 - C.cx), 224 + 2 * (y1 - C.cy)] : [x0, y0, x1, y1];
    const negro = (t: number): number => { const z = zona(t, 30, 333, 105, 353); return cuenta(pinta(p, t), (v, j) => v === K && en(j, ...z)); };
    expect(negro(200)).toBeGreaterThan(100);
    for (const t of [g.deshace[1] + 50, 3000, 4000, 4900]) expect(negro(t), `t=${t}`).toBeLessThan(12);
    const dif = (a: number, b: number): number => { const x = pinta(p, a), y = pinta(p, b); return cuenta(x, (v, j) => en(j, 80, 0, 207, 250) && v !== y.pix[j]); };
    expect(dif(g.nieva - 400, g.nieva - 100)).toBe(0);                                     // todavía detenidos
    expect(dif(g.nieva + 300, g.nieva + 1500)).toBeGreaterThan(20);                         // caen otra vez
    // V15 R17: 1 s de mancha vacía (sin ceniza en el aire) antes de que él se mire la muñeca; al lado, el aro; todo antes del fundido
    expect(g.muneca[0] - g.deshace[1]).toBeGreaterThanOrEqual(1000); expect(g.vacia[1] - g.vacia[0]).toBe(1000);
    expect(g.sur[1]).toBeLessThanOrEqual(p.ms - 600);
    const v = g.vacia[0] + 500;
    expect(cuenta(pinta(p, v), (x, j) => HILO.includes(x) && en(j, ...zona(v, 110, 348, 132, 362)))).toBeGreaterThan(10);
    const gris = (t: number): number => cuenta(pinta(p, t), (x, j) => (x === K || x === idx('G') || x === idx('F')) && en(j, 0, 100, 150, 268));
    expect(Math.abs(gris(g.vacia[0] + 50) - gris(g.sur[0] - 50))).toBeLessThanOrEqual(6);  // ya no vuela ceniza
  });
  it('P7.1: 20 rayas y el conejo al empezar; detrás de él no queda verde y delante sí; la cámara termina ante la pared de la niebla', () => {
    const p = plano('P7.1');
    const verde = (l: Lienzo, x0: number, x1: number): number => cuenta(l, (v, j) => VERDES.includes(v) && en(j, x0, 60, x1, 330));
    const ini = pinta(p, 500), l = pinta(p, 4300);
    expect(verde(ini, 0, 207)).toBeGreaterThan(5000);
    const x = Math.round((110 - 17) + (4300 - G71.anda) * 0.057) - Math.round(46 + (CAM_NIEBLA - 46) * (4300 - G71.anda) / 4300);   // él, en pantalla
    expect(verde(l, 0, x - 32)).toBe(0); expect(verde(l, x + 12, 207)).toBeGreaterThan(1500);
    expect(PISO_7).toBeGreaterThan(350);                                                   // pasa por DELANTE de la fila
    // V15 lote 11 (B18): ya no asoma una pared dorada; al final está la niebla tal como él la vio en P4.8, una pared
    expect(cuenta(pinta(p, 6000), (v, j) => v === idx('j') && col(j) >= 190)).toBeGreaterThan(6000);
  });
  it('P7.5 y P7.6: el detalle de las manos entra y sale encadenado; al final, los dos siguen en la zona segura aunque suba la grúa', () => {
    // V15 (lote 13): el fondo del detalle ya no es negro sino el cielo del amanecer, emisivo (las manos quedan a contraluz).
    const p = plano('P7.5'), oscuro = (t: number): number => cuenta(pinta(p, t), v => (v & EMISIVO) !== 0 && (v & ~EMISIVO) !== Y);   // el cielo del detalle
    expect(oscuro(2000)).toBeGreaterThan(oscuro(500) + 20000);
    const medio = oscuro((G75.detalle[0] + G75.detalle[1]) / 2);
    expect(medio).toBeGreaterThan(oscuro(500) + 5000); expect(medio).toBeLessThan(oscuro(2000) - 5000);   // encadenado, no corte
    expect(cuenta(pinta(p, 5000), v => (v & ~EMISIVO) === Y)).toBeGreaterThan(20);          // la bufanda, en el abrazo
    const f = plano('P7.6');
    expect(GRUA_76).toBe(-60);                                                              // V15 lote 11: grúa de 60 px
    for (const t of [500, G76.toca[1] + 600, 5000, 7900]) {
      expect(cuenta(pinta(f, t), (v, j) => v === PIEL && (fil(j) < SEGURA_Y0 || fil(j) > SEGURA_Y1)), `t=${t}`).toBe(0);
      expect(cuenta(pinta(f, t), (v, j) => v === ROJO && fil(j) >= SEGURA_Y0 && fil(j) <= SEGURA_Y1), `t=${t}`).toBeGreaterThan(10);
      // (V15 lote 11: con la grúa, la tumba de primer término baja por debajo de la zona segura, y con ella sus flores rojas)
      expect(cuenta(pinta(f, t), (v, j) => v === ROJO && fil(j) > SEGURA_Y1 && col(j) >= 100), `t=${t}`).toBe(0);
    }
  });
});
