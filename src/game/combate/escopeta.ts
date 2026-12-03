// DUEÑO: agente A
// Escopeta del jugador en la arena: fachada del núcleo (nucleo_escopeta.ts) con el entorno de la arena.
// Aquí vive lo que sí conoce al jefe y a la arena: sus cuerpos, sus rayos y a quién le toca el daño.
import type { ConfigCombate, EstadoCombate, Vec } from './tipos';
import { distancia } from './geometria';
import { entornoArena } from './entorno_arena';
import { danoPorRecorrido, direccionConAyuda, dispararNucleo, pasoRecargaNucleo } from './nucleo_escopeta';

export { danoPorRecorrido, entornoArena };

/** Dirección de disparo: la mira, corregida hacia el centro del jefe si está a alcance y a no más de `aim_assist_deg`. */
export function direccionDeDisparo(c: EstadoCombate, cfg: ConfigCombate): Vec {
  const j = c.jugador;
  const blanco = { x: c.jefe.x, y: c.jefe.y, radio: cfg.jefe.fases[c.jefe.fase - 1].hitbox_radio_px };
  return direccionConAyuda(cfg, j, j.mira, blanco);
}

/** Un disparo en la arena. Quien llama (jugador.ts) ya comprobó cadencia, bloqueos y stamina. */
export function disparar(c: EstadoCombate, cfg: ConfigCombate): void {
  dispararNucleo(c, entornoArena(c, cfg), cfg);
}

/** Recarga automática: al quedar en 0, o con 1 cartucho tras `recarga_auto_tras_ms` sin disparar. */
export function pasoRecarga(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  pasoRecargaNucleo(c, cfg, dtMs);
}

export { distancia };
