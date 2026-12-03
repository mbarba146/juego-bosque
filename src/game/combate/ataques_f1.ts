// DUEÑO: agente B
// Ataques de la fase 1 y la ayuda común de los ataques de cono.
import { rand } from '../rules';
import { normalizar, rotar } from './geometria';
import type { AtaqueConfig, ConfigCombate, EstadoCombate } from './tipos';
import { avisosDe, extJefe, haciaJugador, nuevaZona, type DefAtaque } from './tipos_jefe';

/** Fija el origen y la dirección del área al inicio del aviso. */
export function fijarApunte(c: EstadoCombate, avance = 0): void {
  const j = c.jefe;
  const e = extJefe(j);
  j.apunta = haciaJugador(c);
  e.ox = j.x + j.apunta.x * avance;
  e.oy = j.y + j.apunta.y * avance;
}

function num(a: AtaqueConfig, k: string): number {
  return Number((a.area ?? {})[k]);
}

/** Ataque de cono (o semicírculo): el área sale del JSON. */
export function defCono(extra: Partial<DefAtaque> = {}, avance?: (a: AtaqueConfig) => number): DefAtaque {
  const forma = (c: EstadoCombate, a: AtaqueConfig) => ({
    tipo: 'cono' as const,
    r: num(a, 'radio_px'),
    anguloGrados: num(a, 'angulo_grados'),
    dir: { ...c.jefe.apunta },
  });
  return {
    aviso(c, _cfg, a) {
      fijarApunte(c, avance?.(a) ?? 0);
      const e = extJefe(c.jefe);
      nuevaZona(c.zonas, c.jefe, { dueno: a.id, x: e.ox, y: e.oy, forma: forma(c, a), activaMs: a.telegraph_ms, tipo: 'aviso' });
    },
    activo(c, _cfg, a) {
      const e = extJefe(c.jefe);
      nuevaZona(c.zonas, c.jefe, { dueno: a.id, x: e.ox, y: e.oy, forma: forma(c, a), activaMs: a.activo_ms, dano: a.dano ?? 0, tipo: 'dano' });
    },
    ...extra,
  };
}

const abrazo: DefAtaque = defCono();

/** Distancia del jugador al cerco (el borde de la arena). */
function alCerco(c: EstadoCombate, cfg: ConfigCombate): number {
  return cfg.arena.radio_px - Math.hypot(c.jugador.x, c.jugador.y);
}

/** La silla empuja del centro de la arena hacia el cerco; con el jugador justo en el centro, lejos del jefe. */
const silla: DefAtaque = defCono({
  empuje(c, _cfg, a) {
    const radial = { x: c.jugador.x, y: c.jugador.y };
    const d = normalizar(Math.hypot(radial.x, radial.y) > 1e-6 ? radial : { x: c.jugador.x - c.jefe.x, y: c.jugador.y - c.jefe.y });
    const px = a.empuje_px ?? 0;
    return { x: d.x * px, y: d.y * px };
  },
  alTerminar(c, cfg) {
    if (!extJefe(c.jefe).golpeo) return;
    if (alCerco(c, cfg) <= cfg.jefe.combos.silla_a_abrazo_si_cerca_cerco_px) c.jefe.forzado = cfg.jefe.combos.silla_fuerza;
  },
});

const cobija: DefAtaque = {
  aviso(c, _cfg, a) {
    const j = c.jefe;
    const e = extJefe(j);
    fijarApunte(c);
    const r = num(a, 'radio_px');
    const sep = num(a, 'separacion_px');
    const ang = rand(c) * 360;
    const lado = rotar({ x: 1, y: 0 }, ang);
    const centros = [
      { x: c.jugador.x, y: c.jugador.y },
      { x: c.jugador.x + lado.x * sep, y: c.jugador.y + lado.y * sep },
      { x: c.jugador.x - lado.x * sep, y: c.jugador.y - lado.y * sep },
    ];
    for (const p of centros) {
      nuevaZona(c.zonas, j, { dueno: a.id, x: p.x, y: p.y, forma: { tipo: 'circulo', r }, activaMs: a.telegraph_ms, tipo: 'aviso' });
    }
    e.ox = j.x;
    e.oy = j.y;
  },
  activo(c, _cfg, a) {
    const e = extJefe(c.jefe);
    e.cast++;
    const cast = e.cast;
    for (const z of avisosDe(c, a.id)) {
      nuevaZona(c.zonas, c.jefe, { dueno: a.id, x: z.x, y: z.y, forma: z.forma, activaMs: a.activo_ms, tipo: 'frena', cast });
    }
  },
  // El jefe no espera 6 s: la zona sigue viva mientras él se recupera.
  duracionActivo: () => 100,
};

const raices: DefAtaque = (() => {
  const geom = (c: EstadoCombate, a: AtaqueConfig) => {
    const u = c.jefe.apunta;
    const det = num(a, 'detras_del_jugador_px');
    const m = { x: c.jugador.x + u.x * det, y: c.jugador.y + u.y * det };
    const perp = { x: -u.y, y: u.x };
    const h = num(a, 'largo_px') / 2;
    return {
      m,
      forma: { tipo: 'franja' as const, ax: m.x - perp.x * h, ay: m.y - perp.y * h, bx: m.x + perp.x * h, by: m.y + perp.y * h, ancho: num(a, 'ancho_px') },
    };
  };
  return {
    aviso(c, _cfg, a) {
      fijarApunte(c);
      const g = geom(c, a);
      nuevaZona(c.zonas, c.jefe, { dueno: a.id, x: g.m.x, y: g.m.y, forma: g.forma, activaMs: a.telegraph_ms, tipo: 'aviso' });
    },
    activo(c, _cfg, a) {
      const av = avisosDe(c, a.id)[0];
      if (!av) return;
      nuevaZona(c.zonas, c.jefe, { dueno: a.id, x: av.x, y: av.y, forma: av.forma, activaMs: a.activo_ms, dano: a.dano ?? 0, tipo: 'dano' });
      // Resto de las raíces: ya no es muro (nada es sólido en la arena); `tipo: 'muro'` solo lo cuenta `pinosActivos`.
      nuevaZona(c.zonas, c.jefe, {
        dueno: a.id, x: av.x, y: av.y, forma: av.forma, activaMs: a.muro_ms ?? 0, tipo: 'muro', solida: false, bloqueaPerdigones: false,
      });
    },
    alTerminar(c, cfg) {
      if (rand(c) < cfg.jefe.combos.raices_a_abrazo_prob) c.jefe.forzado = 'abrazo';
    },
  } satisfies DefAtaque;
})();

export const ATAQUES_F1: Record<string, DefAtaque> = { abrazo, cobija, raices, silla };
