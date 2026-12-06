// Acto III (encargo V12c): P3.1–P3.10, la noche del trato.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ACTO_3, CLAVES_3 } from '../../../src/cinematica/planos/acto3';
import { G31 } from '../../../src/cinematica/planos/acto3_a';
import { CERCA_36, G35, G36, R_MARCA } from '../../../src/cinematica/planos/acto3_c';
import { EL_39, G39 } from '../../../src/cinematica/planos/acto3_e';
import { HOMBRE, NINA, VENADO } from '../../../src/cinematica/planos/acto3_luz';
import { CERCA_7, DE_PIE_7, G37 } from '../../../src/cinematica/planos/acto3_d';
import { venado } from '../../../src/cinematica/personajes/venado';
import { PADRE_6 } from '../../../src/cinematica/planos/acto2_d';
import { SUELO_Y } from '../../../src/cinematica/escenarios/cabana';
import { TIEMPOS } from '../../../src/cinematica/planos/tiempos';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_3.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const Y = idx('y'), PIEL = idx('s'), K = idx('k'), VERDES = ['h', 'L', 'l', 'g'].map(idx), ORO = ['y', 't', 'o', 'x'].map(c => idx(c) | EMISIVO);
const VENTANA = [113, 149, 147, 199] as const, VANO = [165, 201, 197, 330] as const;

describe('acto III: la tabla', () => {
  it('son los 10 planos de tiempos.ts, en orden, con su duración y su salida sin tocar (47 s)', () => {
    const tabla = TIEMPOS.filter(t => t.acto === 3);
    expect(ACTO_3.map(p => p.id)).toEqual(tabla.map(t => t.id));
    ACTO_3.forEach((p, i) => {
      expect(p.ms, p.id).toBe(tabla[i].ms);
      expect(p.ambiente, p.id).toBe('trato');
      expect(p.salida, p.id).toEqual(tabla[i].salida);
    });
    expect(ACTO_3.reduce((n, p) => n + p.ms, 0)).toBe(47000);
  });
  it('cada plano declara 2 o 3 instantes clave; el apretón marca el sonido del trato', () => {
    for (const p of ACTO_3) expect([2, 3], p.id).toContain(CLAVES_3[p.id].length);
    expect(plano('P3.8').sonidos).toEqual([{ en: 500, id: 'trato' }]);
  });
  it('(r1) las claves caen fuera de los últimos 600 ms y de la salida (P3.3 y P3.8 son del lote 13)', () => {
    for (const p of ACTO_3.filter(q => q.id !== 'P3.3' && q.id !== 'P3.8')) {
      const fin = p.ms - Math.max(600, p.salida?.ms ?? 0);
      for (const q of CLAVES_3[p.id]) expect(q * p.ms, `${p.id} p=${q}`).toBeLessThanOrEqual(fin);
    }
  });
});

describe('acto III: cada plano', () => {
  for (const p of ACTO_3) {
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
      for (const q of CLAVES_3[p.id]) {
        const l = pinta(p, q * p.ms);
        const fuera = cuenta(l, (v, j) => ((v & ~EMISIVO) === PIEL || (v & ~EMISIVO) === Y) && (fil(j) < SEGURA_Y0 || fil(j) > SEGURA_Y1));
        expect(fuera, `${p.id} p=${q}`).toBe(0);
      }
    });
  }
});

