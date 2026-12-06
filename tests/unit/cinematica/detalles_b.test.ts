// Planos detalle, lote V11b: carta, ojo, pecho, lazada (y raíz), las manos con el conejo y (V15 lote 04) la pierna.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar, rect } from '../../../src/cinematica/nucleo/bufer';
import { aRGBA, emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import * as carta from '../../../src/cinematica/detalles/d_carta';
import * as manos from '../../../src/cinematica/detalles/d_conejo_manos';
import * as lazada from '../../../src/cinematica/detalles/d_lazada';
import * as ojo from '../../../src/cinematica/detalles/d_ojo';
import * as pecho from '../../../src/cinematica/detalles/d_pecho';
import * as pierna from '../../../src/cinematica/detalles/d_pierna';
import { HUECO } from '../../../src/cinematica/detalles/d_pecho_piezas';

type Dibujo = (l: Lienzo, t: number) => void;
const VISTAS: Record<string, { dibujar: Dibujo; ms: number }> = {
  carta_dibuja: { dibujar: (l, t) => carta.dibujar(l, t, { vista: 'dibuja' }), ms: carta.TIEMPOS_CARTA.fin },
  carta_leida: { dibujar: (l, t) => carta.dibujar(l, t, { vista: 'leida' }), ms: carta.TIEMPOS_CARTA.brillaFin },
  ojo_chispa: { dibujar: (l, t) => ojo.dibujar(l, t, { guion: 'chispa' }), ms: ojo.TIEMPOS_OJO.chispa.fin },
  ojo_reflejo: { dibujar: (l, t) => ojo.dibujar(l, t, { guion: 'reflejo', sol: 1 }), ms: ojo.TIEMPOS_OJO.reflejo.fin },
  pecho: { dibujar: (l, t) => pecho.dibujar(l, t), ms: pecho.TIEMPOS_PECHO.fin },
  lazada: { dibujar: (l, t) => lazada.dibujar(l, t, { vista: 'muneca' }), ms: lazada.TIEMPOS_LAZADA.fin },
  raiz: { dibujar: (l, t) => lazada.dibujar(l, t, { vista: 'raiz' }), ms: lazada.TIEMPOS_LAZADA.raiz },
  conejo_manos: { dibujar: (l, t) => manos.dibujar(l, t), ms: manos.TIEMPOS_CONEJO.fin },
  pierna: { dibujar: (l, t) => pierna.dibujar(l, t), ms: pierna.TIEMPOS_PIERNA.fin },
};
const pinta = (f: (l: Lienzo) => void): Lienzo => { const l = crearLienzo(); limpiar(l); f(l); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const distintos = (a: Lienzo, b: Lienzo, donde: (x: number, y: number) => boolean = () => true): number =>
  cuenta(a, (v, i) => v !== b.pix[i] && donde(i % ANCHO, Math.floor(i / ANCHO)));
const emisivos = (l: Lienzo): number => cuenta(l, v => (v & EMISIVO) !== 0);
const ORO = [emi('y'), emi('t'), emi('o')], NIEVE_C = [idx('j'), idx('q')];

describe('detalles V11b: comunes', () => {
  for (const [nombre, d] of Object.entries(VISTAS)) {
    it(`${nombre}: pinta más del 60 %, es determinista y no usa amarillo que no sea emisivo`, () => {
      for (let i = 0; i <= 6; i++) {
        const t = (d.ms * i) / 6, a = pinta(l => d.dibujar(l, t)), b = pinta(l => d.dibujar(l, t));
        expect(cuenta(a, v => v !== 0) / a.pix.length, `${nombre} t=${t}`).toBeGreaterThan(0.6);
        expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j])).toBe(0);
        expect(cuenta(a, v => v === idx('y')), `${nombre} t=${t}: y sin emisivo`).toBe(0);
      }
    });
  }
  it('las anclas (lo esencial de cada detalle) caen en la zona segura y dentro del cuadro', () => {
    for (const [nombre, m] of Object.entries({ carta, ojo, pecho, lazada, manos, pierna })) {
      for (const [k, p] of Object.entries(m.ANCLAS as Record<string, unknown>)) {
        if (typeof p !== 'object' || p === null || !('y' in p)) continue;
        const { x, y } = p as { x: number; y: number };
        expect(y, `${nombre}.${k}`).toBeGreaterThanOrEqual(SEGURA_Y0);
        expect(y, `${nombre}.${k}`).toBeLessThanOrEqual(SEGURA_Y1);
        expect(x >= 0 && x <= ANCHO && y < ALTO, `${nombre}.${k}`).toBe(true);
      }
    }
  });
  it('los archivos del lote no pasan de 200 líneas ni usan azar del sistema, fechas o texto', () => {
    const dir = join(__dirname, '../../../src/cinematica/detalles');
    for (const f of ['d_b_comun', 'd_carta', 'd_carta_piezas', 'd_ojo', 'd_ojo_piezas', 'd_pecho', 'd_pecho_piezas', 'd_lazada', 'd_lazada_piezas', 'd_raiz', 'd_conejo_manos', 'd_pierna', 'd_pierna_piezas']) {
      const txt = readFileSync(join(dir, `${f}.ts`), 'utf8');
      expect(txt.split('\n').length, f).toBeLessThanOrEqual(200);
      expect(/Math\.random|Date\.|fillText|strokeText|performance\.now/.test(txt), f).toBe(false);
    }
  });
});

