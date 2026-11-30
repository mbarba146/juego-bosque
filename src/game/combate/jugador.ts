// DUEÑO: agente A
// Jugador en el combate: movimiento, rodada, golpes, stamina, búfer, recarga y frasco.
// Orden de cada paso (jefe-combate §7.2): búfer -> rodada -> disparo -> recarga -> frasco -> regeneración -> movimiento.
import type { ConfigCombate, EntradaCombate, EstadoCombate, Vec, Zona } from './tipos';
import { disparar, pasoRecarga } from './escopeta';
import { distancia, limitarALaArena, normalizar, rotar, sacarDeCirculo, sacarDeRect } from './geometria';

/** Campos opcionales que B pone en zonas e invocaciones sólidas. */
export interface ExtrasSolido {
  solida?: boolean;
  bloqueaPerdigones?: boolean;
  vidaPerdigones?: number;
}

/** Radio del cuerpo del jefe para caminar: hitbox de su fase menos 4 px. */
export function radioCuerpoJefe(c: EstadoCombate, cfg: ConfigCombate): number {
  return cfg.jefe.fases[c.jefe.fase - 1].hitbox_radio_px - 4;
}

/** Empuja un círculo de radio `r` fuera de un segmento con grosor (franja). */
function sacarDeFranja(p: Vec, z: Extract<Zona['forma'], { tipo: 'franja' }>, r: number): Vec {
  const abx = z.bx - z.ax;
  const aby = z.by - z.ay;
  const l2 = abx * abx + aby * aby;
  const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p.x - z.ax) * abx + (p.y - z.ay) * aby) / l2));
  return sacarDeCirculo(p, { x: z.ax + abx * t, y: z.ay + aby * t }, z.ancho / 2, r);
}

/** Aplica arena, sólidos fijos, zonas e invocaciones sólidas y (si `conJefe`) el cuerpo del jefe. */
export function resolverSolidos(c: EstadoCombate, cfg: ConfigCombate, p0: Vec, conJefe: boolean): Vec {
  const a = cfg.arena;
  const r = cfg.jugador.hitbox_radio_px;
  let p = limitarALaArena(p0, a.radio_px);
  for (let i = 0; i < 2; i++) {
    p = sacarDeCirculo(p, a.lumbre, a.lumbre.radio_px, r);
    p = sacarDeRect(p, a.mesa, a.mesa.ancho_px, a.mesa.alto_px, r);
    for (const t of a.tocones) p = sacarDeCirculo(p, t, t.radio_px, r);
    for (const z of c.zonas as (Zona & ExtrasSolido)[]) {
      if (!z.solida) continue;
      if (z.forma.tipo === 'circulo') p = sacarDeCirculo(p, z, z.forma.r, r);
      else if (z.forma.tipo === 'rect') p = sacarDeRect(p, z, z.forma.ancho, z.forma.alto, r);
      else if (z.forma.tipo === 'franja') p = sacarDeFranja(p, z.forma, r);
    }
    for (const v of c.invocaciones) if (v.solida) p = sacarDeCirculo(p, v, v.radio, r);
    if (conJefe && c.jefe.estado !== 'SENTADO') p = sacarDeCirculo(p, c.jefe, radioCuerpoJefe(c, cfg), r);
    p = limitarALaArena(p, a.radio_px);
  }
  return p;
}

function mover(c: EstadoCombate, cfg: ConfigCombate, d: Vec, conJefe: boolean): void {
  const j = c.jugador;
  const p = resolverSolidos(c, cfg, { x: j.x + d.x, y: j.y + d.y }, conJefe);
  j.x = p.x;
  j.y = p.y;
}

