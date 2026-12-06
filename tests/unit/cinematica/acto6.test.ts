// Acto VI-a (encargo V12f): P6.1–P6.7, la vuelta al claro y los contraplanos del hombre de negro.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ultimoAliento } from '../../../src/cinematica/efectos/vaho_humo';
import { ACTO_6, CLAVES_6A } from '../../../src/cinematica/planos/acto6';
import { G61, G62, PULSO_62 } from '../../../src/cinematica/planos/acto6_a';
import { G63 } from '../../../src/cinematica/planos/acto6_a2';
import { G64 } from '../../../src/cinematica/planos/acto6_a3';
import { acaba, HILO_ENTRA, radioEstampa, SALTOS } from '../../../src/cinematica/planos/acto6_a4';
import { G67 } from '../../../src/cinematica/planos/acto6_a5';
import { VIN } from '../../../src/cinematica/planos/acto6_a_comun';
import { TIEMPOS } from '../../../src/cinematica/planos/tiempos';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_6.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const emi = (c: string): number => idx(c) | EMISIVO;
const Y = idx('y'), PIEL = idx('s'), NEGRO = emi('k'), BLANCO = emi('j'), TOTAL = ANCHO * 448;
const MIOS = ACTO_6.slice(0, 6), VINETA = ['P6.2', 'P6.3', 'P6.4', 'P6.6', 'P6.7'];
/** Fuera del óvalo de la viñeta de radio horizontal `r` (el vertical, en proporción 140 / 100). */
const lejos = (j: number, r: number): boolean => Math.hypot(col(j) - VIN.x, ((fil(j) - VIN.y) * VIN.rx) / VIN.ry) > r;

describe('acto VI-a: la tabla', () => {
  it('el acto trae sus 10 filas en orden, con duración y salida sin tocar; los 6 planos de V12f suman 33 s (V15: P6.5 retirado y, en V15 corta A, borrado; P6.7 en 6)', () => {
    const tabla = TIEMPOS.filter(t => t.acto === 6);
    expect(ACTO_6.map(p => p.id)).toEqual(tabla.map(t => t.id));
    expect(ACTO_6.some(p => p.id === 'P6.5')).toBe(false);
    ACTO_6.forEach((p, i) => { expect(p.ms, p.id).toBe(tabla[i].ms); expect(p.salida, p.id).toEqual(tabla[i].salida); });
    expect(MIOS.map(p => p.id)).toEqual(['P6.1', ...VINETA]);
    expect(MIOS.reduce((n, p) => n + p.ms, 0)).toBe(33000);
    expect(plano('P6.1').ambiente).toBe('claro');
    for (const id of VINETA) expect(plano(id).ambiente, id).toBe('ascua');
  });
  it('cada plano declara 2 o 3 instantes clave; P6.3 marca tres golpes cada 500 ms, como P2.7', () => {
    for (const p of MIOS) { expect(CLAVES_6A[p.id].length, p.id).toBeGreaterThanOrEqual(2); expect(CLAVES_6A[p.id].length, p.id).toBeLessThanOrEqual(3); }
    expect(plano('P6.3').sonidos).toEqual(G63.golpes.map(e => ({ en: e, id: 'golpe' })));
    expect(G63.golpes[1] - G63.golpes[0]).toBe(500); expect(G63.golpes[2] - G63.golpes[1]).toBe(500);
  });
});

