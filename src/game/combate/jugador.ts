// DUEÑO: agente A
// Jugador en la arena: fachada del núcleo (nucleo_jugador.ts) con el entorno de la arena.
// Aquí se queda lo que depende del jefe: su cuerpo como sólido, la postura al ser golpeado y el resultado del combate.
import type { ConfigCombate, EntradaCombate, EstadoCombate, Vec } from './tipos';
import { entornoArena, radioCuerpoJefe, resolverSolidos, type ExtrasSolido } from './entorno_arena';
import { distancia } from './geometria';
import { cancelarRecarga as cancelarRecargaJugador, enIframes, esInvulnerableNucleo, gastarStamina as gastarStaminaJugador, golpearNucleo, moverJugador, pasoJugadorNucleo, recargarCompleto } from './nucleo_jugador';

/** Gasta stamina y reinicia la espera de la regeneración. */
export function gastarStamina(c: EstadoCombate, cantidad: number): void {
  gastarStaminaJugador(c.jugador, cantidad);
}

/** Al terminar una transición de fase: stamina y cartuchos completos, sin recarga a medias (no habrá `recarga_fin` falso). */
export function recargarTrasTransicion(c: EstadoCombate, cfg: ConfigCombate): void {
  recargarCompleto(c.jugador, cfg);
}

/** Desplaza al jugador `d` px respetando arena y sólidos (viento del jefe). */
export function empujarJugador(c: EstadoCombate, cfg: ConfigCombate, d: Vec): void {
  moverJugador(c.jugador, entornoArena(c, cfg), d, true);
}

/** Cancela la recarga en curso (se pierde el avance). */
export function cancelarRecarga(c: EstadoCombate): void {
  cancelarRecargaJugador(c.jugador);
}

/** Orden de cada paso (jefe-combate §7.2): búfer -> rodada -> disparo -> recarga -> frasco -> regeneración -> movimiento. */
export function pasoJugador(c: EstadoCombate, entrada: EntradaCombate, cfg: ConfigCombate, dtMs: number): void {
  pasoJugadorNucleo(c, entornoArena(c, cfg), entrada, cfg, dtMs);
}

/** True mientras el jugador no puede recibir daño: i-frames de la rodada, invulnerabilidad tras un golpe o jefe rendido. */
export function esInvulnerable(c: EstadoCombate): boolean {
  return enIframes(c.jugador) || esInvulnerableNucleo(c.jugador) || c.jefe.estado === 'RENDIDO';
}

/**
 * Devuelve true si el golpe entró. `empuje` es un desplazamiento en px (no una velocidad);
 * si falta, el jugador sale empujado 16 px (cfg.jugador.empuje_golpe_px) en dirección contraria al jefe.
 */
export function golpearJugador(c: EstadoCombate, cfg: ConfigCombate, dano: number, ataqueId: string, empuje?: Vec): boolean {
  if (c.resultado !== 'en_curso' || c.jefe.estado === 'RENDIDO' || c.jefe.estado === 'TRANSICION') return false;
  const r = golpearNucleo(c, entornoArena(c, cfg), cfg, dano, ataqueId, c.jefe, empuje);
  if (r !== 'entro') return false;
  const j = c.jugador;
  const m = cfg.jefe.postura.mult_al_golpear_jugador;
  c.jefe.postura *= m;
  if (m === 0) c.jefe.aturdidoPendiente = false;
  c.ultimoAtaqueRecibido = ataqueId;
  if (j.vida <= 0) {
    c.resultado = 'caida';
    c.eventos.push({ t: 'caida', ataque: ataqueId });
  }
  return true;
}

export { distancia, radioCuerpoJefe, resolverSolidos };
export type { ExtrasSolido };
