// V15 lote 11 (A12, B20) y pasada corta C: el acto 0. Lo que debe entender el espectador: en un claro de árboles con cara,
// un viejo encañona a una figura negra vencida, ella alza la cabeza, él no dispara y el tiempo se detiene (P0.1); el
// hombre, ya viejo, se acerca a la figura vencida y mira el hueco de su pecho, y entramos por él (P0.2).
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { MANCHA, SUR_CLARO } from '../../../src/cinematica/escenarios/claro';
import { ACTO_0, BAJA_CLARO, CERRADO_01, ENCUADRE_CLARO, G01, SUBE_01 } from '../../../src/cinematica/planos/acto0';
import { CERRADO_02, G02, HUECO_02, R_HUECO } from '../../../src/cinematica/planos/acto0_b';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const plano = (id: string): Plano => ACTO_0.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
/** Cuántos píxeles cumplen `si` dentro del rectángulo de pantalla [x0, x1) × [y0, y1). */
const en = (l: Lienzo, si: (v: number) => boolean, x0: number, y0: number, x1: number, y1: number): number =>
  l.pix.reduce((n, v, j) => n + (si(v) && col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1 ? 1 : 0), 0);
const es = (c: string) => (v: number): boolean => (v & ~EMISIVO) === idx(c);
const K_CUERPO = (v: number): boolean => v === idx('k');                // la figura (el hueco es `k` EMISIVO)

describe('V15 corta C · P0.1: cenital corto, corte al claro de lado, él la encañona y ella alza la cabeza', () => {
  const p = plano('P0.1'), [cx, cy] = [ENCUADRE_CLARO.cx, ENCUADRE_CLARO.cy];
  const brasa = (l: Lienzo, x0: number, y0: number, x1: number, y1: number): number =>
    en(l, v => v === (idx('o') | EMISIVO) || v === (idx('t') | EMISIVO), x0, y0, x1, y1);
  it('el cenital dura entre 1 y 1,5 s y corta en seco al lateral (más de la mitad del cuadro cambia)', () => {
    expect(G01.corte).toBeGreaterThanOrEqual(1000); expect(G01.corte).toBeLessThanOrEqual(1500);
    const a = pinta(p, G01.corte - 1), b = pinta(p, G01.corte);
    expect(a.pix.reduce((n, v, j) => n + (v !== b.pix[j] ? 1 : 0), 0)).toBeGreaterThan(a.pix.length / 2);
  });
  it('desde arriba, nada gris alrededor de la figura (el anillo de ceniza ya no está): la figura es lo oscuro', () => {
    const gris = (v: number): boolean => ['i', 'a', 'G', 'F'].some(c => es(c)(v));
    const y = MANCHA.y + BAJA_CLARO;
    for (const t of [0, 700]) {
      const l = pinta(p, t);
      expect(en(l, gris, 76, y - 4, 92, y + 10) + en(l, gris, 115, y - 4, 131, y + 10), `t=${t}`).toBeLessThan(6);
      expect(en(l, K_CUERPO, 90, y - 12, 116, y + 8), `t=${t}`).toBeGreaterThan(20);
    }
  });
  it('sube por la nieve dejando huellas detrás (y solo detrás), y se planta a apuntar antes del corte', () => {
    const huellas = (l: Lienzo, y0: number, y1: number): number => en(l, es('G'), 98, y0 + BAJA_CLARO, 108, y1 + BAJA_CLARO);
    const pies0 = SUR_CLARO.y + SUBE_01;
    expect(huellas(pinta(p, 0), MANCHA.y + 12, pies0 - 14)).toBe(0);                    // delante de él, nieve limpia
    expect(huellas(pinta(p, G01.camina[1]), SUR_CLARO.y + 2, pies0)).toBeGreaterThanOrEqual(8);   // por donde pasó
    expect(G01.camina[1]).toBeLessThan(G01.alza); expect(G01.alza).toBeLessThan(G01.corte - 300);
  });
  it('de lado: la cabeza caída tapa la brasa; de cerca (×2) la alza y la brasa se ve; el cañón entra por la derecha', () => {
    const [c0, c1] = G01.cerrado;
    expect(c0).toBeGreaterThan(G01.corte + 400); expect(G01.cabeza[0]).toBeGreaterThan(c0); expect(G01.cabeza[2]).toBeLessThan(c1 - 200);
    expect(brasa(pinta(p, G01.corte + 300), 0, 0, ANCHO, 448)).toBe(0);
    const baja = pinta(p, c0 + 50), alta = pinta(p, c1 - 50);
    expect(brasa(baja, 0, 0, ANCHO, 448)).toBe(0);
    expect(brasa(alta, 0, 150, 120, 300)).toBeGreaterThanOrEqual(8);
    expect(en(alta, K_CUERPO, 0, 150, 100, 300)).toBeGreaterThan(3 * en(pinta(p, G01.corte + 300), K_CUERPO, 40, 305, 95, 352));
    expect(en(alta, es('F'), 140, 140, ANCHO, 230)).toBeGreaterThan(30);               // los cañones, a la altura de su cara
  });
  it('baja la escopeta, la nieve se queda quieta y el último cuadro es el primero de P0.2 (salvo el latido de la brasa)', () => {
    expect(G01.baja[1]).toBeLessThan(3400); expect(G01.frena[1]).toBeLessThan(3900);
    const fin = pinta(p, 3999), antes = pinta(p, G01.frena[1] + 20), p02 = pinta(plano('P0.2'), 0);
    const distintos = (a: Lienzo, b: Lienzo): number => a.pix.reduce((n, v, j) => n + (v !== b.pix[j] && !((v | b.pix[j]) & EMISIVO) ? 1 : 0), 0);
    expect(distintos(fin, p02)).toBe(0);
    expect(distintos(fin, antes)).toBe(0);
    expect(distintos(pinta(p, 2000), pinta(p, 2100))).toBeGreaterThan(0);              // antes, nieva
    expect(Math.hypot(cx - CERRADO_01.x, cy - CERRADO_01.y)).toBeLessThan(40);         // el cerrado es sobre ella
  });
});

