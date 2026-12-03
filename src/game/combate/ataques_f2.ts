// DUEÑO: agente B
// Ataques de la fase 2.
import { rand } from '../rules';
import { distancia, normalizar } from './geometria';
import { defCono, fijarApunte } from './ataques_f1';
import { ataquePorId } from './ataques';
import { golpearJugador } from './jugador';
import type { AtaqueConfig, ConfigCombate, EstadoCombate } from './tipos';
import { avisosDe, extJefe, nuevaZona, type DefAtaque } from './tipos_jefe';

function num(a: AtaqueConfig, k: string): number {
  return Number((a.area ?? {})[k]);
}

/** Largo del cuerpo del jabalí y de cada venado (frente de la franja que avanza). */
const LARGO_CUERPO = 20;

const pinos: DefAtaque = {
  aviso(c, _cfg, a) {
    fijarApunte(c);
    const j = c.jefe;
    const u = j.apunta;
    const dist = distancia(j, c.jugador);
    const n = num(a, 'cantidad');
    const sep = num(a, 'separacion_px');
    for (let i = 0; i < n; i++) {
      const d = Math.max(14, dist - (n - 1 - i) * sep);
      nuevaZona(c.zonas, j, {
        dueno: a.id, x: j.x + u.x * d, y: j.y + u.y * d, forma: { tipo: 'circulo', r: num(a, 'radio_px') }, activaMs: a.telegraph_ms, tipo: 'aviso',
      });
    }
  },
  activo(c, _cfg, a) {
    for (const z of avisosDe(c, a.id)) {
      nuevaZona(c.zonas, c.jefe, { dueno: a.id, x: z.x, y: z.y, forma: z.forma, activaMs: a.activo_ms, dano: a.dano ?? 0, tipo: 'dano' });
      nuevaZona(c.zonas, c.jefe, {
        dueno: a.id, x: z.x, y: z.y, forma: z.forma, activaMs: a.obstaculo_ms ?? 0, tipo: 'muro', solida: false, bloqueaPerdigones: false,
      });
    }
  },
};

function crearConejo(c: EstadoCombate, a: AtaqueConfig): void {
  const j = c.jefe;
  const e = extJefe(j);
  c.invocaciones.push({
    id: ++e.seq, dueno: a.id, tipo: 'conejo', x: j.x, y: j.y, vx: 0, vy: 0, radio: num(a, 'radio_px'),
    vidaMs: a.activo_ms, dano: a.dano ?? 0, solida: false, vidaPerdigones: num(a, 'vida_perdigones'), t: 0, fase: rand(c) * Math.PI * 2,
  });
  e.invocadas++;
}

const conejos: DefAtaque = {
  aviso(c, _cfg, a) {
    fijarApunte(c);
    const e = extJefe(c.jefe);
    nuevaZona(c.zonas, c.jefe, { dueno: a.id, x: e.ox, y: e.oy, forma: { tipo: 'circulo', r: 14 }, activaMs: a.telegraph_ms, tipo: 'aviso' });
  },
  activo(c, _cfg, a) {
    const e = extJefe(c.jefe);
    e.invocadas = 0;
    e.invocaMs = a.intervalo_ms ?? 300;
    crearConejo(c, a);
  },
  tick(c, _cfg, a, dtMs) {
    const e = extJefe(c.jefe);
    if (e.invocadas >= num(a, 'cantidad')) return;
    e.invocaMs -= dtMs;
    if (e.invocaMs <= 0) {
      crearConejo(c, a);
      e.invocaMs += a.intervalo_ms ?? 300;
    }
  },
  duracionActivo: (a) => num(a, 'cantidad') * (a.intervalo_ms ?? 300),
};

/** Mueve un conejo hacia el jugador con zigzag y resuelve el contacto. Devuelve false si debe desaparecer. */
export function moverConejo(c: EstadoCombate, cfg: ConfigCombate, inv: EstadoCombate['invocaciones'][number], dtMs: number): boolean {
  const a = ataquePorId(cfg, 'conejos');
  inv.t = (inv.t ?? 0) + dtMs;
  const dir = normalizar({ x: c.jugador.x - inv.x, y: c.jugador.y - inv.y });
  const perp = { x: -dir.y, y: dir.x };
  const w = (Math.PI * 2) / 600; // un zigzag completo cada 600 ms
  const lat = num(a, 'zigzag_px') * w * 1000 * Math.cos(w * (inv.t ?? 0) + (inv.fase ?? 0));
  const vel = num(a, 'velocidad_px_s');
  inv.vx = dir.x * vel + perp.x * lat;
  inv.vy = dir.y * vel + perp.y * lat;
  inv.x += (inv.vx * dtMs) / 1000;
  inv.y += (inv.vy * dtMs) / 1000;
  inv.vidaMs -= dtMs;
  if (distancia(inv, c.jugador) <= inv.radio + cfg.jugador.hitbox_radio_px) {
    golpearJugador(c, cfg, inv.dano, inv.dueno);
    return false;
  }
  return inv.vidaMs > 0;
}

