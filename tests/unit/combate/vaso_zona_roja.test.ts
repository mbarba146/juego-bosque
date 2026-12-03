// El vaso de agua (raices): lo rojo es lo que pega. El daño sale de la misma forma que se dibuja.
import { describe, expect, it } from 'vitest';
import { actualizarZonas, ataquePorId, iniciarActivo, iniciarAviso } from '../../../src/game/combate/ataques';
import type { EstadoCombate, Zona } from '../../../src/game/combate/tipos';
import { cfg, nuevo } from './ayuda';

const at = ataquePorId(cfg, 'raices');
const area = at.area as Record<string, number>;
const PR = cfg.jugador.hitbox_radio_px;

/** Prepara el aviso con el jugador en `p` y el jefe a la izquierda; devuelve el estado y la franja avisada. */
function aviso(p = { x: 60, y: 20 }): { c: EstadoCombate; forma: Extract<Zona['forma'], { tipo: 'franja' }> } {
  const c = nuevo();
  c.jefe.x = -40;
  c.jefe.y = 10;
  c.jefe.estado = 'TELEGRAPH';
  c.jugador.x = p.x;
  c.jugador.y = p.y;
  iniciarAviso(c, cfg, at, 0, at.telegraph_ms);
  const z = c.zonas.find((x) => x.dueno === 'raices' && x.tipo === 'aviso') as Zona;
  return { c, forma: z.forma as never };
}

/** Distancia del punto al rectángulo (largo × ancho) de la franja, medida con ejes propios. Es el oráculo, no usa geometria.ts. */
function distARect(f: { ax: number; ay: number; bx: number; by: number; ancho: number }, p: { x: number; y: number }): number {
  const l = Math.hypot(f.bx - f.ax, f.by - f.ay);
  const ux = (f.bx - f.ax) / l, uy = (f.by - f.ay) / l;
  const mx = (f.ax + f.bx) / 2, my = (f.ay + f.by) / 2;
  const a = Math.abs((p.x - mx) * ux + (p.y - my) * uy) - l / 2;
  const b = Math.abs(-(p.x - mx) * uy + (p.y - my) * ux) - f.ancho / 2;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0);
}

function recibeDano(c0: EstadoCombate, p: { x: number; y: number }): boolean {
  const c = structuredClone(c0);
  c.jugador.x = p.x;
  c.jugador.y = p.y;
  const v = c.jugador.vida;
  actualizarZonas(c, cfg, 0);
  return c.jugador.vida < v;
}

describe('vaso de agua: la franja dibujada es la que pega', () => {
  it('la franja del aviso sale de data/combate.json (largo, ancho y distancia detrás del jugador)', () => {
    const { c, forma } = aviso();
    const u = c.jefe.apunta;
    const m = { x: (forma.ax + forma.bx) / 2, y: (forma.ay + forma.by) / 2 };
    expect(Math.hypot(forma.bx - forma.ax, forma.by - forma.ay)).toBeCloseTo(area.largo_px, 6);
    expect(forma.ancho).toBe(area.ancho_px);
    expect(m.x).toBeCloseTo(c.jugador.x + u.x * area.detras_del_jugador_px, 6);
    expect(m.y).toBeCloseTo(c.jugador.y + u.y * area.detras_del_jugador_px, 6);
    // perpendicular al eje jefe-jugador
    expect((forma.bx - forma.ax) * u.x + (forma.by - forma.ay) * u.y).toBeCloseTo(0, 6);
  });

  it('el golpe usa exactamente la forma del aviso (posición, ángulo, largo y ancho)', () => {
    const { c, forma } = aviso();
    iniciarActivo(c, cfg, at, 0);
    const d = c.zonas.find((z) => z.dueno === 'raices' && z.tipo === 'dano') as Zona;
    expect(d.forma).toEqual(forma);
  });

  it('rejilla de 2 px: recibe daño si y solo si su hitbox toca la franja dibujada', () => {
    const { c, forma } = aviso();
    iniciarActivo(c, cfg, at, 0);
    const cx = (forma.ax + forma.bx) / 2, cy = (forma.ay + forma.by) / 2;
    let dentro = 0, fuera = 0;
    const margen = area.largo_px / 2 + PR + 6;
    for (let x = cx - margen; x <= cx + margen; x += 2) {
      for (let y = cy - margen; y <= cy + margen; y += 2) {
        const d = distARect(forma, { x, y });
        if (Math.abs(d - PR) < 0.05) continue; // justo en el borde: el redondeo decide, no la regla
        const toca = d <= PR;
        expect(recibeDano(c, { x, y }), `punto ${x},${y} a ${d.toFixed(2)} px de lo rojo`).toBe(toca);
        if (toca) dentro++; else fuera++;
      }
    }
    expect(dentro).toBeGreaterThan(50);
    expect(fuera).toBeGreaterThan(50);
  });

  it('si el jugador se mueve durante el aviso, la franja queda donde se avisó', () => {
    const { c, forma } = aviso();
    const antes = structuredClone(forma);
    c.jugador.x = 0;
    c.jugador.y = -50;
    actualizarZonas(c, cfg, at.telegraph_ms / 2);
    const z = c.zonas.find((x) => x.dueno === 'raices' && x.tipo === 'aviso') as Zona;
    expect(z.forma).toEqual(antes);
    iniciarActivo(c, cfg, at, 0);
    const d = c.zonas.find((x) => x.dueno === 'raices' && x.tipo === 'dano') as Zona;
    expect(d.forma).toEqual(antes);
    // donde estaba parado al avisar ya no pega; en la franja sí
    expect(recibeDano(c, { x: (antes.ax + antes.bx) / 2, y: (antes.ay + antes.by) / 2 })).toBe(true);
    expect(recibeDano(c, { x: 60, y: 20 })).toBe(false);
  });

  it('el resto de hielo no hace daño aunque el jugador esté encima', () => {
    const { c, forma } = aviso();
    iniciarActivo(c, cfg, at, 0);
    c.zonas = c.zonas.filter((z) => z.tipo !== 'dano');
    expect(c.zonas.some((z) => z.tipo === 'muro' && z.dano === 0)).toBe(true);
    expect(recibeDano(c, { x: (forma.ax + forma.bx) / 2, y: (forma.ay + forma.by) / 2 })).toBe(false);
  });
});
