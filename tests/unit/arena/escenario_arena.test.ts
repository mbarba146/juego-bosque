// El suelo, el cerco de árboles, el clima y los avisos de la arena vacía (cálculo puro, sin navegador).
import { describe, expect, it } from 'vitest';
import cfgJson from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { ARBOLES_N, RADIO_ARBOL_IMPAR, RADIO_ARBOL_PAR, posicionesArboles } from '../../../src/render/arena/arboles_arena';
import { claveAviso, PALETA_NIEVE_AVISO, rasterAviso, sobresale } from '../../../src/render/arena/avisos';
import { CLIMA, crearCopos, moverCopos, trazosCopo, vetasBanda, vetasViento } from '../../../src/render/arena/clima_calculo';
import { PAL_ARENA } from '../../../src/render/arena/paleta_arena';
import { manchaEn, nieveEn } from '../../../src/render/arena/suelo_arena';
import { alfaNiebla, ALFA_NIEBLA_FUERA, ALFAS_NIEBLA } from '../../../src/render/arena/texturas_codigo';

const A = cargarConfig(cfgJson).arena;

describe('niebla y banda de ventisca', () => {
  it('la banda de 4 escalones va por dentro del borde duro: 0,2 a 0,8 entre radio-ancho y radio', () => {
    const { radio_px: R, niebla_ancho_px: W } = A;
    expect(alfaNiebla(R - W - 1, R, W)).toBe(0);
    ALFAS_NIEBLA.forEach((a, i) => expect(alfaNiebla(R - W + i * (W / 4) + 0.5, R, W)).toBe(a));
    expect(alfaNiebla(R + 1, R, W)).toBe(ALFAS_NIEBLA[3]);
    expect(alfaNiebla(R + W + 1, R, W)).toBe(ALFA_NIEBLA_FUERA);
  });

  it('la nieve se espeja en la celda de al lado y la mancha es pequeña', () => {
    expect(nieveEn(3, 5)).toBe(nieveEn(16 + 15 - 3, 5));
    expect(manchaEn(0, 0)).not.toBeNull();
    expect(manchaEn(A.lumbre.radio_px + 5, 0)).toBeNull();
  });
});

describe('cerco de árboles', () => {
  it('hay 13 árboles (sin el del eje sur), con los pies en los radios 152 y 166 y la entrada libre de ~40 px', () => {
    const t = posicionesArboles();
    expect(t.length).toBe(ARBOLES_N - 1);
    for (const p of t) expect([RADIO_ARBOL_PAR, RADIO_ARBOL_IMPAR].some(r => Math.abs(Math.hypot(p.x, p.y) - r) < 1e-6)).toBe(true);
    const sur = t.filter(p => p.y > 0).map(p => Math.abs(p.x));
    expect(Math.min(...sur) * 2).toBeGreaterThanOrEqual(40);
  });

  it('los del sur muestran la cara y los del norte la espalda', () => {
    const t = posicionesArboles();
    expect(t.some(p => p.cara && p.y > 0)).toBe(true);
    expect(t.filter(p => p.y < 0).every(p => !p.cara)).toBe(true);
  });
});

describe('clima', () => {
  it('F1 30 copos, F2 60, F3 ninguno; vetas de banda 12, 28 y 0; velo b al 25 % y t al 8 %', () => {
    expect([1, 2, 3].map(f => crearCopos(f, 276, 597).length)).toEqual([30, 60, 0]);
    expect([1, 2, 3].map(f => vetasBanda(f, 0, A.radio_px, A.niebla_ancho_px).length / 6)).toEqual([12, 28, 0]);
    expect(CLIMA[2].velo).toEqual(['b', 0.25]);
    expect(CLIMA[3].velo).toEqual(['t', 0.08]);
    expect(CLIMA[1].velo).toBeNull();
  });

  it('las vetas de la banda quedan dentro de la banda (entre radio-ancho y radio)', () => {
    for (const v of vetasBanda(2, 1234, A.radio_px, A.niebla_ancho_px)) {
      const d = Math.hypot(v.x + 0.5, v.y + 0.5);
      expect(d).toBeGreaterThanOrEqual(A.radio_px - A.niebla_ancho_px - 2);
      expect(d).toBeLessThanOrEqual(A.radio_px + 1);
    }
  });

  it('los copos de F1 son `x` y, uno de cada tres, `q` de 2 px; los de F2 son tres puntos `x`', () => {
    const c1 = crearCopos(1, 276, 597);
    expect(c1.filter(p => p.q).length).toBe(10);
    expect(trazosCopo(c1[2], 1, null)).toEqual([expect.objectContaining({ k: 'q', w: 2 })]);
    expect(trazosCopo(crearCopos(2, 276, 597)[0], 2, null).length).toBe(3);
  });

  it('los copos de F1 caen su velocidad en vertical por segundo', () => {
    const c = crearCopos(1, 276, 597), y0 = c[0].y;
    moverCopos(c, 1, 1000, 276, 597, null);
    expect(c[0].y).toBeCloseTo((y0 + CLIMA[1].vel) % 597, 5);
  });

  it('el aviso de la ventisca trae 5 vetas `q` y en la racha pasan a `x`', () => {
    const aviso = vetasViento({ x: 1, y: 0 }, 0.4, false), racha = vetasViento({ x: 1, y: 0 }, 0.4, true);
    expect(new Set(aviso.map(t => t.k))).toEqual(new Set(['q']));
    expect(new Set(racha.map(t => t.k))).toEqual(new Set(['x']));
    expect(new Set(aviso.map(t => Math.floor(t.y / 4))).size).toBeGreaterThanOrEqual(5);
  });
});

