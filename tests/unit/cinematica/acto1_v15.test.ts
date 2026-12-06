// V15 lote 11 (A13): P1.4. Lo que debe entender el espectador: la bufanda es de la niña y se la puso su madre;
// en cerrado, solo ellas dos a la luz de la lumbre, y el conejo oscuro no se confunde con la bufanda.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { tabla } from '../../../src/cinematica/personajes/lenador_trazo';
import { conejo } from '../../../src/cinematica/personajes/lucia_nina';
import { ACTO_1, cuadroEstampa, RECORTE_ESTAMPA } from '../../../src/cinematica/planos/acto1';
import { CERRADO_14, G14, NINA_14 } from '../../../src/cinematica/planos/acto1_b';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const p14 = ACTO_1.find(p => p.id === 'P1.4')!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (l: Lienzo, si: (v: number) => boolean, x0: number, y0: number, x1: number, y1: number): number =>
  l.pix.reduce((n, v, j) => n + (si(v) && col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1 ? 1 : 0), 0);
const Y = (v: number): boolean => v === idx('y');
/** Un punto del MUNDO visto en el cerrado ×2 de P1.4. */
const pant = (x: number, y: number): [number, number] => [103 + 2 * (x - CERRADO_14.cx), 224 + 2 * (y - CERRADO_14.cy)];

describe('V15 lote 11 · P1.4 (A13): la bufanda, en cerrado sobre las dos', () => {
  it('general ≤ 1,5 s y, desde la 1.ª vuelta, cerrado ×2 con las cabezas entre y 150 y 300', () => {
    expect(CERRADO_14.desde).toBeLessThanOrEqual(1500);
    const [x0, y0] = pant(NINA_14.x - 40, NINA_14.y - 45), [x1, y1] = pant(NINA_14.x + 12, NINA_14.y);
    const piel = (v: number): boolean => v === idx('s');                                    // caras y manos de las dos
    expect(en(pinta(p14, CERRADO_14.desde + 100), piel, x0, y0, x1, y1)).toBeGreaterThan(3 * en(pinta(p14, CERRADO_14.desde - 100), piel, 0, 0, ANCHO, 448));
    for (const t of [1500, 3200, 4300]) {
      const filas = pinta(p14, t).pix.reduce<number[]>((a, v, j) => (v === idx('s') ? [...a, fil(j)] : a), []);
      expect(Math.min(...filas), `t=${t}`).toBeGreaterThanOrEqual(150); expect(Math.max(...filas), `t=${t}`).toBeLessThanOrEqual(300);
    }
  });
  it('fuera de las dos, la casa casi negra (arriba y abajo del óvalo, ≥ 95 % `k`)', () => {
    for (const t of [1500, 3200, 4300]) {
      const l = pinta(p14, t), negro = (v: number): boolean => v === idx('k');
      expect(en(l, negro, 0, 0, ANCHO, 140, ) / (ANCHO * 140), `arriba t=${t}`).toBeGreaterThan(0.95);
      expect(en(l, negro, 0, 320, ANCHO, 448) / (ANCHO * 128), `abajo t=${t}`).toBeGreaterThan(0.95);
    }
  });
  it('la punta de la bufanda se mece (cuadro fijo de anudar, vaivén cada 260 ms)', () => {
    const a = pinta(p14, G14[5] + 100), b = pinta(p14, G14[5] + 360);
    expect(a.pix.reduce((n, v, j) => n + ((Y(v) || Y(b.pix[j])) && v !== b.pix[j] ? 1 : 0), 0)).toBeGreaterThan(4);
  });
  it('en el beso, un filo de luz entre las dos cabezas (antes del beso, no)', () => {
    const [x0, y0] = pant(NINA_14.x - 8, NINA_14.y - 39), [x1, y1] = pant(NINA_14.x - 4, NINA_14.y - 27);
    const filo = (t: number): number => en(pinta(p14, t), v => v === emi('w'), x0, y0, x1, y1);
    expect(filo(G14[7] + 400)).toBeGreaterThan(8); expect(filo(G14[6] - 100)).toBe(0);
  });
  it('el conejo de la niña es el oscuro: nogal `c` con sombra `p`, un solo brillo `m` (ni ocre ni amarillo)', () => {
    const g = tabla(12, 14); conejo(g, 5, 12);
    const todo = g.flat().join('');
    expect(todo.split('m').length - 1).toBe(1); expect(todo.split('p').length - 1).toBeGreaterThanOrEqual(8);
    expect(todo).not.toMatch(/[ysto]/);
  });
  it('la estampa 2 sale del cuadro SIN cerrado: la bufanda en su sitio del mundo, dentro de su recorte', () => {
    const l = crearLienzo(); cuadroEstampa(l, 'bufanda');
    const c = RECORTE_ESTAMPA.bufanda;
    expect(en(l, Y, c.x, c.y, c.x + c.w, c.y + c.h)).toBeGreaterThan(20);
  });
});