describe('acto III: lo que cuenta cada plano', () => {
  const negro = (l: Lienzo, c: readonly number[]): number => cuenta(l, (v, j) => v === K && en(j, c[0], c[1], c[2], c[3]));
  const oro = (l: Lienzo, x: number, y: number, r: number): number => cuenta(l, (v, j) => ORO.includes(v) && Math.hypot(col(j) - x, fil(j) - y) <= r);
  const oscuros = (l: Lienzo, x0: number, y0: number, x1: number, y1: number): number => {
    let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (l.luz[y * ANCHO + x] === 0) n++;
    return n;
  };
  it('P3.1: con la puerta cerrada no hay figura; abierta, la silueta negra llena el vano contra la ventisca', () => {
    expect(negro(pinta(plano('P3.1'), 200), VANO)).toBeLessThan(40);
    const l = pinta(plano('P3.1'), 2000);
    expect(negro(l, VANO)).toBeGreaterThan(600);
    expect(l.luz[260 * ANCHO + 170]).toBe(4);                              // el vano, a plena luz
    expect(negro(l, [184, 236, 200, 262])).toBeGreaterThan(10);            // las astas, sobre el hombro, contra la nieve
  });
  it('P3.1 (B26): empieza con el hacha baja (como acaba P2.7); en lo oscuro la alza; tras la reverencia la baja y la suelta', () => {
    const p = plano('P3.1'), sombra = (t: number): number => oscuros(pinta(p, t), 70, 180, 100, 215);   // el hacha en alto, en la pared
    expect(sombra(G31.apaga[1] + 300)).toBeGreaterThan(sombra(100) + 60);
    expect(sombra(G31.apaga[1] + 300)).toBeGreaterThan(sombra(G31.suelta + 50) + 60);
  });
  it('P3.1 (B26): de pie ya no enseña la pantorrilla, y el hacha y el banquito quedan en el piso', () => {
    const l = pinta(plano('P3.1'), G31.levanta + 100), METAL = ['i', 'a'].map(idx);
    expect(cuenta(l, (v, j) => v === PIEL && en(j, PADRE_6.x - 20, PADRE_6.y - 16, PADRE_6.x + 40, SUELO_Y + 1))).toBe(0);
    expect(cuenta(l, (v, j) => METAL.includes(v) && en(j, PADRE_6.x - 17, PADRE_6.y - 18, PADRE_6.x - 1, PADRE_6.y - 2))).toBeGreaterThanOrEqual(6);
  });
  it('P3.5: la sombra del visitante sube hasta las vigas y le salen astas', () => {
    const p = plano('P3.5'), antes = pinta(p, 300), despues = pinta(p, G35.astas[4] + 300);
    expect(oscuros(antes, 30, 20, 160, 150)).toBe(0);
    expect(oscuros(despues, 30, 20, 160, 150)).toBeGreaterThan(1200);
    expect(oscuros(despues, 20, 20, 170, 100)).toBeGreaterThan(150);       // las astas, por encima de la pared
  });
  it('P3.9: lleva un punto dorado en el pecho; se deshace en el vano; la puerta se cierra y a él le queda la lazada', () => {
    const p = plano('P3.9'), ido = pinta(p, 3900);
    expect(oro(pinta(p, 500), 97, 300, 30)).toBeGreaterThan(4);
    expect(negro(pinta(p, G39.humo[0] - 20), VANO)).toBeGreaterThan(500);
    expect(negro(ido, VANO)).toBeLessThan(40);
    expect(ido.luz[260 * ANCHO + 170]).toBeLessThan(4);
    expect(oro(ido, EL_39.x, EL_39.y - 30, 26)).toBeGreaterThanOrEqual(2);         // la lazada, en la muñeca
    expect(oro(ido, 181, 290, 30)).toBe(0);
  });
  it('P3.9 (B26): las astas del venado tendido se ven enteras todo el plano (él no se para encima)', () => {
    const con = pinta(plano('P3.9'), 0), sin = crearLienzo(), solo = crearLienzo();
    limpiar(sin, 0, 4); limpiar(solo, 0, 4);
    venado(sin, 'tendido', VENADO.x, VENADO.y, { sinAstas: true }); venado(solo, 'tendido', VENADO.x, VENADO.y);
    const astas = [...solo.pix.keys()].filter(j => solo.pix[j] !== sin.pix[j]);
    expect(astas.length).toBeGreaterThan(40);
    for (const t of [300, G39.va[1], G39.muneca[2] + 50]) {
      pinta(plano('P3.9'), t, con);
      expect(astas.filter(j => con.pix[j] === solo.pix[j]).length / astas.length, `t=${t}`).toBeGreaterThan(0.9);
    }
  });
});

describe('V15 corta C · P3.7: la lumbre como fuente; él es lo más contrastado', () => {
  const p = plano('P3.7'), z = (x: number, y: number): [number, number] => [103 + 2 * (x - CERCA_7.x), 224 + 2 * (y - CERCA_7.y)];
  const CALIDO = [idx('o') | EMISIVO, idx('t') | EMISIVO], [x0, y0] = z(HOMBRE.x - 30, HOMBRE.y - 70), [x1, y1] = z(HOMBRE.x + 22, HOMBRE.y + 8);
  const luz = (l: Lienzo, x: number, y: number): number => { const [sx, sy] = z(x, y); return l.luz[sy * ANCHO + sx]; };
  it('sentado y de pie, un borde cálido emisivo lo perfila del lado de la lumbre, y casi toda la luz cálida está en él', () => {
    for (const t of [1000, 2400, 3900]) {
      const l = pinta(p, t), suyo = cuenta(l, (v, j) => CALIDO.includes(v) && en(j, x0, y0, x1, y1)), todo = cuenta(l, v => CALIDO.includes(v));
      expect(suyo, `t=${t}`).toBeGreaterThan(120);                         // ≥ 30 px de dibujo (×4)
      expect(suyo / todo, `t=${t}`).toBeGreaterThan(0.7);
      const [eje] = z(t < G37.pie ? HOMBRE.x : DE_PIE_7.x, 0), izq = cuenta(l, (v, j) => CALIDO.includes(v) && en(j, x0, y0, x1, y1) && col(j) < eje);
      expect(izq, `t=${t}`).toBeGreaterThan(suyo / 2);                     // del lado de la lumbre (a la izquierda de su eje)
    }
  });
  it('la colcha detrás de su cabeza tiene luz (él se recorta) y la pared por donde sube el vaho sigue a oscuras', () => {
    const l = pinta(p, 1000);
    expect(luz(l, 122, 316)).toBeGreaterThanOrEqual(3);
    expect(luz(l, 126, 336)).toBeGreaterThanOrEqual(2);                    // el piso, barrido desde la izquierda
    expect(luz(l, NINA.bocaX - 8, NINA.bocaY - 14)).toBeLessThanOrEqual(1);
    expect(luz(l, 84, 344)).toBeLessThanOrEqual(1);                        // el banquito del visitante, a oscuras (sin rayas)
  });
});

