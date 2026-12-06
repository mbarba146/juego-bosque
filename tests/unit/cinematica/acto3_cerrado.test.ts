// Acto III, V15 lote 12: los planos en cerrado ×2 (F1) — P3.6 (la oferta) y P3.7 (el vaho), y lo que sigue de ellos.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ACTO_3 } from '../../../src/cinematica/planos/acto3';
import { CERCA_32, DE_PIE, G32 } from '../../../src/cinematica/planos/acto3_a';
import { CERCA_34, G34 } from '../../../src/cinematica/planos/acto3_b';
import { CERCA_36, G36 } from '../../../src/cinematica/planos/acto3_c';
import { CERCA_7, G37 } from '../../../src/cinematica/planos/acto3_d';
import { G310, MESA_310, VENTANA_310 } from '../../../src/cinematica/planos/acto3_e';
import { SUELO_Y } from '../../../src/cinematica/escenarios/cabana';
import { HOMBRE, NEGRO, NINA, SIN_SONRISA } from '../../../src/cinematica/planos/acto3_luz';
import { POSES_CABALLERO } from '../../../src/cinematica/personajes/negro';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_3.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const PIEL = idx('s'), Y = idx('y'), VERDES = ['h', 'L', 'l', 'g'].map(idx), K = idx('k'), ORO = ['y', 't', 'o', 'x'].map(c => idx(c) | EMISIVO);
/** Cerrado ×2 (F1): dónde cae en pantalla el punto (x, y) del dibujo, si el plano acerca a `c`. */
const zoom = (c: { x: number; y: number }) => (x: number, y: number): [number, number] => [103 + 2 * (x - c.x), 224 + 2 * (y - c.y)];
/** ¿Todo el cuadro está en bloques de 2 × 2 (dibujo ampliado ×2 alrededor del centro)? */
const cerrado = (l: Lienzo): boolean => {
  for (let y = 0; y < 447; y += 2) for (let x = 1; x < ANCHO - 1; x += 2) {
    const i = y * ANCHO + x, v = l.pix[i];
    if (l.pix[i + 1] !== v || l.pix[i + ANCHO] !== v || l.pix[i + ANCHO + 1] !== v) return false;
  }
  return true;
};
/** Los píxeles de la sonrisa del visitante en `ofrece` (mundo), para buscarlos en pantalla. */
const SONRISA: [number, number][] = [];
SIN_SONRISA.forEach((f, y) => [...f].forEach((c, x) => { if (c !== '.') SONRISA.push([NEGRO.x - POSES_CABALLERO.ofrece.ax + x, NEGRO.y - POSES_CABALLERO.ofrece.ay + y]); }));

