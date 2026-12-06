// V15 lote 10 · los contraplanos (P6.2–P6.7) en cerrado: lo que acto6.test.ts no cabía en sus 200 líneas.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ultimoAliento, VIDA_VAHO } from '../../../src/cinematica/efectos/vaho_humo';
import { ACTO_6, CLAVES_6A } from '../../../src/cinematica/planos/acto6';
import { G62, PULSO_62 } from '../../../src/cinematica/planos/acto6_a';
import { encuadreP63, escenaP63, G63 } from '../../../src/cinematica/planos/acto6_a2';
import { G64 } from '../../../src/cinematica/planos/acto6_a3';
import { acaba, BOCADO, SALTOS } from '../../../src/cinematica/planos/acto6_a4';
import { G67 } from '../../../src/cinematica/planos/acto6_a5';
import { VIN } from '../../../src/cinematica/planos/acto6_a_comun';

const L = crearLienzo();
const pinta = (p: Plano, t: number): Lienzo => { limpiar(L, 0, 4); L.cam.x = 0; L.cam.y = 0; p.dibujar(L, t, t / p.ms); return L; };
const plano = (id: string): Plano => ACTO_6.find(p => p.id === id)!;
const K = idx('k'), CLAROS = new Set([idx('j'), idx('a'), idx('f'), idx('x')]);
/** En y 90–360: sin `marco`, las filas con alguna racha de ≥ `largo` px que cumplen `es`; con `marco`, los px de esas rachas con k a los dos lados. */
const rachas = (l: Lienzo, es: (v: number) => boolean, largo: number, marco = false): number => {
  let n = 0;
  for (let y = 90, f = y * ANCHO; y < 360; y++, f += ANCHO) for (let x = 0, e = 0; x < ANCHO; x = Math.max(e, x + 1)) {   // x salta al final de cada racha
    for (e = x; e < ANCHO && es(l.pix[f + e]); e++);
    if (e - x < largo) continue;
    if (!marco) { n++; break; }
    if (l.pix[f + x - 1] === K && l.pix[f + e] === K) n += e - x;
  }
  return n;
};
/** La racha de k más larga entre las filas y0 e y1 de pantalla. */
const masLarga = (l: Lienzo, y0: number, y1: number): number => {
  let m = 0;
  for (let y = y0; y < y1; y++) for (let x = 0, r = 0; x < ANCHO; x++) { r = l.pix[y * ANCHO + x] === K ? r + 1 : 0; m = Math.max(m, r); }
  return m;
};

describe('V15 lote 10: las claves', () => {
  it('V15: las claves de P6.1–P6.7 van también en el plano (ms), fuera de los últimos 600 ms y de las aperturas de la viñeta', () => {
    for (const p of ACTO_6.slice(0, 6)) {
      expect(p.claves, p.id).toEqual(CLAVES_6A[p.id].map(q => Math.round(q * p.ms)));
      for (const c of p.claves!) expect(c, p.id).toBeLessThanOrEqual(p.ms - 600);
    }
    expect(plano('P6.2').claves![0]).toBeGreaterThanOrEqual(G62.abre);
    expect(plano('P6.7').claves![2]).toBeLessThanOrEqual(G67.abre[0]);
  });
});

