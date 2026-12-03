// Núcleo del jugador: búfer, rodada, i-frames, stamina, frasco, movimiento, retroceso y `golpear`.
// No conoce al jefe ni a la arena: el mundo entra por el `Entorno`. Lo usan la arena y el monte.
// Orden de cada paso (jefe-combate §7.2): búfer -> rodada -> disparo -> recarga -> frasco -> regeneración -> movimiento.
import type { EntradaCombate, Vec } from './tipos';
import type { Anfitrion, ConfigNucleo, Entorno, EstadoJugador, ResultadoGolpe } from './tipos_jugador';
import { dispararNucleo, pasoRecargaNucleo } from './nucleo_escopeta';
import { normalizar, rotar } from './geometria';

/** Desplaza al jugador `d` px respetando el entorno. `conCuerpos` es false al rodar o al ser empujado. */
export function moverJugador(j: EstadoJugador, ent: Entorno, d: Vec, conCuerpos: boolean): void {
  const p = ent.resolver({ x: j.x + d.x, y: j.y + d.y }, conCuerpos);
  j.x = p.x;
  j.y = p.y;
}

function movimiento(j: EstadoJugador, ent: Entorno, cfg: ConfigNucleo, dir: Vec, dtMs: number): void {
  const J = cfg.jugador;
  const terreno = ent.terreno(j);
  let v = J.velocidad;
  if (j.bloqueoMs > 0) v *= J.velocidad_disparando_mult;
  if (j.curaMs > 0) v *= J.frasco_velocidad_mult;
  if (j.lentoMs > 0) v *= j.lentoMult;
  v *= terreno.velMult;
  const dt = dtMs / 1000;
  let d: Vec = { x: dir.x * v * dt, y: dir.y * v * dt };
  if (j.retrocesoMs > 0) {
    const ms = Math.min(dtMs, j.retrocesoMs);
    const px = (cfg.escopeta.retroceso_px * ms) / cfg.escopeta.retroceso_ms;
    d = { x: d.x + j.retrocesoDir.x * px, y: d.y + j.retrocesoDir.y * px };
    j.retrocesoMs -= ms;
  }
  d = { x: d.x + terreno.empujePxS.x * dt, y: d.y + terreno.empujePxS.y * dt };
  moverJugador(j, ent, d, true);
}

/** Gasta stamina y reinicia la espera de la regeneración. */
export function gastarStamina(j: EstadoJugador, cantidad: number): void {
  j.stamina = Math.max(0, j.stamina - cantidad);
  j.tSinGastar = 0;
}

/** Guarda la pulsación en el búfer. `disparar` mantenido no pisa a `rodar` ni a `frasco`. */
function registrarBufer(j: EstadoJugador, cfg: ConfigNucleo, e: EntradaCombate): void {
  const b = j.bufer;
  const ms = cfg.jugador.bufer_input_ms;
  if (e.rodar) {
    b.accion = 'rodar';
    b.ms = ms;
  } else if (e.frasco) {
    b.accion = 'frasco';
    b.ms = ms;
  } else if (e.disparar && (b.accion === null || b.accion === 'disparar')) {
    b.accion = 'disparar';
    b.ms = ms;
  }
}

function limpiarBufer(j: EstadoJugador, accion: 'rodar' | 'disparar' | 'frasco'): void {
  if (j.bufer.accion === accion) j.bufer = { accion: null, ms: 0 };
}

function envejecerBufer(j: EstadoJugador, dtMs: number): void {
  const b = j.bufer;
  if (b.accion === null) return;
  b.ms -= dtMs;
  if (b.ms <= 0) j.bufer = { accion: null, ms: 0 };
}

/** Cancela la recarga en curso (se pierde el avance). */
export function cancelarRecarga(j: EstadoJugador): void {
  j.recargando = false;
  j.recargaMs = 0;
}

/** Stamina y cartuchos completos, sin recarga a medias (no habrá `recarga_fin` falso). */
export function recargarCompleto(j: EstadoJugador, cfg: ConfigNucleo): void {
  j.stamina = cfg.jugador.stamina_max;
  j.cartuchos = cfg.escopeta.capacidad;
  cancelarRecarga(j);
}

