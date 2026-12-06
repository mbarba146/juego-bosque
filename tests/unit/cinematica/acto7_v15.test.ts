// V15 lote 11: el montaje del acto VII (P7.1–P7.6) con las piezas nuevas. Lo que debe entender el espectador:
// sale atravesando la niebla; la mujer de la bufanda es su hija; se abrazan y se van; ella toca la cruz, él se
// quita el gorro. Las pruebas viejas del acto siguen en acto7.test.ts.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ACTO_4 } from '../../../src/cinematica/planos/acto4';
import { ACTO_7 } from '../../../src/cinematica/planos/acto7';
import { G72, LAZADA } from '../../../src/cinematica/planos/acto7_a';
import { CERRADO_73, G73, SUR } from '../../../src/cinematica/planos/acto7_b';
import { CERRADO_75, G75 } from '../../../src/cinematica/planos/acto7_c';
import { CERRADO_76, CIMA_CRUZ, G76, PARADA_76, TUMBA_76 } from '../../../src/cinematica/planos/acto7_d';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const plano = (id: string): Plano => ACTO_7.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
/** Cuántos píxeles de la clave `c` (con o sin el bit emisivo) hay en el rectángulo de pantalla [x0, x1) × [y0, y1). */
const cuantos = (l: Lienzo, c: string, x0: number, y0: number, x1: number, y1: number): number =>
  l.pix.reduce((n, v, j) => n + ((v & ~EMISIVO) === idx(c) && col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1 ? 1 : 0), 0);
