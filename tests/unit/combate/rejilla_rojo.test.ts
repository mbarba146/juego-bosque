// Lo rojo es lo que pega, en todos los ataques con zona de las tres fases: rejilla de 2 px alrededor de lo dibujado.
// Oráculo propio (distancias a la forma, sin usar geometria.ts). Una discrepancia es un punto que pega sin estar rojo, o al revés.
import { describe, expect, it } from 'vitest';
import { actualizarZonas, ataquePorId, iniciarActivo, iniciarAviso, jugadorEnZona } from '../../../src/game/combate/ataques';
import type { Zona } from '../../../src/game/combate/tipos';
import { cfg, nuevo } from './ayuda';

const PR = cfg.jugador.hitbox_radio_px;
const PASO = 2;
type V = { x: number; y: number };
const IDS = cfg.jefe.fases.flatMap((f) => f.ataques.map((a) => ({ id: a.id, fase: f.id }))).filter((a) => a.id !== 'conejos');

function dSeg(p: V, a: V, b: V): number {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2)) : 0;
  return Math.hypot(p.x - a.x - (b.x - a.x) * t, p.y - a.y - (b.y - a.y) * t);
}

/** Distancia (0 si está dentro) del punto a la forma dibujada de la zona. */
function distForma(z: Zona, p: V): number {
  const f = z.forma;
  if (f.tipo === 'circulo') return Math.max(0, Math.hypot(p.x - z.x, p.y - z.y) - f.r);
  if (f.tipo === 'rect') return Math.hypot(Math.max(Math.abs(p.x - z.x) - f.ancho / 2, 0), Math.max(Math.abs(p.y - z.y) - f.alto / 2, 0));
  if (f.tipo === 'franja') {
    const l = Math.hypot(f.bx - f.ax, f.by - f.ay), ux = (f.bx - f.ax) / l, uy = (f.by - f.ay) / l;
    const dx = p.x - (f.ax + f.bx) / 2, dy = p.y - (f.ay + f.by) / 2;
    return Math.hypot(Math.max(Math.abs(dx * ux + dy * uy) - l / 2, 0), Math.max(Math.abs(-dx * uy + dy * ux) - f.ancho / 2, 0));
  }
  // cono: se muestrea el contorno (arco cada 0,1 grado y los dos lados) y se decide el interior por ángulo
  const o = { x: z.x, y: z.y }, a0 = Math.atan2(f.dir.y, f.dir.x), m = (f.anguloGrados / 2) * (Math.PI / 180);
  const ang = Math.atan2(p.y - o.y, p.x - o.x) - a0;
  const da = Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang)));
  const d = Math.hypot(p.x - o.x, p.y - o.y);
  if (da <= m && d <= f.r) return 0;
  let mejor = Infinity;
  for (const s of [-1, 1]) mejor = Math.min(mejor, dSeg(p, o, { x: o.x + Math.cos(a0 + s * m) * f.r, y: o.y + Math.sin(a0 + s * m) * f.r }));
  for (let g = -m; g <= m; g += 0.0017) mejor = Math.min(mejor, Math.hypot(p.x - o.x - Math.cos(a0 + g) * f.r, p.y - o.y - Math.sin(a0 + g) * f.r));
  return mejor;
}

function caja(zs: Zona[]): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const z of zs) {
    const f = z.forma;
    const r = f.tipo === 'circulo' || f.tipo === 'cono' ? f.r : f.tipo === 'rect' ? Math.hypot(f.ancho, f.alto) / 2 : Math.max(Math.hypot(f.bx - f.ax, f.by - f.ay), 1);
    const c = f.tipo === 'franja' ? { x: (f.ax + f.bx) / 2, y: (f.ay + f.by) / 2 } : { x: z.x, y: z.y };
    const rr = f.tipo === 'franja' ? r / 2 + f.ancho : r;
    x0 = Math.min(x0, c.x - rr); x1 = Math.max(x1, c.x + rr); y0 = Math.min(y0, c.y - rr); y1 = Math.max(y1, c.y + rr);
  }
  return { x0: x0 - PR - 6, y0: y0 - PR - 6, x1: x1 + PR + 6, y1: y1 + PR + 6 };
}

