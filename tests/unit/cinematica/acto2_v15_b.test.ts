// Acto II tras V15 (lote 07), segunda parte: P2.4 (A11) y P2.5 (A9, B22). P2.2–P2.3 y P2.6–P2.7, en acto2_v15.test.ts.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { aRGBA, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { anclasLenador } from '../../../src/cinematica/personajes/lenador';
import { ACTO_2 } from '../../../src/cinematica/planos/acto2';
import { CABANA_24, CERCA_24, G24, NINA_24, PADRE_24, PISO_24, TUMBA_24 } from '../../../src/cinematica/planos/acto2_a';
import { BOCA_25, CAMA_25, G25, HOGAR_CERCA, NINA_CAMA, VAHOS_25 } from '../../../src/cinematica/planos/acto2_c';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_2.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const PIEL = idx('s');
const cambia = (id: string, ta: number, tb: number, x0: number, y0: number, x1: number, y1: number): number => {
  const a = pinta(plano(id), ta), b = pinta(plano(id), tb);
  return cuenta(a, (v, j) => en(j, x0, y0, x1, y1) && v !== b.pix[j]);
};

describe('acto II · V15: P2.5, el hambre (A9, B22)', () => {
  /** Una caja del mundo en la pantalla de un cerrado ×2 centrado en `c`. */
  const caja = (c: { x: number; y: number }, x0: number, y0: number, x1: number, y1: number) => (j: number): boolean =>
    en(j, 103 + 2 * (x0 - c.x), 224 + 2 * (y0 - c.y), 103 + 2 * (x1 - c.x), 224 + 2 * (y1 - c.y));
  const VAHO = [idx('x'), idx('j'), idx('a')];
  it('los tres vahos de la niña, en el cerrado de la cama, van de mayor a menor (a la misma edad) y suben contra la pared a oscuras', () => {
    const area: number[] = [], arriba = caja(CAMA_25, BOCA_25.x - 22, BOCA_25.y - 16, BOCA_25.x + 2, BOCA_25.y - 3);
    for (const [en0] of VAHOS_25) {
      const l = pinta(plano('P2.5'), en0 + 450);
      area.push(cuenta(l, (v, j) => VAHO.includes(v) && arriba(j)));
      expect(cuenta(l, (v, j) => arriba(j) && !VAHO.includes(v) && l.luz[j] > 1), 'pared ' + en0).toBe(0);
      expect(cuenta(l, (v, j) => arriba(j) && VAHO.includes(v) && l.luz[j] < 3), 'vaho ' + en0).toBe(0);
    }
    expect(area[0]).toBeGreaterThan(area[1]); expect(area[1]).toBeGreaterThan(area[2]); expect(area[2]).toBeGreaterThanOrEqual(8);
    expect(VAHOS_25[2][0] - VAHOS_25[1][0]).toBeGreaterThan(VAHOS_25[1][0] - VAHOS_25[0][0]);   // y cada vez más espaciados
  });
  it('la cara de la niña, a luz 3, con el ojo cerrado y sin la caja amarilla junto a la boca (B22)', () => {
    const l = pinta(plano('P2.5'), 3300), cara = caja(CAMA_25, NINA_CAMA.x - 20, NINA_CAMA.y - 18, NINA_CAMA.x + 4, NINA_CAMA.y);
    expect(cuenta(l, (v, j) => cara(j) && (v === idx('y') || v === idx('o')))).toBe(0);
    expect(cuenta(l, (v, j) => cara(j) && v === idx('w') && l.luz[j] >= 3)).toBeGreaterThan(150);
    expect(cuenta(l, (v, j) => cara(j) && v === idx('w') && l.luz[j] >= 3)).toBeGreaterThan(cuenta(l, (v, j) => cara(j) && v === idx('w') && l.luz[j] < 3));
  });
  it('se ve entrar el último leño: en su mano fuera del hogar, en la boca del hogar al agacharse y luego sobre la ceniza', () => {
    const boca = caja(HOGAR_CERCA, 18, 300, 52, 328), M = idx('m');
    const madera = (t: number): number => cuenta(pinta(plano('P2.5'), t), (v, j) => v === M && boca(j));
    expect(madera(G25.hogar + 50)).toBe(0);
    expect(madera(G25.mete[1] + 50)).toBeGreaterThan(8);
    expect(madera(G25.cama - 40)).toBeGreaterThan(20);                                 // sobre la ceniza (la llama tapa una parte)
  });
});