describe('acto VI-a: cada plano', () => {
  for (const p of MIOS) {
    it(`${p.id}: humo en p = 0, 0,5 y 1 (pinta más del 60 %), es determinista y deja la cámara en 0`, () => {
      const otro = crearLienzo();
      for (const q of [0, 0.5, 1]) {
        const a = pinta(p, q * p.ms);
        expect(cuenta(a, v => v !== 0) / a.pix.length, `${p.id} p=${q}`).toBeGreaterThan(0.6);
        expect([a.cam.x, a.cam.y], p.id).toEqual([0, 0]);
        pinta(p, 0.37 * p.ms, otro);                                  // otro instante en medio: no debe quedar estado
        const b = pinta(p, q * p.ms, otro);
        expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j]), `${p.id} p=${q}`).toBe(0);
      }
    });
    it(`${p.id}: en los instantes clave, la piel y el amarillo quedan en la zona segura`, () => {
      for (const q of CLAVES_6A[p.id]) {
        const l = pinta(p, q * p.ms);
        const fuera = cuenta(l, (v, j) => ((v & ~EMISIVO) === PIEL || (v & ~EMISIVO) === Y) && (fil(j) < SEGURA_Y0 || fil(j) > SEGURA_Y1));
        expect(fuera, `${p.id} p=${q}`).toBe(0);
      }
    });
  }
  it('presupuesto: 300 cuadros repartidos por los 7 planos, media por debajo de 12 ms con la máquina cargada (meta en Node: 4)', () => {
    const l = crearLienzo();
    for (const p of MIOS) pinta(p, 0.5 * p.ms, l);                    // calienta (fuentes de estampa, sprites)
    const t0 = performance.now();
    let n = 0;
    for (const p of MIOS) for (let k = 0; k < 43; k++, n++) pinta(p, (k / 43) * p.ms, l);
    const media = (performance.now() - t0) / n;
    console.log(`acto VI-a: ${n} cuadros, media ${media.toFixed(2)} ms`);
    expect(media).toBeLessThan(12);
  });
});

