import { describe, expect, it } from 'vitest';
import type { FormaAviso } from '../../../src/game/osos/tipos';
import { rasterAviso } from '../../../src/render/arena/avisos';
import { formaZonaDe } from '../../../src/render/osos/avisos_oso';
import { LADO_AVISO } from '../../../src/render/osos/registro';
import { data } from '../ayuda';

const A = data.osos.ataques;
const FORMAS: Array<[string, FormaAviso]> = [
  ['zarpazo', { tipo: 'cono', x: 0, y: 0, dir: { x: 1, y: 0 }, radio: A.zarpazo.radio_px, grados: A.zarpazo.cono_grados }],
  ['zarpazo girado', { tipo: 'cono', x: 0, y: 0, dir: { x: 0.6, y: -0.8 }, radio: A.zarpazo.radio_px, grados: A.zarpazo.cono_grados }],
  ['embestida', { tipo: 'franja', x: 0, y: 0, dir: { x: 0, y: 1 }, largo: A.embestida.largo_px, ancho: A.embestida.ancho_px }],
  ['embestida diagonal', { tipo: 'franja', x: 0, y: 0, dir: { x: 0.7071, y: 0.7071 }, largo: A.embestida.largo_px, ancho: A.embestida.ancho_px }],
  ['aplastar pardo', { tipo: 'circulo', x: 0, y: 0, radio: A.aplastar.radio_px.pardo }],
  ['aplastar cano', { tipo: 'circulo', x: 0, y: 0, radio: A.aplastar.radio_px.cano }],
];

describe('avisos de los osos', () => {
  for (const [nombre, f] of FORMAS) {
    it(`${nombre}: el raster no está vacío y cabe en el lienzo de ${LADO_AVISO} px`, () => {
      for (const escalon of [0, 2, 99]) {
        const r = rasterAviso(formaZonaDe(f), escalon);
        let opacos = 0;
        for (let i = 3; i < r.rgba.length; i += 4) if (r.rgba[i] > 0) opacos++;
        expect(opacos, `escalón ${escalon}`).toBeGreaterThan(20);
        expect(r.ox).toBeGreaterThanOrEqual(-LADO_AVISO / 2);
        expect(r.oy).toBeGreaterThanOrEqual(-LADO_AVISO / 2);
        expect(r.ox + r.w).toBeLessThanOrEqual(LADO_AVISO / 2);
        expect(r.oy + r.h).toBeLessThanOrEqual(LADO_AVISO / 2);
      }
    });
  }

  it('la franja que gira se redondea a pasos de 2°: dos direcciones casi iguales dan la misma forma', () => {
    const f = FORMAS[2][1];
    const a = formaZonaDe(f, { x: Math.cos(0.5), y: Math.sin(0.5) });
    const b = formaZonaDe(f, { x: Math.cos(0.505), y: Math.sin(0.505) });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('la forma de la arena conserva las medidas del evento', () => {
    expect(formaZonaDe(FORMAS[0][1])).toMatchObject({ tipo: 'cono', r: 32, anguloGrados: 110 });
    const e = formaZonaDe(FORMAS[2][1]);
    expect(e).toMatchObject({ tipo: 'franja', ancho: 22 });
    if (e.tipo === 'franja') expect(Math.hypot(e.bx - e.ax, e.by - e.ay)).toBeCloseTo(150, 5);
  });
});