describe('acto II · V15: P2.4, el entierro (A11, B1)', () => {
  const sx = (x: number): number => 103 + 2 * (x - CERCA_24.x), sy = (y: number): number => 224 + 2 * (y - CERCA_24.y), VERDE_ = idx('M');
  it('general ≤ 1,5 s: la tumba grande delante, los dos detrás y la cabaña lejos, más chica que él y tras la ventisca', () => {
    expect(G24.cerca).toBeLessThanOrEqual(1500);
    expect(cambia('P2.4', G24.cerca - 20, G24.cerca + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(20000);
    expect(TUMBA_24.y).toBeGreaterThan(PISO_24 + 20);                                    // el pie de la tumba, más cerca que los suyos
    const cabana = [CABANA_24.x - 20, CABANA_24.y - 34, CABANA_24.x + 20, CABANA_24.y + 1] as const;
    const l = pinta(plano('P2.4'), 500), a = anclasLenador(PADRE_24, PISO_24, { pose: 'de_pie', espejo: true });
    expect(cuenta(l, (v, j) => v === (idx('o') | EMISIVO) && en(j, ...cabana))).toBeGreaterThan(3);    // la ventana encendida, tras la cortina
    expect(cabana[3] - cabana[1]).toBeLessThan(PISO_24 - a.ojosY);                       // la casa, lejos: más baja que él
    expect(cambia('P2.4', 300, 700, ...cabana)).toBeGreaterThan(20);                      // la ventisca le pasa por delante
    expect(cuenta(l, (v, j) => v === VERDE_ && en(j, TUMBA_24.x - 4, TUMBA_24.y - 52, TUMBA_24.x + 30, TUMBA_24.y - 28))).toBeGreaterThan(10);
  });
  it('en el cerrado: la pala clavada, ella abrazada a su pierna, la bufanda amarilla sin tinte y las dos caras a luz 3 (B1)', () => {
    const l = pinta(plano('P2.4'), G24.aprieta + 100), rgba = new Uint8ClampedArray(ANCHO * ALTO * 4);
    expect(cuenta(l, (v, j) => v === idx('i') && en(j, sx(PADRE_24 - 26), sy(PISO_24 - 12), sx(PADRE_24 - 15), sy(PISO_24)))).toBeGreaterThan(20);
    const nina = NINA_24 - 11;                                                              // llegó: a 17 px de él
    expect(nina - PADRE_24).toBeLessThan(20);
    aRGBA(l, 'helada', rgba);
    const amarillos: number[] = [];
    l.pix.forEach((v, j) => { if (v === idx('y')) amarillos.push(j); });
    expect(amarillos.length).toBeGreaterThan(30);
    for (const j of amarillos) { const [r, g, b] = [rgba[j * 4], rgba[j * 4 + 1], rgba[j * 4 + 2]]; expect(r - b).toBeGreaterThan(60); expect(g - b).toBeGreaterThan(30); }
    const a = anclasLenador(PADRE_24, PISO_24, { pose: 'de_pie', espejo: true });
    expect(cuenta(l, (v, j) => (v & ~EMISIVO) === PIEL && en(j, sx(a.ojosX - 6), sy(a.ojosY - 6), sx(a.ojosX + 6), sy(a.ojosY + 8)) && l.luz[j] >= 3)).toBeGreaterThan(30);
    expect(cuenta(l, (v, j) => (v & ~EMISIVO) === PIEL && en(j, sx(nina - 10), sy(PISO_24 - 42), sx(nina + 4), sy(PISO_24 - 26)) && l.luz[j] >= 3)).toBeGreaterThan(30);
  });
});