describe('V15 lote 11 · P0.2 (A12): se inclina a mirar y el hueco crece dentro de la silueta', () => {
  const p = plano('P0.2');
  const [hx, hy] = HUECO_02;
  it('la brasa se ve desde el primer cuadro (encendida, no un rescoldo de 1 px)', () => {
    const [cx, cy] = [ENCUADRE_CLARO.cx, ENCUADRE_CLARO.cy];
    for (const t of [0, 300, 600, 900]) expect(en(pinta(p, t), v => v === (idx('o') | EMISIVO) || v === (idx('t') | EMISIVO), cx - 4, cy - 4, cx + 4, cy + 4), `t=${t}`).toBeGreaterThanOrEqual(8);
  });
  it('suelta la escopeta de P0.1 en la nieve (donde sigue en el acto VI) y se acerca', () => {
    expect(G02.suelta).toBeGreaterThan(0); expect(G02.suelta).toBeLessThan(G02.paso[0]);
    const caja = (l: Lienzo): number => en(l, v => es('F')(v) || es('m')(v), ENCUADRE_CLARO.LENADOR_X + 2, 350, ENCUADRE_CLARO.LENADOR_X + 48, 364);
    expect(caja(pinta(p, G02.paso[1]))).toBeGreaterThan(20);
  });
  it('general ≤ 1,5 s y corte seco a cerrado ×2; cabezas entre y 150 y 300', () => {
    expect(G02.cerrado).toBeLessThanOrEqual(1500); expect(G02.cerrado).toBeLessThan(G02.entra[0]);
    const general = en(pinta(p, G02.cerrado - 50), K_CUERPO, 45, 305, 90, 352);            // la figura, en M
    expect(en(pinta(p, G02.cerrado + 50), K_CUERPO, 25, 275, 115, 375)).toBeGreaterThan(3 * general);   // la misma, ×2
    // las cabezas, entre y 150 y 300; las manos (la de él, en el muslo) bajan hasta 330: el hueco tiene que caer en
    // (69, 329), el iris de la tabla de tiempos y el de P6.1 (desvío de F1 anotado en el informe)
    const l = pinta(p, 2600), piel = l.pix.reduce<[number, number][]>((a, v, j) => (es('s')(v) ? [...a, [col(j), fil(j)]] : a), []);
    const cabeza = piel.filter(([, y]) => y < 305);
    expect(cabeza.length).toBeGreaterThan(30); expect(Math.min(...cabeza.map(([, y]) => y))).toBeGreaterThanOrEqual(150);
    expect(Math.max(...piel.map(([, y]) => y))).toBeLessThanOrEqual(330);
  });
  it('hasta el final, la silueta asoma alrededor del hueco: el lomo arriba, la espalda atrás, las rodillas abajo, y la cara entera', () => {
    const cara = (t: number): number => en(pinta(p, t), es('a'), hx + 12, hy - 40, hx + 40, hy - 14);
    const conCara = cara(G02.cerrado + 100);
    for (const t of [G02.entra[1], 3000, G02.iris - 1]) {
      const l = pinta(p, t), r = R_HUECO + 6;
      expect(en(l, K_CUERPO, hx - 30, hy - 40, hx + 12, hy - r), `arriba t=${t}`).toBeGreaterThan(30);
      expect(en(l, K_CUERPO, hx - 40, hy - 20, hx - r, hy + 20), `atrás t=${t}`).toBeGreaterThan(30);
      expect(en(l, K_CUERPO, hx - 30, hy + r, hx + 20, hy + 50), `abajo t=${t}`).toBeGreaterThan(30);
      expect(cara(t), `cara t=${t}`).toBeGreaterThanOrEqual(conCara - 30);
    }
    expect(conCara).toBeGreaterThan(150);
  });
  it('el iris abre desde el hueco del cerrado, que cae en el del encuadre fijo y es el pecho de la figura (±5 px)', () => {
    const s = p.salida as { cx: number; cy: number };
    expect([s.cx, s.cy]).toEqual([hx, hy]); expect([hx, hy]).toEqual([ENCUADRE_CLARO.cx, ENCUADRE_CLARO.cy]);
    expect(Math.hypot(CERRADO_02.cx - ENCUADRE_CLARO.cx, CERRADO_02.cy - ENCUADRE_CLARO.cy)).toBeLessThanOrEqual(5);
  });
});