function movimiento(c: EstadoCombate, cfg: ConfigCombate, dir: Vec, dtMs: number): void {
  const j = c.jugador;
  const J = cfg.jugador;
  const a = cfg.arena;
  const enNiebla = Math.hypot(j.x, j.y) > a.radio_px - a.niebla_ancho_px;
  let v = J.velocidad;
  if (j.bloqueoMs > 0) v *= J.velocidad_disparando_mult;
  if (j.curaMs > 0) v *= J.frasco_velocidad_mult;
  if (j.lentoMs > 0) v *= j.lentoMult;
  if (enNiebla) v *= a.niebla_velocidad_mult;
  const dt = dtMs / 1000;
  let d: Vec = { x: dir.x * v * dt, y: dir.y * v * dt };
  if (j.retrocesoMs > 0) {
    const ms = Math.min(dtMs, j.retrocesoMs);
    const px = (cfg.escopeta.retroceso_px * ms) / cfg.escopeta.retroceso_ms;
    d = { x: d.x + j.retrocesoDir.x * px, y: d.y + j.retrocesoDir.y * px };
    j.retrocesoMs -= ms;
  }
  if (enNiebla) {
    const n = normalizar({ x: -j.x, y: -j.y });
    d = { x: d.x + n.x * a.niebla_empuje_px_s * dt, y: d.y + n.y * a.niebla_empuje_px_s * dt };
  }
  mover(c, cfg, d, true);
}

/** Gasta stamina y reinicia la espera de la regeneración. */
export function gastarStamina(c: EstadoCombate, cantidad: number): void {
  c.jugador.stamina = Math.max(0, c.jugador.stamina - cantidad);
  c.jugador.tSinGastar = 0;
}