const venados: DefAtaque = (() => {
  const lineaLateral = (c: EstadoCombate, a: AtaqueConfig): number[] => {
    const paso = num(a, 'ancho_px') + num(a, 'hueco_px');
    const n = num(a, 'cantidad');
    return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * paso);
  };
  return {
    aviso(c, cfg, a) {
      fijarApunte(c);
      const j = c.jefe;
      const u = j.apunta;
      const perp = { x: -u.y, y: u.x };
      const R = cfg.arena.radio_px;
      for (const off of lineaLateral(c, a)) {
        const base = { x: c.jugador.x + perp.x * off, y: c.jugador.y + perp.y * off };
        const m = { x: base.x - u.x * (base.x * u.x + base.y * u.y), y: base.y - u.y * (base.x * u.x + base.y * u.y) };
        nuevaZona(c.zonas, j, {
          dueno: a.id, x: m.x, y: m.y,
          forma: { tipo: 'franja', ax: m.x - u.x * R, ay: m.y - u.y * R, bx: m.x + u.x * R, by: m.y + u.y * R, ancho: num(a, 'ancho_px') },
          activaMs: a.telegraph_ms, tipo: 'aviso',
        });
      }
    },
    activo(c, cfg, a) {
      const u = c.jefe.apunta;
      const R = cfg.arena.radio_px;
      const v = num(a, 'velocidad_px_s');
      for (const z of avisosDe(c, a.id)) {
        const ax = z.x - u.x * (R + LARGO_CUERPO);
        const ay = z.y - u.y * (R + LARGO_CUERPO);
        nuevaZona(c.zonas, c.jefe, {
          dueno: a.id, x: ax, y: ay,
          forma: { tipo: 'franja', ax, ay, bx: ax + u.x * LARGO_CUERPO, by: ay + u.y * LARGO_CUERPO, ancho: num(a, 'ancho_px') },
          activaMs: a.activo_ms, dano: a.dano ?? 0, tipo: 'dano', vx: u.x * v, vy: u.y * v,
        });
      }
    },
  } satisfies DefAtaque;
})();

const jabali: DefAtaque = {
  aviso(c, _cfg, a, golpe) {
    fijarApunte(c);
    const j = c.jefe;
    const u = j.apunta;
    // El rojo llega hasta donde llega el golpe: lo recorrido por el cuerpo (velocidad x activo_ms) más su propio largo.
    const largo = Math.max(num(a, 'largo_px'), (num(a, 'velocidad_px_s') * a.activo_ms) / 1000 + LARGO_CUERPO);
    nuevaZona(c.zonas, j, {
      dueno: a.id, x: j.x, y: j.y, forma: { tipo: 'franja', ax: j.x, ay: j.y, bx: j.x + u.x * largo, by: j.y + u.y * largo, ancho: num(a, 'ancho_px') },
      activaMs: golpe === 0 ? a.telegraph_ms : (a.giro_aviso_ms ?? a.telegraph_ms), tipo: 'aviso',
    });
  },
  activo(c, _cfg, a) {
    const j = c.jefe;
    const u = j.apunta;
    const v = num(a, 'velocidad_px_s');
    nuevaZona(c.zonas, j, {
      dueno: a.id, x: j.x, y: j.y,
      forma: { tipo: 'franja', ax: j.x, ay: j.y, bx: j.x + u.x * LARGO_CUERPO, by: j.y + u.y * LARGO_CUERPO, ancho: num(a, 'ancho_px') },
      activaMs: a.activo_ms, dano: a.dano ?? 0, tipo: 'dano', vx: u.x * v, vy: u.y * v,
    });
  },
  duracionAviso: (a, golpe) => (golpe === 0 ? a.telegraph_ms : (a.giro_aviso_ms ?? a.telegraph_ms)),
};

const zarpazo_oso: DefAtaque = defCono();

export const ATAQUES_F2: Record<string, DefAtaque> = { pinos, conejos, venados, jabali, zarpazo_oso };
