// Acto II tras V15 (lote 07): lo que cada plano remontado tiene que contar. Las reglas y la tabla, en acto2.test.ts.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { aRGBA, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { dibujar as dPierna } from '../../../src/cinematica/detalles/d_pierna';
import { HUECO_PUERTA } from '../../../src/cinematica/escenarios/cabana';
import { anclasLenador } from '../../../src/cinematica/personajes/lenador';
import { ACTO_2 } from '../../../src/cinematica/planos/acto2';
import { CAMA_CERCA, G22, G23, MADRE, PADRE } from '../../../src/cinematica/planos/acto2_b';
import { ARRIBA_6, CERCA_6, G26, PADRE_6, pasoEn } from '../../../src/cinematica/planos/acto2_d';
import { luzOvalo } from '../../../src/cinematica/planos/acto2_luz';
import { G27, PASOS_27 } from '../../../src/cinematica/planos/acto2_e';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_2.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const PIEL = idx('s');
const cambia = (id: string, ta: number, tb: number, x0: number, y0: number, x1: number, y1: number, luz = false): number => {
  const a = pinta(plano(id), ta), b = pinta(plano(id), tb);
  return cuenta(a, (v, j) => en(j, x0, y0, x1, y1) && (luz ? a.luz[j] !== b.luz[j] : v !== b.pix[j]));
};

describe('acto II · V15: P2.6, la pierna (R6)', () => {
  it('P2.6 (R6): general ≤ 1,5 s, cerrado ×2 por corte e inserto d_pierna de 1,5 s volteado (el pie a la derecha, como él)', () => {
    expect(G26.cerca).toBeLessThanOrEqual(1500); expect(G26.vuelve - G26.inserto).toBe(1500);
    const camisa = (t: number): number => cuenta(pinta(plano('P2.6'), t), v => (v & ~EMISIVO) === idx('e'));
    expect(camisa(1250) / camisa(300)).toBeGreaterThan(3);                            // el mismo hombre, cuatro veces el área
    const a = pinta(plano('P2.6'), G26.inserto + 400), b = crearLienzo();
    limpiar(b, 0, 4); dPierna(b, 400, { espejo: true });
    expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j])).toBe(0);
  });
  it('P2.6 (R6): en t = 6 s, el hacha arriba y la pantorrilla desnuda a 6 px o más del torso, lo más claro del cuadro', () => {
    const l = pinta(plano('P2.6'), 6000), c = ARRIBA_6, a = anclasLenador(PADRE_6.x, PADRE_6.y, { pose: 'hacha_alzada', cuadro: 3 });
    const sx = (x: number): number => 103 + 2 * (x - c.x), sy = (y: number): number => 224 + 2 * (y - c.y);
    const lejos = cuenta(l, (v, j) => (v & ~EMISIVO) === PIEL && col(j) >= sx(a.pechoX + 7 + 6) && fil(j) > sy(a.pechoY));
    expect(lejos).toBeGreaterThan(20);
    const rgba = new Uint8ClampedArray(ANCHO * ALTO * 4);
    for (const t of [2000, 6000]) {
      const k = pinta(plano('P2.6'), t), y0 = t < G26.inserto ? CERCA_6.y : c.y;
      aRGBA(k, 'helada', rgba);
      const lum = (j: number): number => 0.299 * rgba[j * 4] + 0.587 * rgba[j * 4 + 1] + 0.114 * rgba[j * 4 + 2];
      let max = 0;
      for (let j = 0; j < ANCHO * ALTO; j++) max = Math.max(max, lum(j));
      const fuera = cuenta(k, (_, j) => lum(j) >= max - 20 && !en(j, sx(PADRE_6.x + 15), 224 + 2 * (PADRE_6.y - 17 - y0), sx(PADRE_6.x + 32), 224 + 2 * (PADRE_6.y - 9 - y0)));
      expect(fuera, 't=' + t).toBe(0);
    }
  });
  it('P2.6 (R6): la sombra de la pared hace lo mismo que él (pierna, cinturón, hacha) y el hacha está a la vista antes de tomarla', () => {
    expect(cambia('P2.6', 1100, 2000, 0, 56, ANCHO, 200, true)).toBeGreaterThan(150);    // la pierna sube al banquito, en la pared
    expect(cambia('P2.6', 3300, 3700, 0, 56, ANCHO, 200, true)).toBeGreaterThan(100);    // toma el hacha, en la pared
    const metal = (t: number): number => cuenta(pinta(plano('P2.6'), t), (v, j) => (v & ~EMISIVO) === idx('i') && en(j, 0, 250, 100, 360));
    expect(metal(1250)).toBeGreaterThan(30);                                            // apoyada junto al banco
  });
});