/** Devuelve true si el jugador rodó en este paso (entonces no camina). */
function pasoRodada(h: Anfitrion, ent: Entorno, cfg: ConfigNucleo, dir: Vec, dtMs: number, dormido: boolean): boolean {
  const j = h.jugador;
  const J = cfg.jugador;
  if (!j.rodando && j.bufer.accion === 'rodar' && !dormido && j.rodadaRecMs <= 0 && j.curaMs <= 0) {
    if (j.stamina < J.rodada_costo - 1e-9) {
      h.eventos.push({ t: 'sin_stamina' });
      limpiarBufer(j, 'rodar');
    } else {
      gastarStamina(j, J.rodada_costo);
      j.rodando = true;
      j.tRodada = 0;
      j.perfectaUsada = false;
      j.dirRodada = dir.x !== 0 || dir.y !== 0 ? dir : { ...j.mira };
      cancelarRecarga(j);
      j.sinDisparoMs = 0;
      limpiarBufer(j, 'rodar');
      h.eventos.push({ t: 'rodada', x: j.x, y: j.y, dir: { ...j.dirRodada } });
    }
  }
  if (!j.rodando) return false;
  const ms = Math.min(dtMs, J.rodada_duracion_ms - j.tRodada);
  j.tRodada += ms;
  const px = ((J.rodada_distancia_px * ms) / J.rodada_duracion_ms) * (j.rodadaMultMs > 0 ? j.rodadaMult : 1);
  const u = j.desvioRodadaMs > 0 ? rotar(j.dirRodada, j.desvioRodadaGrados) : j.dirRodada;
  moverJugador(j, ent, { x: u.x * px, y: u.y * px }, false);
  if (j.tRodada >= J.rodada_duracion_ms - 1e-9) {
    j.rodando = false;
    j.rodadaRecMs = J.rodada_recuperacion_ms;
  }
  return true;
}

function pasoDisparo(h: Anfitrion, ent: Entorno, cfg: ConfigNucleo, dormido: boolean): void {
  const j = h.jugador;
  const E = cfg.escopeta;
  if (j.bufer.accion !== 'disparar' || dormido || j.rodando || j.rodadaRecMs > 0 || j.curaMs > 0) return;
  if (j.bloqueoMs > 0 || j.cadMs < E.cadencia_ms || j.cartuchos <= 0) return;
  if (j.stamina < E.costo_stamina - 1e-9) {
    if (!j.dispPrev) h.eventos.push({ t: 'sin_stamina' });
    limpiarBufer(j, 'disparar');
    return;
  }
  gastarStamina(j, E.costo_stamina);
  limpiarBufer(j, 'disparar');
  dispararNucleo(h, ent, cfg);
}

function pasoFrasco(h: Anfitrion, cfg: ConfigNucleo, dtMs: number, dormido: boolean): void {
  const j = h.jugador;
  const J = cfg.jugador;
  if (j.curaMs <= 0 && j.bufer.accion === 'frasco' && !dormido && !j.rodando && j.rodadaRecMs <= 0) {
    limpiarBufer(j, 'frasco');
    if (j.frascos > 0 && j.vida < j.vidaMax) {
      j.frascos -= 1;
      j.curaAplicada = false;
      j.curaMs = 1e-9;
      h.eventos.push({ t: 'frasco_inicio' });
    }
  }
  if (j.curaMs <= 0) return;
  j.curaMs += dtMs;
  if (!j.curaAplicada && j.curaMs >= J.frasco_cura_en_ms - 1e-9) {
    const antes = j.vida;
    j.vida = Math.min(j.vidaMax, j.vida + J.frasco_cura);
    j.curaAplicada = true;
    h.eventos.push({ t: 'frasco_cura', cura: j.vida - antes });
  }
  if (j.curaMs >= J.frasco_animacion_ms - 1e-9) {
    j.curaMs = 0;
    j.curaAplicada = false;
  }
}

function pasoStamina(j: EstadoJugador, cfg: ConfigNucleo, dtMs: number): void {
  const J = cfg.jugador;
  const dt = dtMs / 1000;
  if (j.sinRegenMs > 0) j.sinRegenMs = Math.max(0, j.sinRegenMs - dtMs);
  else if (j.tSinGastar >= J.stamina_retraso_ms) j.stamina = Math.min(J.stamina_max, j.stamina + J.stamina_regen_por_s * dt);
  if (j.drenajeMs > 0) {
    j.stamina = Math.max(0, j.stamina - j.drenajePorS * dt);
    j.drenajeMs = Math.max(0, j.drenajeMs - dtMs);
  }
}

