// El dibujo del vaso de agua: la zona roja entera desde el primer cuadro, a su tamaño final, y coincide con la que pega.
import { describe, expect, it } from 'vitest';
import { cajaDe, dentroDe, escalonesDe, opacidadVaso, rasterAviso, type FormaAviso } from '../../../src/render/arena/avisos';
import { PAL_ARENA } from '../../../src/render/arena/paleta_arena';
import { circuloTocaFranja } from '../../../src/game/combate/geometria';

const F: FormaAviso = { tipo: 'franja', ax: -20, ay: 30, bx: 44, by: 30, ancho: 12 };
const VASO = { d: PAL_ARENA.d, e: PAL_ARENA.e };
const hex = (r: number, g: number, b: number): string => '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');

function pintados(escalon: number, extra = {}): Set<string> {
  const r = rasterAviso(F, escalon, 2, VASO, { rayaPx: 2, estilo: 'vaso', ...extra });
  const s = new Set<string>();
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.rgba[(y * r.w + x) * 4 + 3] > 0) s.add(`${r.ox + x},${r.oy + y}`);
  return s;
}

describe('vaso de agua: dibujo', () => {
  it('desde el primer cuadro pinta la misma superficie que al golpe (cambia la opacidad, no el tamaño)', () => {
    const primero = pintados(0), ultimo = pintados(escalonesDe(F));
    expect(primero.size).toBeGreaterThan(300);
    expect([...primero].sort()).toEqual([...ultimo].sort());
  });

  it('todos los píxeles pintados caen en la franja y la franja queda cubierta entera (sin rayas huecas)', () => {
    const p = pintados(0);
    const c = cajaDe(F);
    for (let y = c.y0; y < c.y1; y++) {
      for (let x = c.x0; x < c.x1; x++) {
        expect(p.has(`${x},${y}`), `${x},${y}`).toBe(dentroDe(F, { x: x + 0.5, y: y + 0.5 }));
      }
    }
  });

  it('contorno en d y relleno en e; nada de f (el hielo) ni del color por alcanzar', () => {
    const r = rasterAviso(F, 0, 2, VASO, { rayaPx: 2, estilo: 'vaso' });
    const colores = new Set<string>();
    for (let i = 0; i < r.w * r.h; i++) if (r.rgba[i * 4 + 3]) colores.add(hex(r.rgba[i * 4], r.rgba[i * 4 + 1], r.rgba[i * 4 + 2]));
    expect([...colores].sort()).toEqual([PAL_ARENA.d, PAL_ARENA.e].sort());
  });

  it('la opacidad crece con el aviso hasta 1 en el golpe y nunca es 0', () => {
    const n = escalonesDe(F);
    const op = Array.from({ length: n + 1 }, (_, i) => opacidadVaso(F, i));
    expect(op[0]).toBeGreaterThan(0);
    expect(op[n]).toBe(1);
    op.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(op[i]));
    const r = rasterAviso(F, n, 2, VASO, { estilo: 'vaso' });
    expect(Math.max(...Array.from({ length: r.w * r.h }, (_, i) => r.rgba[i * 4 + 3]))).toBe(255);
  });

  it('con recorte al radio 120, lo pintado es lo de la franja que cae dentro del claro (y lo que pega ahí se ve)', () => {
    const x = 60, y = 60, radio = 120; // la franja (en x..x+64) sale del círculo
    const p = pintados(0, { recorte: { x, y, radio } });
    const c = cajaDe(F);
    let dentroClaro = 0;
    for (let v = c.y0; v < c.y1; v++) {
      for (let u = c.x0; u < c.x1; u++) {
        const enForma = dentroDe(F, { x: u + 0.5, y: v + 0.5 });
        const enClaro = Math.hypot(x + u + 0.5, y + v + 0.5) < radio;
        expect(p.has(`${u},${v}`), `${u},${v}`).toBe(enForma && enClaro);
        if (enForma && enClaro) dentroClaro++;
      }
    }
    expect(dentroClaro).toBeGreaterThan(100);
    expect(p.size).toBeLessThan(pintados(0).size);
    // el centro de un píxel visible dentro del claro también está dentro de lo que el daño considera franja (radio 0)
    const dentroDano = (u: number, v: number): boolean => circuloTocaFranja({ x: F.ax, y: F.ay }, { x: F.bx, y: F.by }, F.ancho, 0, { x: u + 0.5, y: v + 0.5 });
    for (const k of p) { const [u, v] = k.split(',').map(Number); if (dentroDe(F, { x: u + 0.5, y: v + 0.5 })) expect(dentroDano(u, v)).toBe(true); }
  });
});