describe('acto II · V15: P2.7, los tres golpes (R7)', () => {
  const P = HUECO_PUERTA, FRIA = idx('j') | EMISIVO, X = idx('x'), J = idx('j'), A = idx('a');
  const fria = (t: number): number => cuenta(pinta(plano('P2.7'), t), (v, j) => v === FRIA && en(j, P.x - 2, P.y - 2, P.x + P.w + 2, P.y + P.h + 3));
  it('los golpes ocurren en el general (≤ 1,5 s): la cámara salta y la luz fría entra por las rendijas y por debajo', () => {
    expect(G27.toques[2]).toBeLessThan(G27.cerca); expect(G27.cerca).toBeLessThanOrEqual(1500);
    expect(fria(G27.toques[0] - 20)).toBe(0);
    for (const e of G27.toques) {
      const l = crearLienzo(); plano('P2.7').dibujar(l, e - 30, 0); expect(l.cam.x).toBe(0);
      expect(fria(e + 20), 'golpe ' + e).toBeGreaterThan(60);
    }
  });
  it('en cada golpe las tablas saltan 1 o 2 px y vuelven, y el dintel suelta una cortina de polvo de nieve', () => {
    const travesano = (t: number, k: number): number => {
      const l = pinta(plano('P2.7'), t);
      let fila = 999;                                                     // el canto del travesaño en la tabla k (el polvo puede tapar una columna)
      for (let x = 2; x < 7; x++) for (let y = P.y + 14; y < P.y + 27; y++) if ((l.pix[y * ANCHO + P.x + k * 8 + x] & ~EMISIVO) === idx('r')) { fila = Math.min(fila, y); break; }
      return fila;
    };
    for (const e of G27.toques) {
      const d = [0, 1, 2, 3].map(k => travesano(e + 20, k) - travesano(e - 10, k));
      expect(Math.max(...d.map(Math.abs)), 'golpe ' + e).toBeGreaterThanOrEqual(1);
      expect(Math.max(...d.map(Math.abs)), 'golpe ' + e).toBeLessThanOrEqual(2);
      const luego = Math.min(e + 450, G27.cerca - 10);                     // y vuelven (antes del corte al cerrado)
      expect([0, 1, 2, 3].map(k => travesano(luego, k) - travesano(e - 10, k))).toEqual([0, 0, 0, 0]);
    }
    const polvo = (t: number): number => cuenta(pinta(plano('P2.7'), t), (v, j) => (v === X || v === J || v === A) && en(j, P.x - 8, P.y - 8, P.x + P.w + 8, P.y + 70));
    expect(polvo(G27.toques[0] - 20)).toBe(0);
    expect(polvo(G27.toques[0] + 300)).toBeGreaterThan(15);
  });
  it('al primero gira la cabeza, al segundo el cuerpo y la sombra, al tercero baja el hacha', () => {
    const [a, b, c] = G27.toques, cabeza = (t: number): number => cambia('P2.7', a - 20, t, PADRE_6.x - 2, PADRE_6.y - 50, PADRE_6.x + 16, PADRE_6.y - 36);
    expect(cabeza(a - 10)).toBe(0); expect(cabeza(a + 200)).toBeGreaterThan(8);
    expect(PASOS_27[pasoEn(PASOS_27, b - 10)].slice(1)).toEqual(['hacha_alzada', 3]);
    expect(PASOS_27[pasoEn(PASOS_27, b + 200)].slice(1)).toEqual(['hacha_alzada', 2]);
    expect(PASOS_27[pasoEn(PASOS_27, c + 500)][1]).toBe('hacha_baja');
    expect(cambia('P2.7', b - 20, b + 250, 60, 180, 160, 292, true)).toBeGreaterThan(100);   // la sombra gira con él
  });
  it('corte de 0,6 s a la cara de la niña: el ojo se abre (2 × 2 con brillo, ampliado ×2) y su cara está a luz 3', () => {
    expect(G27.nina[1] - G27.nina[0]).toBe(600);
    const brillo = (t: number): number => cuenta(pinta(plano('P2.7'), t), (v, j) => (v & ~EMISIVO) === idx('x') && en(j, 93, 210, 113, 230));
    expect(brillo(G27.nina[0] + 50)).toBe(0); expect(brillo(G27.abre + 100)).toBeGreaterThanOrEqual(4);
    const l = pinta(plano('P2.7'), G27.abre + 100);
    expect(cuenta(l, (v, j) => (v & ~EMISIVO) === PIEL && en(j, 83, 200, 133, 250) && l.luz[j] >= 3)).toBeGreaterThan(60);
  });
});

