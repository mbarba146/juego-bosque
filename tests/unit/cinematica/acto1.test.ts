// Actos 0 y I (encargo V12a): P0.1–P0.2 y P1.1–P1.5, y las tres estampas.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ACTO_0, CLAVES_0, ENCUADRE_CLARO } from '../../../src/cinematica/planos/acto0';
import { ACTO_1, CLAVES_1, cuadroEstampa, fuenteEstampa, RECORTE_ESTAMPA, RECUERDOS } from '../../../src/cinematica/planos/acto1';
import { TIEMPOS } from '../../../src/cinematica/planos/tiempos';

const PLANOS = [...ACTO_0, ...ACTO_1], CLAVES: Record<string, number[]> = { ...CLAVES_0, ...CLAVES_1 };
const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => PLANOS.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const Y = idx('y'), PIEL = idx('s');

describe('actos 0 y I: la tabla', () => {
  it('son los 7 planos de tiempos.ts, en orden, con su duración y su salida sin tocar', () => {
    const tabla = TIEMPOS.filter(t => t.acto <= 1);
    expect(PLANOS.map(p => p.id)).toEqual(tabla.map(t => t.id));
    PLANOS.forEach((p, i) => {
      expect(p.ms, p.id).toBe(tabla[i].ms);
      expect(p.salida?.tipo, p.id).toBe(tabla[i].salida.tipo);
      expect(p.salida?.ms, p.id).toBe(tabla[i].salida.ms);
    });
    expect(PLANOS.reduce((n, p) => n + p.ms, 0)).toBe(32000);
  });
  it('el iris de P0.2 abre desde el hueco del pecho, que es el del encuadre fijo', () => {
    const s = plano('P0.2').salida as { cx: number; cy: number; abre: boolean };
    expect([s.cx, s.cy, s.abre]).toEqual([ENCUADRE_CLARO.cx, ENCUADRE_CLARO.cy, true]);
    expect([ENCUADRE_CLARO.NEGRO_X, ENCUADRE_CLARO.LENADOR_X, ENCUADRE_CLARO.PISO]).toEqual([66, 150, 350]);
    expect(Math.abs(s.cx - 66)).toBeLessThan(16);
    expect(s.cy).toBeGreaterThan(350 - 52);
    expect(s.cy).toBeLessThan(350);
  });
  it('cada plano declara 2 o 3 instantes clave', () => {
    for (const p of PLANOS) {
      expect(CLAVES[p.id].length, p.id).toBeGreaterThanOrEqual(2);
      expect(CLAVES[p.id].length, p.id).toBeLessThanOrEqual(3);
    }
  });
});

describe('actos 0 y I: cada plano', () => {
  for (const p of PLANOS) {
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
    // P1.1 es escala L: no hay caras; lo esencial es la cabaña (prueba aparte, abajo)
    if (p.id !== 'P1.1') it(`${p.id}: en los instantes clave, la piel y el amarillo quedan en la zona segura`, () => {
      for (const q of CLAVES[p.id]) {
        const l = pinta(p, q * p.ms);
        const fuera = cuenta(l, (v, j) => ((v & ~EMISIVO) === PIEL || (v & ~EMISIVO) === Y) && (fil(j) < SEGURA_Y0 || fil(j) > SEGURA_Y1));
        expect(fuera, `${p.id} p=${q}`).toBe(0);
      }
    });
  }
  it('P1.1: la cabaña (su ventana encendida) queda en la zona segura al terminar el paneo', () => {
    const l = pinta(plano('P1.1'), 4000);
    expect(l.cam.y).toBe(0);
    expect(cuenta(l, (v, j) => (v & EMISIVO) !== 0 && fil(j) > 270 && fil(j) < 295 && col(j) > 80 && col(j) < 102)).toBeGreaterThan(10);
  });
});

