// DUEÑO: agente B
// Ataques de la fase 3.
import { limitarALaArena, normalizar } from './geometria';
import { defCono } from './ataques_f1';
import { extJefe, haciaJugador, type DefAtaque } from './tipos_jefe';

const hachazo: DefAtaque = defCono();

const base = defCono(undefined, (a) => a.avance_por_golpe_px ?? 0);

/** Tres golpes a compás fijo. Cada golpe se apunta al inicio de su aviso y el jefe avanza al caer. */
const conteo: DefAtaque = {
  ...base,
  activo(c, cfg, a, golpe) {
    base.activo(c, cfg, a, golpe);
    const e = extJefe(c.jefe);
    c.jefe.x = e.ox;
    c.jefe.y = e.oy;
  },
};

/** Rueda en espejo de la última rodada del jugador y remata con un golpe de cono. */
const espejo_rodada: DefAtaque = {
  aviso(c, cfg, a) {
    const j = c.jefe;
    const e = extJefe(j);
    let dir = normalizar(c.jugador.dirRodada);
    if (dir.x === 0 && dir.y === 0) dir = haciaJugador(c);
    const px = Number(a.rodada_px ?? 0);
    const meta = limitarALaArena(
      { x: j.x + dir.x * px, y: j.y + dir.y * px },
      cfg.arena.radio_px - cfg.jefe.fases[2].hitbox_radio_px,
    );
    e.destino = meta;
    e.ox = meta.x;
    e.oy = meta.y;
    const d = normalizar({ x: c.jugador.x - meta.x, y: c.jugador.y - meta.y });
    j.apunta = d.x === 0 && d.y === 0 ? haciaJugador(c) : d;
    base.aviso(c, cfg, a, 0);
    // `base.aviso` recalcula el apunte desde el jefe: se vuelve a fijar desde la meta.
    j.apunta = d.x === 0 && d.y === 0 ? haciaJugador(c) : d;
    e.ox = meta.x;
    e.oy = meta.y;
    for (const z of c.zonas) {
      if (z.dueno === a.id && z.tipo === 'aviso') {
        z.x = meta.x;
        z.y = meta.y;
        if (z.forma.tipo === 'cono') z.forma = { ...z.forma, dir: { ...j.apunta } };
      }
    }
  },
  activo(c, cfg, a, golpe) {
    const j = c.jefe;
    const e = extJefe(j);
    if (e.destino) {
      j.x = e.destino.x;
      j.y = e.destino.y;
      e.destino = null;
    }
    base.activo(c, cfg, a, golpe);
  },
};

const contra_espejo: DefAtaque = defCono();

export const ATAQUES_F3: Record<string, DefAtaque> = { hachazo, conteo, espejo_rodada, contra_espejo };