describe('acto II · V15: P2.2–P2.3, la madre (A4, B22, B1)', () => {
  /** Una caja del mundo, vista en el cerrado ×2 de la cama. */
  const enCama = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => {
    const c = CAMA_CERCA;
    return en(j, 103 + 2 * (x0 - c.x), 224 + 2 * (y0 - c.y), 103 + 2 * (x1 - c.x), 224 + 2 * (y1 - c.y));
  };
  const piel = (id: string, t: number, x0: number, y0: number, x1: number, y1: number, luz = 0): number => {
    const l = pinta(plano(id), t);
    return cuenta(l, (v, j) => (v & ~EMISIVO) === PIEL && enCama(j, x0, y0, x1, y1) && l.luz[j] >= luz);
  };
  it('P2.2 sitúa en general ≤ 1,5 s y corta al cerrado ×2 de la cama; P2.3 sigue en ese mismo cerrado (el fundido encadena)', () => {
    expect(G22.cerca).toBeLessThanOrEqual(1500);
    expect(cambia('P2.2', G22.cerca - 20, G22.cerca + 20, 0, 0, ANCHO, ALTO)).toBeGreaterThan(40000);
    const cara = (id: string, t: number): number => piel(id, t, MADRE.x - 14, MADRE.y - 18, MADRE.x, MADRE.y - 6);
    expect(cara('P2.2', 4900)).toBeGreaterThan(60); expect(cara('P2.3', 100)).toBeGreaterThan(60);
  });
  it('P2.2: la tos se ve (los hombros saltan y la mano va a la boca) y la manta de él tapa la colcha roja de ella', () => {
    for (const t0 of G22.tos) expect(cambia('P2.2', t0 - 100, t0 + 100, ...caja(MADRE.x - 30, MADRE.y - 26, MADRE.x + 4, MADRE.y - 2)), 'tos ' + t0).toBeGreaterThan(80);
    const manta = (t: number): number => cuenta(pinta(plano('P2.2'), t), (v, j) => (v & ~EMISIVO) === idx('D') && enCama(j, MADRE.x - 54, MADRE.y - 12, MADRE.x - 26, MADRE.y + 2));
    expect(manta(G22.puesta - 100)).toBeLessThan(10); expect(manta(G22.puesta + 100)).toBeGreaterThan(200);
  });
  it('P2.3: la mano cae y cuelga, y la niña no la suelta: sus manos bajan con la de ella y siguen ahí al final', () => {
    expect(piel('P2.3', 400, MADRE.x - 35, MADRE.y + 6, MADRE.x - 29, MADRE.y + 12)).toBe(0);   // antes, las manos están arriba, en la cama
    for (const t of [G23.suelta[1] + 100, 2200, 3900]) {
      expect(piel('P2.3', t, MADRE.x - 29, MADRE.y + 8, MADRE.x - 25, MADRE.y + 12), 'madre ' + t).toBeGreaterThan(8);
      expect(piel('P2.3', t, MADRE.x - 35, MADRE.y + 6, MADRE.x - 29, MADRE.y + 12), 'niña ' + t).toBeGreaterThan(8);
    }
  });
  it('P2.3: la sombra de la cama crece en la pared, y las caras quedan a luz 3 en los instantes clave (B1)', () => {
    const oscuro = (t: number): number => { const l = pinta(plano('P2.3'), t); return cuenta(l, (_, j) => enCama(j, 100, 250, 156, 294) && l.luz[j] <= 1); };
    expect(oscuro(3800)).toBeGreaterThan(oscuro(300) + 1500);
    for (const [id, t] of [['P2.2', 1600], ['P2.2', 3800], ['P2.3', 400], ['P2.3', 2200], ['P2.3', 3300]] as const) {
      expect(piel(id, t, MADRE.x - 14, MADRE.y - 18, MADRE.x, MADRE.y - 6, 3), id + ' madre ' + t).toBeGreaterThan(40);
      expect(piel(id, t, PADRE.x - 14, PADRE.y - 58, PADRE.x + 4, PADRE.y - 36, 3), id + ' él ' + t).toBeGreaterThan(40);
    }
  });
  it('B22: la luz oval sube hasta su nivel en el centro y cae tramada (dos niveles mezclados), sin escalón de disco', () => {
    const l = crearLienzo(); limpiar(l, 0, 0); l.cam.x = 0; l.cam.y = 0;
    luzOvalo(l, 100, 200, 40, 20, 3);
    expect(l.luz[200 * ANCHO + 100]).toBe(3); expect(l.luz[200 * ANCHO + 141]).toBe(0); expect(l.luz[221 * ANCHO + 100]).toBe(0);
    let mezcla = 0;
    for (let x = 110; x < 139; x++) if (l.luz[200 * ANCHO + x] !== l.luz[200 * ANCHO + x + 1]) mezcla++;
    expect(mezcla).toBeGreaterThan(6);
  });
  /** La caja del mundo pasada a la pantalla del cerrado, para `cambia`. */
  function caja(x0: number, y0: number, x1: number, y1: number): [number, number, number, number] {
    const c = CAMA_CERCA;
    return [103 + 2 * (x0 - c.x), 224 + 2 * (y0 - c.y), 103 + 2 * (x1 - c.x), 224 + 2 * (y1 - c.y)];
  }
});