describe('actos 0 y I: lo que cuenta cada plano', () => {
  it('P0.1: cuando los copos frenan, el cuadro se queda inmóvil (salvo el latido de la brasa y las luces del pecho)', () => {
    const a = pinta(plano('P0.1'), 3800), b = pinta(plano('P0.1'), 3999), c = pinta(plano('P0.1'), 3000);
    expect(cuenta(a, (v, j) => v !== b.pix[j] && !((v | b.pix[j]) & EMISIVO))).toBe(0);
    expect(cuenta(a, (v, j) => v !== c.pix[j])).toBeGreaterThan(20);
  });
  it('P0.2: ninguna luz sale del hueco (todo lo emisivo queda a menos de 45 px de su centro)', () => {
    for (let i = 0; i <= 20; i++) {
      const l = pinta(plano('P0.2'), i * 200);
      const fuera = cuenta(l, (v, j) => (v & EMISIVO) !== 0 && Math.hypot(col(j) - ENCUADRE_CLARO.cx, fil(j) - ENCUADRE_CLARO.cy) > 45);
      expect(fuera, `t=${i * 200}`).toBe(0);
    }
    const antes = pinta(plano('P0.2'), 400), dentro = pinta(plano('P0.2'), 3000);
    expect(cuenta(antes, v => (v & EMISIVO) !== 0)).toBeGreaterThan(2);          // la brasa y las tres luces
    expect(cuenta(dentro, v => (v & EMISIVO) !== 0)).toBeGreaterThan(900);       // el hueco de cerca, con la estampa (V15: dentro de la silueta, más chico)
  });
  it('P1.2: la niña todavía no lleva la bufanda; en P1.4 el amarillo aparece y se queda', () => {
    for (const q of [0.1, 0.5, 0.9]) expect(cuenta(pinta(plano('P1.2'), q * 5000), v => v === Y), `P1.2 p=${q}`).toBe(0);
    for (const q of [0.3, 0.5, 0.95]) expect(cuenta(pinta(plano('P1.4'), q * 5000), v => v === Y), `P1.4 p=${q}`).toBeGreaterThan(8);
  });
  it('P1.2 y P1.5: las sombras oscurecen la pared (más cuando la familia se junta)', () => {
    const oscuros = (id: string, t: number): number => {
      const l = pinta(plano(id), t);
      let n = 0;
      for (let y = 200; y < 330; y++) for (let x = 60; x < 165; x++) if (l.luz[y * ANCHO + x] <= 1) n++;
      return n;
    };
    expect(oscuros('P1.2', 4600)).toBeGreaterThan(oscuros('P1.2', 100) + 300);
    expect(oscuros('P1.5', 3500)).toBeGreaterThan(1500);
  });
  it('P1.5: la cámara sube y termina en 0; al final hay copos en la ventana', () => {
    const l = crearLienzo(), p = plano('P1.5');
    p.dibujar(l, 0, 0); expect(l.cam.y).toBeGreaterThan(20);
    p.dibujar(l, 4000, 1); expect(l.cam.y).toBe(0);
    const sin = pinta(p, 2600), con = pinta(p, 3600);
    expect(cuenta(con, (v, j) => v !== sin.pix[j] && col(j) >= 113 && col(j) < 147 && fil(j) >= 149 && fil(j) < 199)).toBeGreaterThan(0);
  });
});

describe('las tres estampas', () => {
  it('cuadroEstampa pinta siempre el mismo cuadro, deja la cámara en 0 y el recorte cae sobre las figuras', () => {
    for (const r of RECUERDOS) {
      const a = crearLienzo(), b = crearLienzo(), c = RECORTE_ESTAMPA[r];
      cuadroEstampa(a, r); cuadroEstampa(b, 'cena'); cuadroEstampa(b, r);
      expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j]), r).toBe(0);
      expect([a.cam.x, a.cam.y]).toEqual([0, 0]);
      expect(c.w).toBe(c.h);
      let luz = 0;
      for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) if (a.luz[y * ANCHO + x] >= 3 && a.pix[y * ANCHO + x] !== idx('k')) luz++;
      expect(luz / (c.w * c.h), r).toBeGreaterThan(0.15);
      expect(fuenteEstampa(r)).toBe(fuenteEstampa(r));
    }
  });
  it('en la estampa de la bufanda hay amarillo; en la del conejo, no', () => {
    const en = (r: 'conejo' | 'bufanda'): number => {
      const f = fuenteEstampa(r), c = RECORTE_ESTAMPA[r];
      return cuenta(f, (v, j) => v === Y && col(j) >= c.x && col(j) < c.x + c.w && fil(j) >= c.y && fil(j) < c.y + c.h);
    };
    expect(en('bufanda')).toBeGreaterThan(8);
    expect(en('conejo')).toBe(0);
  });
});

describe('actos 0 y I: reglas', () => {
  const dir = join(__dirname, '../../../src/cinematica/planos');
  const mios = readdirSync(dir).filter(f => /^acto[01](_\w+)?\.ts$/.test(f));
  it('archivos de 200 líneas como máximo, sin azar del sistema, fechas ni texto', () => {
    expect(mios.length).toBeGreaterThanOrEqual(6);
    for (const f of mios) {
      const txt = readFileSync(join(dir, f), 'utf8');
      expect(txt.split('\n').length, f).toBeLessThanOrEqual(200);
      expect(/Math\.random|Date\.|fillText|performance\.now/.test(txt), f).toBe(false);
    }
  });
  it('los FALTA están contados (cada uno lleva su pedido en docs/informes-v4/V12a.md; V15 lote 11 resolvió el de P1.4)', () => {
    const n = mios.reduce((s, f) => s + (readFileSync(join(dir, f), 'utf8').match(/\/\/ FALTA:/g) ?? []).length, 0);
    expect(n).toBe(0);
  });
  it('presupuesto: 300 cuadros repartidos por los dos actos, media de menos de 4 ms (la prueba deja holgura ×2)', () => {
    const l = crearLienzo();
    for (const p of PLANOS) pinta(p, 100, l);
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) { const p = PLANOS[i % PLANOS.length]; pinta(p, (((i * 37) % 100) / 100) * p.ms, l); }
    const media = (performance.now() - t0) / 300;
    console.log(`V12a presupuesto: ${media.toFixed(2)} ms por cuadro`);
    expect(media).toBeLessThan(8);
  });
});