describe('acto III en cerrado: lo que cuenta cada plano', () => {
  const oro = (l: Lienzo, x: number, y: number, r: number): number => cuenta(l, (v, j) => ORO.includes(v) && Math.hypot(col(j) - x, fil(j) - y) <= r);
  it('P3.6 (cerrado): tres gestos distintos, cada uno con su pausa (la pose quieta es la misma entre gesto y gesto)', () => {
    const p = plano('P3.6'), z = zoom(CERCA_36), [x0, y0] = z(70, 280), [x1, y1] = z(128, 352);   // el visitante y su brazo, sin el hombre
    const brazo = (t: number): Lienzo => pinta(p, t);
    const dif = (a: Lienzo, b: Lienzo): number => cuenta(a, (v, j) => v !== b.pix[j] && (v === K || b.pix[j] === K) && en(j, x0, y0, x1, y1));
    const g1 = brazo(G36.venado[0] + 600), g2 = brazo(G36.nina[0] + 600), g3 = brazo(G36.pecho[0] + 600);
    const q0 = brazo(100), q1 = brazo(G36.venado[1] + 200), q2 = brazo(G36.nina[1] + 200);
    for (const [a, b] of [[g1, g2], [g2, g3], [g1, g3], [g1, q0], [g2, q1], [g3, q2]]) expect(dif(a, b)).toBeGreaterThan(120);
    expect(dif(q0, q1)).toBe(0); expect(dif(q1, q2)).toBe(0);
    for (const g of [G36.venado, G36.nina, G36.pecho]) expect(g[1] - g[0]).toBe(1200);
    expect(G36.nina[0] - G36.venado[1]).toBeGreaterThanOrEqual(400);
    expect(G36.pecho[0] - G36.nina[1]).toBeGreaterThanOrEqual(400);
  });
  it('P3.6: el resplandor del pecho solo se enciende con el tercer gesto, y se queda', () => {
    const p = plano('P3.6'), [x, y] = zoom(CERCA_36)(HOMBRE.x - 3, HOMBRE.y - 30);
    for (const t of [200, G36.venado[0] + 600, G36.nina[0] + 600, G36.pecho[0] + 100]) expect(oro(pinta(p, t), x, y, 28), `t=${t}`).toBe(0);
    expect(oro(pinta(p, G36.late + 110), x, y, 28)).toBeGreaterThan(80);
    expect(oro(pinta(p, 5900), x, y, 28)).toBeGreaterThan(24);
  });
  it('P3.6: al señalar a la niña, su cara es lo más claro de la cama', () => {
    const [x, y] = zoom(CERCA_36)(NINA.x - 5, NINA.y - 9), luz = (t: number): number => pinta(plano('P3.6'), t).luz[y * ANCHO + x];
    expect(luz(G36.nina[0] + 600)).toBe(4);
    expect(luz(G36.venado[0] + 600)).toBeLessThan(4);
  });
  it('P3.6: todo en cerrado ×2; la palma hacia él con filo claro; la sonrisa solo con la mano tendida, al final', () => {
    const p = plano('P3.6'), z = zoom(CERCA_36), A = idx('a');
    const sonrisa = (l: Lienzo): number => SONRISA.filter(([x, y]) => { const [sx, sy] = z(x, y); return l.pix[sy * ANCHO + sx] === K; }).length;
    for (const t of [100, G36.venado[0] + 600, G36.nina[0] + 600, G36.pecho[0] + 600, 5900]) expect(cerrado(pinta(p, t)), `t=${t}`).toBe(true);
    for (const t of [100, G36.nina[0] + 600, G36.pecho[0] + 600]) expect(sonrisa(pinta(p, t)), `t=${t}`).toBe(0);
    expect(sonrisa(pinta(p, G36.ofrece + 300))).toBe(SONRISA.length);
    const g3 = pinta(p, G36.pecho[0] + 600), [x0, y0] = z(100, 300), [x1, y1] = z(132, 340);
    expect(cuenta(g3, (v, j) => v === A && en(j, x0, y0, x1, y1))).toBeGreaterThanOrEqual(24);   // 6 px de filo (×4)
  });
  it('P3.7 (cerrado): tras la espera llega un vaho mínimo de 2 px al menos, y la niña sigue con el ojo abierto', () => {
    const p = plano('P3.7'), z = zoom(CERCA_7), sin = pinta(p, G37.minimo - 50), con = pinta(p, G37.minimo + 300);
    const [bx0, by0] = z(NINA.bocaX - 12, NINA.bocaY - 12), [bx1, by1] = z(NINA.bocaX + 6, NINA.bocaY + 4);
    expect(cuenta(con, (v, j) => v !== sin.pix[j] && en(j, bx0, by0, bx1, by1))).toBeGreaterThanOrEqual(8);   // 2 px de dibujo = 8 de pantalla
    expect(G37.minimo - G37.vaho - 900).toBeGreaterThanOrEqual(1500);      // la espera, vacía
    const [cx0, cy0] = z(NINA.x - 12, NINA.y - 18), [cx1, cy1] = z(NINA.x + 6, NINA.y - 4);
    const cara = (l: Lienzo): number[] => Array.from(l.pix.filter((_, j) => en(j, cx0, cy0, cx1, cy1)));
    expect(cara(pinta(p, G37.parpadea[0] + 50))).not.toEqual(cara(con));   // parpadea una vez
    expect(cara(pinta(p, 3900))).toEqual(cara(pinta(p, 2300)));            // y termina abierto, como estaba
  });
  it('P3.7: todo el plano en cerrado ×2, sin la sonrisa del visitante (la sonrisa fue de P3.6)', () => {
    const p = plano('P3.7'), z = zoom(CERCA_7);
    expect(SONRISA.length).toBeGreaterThanOrEqual(3);
    expect(SONRISA.length).toBeLessThanOrEqual(6);
    for (const t of [100, 2000, 3300, 3900]) {
      const l = pinta(p, t);
      expect(cerrado(l), `t=${t}`).toBe(true);
      expect(SONRISA.filter(([x, y]) => { const [sx, sy] = z(x, y); return l.pix[sy * ANCHO + sx] === K; }).length, `t=${t}`).toBe(0);
    }
  });
  it('P3.7 (r1): la cabeza se lee (luz plena) y, antes de levantarse, gira a medio perfil hacia la cama: asoman nariz y barba', () => {
    const p = plano('P3.7'), z = zoom(CERCA_7), [x0, y0] = z(HOMBRE.x - 10, HOMBRE.y - 52), [x1, y1] = z(HOMBRE.x + 10, HOMBRE.y - 30);
    const cara = (l: Lienzo): number => cuenta(l, (v, j) => v === PIEL && en(j, x0, y0, x1, y1));
    const plena = (l: Lienzo): number => cuenta(l, (v, j) => v !== 0 && l.luz[j] === 4 && en(j, x0, y0, x1, y1));
    const nuca = pinta(p, 1000), gira = pinta(p, G37.gira + 100);
    expect(plena(nuca)).toBeGreaterThan(400);
    expect(cara(gira)).toBeGreaterThan(cara(nuca) + 40);
    expect(G37.gira).toBeGreaterThan(G37.parpadea[1]);
    expect(G37.gira).toBeLessThan(G37.minimo);
  });
  it('P3.7: el pecho sube 1 px al respirar hondo, sin que se muevan los pies', () => {
    const p = plano('P3.7'), z = zoom(CERCA_7), antes = pinta(p, G37.hondo[0] - 60), hondo = pinta(p, G37.hondo[0] + 60);
    const [x0, pies] = z(HOMBRE.x - 2, HOMBRE.y - 1), [x1] = z(HOMBRE.x + 2, 0), [, y0] = z(0, HOMBRE.y - 40), [, y1] = z(0, HOMBRE.y - 18);
    const tira = (l: Lienzo, a: number, b: number): number[] => { const r: number[] = []; for (let y = a; y < b; y++) r.push(...l.pix.slice(y * ANCHO + x0, y * ANCHO + x1)); return r; };
    expect(tira(hondo, pies, pies + 2)).toEqual(tira(antes, pies, pies + 2));               // los pies, quietos
    expect(tira(hondo, y0 - 2, y1 - 2)).toEqual(tira(antes, y0, y1));                     // cabeza y torso, 1 px (2 de pantalla) más arriba
    expect(tira(hondo, y0, y1)).not.toEqual(tira(antes, y0, y1));
  });
  it('P3.3 y P3.8 (r1): el detalle va volteado para respetar el eje del acto: la manga roja entra por la derecha', () => {
    const ROJO = [idx('e'), idx('d')];
    const lado = (l: Lienzo, der: boolean): number => cuenta(l, (v, j) => ROJO.includes(v & ~EMISIVO) && (col(j) > 103) === der);
    for (const [id, t] of [['P3.3', 300], ['P3.3', 3000], ['P3.8', 600], ['P3.8', 4000]] as const) {
      const l = pinta(plano(id), t), der = lado(l, true), izq = lado(l, false);
      expect(der, `${id} t=${t} (izq ${izq})`).toBeGreaterThan(200);
      expect(izq, `${id} t=${t} (der ${der})`).toBeLessThan(der / 4);
    }
  });
  it('P3.10: general de la cena (1 s), cerrado de la lumbre grande y la niña con su bufanda amarilla, cerrado de la ventana', () => {
    const p = plano('P3.10'), l = crearLienzo();
    p.dibujar(l, 0, 0); expect(l.cam.y).toBeGreaterThan(20);
    p.dibujar(l, 5000, 1); expect(l.cam.y).toBe(0);
    expect(cerrado(pinta(p, 500))).toBe(false);
    const cena = pinta(p, G310.bocado - 200), [x0, y0] = zoom(MESA_310)(96, 300), [x1, y1] = zoom(MESA_310)(126, 352);
    expect(cerrado(cena)).toBe(true);
    expect(cuenta(cena, (v, j) => (v & ~EMISIVO) === Y && en(j, x0, y0, x1, y1))).toBeGreaterThanOrEqual(12);   // la bufanda, amarilla (sin teñir)
    const [hx, hy] = zoom(MESA_310)(34, 318);
    expect(cuenta(cena, (v, j) => (v & EMISIVO) !== 0 && Math.hypot(col(j) - hx, fil(j) - hy) < 30)).toBeGreaterThan(150);   // la lumbre, grande
    expect(cerrado(pinta(p, G310.ventana + 100))).toBe(true);
  });
  it('P3.10: en el cerrado de la ventana deja de nevar y el verde la cruza de izquierda a derecha', () => {
    const p = plano('P3.10'), z = zoom(VENTANA_310), [, y0] = z(0, 149), [, y1] = z(0, 199);
    const verde = (t: number, a: number, b: number): number => { const [x0] = z(a, 0), [x1] = z(b, 0); return cuenta(pinta(p, t), (v, j) => VERDES.includes(v & ~EMISIVO) && en(j, x0, y0, x1, y1)); };
    const medio = (G310.verde[0] + G310.verde[1]) / 2;
    expect(verde(G310.verde[0] - 100, 113, 147)).toBe(0);
    expect(verde(medio, 113, 128)).toBeGreaterThan(verde(medio, 132, 147) + 120);
    expect(verde(G310.verde[1] + 50, 132, 147)).toBeGreaterThan(120);
  });
  it('P3.2: general mientras deja el venado y cerrado después; pide de beber con la mano vacía (el vaso llega en P3.3)', () => {
    const p = plano('P3.2'), z = zoom(CERCA_32), F = idx('f');
    expect(cerrado(pinta(p, G32.cerca - 100))).toBe(false);
    const bebe = pinta(p, (G32.bebe[0] + G32.bebe[1]) / 2), [x0, y0] = z(DE_PIE.negro - 12, 240), [x1, y1] = z(DE_PIE.negro + 20, 300);
    expect(cerrado(bebe)).toBe(true);
    expect(cuenta(bebe, (v, j) => v === F && en(j, x0, y0, x1, y1))).toBe(0);
    expect(NINA.x - DE_PIE.hombre).toBeGreaterThanOrEqual(36);                // su cabeza no se junta con la de la niña
  });
  it('P3.4: en cerrado; el visitante se sienta en un banquito que se ve (tablero y patas bajo él)', () => {
    const p = plano('P3.4'), z = zoom(CERCA_34), l = pinta(p, G34.senala[0] + 300), T = idx('t'), R = idx('r'), C = idx('c');
    expect(cerrado(l)).toBe(true);
    const [x0, y0] = z(NEGRO.x - 24, NEGRO.y - 1), [x1, y1] = z(NEGRO.x - 8, NEGRO.y + 1), [, y2] = z(0, SUELO_Y);
    expect(cuenta(l, (v, j) => (v === T || v === R) && en(j, x0, y0, x1, y1))).toBeGreaterThanOrEqual(80);   // el tablero: 20 px de dibujo
    expect(cuenta(l, (v, j) => v === C && en(j, x0, y1, x1, y2))).toBeGreaterThanOrEqual(40);              // las patas y el travesaño
  });
});
