// Todos los avisos con zona: forma final desde el primer cuadro y opacidad que sube durante los ms reales del aviso (sin tocar telegraph_ms).
import { describe, expect, it } from 'vitest';
import { ataquePorId, iniciarAviso } from '../../../src/game/combate/ataques';
import type { Zona } from '../../../src/game/combate/tipos';
import { avanceZona, escalonDe, opacidadVaso, rasterAviso } from '../../../src/render/arena/avisos';
import { PAL_ARENA } from '../../../src/render/arena/paleta_arena';
import { cfg, nuevo } from '../combate/ayuda';

const IDS = cfg.jefe.fases.flatMap((f) => f.ataques.map((a) => ({ id: a.id, fase: f.id }))).filter((a) => a.id !== 'conejos');

describe.each(IDS)('aviso de $id', ({ id, fase }) => {
  const a = ataquePorId(cfg, id);
  const c = nuevo();
  c.jefe.fase = fase; c.jefe.x = -50; c.jefe.y = 10; c.jugador.x = 30; c.jugador.y = 20; c.jefe.ataque = id;
  iniciarAviso(c, cfg, a, 0, a.telegraph_ms);
  const zonas = c.zonas.filter((z) => z.tipo === 'aviso') as Zona[];

  it('su llenado recorre 0 a 1 durante el telegraph_ms real', () => {
    expect(zonas.length).toBeGreaterThan(0);
    for (const z of zonas) {
      expect(avanceZona(z.tipo, 0, z.activaMs)).toBe(0);
      expect(avanceZona(z.tipo, a.telegraph_ms / 2, z.activaMs)).toBeCloseTo(0.5, 1);
      expect(avanceZona(z.tipo, a.telegraph_ms, z.activaMs)).toBeGreaterThanOrEqual(0.99);
    }
  });

  it('la forma pintada es idéntica en el primer cuadro y en el último; solo cambia la opacidad', () => {
    for (const z of zonas) {
      const pinta = (av: number) => {
        const r = rasterAviso(z.forma, escalonDe(z.forma, av), 2, { d: PAL_ARENA.d, e: PAL_ARENA.e }, { rayaPx: 2, estilo: 'vaso' });
        return { alfa: Array.from({ length: r.w * r.h }, (_, i) => r.rgba[i * 4 + 3]), ox: r.ox, oy: r.oy };
      };
      const p0 = pinta(0), p1 = pinta(1);
      expect(p0.alfa.map((v) => v > 0)).toEqual(p1.alfa.map((v) => v > 0));
      const relleno = (v: number[]): number => Math.min(...v.filter((x) => x > 0)); // el contorno siempre es opaco
      expect(relleno(p0.alfa)).toBeLessThan(relleno(p1.alfa));
      expect(opacidadVaso(z.forma, escalonDe(z.forma, 0))).toBeGreaterThan(0);
    }
  });
});