/** Prepara el ataque, devuelve lo que se dibuja en el aviso y todas las posiciones que toma el cuerpo dañino mientras dura. */
function preparar(id: string, fase: number, golpe = 0): { dibujado: Zona[]; dano: Zona[][] } {
  const c = nuevo();
  c.jefe.fase = fase;
  c.jefe.x = -50; c.jefe.y = 10;
  c.jefe.estado = 'TELEGRAPH';
  c.jugador.x = 30; c.jugador.y = 20;
  c.jefe.ataque = id;
  const a = ataquePorId(cfg, id);
  iniciarAviso(c, cfg, a, golpe, a.telegraph_ms);
  const dibujado = structuredClone(c.zonas.filter((z) => z.dueno === id && z.tipo === 'aviso'));
  iniciarActivo(c, cfg, a, golpe);
  c.jugador.x = 9999; c.jugador.y = 9999;
  const efecto = (z: Zona): boolean => z.dueno === id && (z.tipo === 'dano' || z.tipo === 'frena');
  // El último paso del cuerpo (tMs == activaMs) todavía golpea en el juego: se alarga la vida para poder mirarlo.
  for (const z of c.zonas.filter(efecto)) z.activaMs += 40;
  const dano: Zona[][] = [structuredClone(c.zonas.filter(efecto))];
  for (let t = 20; t <= a.activo_ms; t += 20) {
    actualizarZonas(c, cfg, 20);
    dano.push(structuredClone(c.zonas.filter(efecto)));
  }
  return { dibujado, dano };
}

function discrepancias(id: string, fase: number, golpe = 0): { malos: string[]; rojos: number; fuera: number } {
  const { dibujado, dano } = preparar(id, fase, golpe);
  expect(dibujado.length, `${id} sin zona dibujada`).toBeGreaterThan(0);
  expect(dano.flat().length, `${id} sin zona de daño`).toBeGreaterThan(0);
  const b = caja(dibujado);
  const malos: string[] = [];
  let rojos = 0, fuera = 0;
  for (let x = b.x0; x <= b.x1; x += PASO) {
    for (let y = b.y0; y <= b.y1; y += PASO) {
      const p = { x, y };
      if (Math.hypot(x, y) > cfg.arena.radio_px) continue; // el jugador no puede estar fuera de la arena
      const d = Math.min(...dibujado.map((z) => distForma(z, p)));
      if (Math.abs(d - PR) < 0.1) continue; // en el borde exacto decide el redondeo
      const toca = d <= PR;
      const pega = dano.some((zs) => zs.some((z) => jugadorEnZona(z, p, PR)));
      if (pega !== toca) malos.push(`${x},${y} a ${d.toFixed(1)} px: ${pega ? 'pega sin estar rojo' : 'rojo que no pega'}`);
      if (toca) rojos++; else fuera++;
    }
  }
  return { malos, rojos, fuera };
}

describe.each(IDS)('rejilla de 2 px: $id', ({ id, fase }) => {
  it('el hitbox pega si y solo si toca lo rojo (0 discrepancias)', () => {
    const r = discrepancias(id, fase);
    expect(r.malos.slice(0, 5), `${r.malos.length} discrepancias`).toEqual([]);
    expect(r.rojos).toBeGreaterThan(20);
    expect(r.fuera).toBeGreaterThan(20);
  });
});

describe('jabalí: la segunda embestida (tras el giro) también pega solo donde está rojo', () => {
  it('golpe 1', () => {
    const r = discrepancias('jabali', 2, 1);
    expect(r.malos.slice(0, 5)).toEqual([]);
  });
});