describe('acto VI-a: lo que cuenta cada plano', () => {
  it('P6.1 abre desde blanco (velo de 400 ms) y a los 2 s corta al encuadre de P0.2', () => {
    expect(G61.velo).toBe(400);
    expect(cuenta(pinta(plano('P6.1'), 0), v => v === BLANCO)).toBe(TOTAL);
    expect(cuenta(pinta(plano('P6.1'), 200), v => v === BLANCO)).toBeGreaterThan(TOTAL * 0.3);
    expect(cuenta(pinta(plano('P6.1'), 450), v => v === BLANCO)).toBeLessThan(TOTAL * 0.02);
    const a = pinta(plano('P6.1'), G61.corte - 1), b = pinta(plano('P6.1'), G61.corte);
    expect(cuenta(a, (v, j) => v !== b.pix[j])).toBeGreaterThan(TOTAL * 0.3);
  });
  it('P6.2–P6.7 van dentro de la MISMA viñeta: fuera del óvalo todo es negro', () => {
    for (const id of VINETA) {
      const l = pinta(plano(id), 0.5 * plano(id).ms);
      expect(cuenta(l, (v, j) => lejos(j, VIN.rx + 3) && v !== NEGRO), id).toBe(0);
      expect(cuenta(l, (v, j) => !lejos(j, VIN.rx - 20) && v !== NEGRO), id).toBeGreaterThan(8000);
    }
  });
  it('la viñeta es un óvalo de 100 × 140 centrado en y 224: hay imagen arriba (y 100–140) y abajo (y 320–350), negro más allá', () => {
    expect([VIN.x, VIN.y, VIN.rx, VIN.ry]).toEqual([103, 224, 100, 140]);
    for (const id of VINETA) {
      const l = pinta(plano(id), 0.5 * plano(id).ms);
      expect(cuenta(l, (v, j) => en(j, 60, 100, 147, 140) && v !== NEGRO), id).toBeGreaterThan(2000);
      expect(cuenta(l, (v, j) => en(j, 60, 320, 147, 350) && v !== NEGRO), id).toBeGreaterThan(1500);
      expect(cuenta(l, (v, j) => (fil(j) < 80 || fil(j) > 368) && v !== NEGRO), id).toBe(0);
    }
  });
  it('P6.2: la viñeta nace cerrada (donde cerró el iris); P6.7: se abre hasta llenar la pantalla', () => {
    expect(cuenta(pinta(plano('P6.2'), 0), v => v !== NEGRO)).toBe(0);
    expect(cuenta(pinta(plano('P6.2'), G62.abre), (v, j) => !lejos(j, VIN.rx - 20) && v !== NEGRO)).toBeGreaterThan(8000);
    expect(cuenta(pinta(plano('P6.7'), G67.abre[1] - 1), (v, j) => lejos(j, VIN.rx + 3) && v !== NEGRO)).toBeGreaterThan(40000);
  });
  it('P6.2: brasa y vaho se apagan en paralelo, con periodos distintos y desfasados (nunca laten a la vez)', () => {
    const P = PULSO_62, golpes = (de: number, a: number, corre: number): number[] => {
      const r: number[] = [];
      for (let t = corre; t < 6000; t += 10) { const u = ultimoAliento(t - corre, de, a, P.dura) + corre; if (r[r.length - 1] !== u) r.push(u); }
      return r;
    };
    const b = golpes(P.brasa[0], P.brasa[1], 0), v = golpes(P.vaho[0], P.vaho[1], P.desfase);
    expect(P.brasa).toEqual([700, 1500]); expect(P.vaho).toEqual([900, 1600]); expect(P.desfase).not.toBe(0);
    for (const s of [b, v]) for (let i = 2; i < s.length; i++) expect(s[i] - s[i - 1]).toBeGreaterThan(s[i - 1] - s[i - 2]);   // cada vez más lentos
    for (const x of b) for (const y of v) expect(Math.abs(x - y), `${x} y ${y}`).toBeGreaterThanOrEqual(150);
    expect(b.length).not.toBe(v.length);
  });
  it('P6.3: la figura crece (de bulto a caballero) y la cámara se sacude con cada golpe', () => {
    const alto = (t: number): number => { const x = pinta(plano('P6.3'), t), y = pinta(plano('P6.3'), 100); return cuenta(x, (v, j) => en(j, 105, 196, 145, 252) && v !== y.pix[j] && v === idx('k')); };
    expect(alto(600)).toBeLessThan(60);                                // todavía es un bulto a ras de suelo (V15 r1: más cerca de la puerta)
    expect(alto(G63.cerrado[1] + 50)).toBeGreaterThan(400);           // ya es alto y de traje, ante la puerta (en general otra vez)
    const a = pinta(plano('P6.3'), G63.golpes[0] - 300), b = pinta(plano('P6.3'), G63.golpes[0] + 40);
    expect(cuenta(a, (v, j) => en(j, 150, 230, 200, 340) && v !== b.pix[j])).toBeGreaterThan(50);
  });
  it('P6.4: a solas tirita (12 por segundo, en cerrado); cuando el hombre se vuelve (en general) está quieto y derecho', () => {
    const caja = (t: number, d: number, x0: number, y0: number, x1: number, y1: number): number => {
      const b = pinta(plano('P6.4'), t + d); return cuenta(pinta(plano('P6.4'), t), (v, j) => en(j, x0, y0, x1, y1) && v !== b.pix[j]);
    };
    expect(caja(G64.tirita + 600, 83, 60, 190, 150, 310)).toBeGreaterThan(20);
    expect(caja(G64.vuelve + 400, 83, 46, 230, 100, 300)).toBe(0);
    expect(caja(G64.vuelve + 400, 249, 46, 230, 100, 300)).toBe(0);
  });
  it('P6.6 va en cerrado (×2): la figura sentada mide más de 60 px de alto en pantalla', () => {
    const l = pinta(plano('P6.6'), 1400);
    let filas = 0;                                                    // filas con cuerpo (≥ 10 px negros): los troncos no llegan
    for (let y = 90; y < 360; y++) { let n = 0; for (let x = 20; x < 120; x++) if (l.pix[y * ANCHO + x] === idx('k')) n++; if (n >= 10) filas++; }
    expect(filas).toBeGreaterThan(60);
  });
  it('P6.6 abre con lo de P6.5: el hilo dorado ya cruza la mitad derecha de la viñeta antes de que llegue la luz', () => {
    const l = pinta(plano('P6.6'), HILO_ENTRA[1] + 10), oro = new Set([emi('t'), emi('y'), emi('x'), emi('o')]);
    for (let x = 115; x < 185; x += 5) expect(l.pix.some((v, j) => col(j) === x && oro.has(v)), `columna ${x}`).toBe(true);
  });
  it('P6.6: el plato es claro y redondo, de más de 9 px de ancho en pantalla (V15 r1: blanco emisivo, no barra azulada)', () => {
    const l = pinta(plano('P6.6'), 1000);
    let mejor = 0;
    for (let y = 180; y < 270; y++) { let n = 0; for (let x = 20; x < 140; x++) { const j = y * ANCHO + x; n = l.pix[j] === BLANCO || l.pix[j] === emi('a') ? n + 1 : 0; mejor = Math.max(mejor, n); } }
    expect(mejor).toBeGreaterThanOrEqual(18);
  });
  it('P6.6: la brasa arde NARANJA al comer y se queda encendida hasta el salto (más en el primero que en el segundo; nada en el tercero); no alumbra la nieve', () => {
    const naranja = (t: number): number => cuenta(pinta(plano('P6.6'), t), (v, j) => en(j, 45, 195, 105, 255) && (v === emi('o') || v === emi('d')));
    const [s1, s2] = SALTOS;
    expect(naranja(acaba(s1) + 60)).toBeGreaterThan(naranja(s1.come - 300) + 30);
    expect(naranja(s1.hasta - 20)).toBeGreaterThan(100);                                           // sostenida hasta el corte
    expect(naranja(acaba(s1) + 60)).toBeGreaterThan(naranja(s2.desde + acaba(s2) + 60));
    expect(naranja(s2.desde + acaba(s2) + 60)).toBeGreaterThan(naranja(6900) + 10);
    const l = pinta(plano('P6.6'), acaba(s1) + 60);
    expect(cuenta(l, (v, j) => l.luz[j] >= 3 && v < EMISIVO && !lejos(j, VIN.rx - 20))).toBeLessThan(400);   // solo el plato
  });
  it('P6.6: las dos estampas se sostienen 1 s a radio ≥ 12 (24 px en cerrado); trajes 2 → 0, 2 → 1 y 2; brasa 3, 2, 1; la última luz es una gota', () => {
    expect(SALTOS.map(s => s.antes)).toEqual([2, 2, 2]); expect(SALTOS.map(s => s.traje)).toEqual([0, 1, 2]);
    expect(SALTOS.map(s => s.brasa)).toEqual([3, 2, 1]); expect(SALTOS.map(s => s.cual)).toEqual(['conejo', 'bufanda', null]); expect(SALTOS[2].hasta).toBe(7000);
    for (const s of SALTOS.slice(0, 2)) {
      let ms = 0;
      for (let e = 0; e < s.hasta - s.desde; e += 10) if (radioEstampa(s, e) >= 12) ms += 10;
      expect(ms, String(s.cual)).toBeGreaterThanOrEqual(1000);
      expect(acaba(s) + 150, String(s.cual)).toBeLessThanOrEqual(s.hasta - s.desde);              // y aún se le ve la brasa antes del salto
    }
    const oro = (t: number): number => cuenta(pinta(plano('P6.6'), t), v => v === emi('y') || v === emi('t') || v === emi('o'));
    expect(oro(1400)).toBeGreaterThan(oro(SALTOS[1].desde + 1000)); expect(oro(SALTOS[1].desde + 1000)).toBeGreaterThan(oro(SALTOS[2].desde + 300) + 600);
  });
  it('P6.7 (V15 corta A, en cerrado ×2): la lumbre prende soplando, y en cada tirón hay un hilo gris tenso (jala: las almas van HACIA ella)', () => {
    const fuego = (t: number): number => cuenta(pinta(plano('P6.7'), t), (v, j) => en(j, 60, 230, 140, 340) && (v === emi('y') || v === emi('t') || v === emi('o')));
    expect(fuego(100)).toBeLessThan(5); expect(fuego(G67.sopla[1] + 200)).toBeGreaterThan(160);      // ×2: el fuego, cuatro veces más grande
    const tenso = (t: number): number => cuenta(pinta(plano('P6.7'), t), v => v === emi('a'));   // el hombre (su barba, con color, es `a`) está fuera de cuadro
    expect(tenso(G67.tiron[0] - 100)).toBe(0);
    for (const t of G67.tiron) expect(tenso(t + 200), String(t)).toBeGreaterThan(40);
    const gris = (t: number): number => { const l = pinta(plano('P6.7'), t); let s = 0, n = 0; l.pix.forEach((v, j) => { if (v === idx('G') && en(j, 0, 110, 207, 260)) { s += col(j); n++; } }); return s / n; };
    expect(gris(G67.espera)).toBeLessThan(gris(G67.tiron[0] - 100) - 16);        // el centro de las tres almas se corrió a la izquierda, hacia ella
  });
});