describe('V15 lote 10: P6.2 en cerrado (A9, B13)', () => {
  it('P6.2 abre en general ≤ 1,5 s y corta a cerrado: la figura, a gatas y tendida, da rachas de negro de ≥ 40 px', () => {
    expect(G62.cerrado).toBeLessThanOrEqual(1500);
    expect(masLarga(pinta(plano('P6.2'), G62.cerrado - 400), 230, 320)).toBeLessThan(34);
    for (const t of [2400, 3600, 5100]) expect(masLarga(pinta(plano('P6.2'), t), 230, 320), String(t)).toBeGreaterThanOrEqual(40);
  });
  it('P6.2: el vaho de la niña es nube (≥ 16 px de pantalla, junto a negro) en el vidrio, y entre vaho y vaho el vidrio se queda limpio', () => {
    // el vidrio de la ventana (x 85–98, y 275–288 del mundo) en el cerrado ×2 alrededor de (112, 304)
    const enVidrio = (j: number): boolean => j % ANCHO >= 49 && j % ANCHO < 75 && Math.floor(j / ANCHO) >= 166 && Math.floor(j / ANCHO) < 192;
    const vaho = (t: number): [number, number] => {
      const l = pinta(plano('P6.2'), t);
      let n = 0, k = 0;
      l.pix.forEach((v, j) => { if (enVidrio(j) && CLAROS.has(v)) { n++; if ([1, -1, ANCHO, -ANCHO].some(d => l.pix[j + d] === K)) k++; } });
      return [n, k];
    };
    const P = PULSO_62;
    let vistos = 0, apagados = 0, limpios = 0;
    for (let t = G62.cerrado; t < 5400; t += 40) {
      const tv = t - P.desfase, edad = tv - ultimoAliento(tv, P.vaho[0], P.vaho[1], P.dura), [n, k] = vaho(t);
      if (edad >= 150 && edad < 500) { expect(n, String(t)).toBeGreaterThanOrEqual(16); expect(k, String(t)).toBeGreaterThanOrEqual(6); vistos++; }
      if (edad >= VIDA_VAHO) { apagados++; if (n === 0) limpios++; }
    }
    expect(vistos).toBeGreaterThan(10);
    expect(limpios).toBeGreaterThanOrEqual(apagados * 0.8);                   // alguna raya de la ventisca puede cruzar el vidrio
    expect(apagados).toBeGreaterThan(10);
  });
});

describe('V15 lote 10: P6.3, el disfraz (B14; ronda 1: la transformación en cerrado)', () => {
  const OSCUROS = new Set([...'kpm'].map(c => idx(c)));                      // cuerpo, traje y sombra (no los copos ni el filo)
  /** El mismo cuadro sin la figura (`escenaP63(…, false)`) y con el mismo encuadre, general o cerrado: el fondo exacto. */
  const sinFigura = (t: number): Uint8Array => { limpiar(L, 0, 4); L.cam.x = 0; L.cam.y = 0; escenaP63(L, t, false); encuadreP63(L, t); return L.pix.slice(); };
  it('P6.3: la sombra sale de sus pies: de que hunde las manos a que se endereza, figura, sombra y venado son UNA sola mancha', () => {
    const visto = new Uint8Array(L.pix.length), VECINOS = [1, -1, ANCHO, -ANCHO, ANCHO + 1, ANCHO - 1, 1 - ANCHO, -1 - ANCHO];
    for (const t of [G63.hunde + 200, G63.alza[0] + 200, G63.alza[1] - 50, ...G63.envuelve.map(e => e + 150)]) {
      const fondo = sinFigura(t), l = pinta(plano('P6.3'), t), x2 = t >= G63.cerrado[0] && t < G63.cerrado[1];
      // lo oscuro de la figura y lo oscuro del fondo que toca (donde la sombra pasa por un tronco del mismo color, no hay
      // diferencia que ver); cada mancha cuenta por sus px PROPIOS (los que cambian con la figura)
      const oscura = (j: number): boolean => j >= 90 * ANCHO && j < 360 * ANCHO && OSCUROS.has(l.pix[j]) && (l.pix[j] !== fondo[j] || OSCUROS.has(fondo[j]));
      visto.fill(0);
      let manchas = 0;
      for (let j0 = 0; j0 < fondo.length; j0++) {
        if (visto[j0] || !oscura(j0) || l.pix[j0] === fondo[j0]) continue;
        const pila = [j0]; let propios = 0; visto[j0] = 1;
        while (pila.length) { const j = pila.pop()!; if (l.pix[j] !== fondo[j]) propios++; for (const d of VECINOS) if (!visto[j + d] && oscura(j + d)) { visto[j + d] = 1; pila.push(j + d); } }
        if (propios >= (x2 ? 160 : 40)) manchas++;                         // los trozos de pelo que separa la cara pálida no cuentan (×4 en cerrado)
      }
      expect(manchas, String(t)).toBe(1);
    }
  });
  it('P6.3 (ronda 1): abre en general ≤ 1,5 s y corta a cerrado ×2 para la sombra que sube y se vuelve venado; los golpes, en general con la puerta', () => {
    const [c0, c1] = G63.cerrado;
    expect(c0).toBeLessThanOrEqual(1500); expect(c0).toBeGreaterThan(G63.hunde); expect(c0).toBeLessThanOrEqual(G63.alza[0]);
    expect(c1).toBeGreaterThanOrEqual(G63.estira[2] + 300); expect(c1).toBeLessThanOrEqual(G63.golpes[0] - 200);
    /** Alto en pantalla de la figura (filas con px suyos) y cuántos px suyos caen en el filo de la viñeta (cortados). */
    const mide = (t: number): { alto: number; filo: number } => {
      const fondo = sinFigura(t), l = pinta(plano('P6.3'), t);
      let y0 = 999, y1 = -1, filo = 0;
      l.pix.forEach((v, j) => {
        if (v === fondo[j] || !OSCUROS.has(v)) return;
        const y = Math.floor(j / ANCHO); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        if (Math.hypot((j % ANCHO) - VIN.x, ((y - VIN.y) * VIN.rx) / VIN.ry) > VIN.rx - 12) filo++;
      });
      return { alto: y1 - y0 + 1, filo };
    };
    expect(mide(c1 - 100).alto).toBeGreaterThan(160);                                            // de pie, con el venado: ×2
    expect(mide(c1 + 50).alto).toBeLessThan(110);                                                // en general, la mitad
    for (const t of [G63.alza[0] + 200, ...G63.envuelve.map(e => e + 150), ...G63.estira.map(e => e + 150)]) expect(mide(t).filo, String(t)).toBe(0);
  });
});