describe('d_carta', () => {
  it('el conejo crece trazo a trazo', () => {
    const base = pinta(l => carta.dibujar(l, 0, { vista: 'dibuja', trazos: 0 }));
    let antes = 0;
    for (let n = 1; n <= 6; n++) {
      const a = pinta(l => carta.dibujar(l, 0, { vista: 'dibuja', trazos: n })), d = distintos(a, base);
      expect(d, `trazo ${n}`).toBeGreaterThan(antes);
      antes = d;
    }
  });
  it('leída: el conejo se enciende en oro con `brillo`', () => {
    const cerca = (x: number, y: number): boolean => Math.hypot(x - carta.ANCLAS.conejoLeida.x, y - carta.ANCLAS.conejoLeida.y) < 60;
    const oro = (b: number): number => { const l = pinta(q => carta.dibujar(q, 0, { vista: 'leida', brillo: b })); return cuenta(l, (v, i) => ORO.includes(v) && cerca(i % ANCHO, Math.floor(i / ANCHO))); };
    expect(oro(0)).toBe(0);
    expect(oro(1)).toBeGreaterThan(20);
  });
});

describe('d_ojo', () => {
  const E = ojo.ANCLAS.ojo, enIris = (x: number, y: number): boolean => Math.hypot(x - E.x, y - E.y) <= 27;
  it('la pupila se dilata y la chispa es emisiva', () => {
    const negro = (p: number): number => { const l = pinta(q => ojo.dibujar(q, 0, { guion: 'chispa', abre: 1, pupila: p, chispa: 0 })); return cuenta(l, (v, i) => v === idx('k') && enIris(i % ANCHO, Math.floor(i / ANCHO))); };
    expect(negro(1)).toBeGreaterThan(negro(0) * 1.5);
    const sin = pinta(q => ojo.dibujar(q, 0, { guion: 'chispa', abre: 1, pupila: 1, chispa: 0 }));
    const con = pinta(q => ojo.dibujar(q, 0, { guion: 'chispa', abre: 1, pupila: 1, chispa: 1 }));
    expect(emisivos(con)).toBeGreaterThan(emisivos(sin));
  });
  it('el reflejo que le pasen queda recortado al iris', () => {
    const Q = emi('Q'), l = pinta(q => ojo.dibujar(q, 0, { guion: 'reflejo', abre: 1, agua: 0, lagrima: 0, reflejo: z => rect(z, 0, 0, ANCHO, ALTO, Q) }));
    expect(cuenta(l, (v, i) => v === Q && enIris(i % ANCHO, Math.floor(i / ANCHO)))).toBeGreaterThan(200);
    expect(cuenta(l, (v, i) => v === Q && !enIris(i % ANCHO, Math.floor(i / ANCHO)))).toBe(0);
  });
  it('el agua y la lágrima cambian el ojo; la lágrima cae por debajo', () => {
    const seco = pinta(q => ojo.dibujar(q, 0, { guion: 'reflejo', abre: 1, agua: 0, lagrima: 0 }));
    const mojado = pinta(q => ojo.dibujar(q, 0, { guion: 'reflejo', abre: 1, agua: 1, lagrima: 0 }));
    const llora = pinta(q => ojo.dibujar(q, 0, { guion: 'reflejo', abre: 1, agua: 1, lagrima: 1 }));
    expect(distintos(seco, mojado)).toBeGreaterThan(10);
    expect(distintos(mojado, llora, (_x, y) => y > E.y + 10)).toBeGreaterThan(4);
  });
});