/** Un paso del jugador. */
export function pasoJugadorNucleo(h: Anfitrion, ent: Entorno, entrada: EntradaCombate, cfg: ConfigNucleo, dtMs: number): void {
  const j = h.jugador;
  const dormido = j.dormidoMs > 0;
  const dir = dormido ? { x: 0, y: 0 } : normalizar({ x: entrada.dx, y: entrada.dy });
  if (dir.x !== 0 || dir.y !== 0) j.mira = dir;
  j.tSinGastar += dtMs;
  j.cadMs += dtMs;
  j.sinDisparoMs += dtMs;
  j.rodadaRecMs = Math.max(0, j.rodadaRecMs - dtMs);
  if (j.tInvuln > 0) j.tInvuln = Math.max(0, j.tInvuln - dtMs);
  // 1. búfer
  if (!dormido) registrarBufer(j, cfg, entrada);
  // 2. rodada
  const roda = pasoRodada(h, ent, cfg, dir, dtMs, dormido);
  // 3. disparo, 4. recarga, 5. frasco
  pasoDisparo(h, ent, cfg, dormido);
  pasoRecargaNucleo(h, cfg, dtMs);
  pasoFrasco(h, cfg, dtMs, dormido);
  // 6. regeneración de stamina
  pasoStamina(j, cfg, dtMs);
  // 7. movimiento
  if (!roda) movimiento(j, ent, cfg, dir, dtMs);
  j.bloqueoMs = Math.max(0, j.bloqueoMs - dtMs);
  j.dormidoMs = Math.max(0, j.dormidoMs - dtMs);
  j.lentoMs = Math.max(0, j.lentoMs - dtMs);
  j.rodadaMultMs = Math.max(0, j.rodadaMultMs - dtMs);
  j.desvioRodadaMs = Math.max(0, j.desvioRodadaMs - dtMs);
  envejecerBufer(j, dtMs);
  j.dispPrev = entrada.disparar;
}

/** True durante los i-frames de la rodada. */
export function enIframes(j: EstadoJugador): boolean {
  return j.rodando && j.tRodada >= j.iframesDesdeMs && j.tRodada <= j.iframesHastaMs;
}

/** True mientras el jugador no puede recibir daño: i-frames de la rodada o invulnerabilidad tras un golpe. */
export function esInvulnerableNucleo(j: EstadoJugador): boolean {
  return enIframes(j) || j.tInvuln > 0;
}

/**
 * Un golpe al jugador. 'esquivado' si cayó en los i-frames (con esquiva perfecta en los primeros ms),
 * 'invulnerable' si seguía protegido tras un golpe y 'entro' si bajó la vida.
 * `empuje` es un desplazamiento en px; si falta, sale empujado `empuje_golpe_px` en dirección contraria a `desde`
 * (o contraria a su mira si está encima). Quien llama decide si la vida en 0 es una caída.
 */
export function golpearNucleo(h: Anfitrion, ent: Entorno, cfg: ConfigNucleo, dano: number, ataqueId: string, desde: Vec, empuje?: Vec): ResultadoGolpe {
  const j = h.jugador;
  const J = cfg.jugador;
  if (enIframes(j)) {
    if (!j.perfectaUsada && j.tRodada <= j.iframesDesdeMs + J.esquiva_perfecta_ventana_ms) {
      j.perfectaUsada = true;
      j.stamina = Math.min(J.stamina_max, j.stamina + J.esquiva_perfecta_stamina);
      h.eventos.push({ t: 'esquiva_perfecta', x: j.x, y: j.y, ataque: ataqueId });
    }
    return 'esquivado';
  }
  if (j.tInvuln > 0) return 'invulnerable';
  j.vida = Math.max(0, j.vida - dano);
  j.tInvuln = J.invulnerable_tras_golpe_ms;
  h.eventos.push({ t: 'golpe_jugador', x: j.x, y: j.y, dano, ataque: ataqueId });
  if (j.curaMs > 0) {
    j.curaMs = 0;
    j.curaAplicada = false;
    h.eventos.push({ t: 'frasco_interrumpido' });
  }
  let d = empuje;
  if (!d) {
    const n = normalizar({ x: j.x - desde.x, y: j.y - desde.y });
    const u = n.x !== 0 || n.y !== 0 ? n : { x: -j.mira.x, y: -j.mira.y };
    d = { x: u.x * J.empuje_golpe_px, y: u.y * J.empuje_golpe_px };
  }
  moverJugador(j, ent, d, false);
  return 'entro';
}