describe('V15 lote 10: P6.4 en cerrado (R14)', () => {
  it('P6.4: abre en general y bebe en cerrado (×2): el visitante, grande, da más de 70 filas de saco (rachas de 14 k) en pantalla', () => {
    const filas = (t: number): number => rachas(pinta(plano('P6.4'), t), v => v === K, 14);
    expect(filas(G64.bebe + 100)).toBeGreaterThan(70);
    expect(filas(G64.cerrado - 100)).toBeLessThan(40);
    expect(G64.cerrado).toBeLessThanOrEqual(1500);                       // general ≤ 1,5 s (F1)
  });
  it('P6.4: el vaso es claro contra el saco negro: agarrado al pecho suma más de 60 px claros entre negro que ya en el suelo', () => {
    const entreSaco = (t: number): number => rachas(pinta(plano('P6.4'), t), v => CLAROS.has(v), 4, true);
    expect(entreSaco(G64.cerrado + 150) - entreSaco(G64.tirita + 600)).toBeGreaterThan(60);
  });
});

describe('V15 lote 10 (B15) y V15 corta A: P6.7 en cerrado, la silueta contra la lumbre', () => {
  const NIEBLA = new Set([idx('j'), idx('a')]);
  const cuenta = (l: Lienzo, si: (v: number, j: number) => boolean): number => l.pix.reduce((n, v, j) => n + (si(v, j) ? 1 : 0), 0);
  it('P6.7 dura 6 s: la viñeta se abre en sus últimos 1 000 ms, no antes', () => {
    expect(plano('P6.7').ms).toBe(6000);
    expect(G67.abre[0]).toBeGreaterThanOrEqual(4900); expect(G67.abre[1]).toBeLessThanOrEqual(5900);
  });
  it('V15 corta A: P6.7 va en cerrado ×2 (bloques de 2 × 2 dentro del óvalo) y la pared gris de niebla ya no está en cuadro', () => {
    for (const t of [G67.mano[1] + 200, G67.tiron[1] + 200, G67.espera + 300]) {
      const l = pinta(plano('P6.7'), t);
      let n = 0, m = 0;
      for (let y = 180; y < 270; y += 2) for (let x = 41; x < 165; x += 2, m++) { const i = y * ANCHO + x; if (l.pix[i] === l.pix[i + 1] && l.pix[i] === l.pix[i + ANCHO]) n++; }
      expect(n / m, `t=${t}`).toBe(1);
      expect(cuenta(l, (v, j) => j % ANCHO >= 140 && j % ANCHO < 200 && j >= 150 * ANCHO && j < 300 * ANCHO && NIEBLA.has(v)), `t=${t}`).toBeLessThan(600);
    }
  });
  it('V15 corta A: con la lumbre prendida, la figura es silueta negra contra lo iluminado (más de 120 px de su borde tocan luz ≥ 3)', () => {
    for (const t of [G67.sopla[1] + 300, G67.tiron[1] + 200, G67.espera + 300]) {
      const l = pinta(plano('P6.7'), t);
      expect(cuenta(l, (v, j) => v === K && [1, -1, ANCHO, -ANCHO].some(d => l.pix[j + d] !== K && (l.pix[j + d] & EMISIVO) === 0 && l.luz[j + d] >= 3)), `t=${t}`).toBeGreaterThan(120);
    }
  });
  it('P6.7: al llenar la pantalla, el suelo sigue hasta abajo (no asoma la franja sin pintar)', () => {
    const l = pinta(plano('P6.7'), plano('P6.7').ms - 1);
    expect(cuenta(l, (v, j) => j >= 400 * ANCHO && v === idx('Q'))).toBe(0);
  });
});