describe('d_pecho', () => {
  it('la brasa sube en cuatro pasos: cada uno alumbra más', () => {
    const n = [0, 1, 2, 3].map(p => emisivos(pinta(l => pecho.dibujar(l, 0, { paso: p, hilo: 0, luces: [], hombros: 0 }))));
    expect(n[1]).toBeGreaterThan(n[0]); expect(n[2]).toBeGreaterThan(n[1]); expect(n[3]).toBeGreaterThan(n[2]);
  });
  it('los hombros bajan sin mover el hueco', () => {
    const a = pinta(l => pecho.dibujar(l, 0, { paso: 3, hilo: 0, luces: [], hombros: 0 })), b = pinta(l => pecho.dibujar(l, 0, { paso: 3, hilo: 0, luces: [], hombros: 1 }));
    expect(distintos(a, b, (_x, y) => y < 130)).toBeGreaterThan(50);
    expect(distintos(a, b, (x, y) => Math.hypot(x - HUECO.x, y - HUECO.y) < 40)).toBe(0);
  });
});

describe('d_lazada (P6.8, el aro)', () => {
  const T = lazada.TIEMPOS_LAZADA, HILO = [...ORO, emi('x')], vista = (t: number, manos = true): Lienzo => pinta(l => lazada.dibujar(l, t, { vista: 'muneca', manos, fondo: 'claro' }));
  const encerrado = (l: Lienzo, x0: number, y0: number): number => {   // relleno por lo que no es hilo: −1 si se escapa (aro abierto)
    const visto = new Uint8Array(ANCHO * ALTO), pila = [y0 * ANCHO + x0], borde = (i: number): boolean => i % ANCHO === 0 || i % ANCHO === ANCHO - 1 || i < ANCHO || i >= (ALTO - 1) * ANCHO;
    let n = 0;
    for (let i = pila.pop(); i !== undefined; i = pila.pop()) if (!visto[i] && !HILO.includes(l.pix[i])) {
      if (borde(i)) return -1;
      visto[i] = 1; n++; pila.push(i - 1, i + 1, i - ANCHO, i + ANCHO);
    }
    return n;
  };
  it('el aro es un contorno cerrado en todos los cuadros: puesto, sacándolo, cayendo y tirado', () => {
    for (let t = 0; t <= T.fin; t += 50) { const { cx, cy } = lazada.aro(t); expect(encerrado(vista(t, false), cx, cy), `t=${t}: se escapa`).toBeGreaterThan(40); }
  });
  it('puesto, queda nieve entre el hilo y la piel por arriba y por abajo, y la muñeca pasa por dentro', () => {
    const l = vista(0), { cx, cy, ry } = lazada.aro(0), col = (y: number): number => l.pix[y * ANCHO + cx];
    const nieve = (y: number, paso: number): number => { let n = 0; while (NIEVE_C.includes(col(y + n * paso))) n++; return n; };
    expect([nieve(cy - ry + 3, 1) >= 6, nieve(cy + ry - 2, -1) >= 6, NIEVE_C.includes(col(cy)) || HILO.includes(col(cy))]).toEqual([true, true, false]);
  });
  it('sale en 6 cuadros y cae en 3; tirado, no queda hilo a la altura del brazo: salió entero', () => {
    const pasos = (a: number, b: number, k: 'cx' | 'cy'): number => new Set(Array.from({ length: (b - a) / 10 + 1 }, (_, i) => lazada.aro(a + i * 10)[k])).size,
      arriba = (l: Lienzo): number => cuenta(l, (v, i) => HILO.includes(v) && i < 300 * ANCHO);
    expect([pasos(T.saca, T.fuera, 'cx'), pasos(T.fuera, T.suelo, 'cy')], 'la de partida y 6; la de partida y 3').toEqual([7, 4]);
    expect([arriba(vista(0)) > 100, arriba(vista(T.suelo + 300)), cuenta(vista(T.fin), v => HILO.includes(v)) > 100]).toEqual([true, 0, true]);
  });
});

