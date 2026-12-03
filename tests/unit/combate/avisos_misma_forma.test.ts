// Todo ataque con zona: lo que el aviso dibuja es la forma con la que luego se daña (misma posición, ángulo, largo y ancho).
import { describe, expect, it } from 'vitest';
import { ataquePorId, iniciarActivo, iniciarAviso } from '../../../src/game/combate/ataques';
import type { EstadoCombate, Zona } from '../../../src/game/combate/tipos';
import { cfg, nuevo } from './ayuda';

/** Franjas que avanzan: el aviso dibuja el carril y el daño es el cuerpo que lo recorre (misma recta y mismo ancho). Conejos: invocaciones, sin zona. */
const SE_MUEVEN = ['venados', 'jabali'];
const SIN_ZONA = ['conejos'];
const IDS = cfg.jefe.fases.flatMap((f) => f.ataques.map((a) => a.id));

function preparar(id: string, fase: number): EstadoCombate {
  const c = nuevo();
  c.jefe.fase = fase;
  c.jefe.x = -50;
  c.jefe.y = 10;
  c.jefe.estado = 'TELEGRAPH';
  c.jugador.x = 30;
  c.jugador.y = 20;
  c.jefe.ataque = id;
  return c;
}

/** Distancia de un punto a la recta que contiene la franja. */
function distRecta(f: Zona['forma'], x: number, y: number): number {
  if (f.tipo !== 'franja') return Infinity;
  const l = Math.hypot(f.bx - f.ax, f.by - f.ay);
  return Math.abs(((f.bx - f.ax) * (y - f.ay) - (f.by - f.ay) * (x - f.ax)) / l);
}

const formas = (c: EstadoCombate, tipo: string, id: string): Zona['forma'][] => c.zonas.filter((z) => z.dueno === id && z.tipo === tipo).map((z) => z.forma);

describe.each(IDS)('ataque %s: el aviso dibuja lo que pega', (id) => {
  const fase = cfg.jefe.fases.find((f) => f.ataques.some((a) => a.id === id))!.id;
  const a = ataquePorId(cfg, id);

  it('la forma de cada zona de aviso coincide con la de su zona de daño o efecto', () => {
    const c = preparar(id, fase);
    iniciarAviso(c, cfg, a, 0, a.telegraph_ms);
    const aviso = formas(c, 'aviso', id);
    if (aviso.length === 0 || SIN_ZONA.includes(id)) return; // sin zona fija: se dibuja del área del JSON o son invocaciones
    const avisadas = structuredClone(aviso);
    iniciarActivo(c, cfg, a, 0);
    const golpe = [...formas(c, 'dano', id), ...formas(c, 'frena', id)];
    expect(golpe.length, 'tiene zona de aviso pero no de golpe').toBeGreaterThan(0);
    if (SE_MUEVEN.includes(id)) {
      for (const f of golpe) {
        if (f.tipo !== 'franja') throw new Error('se esperaba franja');
        const carril = avisadas.find((v) => v.tipo === 'franja' && v.ancho === f.ancho && distRecta(v, f.ax, f.ay) < 1e-6 && distRecta(v, f.bx, f.by) < 1e-6);
        expect(carril, `el cuerpo de ${id} no va por un carril avisado`).toBeDefined();
      }
      return;
    }
    // el daño usa las formas avisadas, sin mover
    for (const f of golpe) expect(avisadas, JSON.stringify(f)).toContainEqual(f);
  });
});