describe('V15 lote 10 ronda 1: P6.6, el plato y los bocados (O10)', () => {
  const emi = (c: string): number => idx(c) | EMISIVO, PLATO = new Set([emi('j'), emi('a')]), ORO = new Set([emi('t'), emi('y'), emi('o')]);
  const cuerpo = (l: Lienzo, y: number): boolean => { for (let x = 20, r = 0; x < 120; x++) if ((r = l.pix[y * ANCHO + x] === K ? r + 1 : 0) >= 6) return true; return false; };
  /** En pantalla: la caja del plato (px j/a emisivos a la izquierda de x 140), su fila de arriba, el oro dentro de la caja y la figura (filas con 6 k seguidos). */
  const mira = (t: number) => {
    const l = pinta(plano('P6.6'), t), o = { y0: 999, y1: -1, x0: 999, x1: -1, arriba: 0, oro: 0, cabeza: 999, pies: -1 };
    for (let y = 90; y < 360; y++) {
      if (cuerpo(l, y)) { o.cabeza = Math.min(o.cabeza, y); o.pies = y; }
      for (let x = 0; x < 140; x++) if (PLATO.has(l.pix[y * ANCHO + x])) { o.y0 = Math.min(o.y0, y); o.y1 = y; o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); if (y === o.y0) o.arriba++; }
    }
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) if (ORO.has(l.pix[y * ANCHO + x])) o.oro++;
    return o;
  };
  it('P6.6: en cerrado ×2 la figura sentada mide ≥ 70 px de pantalla, y el plato es un óvalo claro de ≥ 24 × 10 px (no una barra)', () => {
    const o = mira(1000);
    expect(o.pies - o.cabeza + 1).toBeGreaterThanOrEqual(70);
    expect(o.x1 - o.x0 + 1).toBeGreaterThanOrEqual(24); expect(o.y1 - o.y0 + 1).toBeGreaterThanOrEqual(10);
    expect(o.arriba).toBeLessThanOrEqual(o.x1 - o.x0 + 1 - 8);                                   // redondo: arriba es más estrecho
  });
  it('P6.6: la luz ENTRA en el plato y él se la come a bocados: sube el plato a la boca, la cabeza baja una vez por bocado y el oro se acaba', () => {
    expect(mira(1000).oro).toBeLessThan(20);                                                       // antes de que llegue la luz, el plato está vacío
    for (const s of SALTOS.slice(0, 2)) {
      expect(s.bocados, String(s.cual)).toBeGreaterThanOrEqual(2); expect(s.bocados).toBeLessThanOrEqual(3);
      const lleno = mira(s.desde + s.posa + 50), quieto = mira(s.desde + s.come - 30);
      expect(lleno.oro, String(s.cual)).toBeGreaterThan(100);
      let baja = 0, antes = mira(s.desde + s.come);
      for (let e = s.come + 20; e < acaba(s); e += 20) {
        const o = mira(s.desde + e);
        expect(o.y0, `${s.cual} ${e}`).toBeLessThanOrEqual(quieto.y0 - 12);                         // el plato, en la boca
        if (o.cabeza > antes.cabeza + 3) baja++;
        antes = o;
      }
      expect(baja, String(s.cual)).toBe(s.bocados);
      const oros = Array.from({ length: s.bocados }, (_, i) => mira(s.desde + s.come + 2 * i * BOCADO + 70).oro);
      for (let i = 1; i < oros.length; i++) expect(oros[i], `${s.cual} bocado ${i}`).toBeLessThan(oros[i - 1] - 10);
      expect(mira(s.desde + acaba(s) + 300).oro, String(s.cual)).toBeLessThan(lleno.oro - 80);
    }
  });
});
