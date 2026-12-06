// Los dúos de la familia tras las correcciones V15: el abrazo (P7.5) y anudar la bufanda (P1.4).
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import type { Lienzo } from '../../../src/cinematica/nucleo/tipos';
import { anclasFamilia, luciaAdulta } from '../../../src/cinematica/personajes/familia';
import { anudar, reencuentro } from '../../../src/cinematica/personajes/familia_duos';
import { ABRAZO_X } from '../../../src/cinematica/personajes/lucia_adulta_2';
import { lenador } from '../../../src/cinematica/personajes/lenador';

const X = 100, Y = 200;
const en = (l: Lienzo, i: number, j: number): number => l.pix[j * l.ancho + i] & 127;
/** Cuántos píxeles de la caja cumplen la condición. */
function cuenta(l: Lienzo, x: number, y: number, w: number, h: number, si: (v: number, i: number, j: number) => boolean): number {
  let n = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (si(en(l, i, j), i, j)) n++;
  return n;
}

describe('abrazo (V15): ella apoya la cabeza en su hombro', () => {
  it('en los cuadros 3–5 la cabeza de él queda casi entera a la vista, con sus ojos cerrados y su barba', () => {
    const solo = crearLienzo(), duo = crearLienzo();
    for (const k of [3, 4, 5]) {
      limpiar(solo); limpiar(duo);
      lenador(solo, X, Y, { edad: 'erguido', pose: 'abrazo', cuadro: k, capa: 'fondo' });
      reencuentro(duo, X, Y, 'abrazo', k);
      // La cabeza de él: lo que hay de 46 px del suelo para arriba (gorro, cara y barba).
      const cabeza = cuenta(solo, X - 20, Y - 64, 44, 18, (v) => v > 0);
      const tapada = cuenta(solo, X - 20, Y - 64, 44, 18, (v, i, j) => v > 0 && en(duo, i, j) !== v);
      expect(cabeza, `cabeza ${k}`).toBeGreaterThan(90);
      expect(tapada / cabeza, `tapada ${k}`).toBeLessThan(0.08);
    }
  });
  it('ella baja la cabeza 6 px más que antes y se le ve la cara, por delante del brazo de él', () => {
    const l = crearLienzo();
    const alta = anclasFamilia('adulta', X, Y, { pose: 'abrazo', cuadro: 2 }).coronillaY;
    for (const k of [4, 5]) {
      limpiar(l);
      reencuentro(l, X, Y, 'abrazo', k);
      const a = anclasFamilia('adulta', X + ABRAZO_X[k], Y, { pose: 'abrazo', cuadro: k, espejo: true });
      expect(a.coronillaY - alta, `baja ${k}`).toBeGreaterThanOrEqual(6 + 8);      // antes bajaba 8 y 9
      expect(cuenta(l, a.coronillaX - 8, a.coronillaY, 16, 14, (v) => v === idx('s')), `piel ${k}`).toBeGreaterThan(30);
      expect(cuenta(l, X - 24, Y - 64, 70, 64, (v) => v === idx('y')), `bufanda ${k}`).toBeGreaterThan(30);
    }
  });
  it('sola, la adulta del abrazo sigue pisando el suelo y cabe en su caja', () => {
    const l = crearLienzo();
    for (let k = 0; k < 6; k++) {
      const c = luciaAdulta(l, X, Y, { pose: 'abrazo', cuadro: k });
      expect(c.y + c.h, `pisa ${k}`).toBe(Y);
      expect(c.h, `alto ${k}`).toBeLessThanOrEqual(62);
    }
  });
});

describe('anudar (V15): las manos de la madre van al cuello', () => {
  const AJENO = ['C', 'D', 'M', 'L', 'y', 'o'].map(idx);   // mangas y chal de la madre y bufanda
  it('en los 8 cuadros la cara de la niña queda libre: ni mangas, ni conejo, ni bufanda encima', () => {
    const l = crearLienzo();
    for (let k = 0; k < 8; k++) {
      limpiar(l);
      anudar(l, X, Y, k);
      // La cara: de la frente al mentón (y − 34 … y − 27) y de la nariz (x − 7) a la sien; ella mira a la izquierda.
      expect(cuenta(l, X - 7, Y - 34, 8, 8, (v) => AJENO.includes(v)), `tapada ${k}`).toBe(0);
      expect(cuenta(l, X - 7, Y - 34, 8, 8, (v) => v === idx('m') || v === idx('p')), `conejo ${k}`).toBe(0);   // el conejo es de nogal (V15-manos): `m`, `c`, `p`
      expect(cuenta(l, X - 7, Y - 34, 8, 8, (v) => v === idx('s')), `piel ${k}`).toBeGreaterThan(k < 6 ? 30 : 18);
    }
  });
  it('la bufanda suelta es larga (cuelga más de 12 px) y se va acortando hasta quedar anudada', () => {
    const l = crearLienzo(), largo: number[] = [];
    for (let k = 0; k < 4; k++) {
      limpiar(l);
      anudar(l, X, Y, k);
      let y0 = 999, y1 = -1;
      for (let j = Y - 40; j < Y; j++) if (cuenta(l, X - 24, j, 15, 1, (v) => v === idx('y')) > 0) { y0 = Math.min(y0, j); y1 = j; }
      largo.push(y1 - y0 + 1);
    }
    expect(largo[0]).toBeGreaterThan(12);
    for (let k = 1; k < 4; k++) expect(largo[k], `cuadro ${k}`).toBeLessThanOrEqual(largo[k - 1]);
    expect(largo[3]).toBeLessThan(largo[0]);
  });
});