/** Un rectángulo del MUNDO visto en el cerrado ×2 de P7.6: (x, y) → (103 + 2(x − cx), 224 + 2(y − cy)). */
const cerrado = (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => {
  const c = CERRADO_76;
  return [103 + 2 * (x0 - c.cx), 224 + 2 * (y0 - c.cy), 103 + 2 * (x1 - c.cx), 224 + 2 * (y1 - c.cy)];
};

describe('V15 lote 11 · P7.6: la tumba grande, los dos gestos y se van', () => {
  const p = plano('P7.6');
  it('abre en general ≤ 1,5 s, actúa en cerrado ×2 con cabeza y mano entre y 150 y 300, y la tumba va más abajo que sus pies', () => {
    expect(G76.cerrado[0]).toBeLessThanOrEqual(1500);
    expect(G76.cerrado[0]).toBeGreaterThanOrEqual(G76.paran);                         // el cerrado empieza con los dos ya parados
    const cabeza = 224 + 2 * (PARADA_76.ellaY - 58 - CERRADO_76.cy), mano = 224 + 2 * (CIMA_CRUZ.y - CERRADO_76.cy);
    for (const y of [cabeza, mano]) { expect(y).toBeGreaterThanOrEqual(150); expect(y).toBeLessThanOrEqual(300); }
    expect(TUMBA_76.y).toBeGreaterThan(Math.max(PARADA_76.ellaY, PARADA_76.elY) + 15);    // primer término: su pie, más abajo
    const bufanda = (t: number): number => cuantos(pinta(p, t), 'y', 0, 0, 207, 448);           // ×2 = el cuádruple de píxeles
    expect(bufanda(G76.cerrado[0] + 200)).toBeGreaterThan(3 * bufanda(G76.cerrado[0] - 100));
    expect(bufanda(G76.cerrado[1] + 100)).toBeLessThan(bufanda(G76.cerrado[1] - 100) / 3);
  });
  it('ella apoya la mano en la punta de la cruz y la deja ahí 1 s o más; antes, junto a la punta no hay piel', () => {
    const junto = (t: number): number => cuantos(pinta(p, t), 's', ...cerrado(CIMA_CRUZ.x - 5, CIMA_CRUZ.y - 5, CIMA_CRUZ.x + 5, CIMA_CRUZ.y + 2));
    expect(G76.suelta[0] - G76.toca[1]).toBeGreaterThanOrEqual(1000);
    expect(junto(G76.toca[0] - 100)).toBe(0);
    expect(junto(G76.toca[1] + 50)).toBeGreaterThan(10); expect(junto(G76.suelta[0] - 50)).toBeGreaterThan(10);
    expect(junto(G76.suelta[1] + 100)).toBe(0);
  });
  it('él se quita el gorro, lo sostiene al pecho 1 s o más con la cabeza descubierta, y se lo vuelve a poner', () => {
    const x = PARADA_76.el, y = PARADA_76.elY;
    const vuelta = (t: number): number => cuantos(pinta(p, t), 'r', ...cerrado(x - 12, y - 63, x + 12, y - 50));     // la vuelta del gorro, en la cabeza
    const alPecho = (t: number): number => cuantos(pinta(p, t), 'r', ...cerrado(x - 14, y - 46, x + 10, y - 30));    // y en la mano, al pecho
    expect(G76.gorro[2] - G76.gorro[1]).toBeGreaterThanOrEqual(1000);
    expect(vuelta(G76.paran + 100)).toBeGreaterThan(40);
    for (const t of [G76.gorro[1] + 50, G76.gorro[2] - 50]) { expect(vuelta(t), `t=${t}`).toBe(0); expect(alPecho(t), `t=${t}`).toBeGreaterThan(8); }
    expect(vuelta(G76.gorro[3] + 50)).toBeGreaterThan(40);
  });
  it('las flores abren en 4 pasos mientras están parados', () => {
    const flores = (t: number): number => cuantos(pinta(p, t), 'l', ...cerrado(TUMBA_76.x - 36, TUMBA_76.y - 2, TUMBA_76.x + 36, TUMBA_76.y + 12));
    const n = [G76.flores[0] - 50, ...G76.flores.map(f => f + 50)].map(flores);
    for (let i = 1; i < n.length; i++) expect(n[i], `paso ${i}`).toBeGreaterThan(n[i - 1]);
    expect(G76.flores[3]).toBeLessThan(G76.siguen);
  });
  it('tras el corte a escala L se van, pequeños, hacia el sol (a la derecha), antes de que la crema lo tape', () => {
    const amarillo = (t: number): number[] => { const l = pinta(p, t), xs: number[] = []; l.pix.forEach((v, j) => { if ((v & ~EMISIVO) === idx('y')) xs.push(col(j)); }); return xs; };
    const a = amarillo(G76.lejos + 100), b = amarillo(p.ms - 100);
    expect(a.length).toBeGreaterThan(2); expect(a.length).toBeLessThan(30);                 // la bufanda, pequeña: escala L
    expect(Math.min(...b)).toBeGreaterThan(Math.min(...a) + 20);
    expect(G76.lejos).toBeLessThanOrEqual(p.ms - 2000 - 1000);                             // se ven 1 s antes del fundido a crema
  });
});

describe('V15 lote 11 · P7.3 y P7.5 (B19): en cerrado, aire limpio, vaho visible y sombras que se juntan', () => {
  const p3 = plano('P7.3'), p5 = plano('P7.5');
  // la bufanda: `y` NO emisivo (el filo dorado de contraluz también es `y`, pero emisivo)
  const amarillo = (p: Plano, t: number): number => pinta(p, t).pix.reduce((n, v) => n + (v === idx('y') ? 1 : 0), 0);
  it('P7.3 abre en general ≤ 1,5 s y pasa por corte al cerrado ×2; P7.5 va entero en cerrado', () => {
    expect(G73.cerrado).toBeLessThanOrEqual(1500);
    expect(amarillo(p3, G73.cerrado + 50)).toBeGreaterThan(3 * amarillo(p3, G73.cerrado - 50));
    for (const c of [CERRADO_73, CERRADO_75]) {
      const cabeza = 224 + 2 * (SUR.y - 58 - c.cy), pies = 224 + 2 * (SUR.y - c.cy);
      expect(cabeza).toBeGreaterThanOrEqual(150); expect(pies).toBeLessThanOrEqual(320);
    }
    expect(amarillo(p5, 500)).toBeGreaterThan(80);                                          // la bufanda, grande desde el principio
  });
  it('P7.3: entre los dos, a la altura de cabezas y pechos, no hay ramas ni troncos (ni k, ni p, ni c)', () => {
    const z = (x0: number, x1: number): [number, number, number, number] => [103 + 2 * (x0 - CERRADO_73.cx), 224 + 2 * (300 - CERRADO_73.cy), 103 + 2 * (x1 - CERRADO_73.cx), 224 + 2 * (345 - CERRADO_73.cy)];
    const l = pinta(p3, G73.manos[2] + 200), aire = z(SUR.el + 12, SUR.ella - 14);
    expect(cuantos(l, 'k', ...aire) + cuantos(l, 'p', ...aire) + cuantos(l, 'c', ...aire)).toBe(0);
  });
  it('P7.3: el vaho de ella se ve, con su contorno oscuro, a lo largo de todo el cerrado', () => {
    const ts = [1700, 2300, 2900, 3500, 4300, 5000, 5500];
    const contorno = ts.map(t => cuantos(pinta(p3, t), 'i', 70, 150, 145, 215));
    expect(contorno.reduce((a, b) => a + b, 0)).toBeGreaterThan(300);
    expect(contorno.filter(n => n >= 12).length).toBeGreaterThanOrEqual(ts.length - 1);
  });
  it('P7.5: las dos sombras son dos bandas con nieve en medio mientras se miran, y una sola tras el abrazo', () => {
    const bandas = (t: number): number => {
      const l = pinta(p5, t), Z = idx('z');
      let n = 0, ult = -10;
      for (let y = 296; y < 346; y++) if ((l.pix[y * ANCHO + 40] & ~EMISIVO) === Z) { if (y - ult > 4) n++; ult = y; }
      return n;
    };
    expect(bandas(600)).toBe(2); expect(bandas(G75.detalle[0] - 50)).toBe(2);
    expect(bandas(G75.junta[1] + 100)).toBe(1); expect(bandas(p5.ms - 100)).toBe(1);
  });
});

describe('V15 lote 11 · P7.1 y P7.2 (B17, B18): el invierno a su espalda y la niebla que nunca fue pared', () => {
  const p1 = plano('P7.1'), p2 = plano('P7.2');
  const tibios = (l: Lienzo, x0: number, x1: number): number => ['e', 'd', 'r', 'o', 't', 'h', 'l'].reduce((n, c) => n + cuantos(l, c, x0, 0, x1, 448), 0);
  it('P7.1: tras él no queda nada de color (ni verde, ni el rojo del toldo, ni los banderines); delante, sí', () => {
    const l = pinta(p1, 5000);                                                              // él, en la x 92 de pantalla
    expect(tibios(l, 0, 50)).toBe(0); expect(tibios(l, 115, 207)).toBeGreaterThan(500);
  });
  it('P7.1: las lazadas que caen tienen trazo doble claro y sombra (la de 1 px gris no se veía)', () => {
    expect(LAZADA).toHaveLength(3);
    for (const m of LAZADA) { const s = m.join('|'); expect(s).toContain('jj'); expect(s).toContain('F'); expect(s).not.toContain('i'); }
  });
  it('P7.2: empieza con la MISMA pared de P4.8 (la pieza de la niebla, no una pared dorada)', () => {
    const pared = (l: Lienzo): number => cuantos(l, 'j', 190, 0, 207, 448);
    const p48 = ACTO_4.find(p => p.id === 'P4.8')!;
    expect(pared(pinta(p2, 0))).toBeGreaterThanOrEqual(0.95 * pared(pinta(p48, 1500)));
    expect(pared(pinta(p2, G72.vapor[1] + 100))).toBeLessThan(0.6 * pared(pinta(p2, 0)));   // y al alzar la mano se vuelve vaho
  });
  it('P7.2: se detiene 0,8 s, alza la mano y solo entonces se abre el hueco, por el que entra el oro de detrás', () => {
    expect(G72.mano[0] - G72.llega).toBeGreaterThanOrEqual(800); expect(G72.abre[0]).toBeGreaterThanOrEqual(G72.mano[2]);
    const oro = (t: number): number => pinta(p2, t).pix.reduce((n, v, j) => n + ((v === (idx('t') | EMISIVO) || v === (idx('w') | EMISIVO)) && col(j) >= 140 ? 1 : 0), 0);
    for (const t of [0, G72.llega + 400, G72.mano[2], G72.abre[0] - 50]) expect(oro(t), `t=${t}`).toBe(0);
    expect(oro(G72.abre[1])).toBeGreaterThan(500); expect(oro(G72.entra + 400)).toBeGreaterThan(oro(G72.abre[0] + 300));
  });
});