/** Guarda la pulsación en el búfer. `disparar` mantenido no pisa a `rodar` ni a `frasco`. */
function registrarBufer(c: EstadoCombate, cfg: ConfigCombate, e: EntradaCombate): void {
  const b = c.jugador.bufer;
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

function limpiarBufer(c: EstadoCombate, accion: 'rodar' | 'disparar' | 'frasco'): void {
  if (c.jugador.bufer.accion === accion) c.jugador.bufer = { accion: null, ms: 0 };
}

function envejecerBufer(c: EstadoCombate, dtMs: number): void {
  const b = c.jugador.bufer;
  if (b.accion === null) return;
  b.ms -= dtMs;
  if (b.ms <= 0) c.jugador.bufer = { accion: null, ms: 0 };
}

/** Al terminar una transición de fase: stamina y cartuchos completos, sin recarga a medias (no habrá `recarga_fin` falso). */
export function recargarTrasTransicion(c: EstadoCombate, cfg: ConfigCombate): void {
  const j = c.jugador;
  j.stamina = cfg.jugador.stamina_max;
  j.cartuchos = cfg.escopeta.capacidad;
  cancelarRecarga(c);
}

/** Desplaza al jugador `d` px respetando arena y sólidos (viento del jefe). */
export function empujarJugador(c: EstadoCombate, cfg: ConfigCombate, d: Vec): void {
  mover(c, cfg, d, true);
}

/** Cancela la recarga en curso (se pierde el avance). */
export function cancelarRecarga(c: EstadoCombate): void {
  c.jugador.recargando = false;
  c.jugador.recargaMs = 0;
}

/** Devuelve true si el jugador rodó en este paso (entonces no camina). */
function pasoRodada(c: EstadoCombate, cfg: ConfigCombate, dir: Vec, dtMs: number, dormido: boolean): boolean {
  const j = c.jugador;
  const J = cfg.jugador;
  if (!j.rodando && j.bufer.accion === 'rodar' && !dormido && j.rodadaRecMs <= 0 && j.curaMs <= 0) {
    if (j.stamina < J.rodada_costo - 1e-9) {
      c.eventos.push({ t: 'sin_stamina' });
      limpiarBufer(c, 'rodar');
    } else {
      gastarStamina(c, J.rodada_costo);
      j.rodando = true;
      j.tRodada = 0;
      j.perfectaUsada = false;
      j.dirRodada = dir.x !== 0 || dir.y !== 0 ? dir : { ...j.mira };
      cancelarRecarga(c);
      j.sinDisparoMs = 0;
      limpiarBufer(c, 'rodar');
      c.eventos.push({ t: 'rodada', x: j.x, y: j.y, dir: { ...j.dirRodada } });
    }
  }
  if (!j.rodando) return false;
  const ms = Math.min(dtMs, J.rodada_duracion_ms - j.tRodada);
  j.tRodada += ms;
  const px = ((J.rodada_distancia_px * ms) / J.rodada_duracion_ms) * (j.rodadaMultMs > 0 ? j.rodadaMult : 1);
  const u = j.desvioRodadaMs > 0 ? rotar(j.dirRodada, j.desvioRodadaGrados) : j.dirRodada;
  mover(c, cfg, { x: u.x * px, y: u.y * px }, false);
  if (j.tRodada >= J.rodada_duracion_ms - 1e-9) {
    j.rodando = false;
    j.rodadaRecMs = J.rodada_recuperacion_ms;
  }
  return true;
}

function pasoDisparo(c: EstadoCombate, cfg: ConfigCombate, dormido: boolean): void {
  const j = c.jugador;
  const E = cfg.escopeta;
  if (j.bufer.accion !== 'disparar' || dormido || j.rodando || j.rodadaRecMs > 0 || j.curaMs > 0) return;
  if (j.bloqueoMs > 0 || j.cadMs < E.cadencia_ms || j.cartuchos <= 0) return;
  if (j.stamina < E.costo_stamina - 1e-9) {
    if (!j.dispPrev) c.eventos.push({ t: 'sin_stamina' });
    limpiarBufer(c, 'disparar');
    return;
  }
  gastarStamina(c, E.costo_stamina);
  limpiarBufer(c, 'disparar');
  disparar(c, cfg);
}

function pasoFrasco(c: EstadoCombate, cfg: ConfigCombate, dtMs: number, dormido: boolean): void {
  const j = c.jugador;
  const J = cfg.jugador;
  if (j.curaMs <= 0 && j.bufer.accion === 'frasco' && !dormido && !j.rodando && j.rodadaRecMs <= 0) {
    limpiarBufer(c, 'frasco');
    if (j.frascos > 0 && j.vida < j.vidaMax) {
      j.frascos -= 1;
      j.curaAplicada = false;
      j.curaMs = 1e-9;
      c.eventos.push({ t: 'frasco_inicio' });
    }
  }
  if (j.curaMs <= 0) return;
  j.curaMs += dtMs;
  if (!j.curaAplicada && j.curaMs >= J.frasco_cura_en_ms - 1e-9) {
    const antes = j.vida;
    j.vida = Math.min(j.vidaMax, j.vida + J.frasco_cura);
    j.curaAplicada = true;
    c.eventos.push({ t: 'frasco_cura', cura: j.vida - antes });
  }
  if (j.curaMs >= J.frasco_animacion_ms - 1e-9) {
    j.curaMs = 0;
    j.curaAplicada = false;
  }
}

function pasoStamina(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  const j = c.jugador;
  const J = cfg.jugador;
  const dt = dtMs / 1000;
  if (j.sinRegenMs > 0) j.sinRegenMs = Math.max(0, j.sinRegenMs - dtMs);
  else if (j.tSinGastar >= J.stamina_retraso_ms) j.stamina = Math.min(J.stamina_max, j.stamina + J.stamina_regen_por_s * dt);
  if (j.drenajeMs > 0) {
    j.stamina = Math.max(0, j.stamina - j.drenajePorS * dt);
    j.drenajeMs = Math.max(0, j.drenajeMs - dtMs);
  }
}

export function pasoJugador(c: EstadoCombate, entrada: EntradaCombate, cfg: ConfigCombate, dtMs: number): void {
  const j = c.jugador;
  const dormido = j.dormidoMs > 0;
  const dir = dormido ? { x: 0, y: 0 } : normalizar({ x: entrada.dx, y: entrada.dy });
  if (dir.x !== 0 || dir.y !== 0) j.mira = dir;
  j.tSinGastar += dtMs;
  j.cadMs += dtMs;
  j.sinDisparoMs += dtMs;
  j.rodadaRecMs = Math.max(0, j.rodadaRecMs - dtMs);
  if (j.tInvuln > 0) j.tInvuln = Math.max(0, j.tInvuln - dtMs);
  // 1. búfer
  if (!dormido) registrarBufer(c, cfg, entrada);
  // 2. rodada
  const roda = pasoRodada(c, cfg, dir, dtMs, dormido);
  // 3. disparo, 4. recarga, 5. frasco
  pasoDisparo(c, cfg, dormido);
  pasoRecarga(c, cfg, dtMs);
  pasoFrasco(c, cfg, dtMs, dormido);
  // 6. regeneración de stamina
  pasoStamina(c, cfg, dtMs);
  // 7. movimiento
  if (!roda) movimiento(c, cfg, dir, dtMs);
  j.bloqueoMs = Math.max(0, j.bloqueoMs - dtMs);
  j.dormidoMs = Math.max(0, j.dormidoMs - dtMs);
  j.lentoMs = Math.max(0, j.lentoMs - dtMs);
  j.rodadaMultMs = Math.max(0, j.rodadaMultMs - dtMs);
  j.desvioRodadaMs = Math.max(0, j.desvioRodadaMs - dtMs);
  envejecerBufer(c, dtMs);
  j.dispPrev = entrada.disparar;
}

/** True mientras el jugador no puede recibir daño: i-frames de la rodada, invulnerabilidad tras un golpe o jefe rendido. */
export function esInvulnerable(c: EstadoCombate): boolean {
  return enIframes(c) || c.jugador.tInvuln > 0 || c.jefe.estado === 'RENDIDO';
}

function enIframes(c: EstadoCombate): boolean {
  const j = c.jugador;
  return j.rodando && j.tRodada >= j.iframesDesdeMs && j.tRodada <= j.iframesHastaMs;
}

/**
 * Devuelve true si el golpe entró. `empuje` es un desplazamiento en px (no una velocidad);
 * si falta, el jugador sale empujado 16 px (cfg.jugador.empuje_golpe_px) en dirección contraria al jefe.
 */
export function golpearJugador(c: EstadoCombate, cfg: ConfigCombate, dano: number, ataqueId: string, empuje?: Vec): boolean {
  const j = c.jugador;
  const J = cfg.jugador;
  if (c.resultado !== 'en_curso' || c.jefe.estado === 'RENDIDO' || c.jefe.estado === 'TRANSICION') return false;
  if (enIframes(c)) {
    if (!j.perfectaUsada && j.tRodada <= j.iframesDesdeMs + J.esquiva_perfecta_ventana_ms) {
      j.perfectaUsada = true;
      j.stamina = Math.min(J.stamina_max, j.stamina + J.esquiva_perfecta_stamina);
      c.eventos.push({ t: 'esquiva_perfecta', x: j.x, y: j.y, ataque: ataqueId });
    }
    return false;
  }
  if (j.tInvuln > 0) return false;
  j.vida = Math.max(0, j.vida - dano);
  const m = cfg.jefe.postura.mult_al_golpear_jugador;
  c.jefe.postura *= m;
  if (m === 0) c.jefe.aturdidoPendiente = false;
  j.tInvuln = J.invulnerable_tras_golpe_ms;
  c.ultimoAtaqueRecibido = ataqueId;
  c.eventos.push({ t: 'golpe_jugador', x: j.x, y: j.y, dano, ataque: ataqueId });
  if (j.curaMs > 0) {
    j.curaMs = 0;
    j.curaAplicada = false;
    c.eventos.push({ t: 'frasco_interrumpido' });
  }
  let d = empuje;
  if (!d) {
    const n = normalizar({ x: j.x - c.jefe.x, y: j.y - c.jefe.y });
    const u = n.x !== 0 || n.y !== 0 ? n : { x: -j.mira.x, y: -j.mira.y };
    d = { x: u.x * J.empuje_golpe_px, y: u.y * J.empuje_golpe_px };
  }
  mover(c, cfg, d, false);
  if (j.vida <= 0) {
    c.resultado = 'caida';
    c.eventos.push({ t: 'caida', ataque: ataqueId });
  }
  return true;
}

export { distancia };