describe('avisos sobre la nieve', () => {
  const franja = { tipo: 'franja' as const, ax: 0, ay: 0, bx: 0, by: 240, ancho: 20 };
  const colores = (r: ReturnType<typeof rasterAviso>) => {
    const s = new Set<string>();
    for (let i = 0; i < r.rgba.length; i += 4) {
      if (r.rgba[i + 3]) s.add(`#${[0, 1, 2].map(k => r.rgba[i + k].toString(16).padStart(2, '0')).join('')}`);
    }
    return s;
  };
  const lejos = (r: ReturnType<typeof rasterAviso>) => {
    let m = 0;
    for (let i = 0; i < r.rgba.length; i += 4) {
      if (r.rgba[i + 3]) m = Math.max(m, Math.hypot(r.ox + ((i / 4) % r.w) + 0.5, r.oy + Math.floor(i / 4 / r.w) + 0.5));
    }
    return m;
  };

  it('el recorte deja el dibujo dentro del radio 120 (y sin recorte la franja lo pasa)', () => {
    const lib = rasterAviso(franja, 0, 2, PALETA_NIEVE_AVISO, { rayaPx: 2 });
    const rec = rasterAviso(franja, 0, 2, PALETA_NIEVE_AVISO, { rayaPx: 2, recorte: { x: 0, y: 0, radio: A.radio_px } });
    expect(lejos(lib)).toBeGreaterThan(A.radio_px);
    expect(lejos(rec)).toBeLessThan(A.radio_px);
  });

  it('las rayas por alcanzar son `z` y el contorno `d` (no `q` ni `o`, que no se leen sobre la nieve)', () => {
    const c = colores(rasterAviso({ tipo: 'circulo', r: 20 }, 0, 2, PALETA_NIEVE_AVISO, { rayaPx: 2 }));
    expect([...c].sort()).toEqual([PAL_ARENA.d, PAL_ARENA.z].sort());
  });

  it('en el golpe todo el relleno pasa a `d`; el escalón intermedio trae `e` (alcanzado)', () => {
    const f = { tipo: 'circulo' as const, r: 20 };
    expect([...colores(rasterAviso(f, 99, 2, PALETA_NIEVE_AVISO))]).toEqual([PAL_ARENA.d]);
    expect(colores(rasterAviso(f, 2, 2, PALETA_NIEVE_AVISO)).has(PAL_ARENA.e)).toBe(true);
  });

  it('la clave de caché distingue la posición solo si el recorte cambia el dibujo', () => {
    const c = { tipo: 'circulo' as const, r: 10 };
    expect(sobresale(c, 0, 0, 120)).toBe(false);
    expect(sobresale(c, 115, 0, 120)).toBe(true);
    expect(claveAviso(c, 0, { recorte: { x: 0, y: 0, radio: 120 } })).toBe(claveAviso(c, 0, { recorte: { x: 5, y: 5, radio: 120 } }));
    expect(claveAviso(c, 0, { recorte: { x: 115, y: 0, radio: 120 } })).not.toBe(claveAviso(c, 0, { recorte: { x: 110, y: 0, radio: 120 } }));
  });

  it('el hielo es damero `f` con brillos `x` y el charco `p` con borde `z`', () => {
    const f = { tipo: 'circulo' as const, r: 20 };
    expect([...colores(rasterAviso(f, 0, 2, {}, { estilo: 'hielo', rayaPx: 2 }))].sort()).toEqual([PAL_ARENA.f, PAL_ARENA.x].sort());
    expect([...colores(rasterAviso(f, 0, 2, {}, { estilo: 'charco' }))].sort()).toEqual([PAL_ARENA.p, PAL_ARENA.z].sort());
  });
});
