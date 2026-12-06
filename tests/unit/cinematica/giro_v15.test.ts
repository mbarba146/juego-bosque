// V15 lote 08 · el giro (P6.8–P6.11): lo que acto7.test.ts no cabía en sus 200 líneas. P6.9 en cerrado y partido.
// V15 corta A: P6.8 es el arrastre (él se aleja y el hilo, recto, la arrastra) y P6.9 abre con ella tendida.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import * as lazada from '../../../src/cinematica/detalles/d_lazada';
import { emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { CLAVES_6B, PLANOS_6B } from '../../../src/cinematica/planos/acto6_b';
import { G611 } from '../../../src/cinematica/planos/acto6_b2';
import { NEGRO_TRAS } from '../../../src/cinematica/planos/acto6_b1';
import { DOS_69, FIGURA_69, G69, PARTIDO_69, tensionP69, TIRON_69, TRAMO_69 } from '../../../src/cinematica/planos/acto6_b4';
import { arrastreP68, centroP68, CERRADO_68, G68, RESBALA, TIRA, TRAMO_68 } from '../../../src/cinematica/planos/acto6_b5';

const L = crearLienzo();
const pinta = (p: Plano, t: number): Lienzo => { limpiar(L, 0, 4); L.cam.x = 0; L.cam.y = 0; p.dibujar(L, t, t / p.ms); return L; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => PLANOS_6B.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const PIEL = idx('s'), K = idx('k'), ROJO = idx('e'), HILO = ['t', 'y', 'x', 'o'].map(c => emi(c));

describe('V15 lote 08: el giro', () => {
  it('V15: las claves de P6.8–P6.11 van también en el plano (ms) y caen fuera de los últimos 600 ms', () => {
    for (const p of PLANOS_6B) {
      expect(p.claves, p.id).toEqual(CLAVES_6B[p.id].map(q => Math.round(q * p.ms)));
      for (const c of p.claves!) expect(c, p.id).toBeLessThanOrEqual(p.ms - 600);
    }
  });
  // Del encuadre cerrado (×2 alrededor de f) al claro: la columna y la fila del mundo de un píxel de pantalla.
  const mx = (f: { cx: number }, j: number): number => f.cx + Math.floor((col(j) - 103) / 2);
  const my = (f: { cy: number }, j: number): number => f.cy + Math.floor((fil(j) - 224) / 2);
  /** Los píxeles de hilo (dorado o tenso) del tramo central de (ax, ay)–(bx, by): cuántos caen en la recta (≤ 3 px) y cuántos fuera. */
  const TENSO = [emi('x'), emi('y'), emi('w')];
  const enRecta = (l: Lienzo, ax: number, ay: number, bx: number, by: number): { dentro: number; fuera: number; claro: number } => {
    const largo = Math.hypot(bx - ax, by - ay), r = { dentro: 0, fuera: 0, claro: 0 };
    l.pix.forEach((v, j) => {
      if (!HILO.includes(v) && !TENSO.includes(v)) return;
      const x = col(j) + 0.5, y = fil(j) + 0.5, u = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (largo * largo);
      const d = Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / largo;
      if (u < 0.15 || u > 0.85 || d > 14) return;
      if (d <= 3) { r.dentro++; if (v === emi('x') || v === emi('w')) r.claro++; } else r.fuera++;
    });
    return r;
  };
  it('V15 corta A · P6.8: él se aleja dos pasos y el hilo, RECTO, la arrastra por la nieve ≥ 12 px hacia él (dos tirones)', () => {
    const p = plano('P6.8'), g = G68, a = arrastreP68(g.pasos[0] - 1);
    const x0 = a.negro, e0 = a.el, b = arrastreP68(g.para), x1 = b.negro, e1 = b.el;
    expect(e0).toBeGreaterThan(x0);                                                          // él, a la derecha de ella
    expect(e1 - e0).toBeGreaterThan(0); expect(x1 - x0).toBeGreaterThanOrEqual(12);        // él se aleja (+x) y ella va tras él (+x)
    expect(x1).toBe(NEGRO_TRAS);                                                             // y queda donde la esperan P6.9–P6.11
    // dos arrastres: entre el primero y el segundo, ella se queda quieta (las garras clavadas)
    const quieta = arrastreP68(g.pasos[1] + TIRA - 20).negro;
    expect(quieta - x0).toBeGreaterThanOrEqual(6); expect(x1 - quieta).toBeGreaterThanOrEqual(6);
    // durante el arrastre el hilo va tenso y RECTO, de su pecho a la muñeca de él (a través del cerrado ×2)
    for (const t of [0, 1].map(k => g.pasos[k] + (TIRA + RESBALA) / 2)) {
      const l = pinta(p, t), s = TRAMO_68, c = centroP68(t), cy = CERRADO_68.cy;
      expect(s.tenso, `t=${t}`).toBe(true);
      const X = (x: number): number => 103 + 2 * (x - c) + 1, Yp = (y: number): number => 224 + 2 * (y - cy) + 2;
      const r = enRecta(l, X(s.x0), Yp(s.y0), X(s.x1), Yp(s.y1)), largo = Math.hypot(X(s.x1) - X(s.x0), Yp(s.y1) - Yp(s.y0));
      expect(largo, `t=${t}`).toBeGreaterThan(60);
      expect(r.fuera, `t=${t}`).toBe(0); expect(r.dentro, `t=${t}`).toBeGreaterThan(0.7 * 2 * 0.7 * largo);
      expect(r.claro / r.dentro, `t=${t}`).toBeGreaterThan(0.4);
    }
    expect((pinta(p, g.hilo[1] + 50), TRAMO_68.tenso)).toBe(false);                          // antes de dar el paso, flojo
  });
  it('P6.9: tira de su hilo a dos manos y el tramo pecho–puños va RECTO; en el detalle tira dos veces y no sale', () => {
    const p = plano('P6.9'), F = FIGURA_69, X = (x: number): number => 103 + 2 * (x - F.cx) + 1, Yp = (y: number): number => 224 + 2 * (y - F.cy) + 2;
    expect(G69.tiron + TIRON_69[4]).toBeLessThanOrEqual(G69.raiz[0]);
    const t = G69.tiron + (TIRON_69[2] + TIRON_69[3]) / 2, l = pinta(p, t), s = TRAMO_69;
    expect(s.tenso).toBe(true);
    const r = enRecta(l, X(s.x0), Yp(s.y0), X(s.x1), Yp(s.y1));
    expect(r.fuera).toBe(0); expect(r.dentro).toBeGreaterThan(8);
    expect((pinta(p, 500), TRAMO_69.tenso)).toBe(false);                                     // tendida, el hilo no se tensa
    // el detalle: la tensión sube a 1, afloja y vuelve a 1 (dos tirones)
    const ts = Array.from({ length: 29 }, (_, i) => tensionP69(i * 50));
    expect(Math.max(...ts.slice(0, 12))).toBe(1); expect(Math.min(...ts.slice(12, 20))).toBeLessThan(0.5); expect(ts[28]).toBe(1);
    expect(G69.raiz[1] - G69.raiz[0]).toBeGreaterThanOrEqual(1200);
  });
  it('V15 corta A · d_raiz con `manos` (P6.9): dos puños negros agarran el hilo fuera del pecho y tirando se van hacia fuera; las raíces, quietas', () => {
    const raiz = (tension: number, manos = false): Lienzo => { const l = crearLienzo(); limpiar(l, 0, 4); lazada.dibujar(l, 0, { vista: 'raiz', tension, manos }); return l; };
    const B = lazada.ANCLAS.brasa, ORO_R = ['y', 't', 'o', 'x'].map(emi), lejos = (i: number): boolean => Math.hypot(col(i) - B.x, fil(i) - B.y) > 30;
    const sin = raiz(1), con = raiz(1, true);
    const negro = (l: Lienzo, x0: number): number => cuenta(l, (v, i) => v === K && col(i) >= x0 && Math.abs(fil(i) - 197) < 8);
    expect(negro(con, 140) - negro(sin, 140)).toBeGreaterThan(150);                         // los puños, sobre el hilo y fuera del cuerpo
    const flojo = raiz(0.5, true);
    expect(negro(con, 180)).toBeGreaterThan(negro(flojo, 180));                             // tirando, el de delante se va hacia fuera
    expect(cuenta(con, (v, i) => ORO_R.includes(sin.pix[i]) && lejos(i) && v !== sin.pix[i] && col(i) < 110)).toBe(0);
  });
  it('P6.9: cuadro partido de 1,2 s, raya en t = 3,6 s: arriba el aro suelto; abajo el pecho negro con su hilo', () => {
    const p = plano('P6.9'), c = PARTIDO_69.corte, KE = emi('k');
    expect(G69.partido[1] - G69.partido[0]).toBe(1200);
    const raya = (t: number): number => { const l = pinta(p, t); let n = 0; for (let x = 0; x < ANCHO; x++) if (l.pix[c * ANCHO + x] === KE && l.pix[(c + 1) * ANCHO + x] === KE) n++; return n; };
    expect(raya(3600)).toBe(ANCHO);
    expect(raya(G69.partido[0] - 100)).toBeLessThan(ANCHO / 2); expect(raya(G69.partido[1] + 100)).toBeLessThan(ANCHO / 2);
    const l = pinta(p, 3600);
    expect(cuenta(l, (v, j) => HILO.includes(v) && fil(j) < c)).toBeGreaterThan(80);
    expect(cuenta(l, (v, j) => (v & ~EMISIVO) === K && fil(j) > c + 1) / (ANCHO * (448 - c - 2))).toBeGreaterThan(0.35);
  });
  it('P6.9: la mano tendida llega más lejos que el cuerpo quieto; él la mira y acaba vuelto a la derecha, de espaldas a ella', () => {
    const p = plano('P6.9');
    const alcance = (t: number, f: { cx: number; cy: number }): number => { let m = 0; pinta(p, t).pix.forEach((v, j) => { const x = mx(f, j), y = my(f, j); if (v === K && x >= 40 && x < 128 && y >= 327 && y < 349 && x > m) m = x; }); return m; };
    expect(alcance(G69.mira + 200, DOS_69)).toBeGreaterThan(alcance(G69.alza[1] + 100, FIGURA_69) + 10);   // de rodillas, quieta
    const cara = (t: number): number => { let n = 0, sx = 0; pinta(p, t).pix.forEach((v, j) => { const x = mx(DOS_69, j), y = my(DOS_69, j); if (v === PIEL && x >= 128 && y >= 284 && y < 308) { n++; sx += x; } }); return sx / n; };
    expect(cara(G69.vuelta[2] + 200)).toBeGreaterThan(cara(G69.mira + 200) + 2);
  });
  it('P6.11 (V15 ronda 1): la mancha vacía y la muñeca van en CERRADO ×2 por corte, con la mancha, el aro y él entero', () => {
    const p = plano('P6.11'), g = G611;
    expect(g.corte).toBeLessThan(g.deshace[0]); expect(g.corte).toBeLessThanOrEqual(1500);   // corta antes de deshacerse
    expect(g.sur[0]).toBeGreaterThanOrEqual(g.muneca[2] + 300); expect(p.ms - g.sur[0]).toBeLessThanOrEqual(1500);
    // ×2 por corte: cada píxel de pantalla es un bloque de 2×2 entero en todo el cerrado, y en el general no
    const doble = (t: number): number => { const l = pinta(p, t); let n = 0, m = 0; for (let y = 150; y < 300; y += 2) for (let x = 1; x < 205; x += 2, m++) { const i = y * ANCHO + x; if (l.pix[i] === l.pix[i + 1] && l.pix[i] === l.pix[i + ANCHO]) n++; } return n / m; };
    for (const t of [g.corte + 20, g.vacia[0] + 500, g.muneca[2] + 100, g.sur[0] - 20]) expect(doble(t), `t=${t}`).toBe(1);
    for (const t of [g.corte - 20, g.sur[0] + 20]) expect(doble(t), `t=${t}`).toBeLessThan(0.95);
    for (const t of [g.vacia[0] + 500, g.muneca[2] + 100]) {
      const l = pinta(p, t), mancha = cuenta(l, (v, j) => (v === idx('q') || v === idx('i')) && en(j, 0, 268, 80, 306));
      expect(mancha, `mancha t=${t}`).toBeGreaterThan(400);
      expect(cuenta(l, v => v === PIEL), `t=${t}`).toBeGreaterThan(20);                      // cabeza y mano, entre y 150 y y 300
      expect(cuenta(l, (v, j) => v === PIEL && (fil(j) < 150 || fil(j) > 300)), `t=${t}`).toBe(0);
      expect(cuenta(l, v => v === ROJO), `t=${t}`).toBeGreaterThan(200);                     // él, entero: la espalda no toca el borde
      expect(cuenta(l, (v, j) => v === ROJO && col(j) >= ANCHO - 2), `t=${t}`).toBe(0);
    }
  });
});