describe('d_raiz (P6.8–P6.9, el otro extremo)', () => {
  // V15 corta A: las raíces son del oro del hilo, emisivas (antes, madera `r m c t`: se leían «rama» o «cuerno»)
  const B = lazada.ANCLAS.brasa, MADERA = ['y', 't', 'o', 'x'].map(emi);
  const raiz = (t: number, tension = 0): Lienzo => pinta(l => lazada.dibujar(l, t, { vista: 'raiz', tension })), lejos = (i: number): boolean => Math.hypot((i % ANCHO) - B.x, Math.floor(i / ANCHO) - B.y) > 30;
  it('con el hilo tirante la carne cede hacia el hilo y las raíces, lejos del hueco, no se mueven ni un píxel', () => {
    const floja = raiz(0, 0), tensa = raiz(0, 1), raices = (v: number, i: number): boolean => MADERA.includes(v) && lejos(i) && i % ANCHO < 108;   // (a la derecha del hueco va el hilo, del mismo oro)
    expect([cuenta(floja, (v, i) => v !== tensa.pix[i] && !lejos(i)) > 50, cuenta(floja, raices) > 500, cuenta(floja, (v, i) => raices(v, i) && tensa.pix[i] !== v)]).toEqual([true, true, 0]);
  });
  it('es el hambriento con raíces gruesas: torso negro en la nieve, cara pálida arriba, una raíz de 8 px o más', () => {
    const l = raiz(0), n = l.pix.length, col = Array.from({ length: ALTO }, (_, y) => (MADERA.includes(l.pix[y * ANCHO + B.x - 30]) ? '1' : '0')).join('');
    expect(Math.max(...col.split('0').map(s => s.length)), 'el tramo de madera más largo, a lo alto de una columna').toBeGreaterThanOrEqual(8);
    expect([cuenta(l, v => v === idx('k')) / n > 0.25, cuenta(l, v => NIEVE_C.includes(v)) / n > 0.2, cuenta(l, (v, i) => v === idx('a') && i < (B.y - 60) * ANCHO) > 80]).toEqual([true, true, true]);
  });
  it('las raíces laten con la brasa: la luz corre por el oro y la brasa se enciende', () => {
    const quieta = raiz(600), late = raiz(150);
    expect([emisivos(late) > emisivos(quieta), cuenta(late, (v, i) => v !== quieta.pix[i] && MADERA.includes(quieta.pix[i]) && lejos(i)) > 10]).toEqual([true, true]);
  });
});