describe('V15 corta C · P3.6: lo que brilla en el pecho es suyo de dentro, y el visitante lo pide', () => {
  const p = plano('P3.6'), z = (x: number, y: number): [number, number] => [103 + 2 * (x - CERCA_36.x), 224 + 2 * (y - CERCA_36.y)];
  const [px, py] = z(HOMBRE.x - 3, HOMBRE.y - 30), P = idx('p') | EMISIVO, Yo = idx('y') | EMISIVO;
  const cerca = (l: Lienzo, c: number, r: number): number => cuenta(l, (v, j) => v === c && Math.hypot(col(j) - px, fil(j) - py) <= r);
  it('con la palma asoma la luz-recuerdo del acto IV (estampa redonda con aro y una silueta oscura dentro) y al cerrar la mano se mete', () => {
    expect(R_MARCA).toBeGreaterThanOrEqual(7);
    for (const t of [G36.pecho[0] + 100, G36.suelta + 100, 5900]) expect(cerca(pinta(p, t), P, 40), `t=${t}`).toBe(0);
    for (const t of [G36.sale[1] + 50, G36.senala + 100, G36.cierra + 20]) {
      const l = pinta(p, t);
      expect(cerca(l, P, 40), `silueta t=${t}`).toBeGreaterThan(40);          // el conejo, en el oro más oscuro
      expect(cerca(l, Yo, 40), `aro t=${t}`).toBeGreaterThan(60);
    }
    expect(cerca(pinta(p, (G36.vuelve[0] + G36.vuelve[1]) / 2), P, 40)).toBeLessThan(cerca(pinta(p, G36.senala + 100), P, 40));
  });
  it('la señala y luego cierra la mano (tres formas de mano distintas), dentro del mismo gesto y sin alargar el plano', () => {
    expect(G36.pecho[0]).toBeLessThan(G36.sale[0]); expect(G36.sale[1]).toBeLessThanOrEqual(G36.senala);
    expect(G36.senala).toBeLessThan(G36.cierra); expect(G36.cierra).toBeLessThan(G36.vuelve[1]); expect(G36.suelta).toBeLessThan(G36.ofrece);
    expect(p.ms).toBe(6000);
    const [x0, y0] = z(100, 300), [x1, y1] = z(134, 346), mano = (t: number): Lienzo => pinta(p, t);
    const dif = (a: Lienzo, b: Lienzo): number => cuenta(a, (v, j) => v !== b.pix[j] && (v === K || b.pix[j] === K) && en(j, x0, y0, x1, y1));
    const palma = mano(G36.senala - 100), dedo = mano(G36.senala + 100), puno = mano(G36.cierra + 100);
    expect(dif(palma, dedo)).toBeGreaterThan(40); expect(dif(dedo, puno)).toBeGreaterThan(12); expect(dif(palma, puno)).toBeGreaterThan(40);
  });
});

describe('acto III: reglas', () => {
  const dir = join(__dirname, '../../../src/cinematica/planos');
  const mios = readdirSync(dir).filter(f => /^acto3(_\w+)?\.ts$/.test(f));
  it('7 archivos de 200 líneas como máximo, sin azar del sistema, fechas ni texto', () => {
    expect(mios.length).toBe(7);
    for (const f of mios) {
      const txt = readFileSync(join(dir, f), 'utf8');
      expect(txt.split('\n').length, f).toBeLessThanOrEqual(200);
      expect(/Math\.random|Date\.|fillText|performance\.now/.test(txt), f).toBe(false);
    }
  });
  it('los FALTA están contados (cada uno lleva su pedido en docs/informes-v4/V12c.md; el de P3.1 lo cerró V15)', () => {
    const n = mios.reduce((s, f) => s + (readFileSync(join(dir, f), 'utf8').match(/\/\/ FALTA:/g) ?? []).length, 0);
    expect(n).toBe(1);                                                      // V15: el de P3.1 (hacha y levantarse) quedó resuelto
  });
  it('presupuesto: 300 cuadros repartidos por el acto, media de menos de 4 ms (la prueba deja holgura ×2)', () => {
    const l = crearLienzo();
    for (const p of ACTO_3) pinta(p, 100, l);
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) { const p = ACTO_3[i % ACTO_3.length]; pinta(p, (((i * 37) % 100) / 100) * p.ms, l); }
    const media = (performance.now() - t0) / 300;
    console.log(`V12c presupuesto: ${media.toFixed(2)} ms por cuadro`);
    expect(media).toBeLessThan(8);
  });
});