describe('d_pierna (P2.6, el inserto)', () => {
  const T = pierna.TIEMPOS_PIERNA, F = pierna.ANCLAS.filo, ACERO = [idx('i'), idx('a'), idx('F')];
  const PIEL = [idx('x'), idx('w'), idx('s'), idx('r')].flatMap(v => [v, v | EMISIVO]), cuadro = (t: number, o: { alto?: number; espejo?: boolean } = {}): Lienzo => pinta(l => pierna.dibujar(l, t, o));
  it('el filo baja de fuera, se posa 0,4 s con el acero justo encima de la piel y sube hasta salir', () => {
    const posado = Array.from({ length: 20 }, (_, k) => pierna.altura(T.posa + k * 20)).every(h => h <= 2), l = cuadro(500), en = (d: number, c: number[]): boolean => c.includes(l.pix[(F.y + d) * ANCHO + F.x]);
    expect([pierna.altura(0) > F.y, T.sube - T.posa, posado, pierna.altura(T.fuera) > F.y]).toEqual([true, 400, true, true]);
    expect([distintos(cuadro(0), cuadro(0, { alto: 999 })), distintos(cuadro(T.fin), cuadro(T.fin, { alto: 999 }))]).toEqual([0, 0]);
    expect([[-4, -3, -2].some(d => en(d, ACERO)), [2, 3, 4].some(d => en(d, PIEL))]).toEqual([true, true]);
  });
  it('la pantorrilla es lo más claro del cuadro, cálida de lumbre, y no hay sangre: ni un rojo en ningún instante', () => {
    for (let t = 0; t <= T.fin; t += 150) expect(cuenta(cuadro(t), v => [idx('d'), idx('e')].includes(v & ~EMISIVO)), `t=${t}`).toBe(0);
    const l = cuadro(500), rgba = new Uint8ClampedArray(ANCHO * ALTO * 4), claro = (i: number): number => 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    aRGBA(l, 'helada', rgba); const calida = l.pix.reduce((n, v, i) => n + (PIEL.includes(v) ? rgba[i * 4] - rgba[i * 4 + 2] : 0), 0);   // R − B
    const piel = cuenta(l, v => PIEL.includes(v)), media = l.pix.reduce((n, v, i) => n + (PIEL.includes(v) ? claro(i) : 0), 0) / piel, mas = (v: number, i: number): boolean => !PIEL.includes(v) && claro(i) > media;
    expect([piel > 3000, cuenta(l, (v, i) => mas(v, i) && ![idx('i'), idx('a')].includes(v & ~EMISIVO)), cuenta(l, mas) < piel / 20, calida / piel > 40], 'más claro que la piel, solo el brillo del metal (filo y hebilla), y poco; la piel, cálida').toEqual([true, 0, true, true]);
  });
  it('volteado es el mismo cuadro en espejo (para casar con la dirección del plano)', () => {
    const b = cuadro(500, { espejo: true });
    expect(cuenta(cuadro(500), (v, i) => v !== b.pix[i - 2 * (i % ANCHO) + ANCHO - 1])).toBe(0);
  });
});

describe('d_conejo_manos', () => {
  const palma = (c: number): Lienzo => pinta(l => manos.dibujar(l, 0, { cuadro: c, lucia: false }));
  it('los cuatro cuadros del cierre son distintos y las manos de Lucía se suman', () => {
    for (let c = 1; c <= 3; c++) expect(distintos(palma(c), palma(c - 1)), `cuadro ${c}`).toBeGreaterThan(100);
    expect(distintos(palma(3), pinta(l => manos.dibujar(l, 0, { cuadro: 3 })))).toBeGreaterThan(500);
  });
  it('con el puño cerrado, las orejas del conejo siguen asomando, intactas', () => {
    const O = manos.ANCLAS.orejas, punta = (x: number, y: number): boolean => Math.abs(x - O.x) < 14 && y >= O.y - 4 && y < O.y + 18;
    const abierta = palma(0), cerrada = palma(3), fondo = pinta(l => manos.dibujar(l, 0, { cuadro: 3, lucia: false }));
    expect(distintos(abierta, cerrada, punta)).toBe(0);
    expect(cuenta(fondo, (v, i) => [idx('m'), idx('w'), idx('c')].includes(v) && punta(i % ANCHO, Math.floor(i / ANCHO)))).toBeGreaterThan(20);
  });
});
