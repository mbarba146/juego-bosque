// DUEÑO: agente B
// Jefe del combate: máquina de estados (jefe-combate §7.2), daño, postura, rebrota y transiciones.
import { rand } from '../rules';
import {
  actualizarInvocaciones, actualizarZonas, ataquePorId, DEFS, duracionActivo, duracionAviso,
  iniciarActivo, iniciarAviso, limpiarTodo, quitarAvisos,
} from './ataques';
import { distancia, limitarALaArena, normalizar, rotar, sacarDeCirculo, sacarDeRect } from './geometria';
import { destinoRodeando } from './rodeo';
import { empujarJugador, recargarTrasTransicion } from './jugador';
import { elegirAtaque, empujarHist, faseCfg } from './seleccion';
import type { ConfigCombate, EstadoCombate, FaseConfig, Vec } from './tipos';
import { extJefe, type EstadoJefeId } from './tipos_jefe';

/** Cambia de estado; `resto` son los ms ya transcurridos del nuevo estado. */
function ir(c: EstadoCombate, estado: EstadoJefeId, resto = 0): void {
  c.jefe.estado = estado;
  c.jefe.tEstado = resto;
}

function limpiarCombo(c: EstadoCombate): void {
  const j = c.jefe;
  j.hist = [];
  j.forzado = null;
  j.cadena = 0;
  j.ataque = null;
  j.golpeIdx = 0;
  j.postura = 0;
  j.aturdidoPendiente = false;
  extJefe(j).destino = null;
}

/** Cada transición empieza con el jefe en `arena.jefe_inicio` (el centro): el jugador ve dónde reaparece. */
function empezarTransicion(c: EstadoCombate, cfg: ConfigCombate): void {
  const j = c.jefe;
  j.fase = (j.fase + 1) as 1 | 2 | 3;
  j.x = cfg.arena.jefe_inicio.x;
  j.y = cfg.arena.jefe_inicio.y;
  limpiarCombo(c);
  limpiarTodo(c);
  ir(c, 'TRANSICION');
  c.eventos.push({ t: 'cambio_fase', fase: j.fase });
}

function rendirse(c: EstadoCombate): void {
  limpiarCombo(c);
  limpiarTodo(c);
  extJefe(c.jefe).lineasDichas = 0;
  ir(c, 'RENDIDO');
  c.eventos.push({ t: 'rendido' });
}

function aturdir(c: EstadoCombate): void {
  const j = c.jefe;
  if (j.estado === 'TELEGRAPH') quitarAvisos(c);
  j.ataque = null;
  j.golpeIdx = 0;
  j.aturdidoPendiente = false;
  extJefe(j).destino = null;
  ir(c, 'ATURDIDO');
  c.eventos.push({ t: 'aturdido' });
}

/** Daño al jefe (lo llama la escopeta). Aplica multiplicadores, piso de fase, postura y cambios de fase. */
export function danarJefe(c: EstadoCombate, cfg: ConfigCombate, dano: number, quemarropa: boolean): void {
  const j = c.jefe;
  if (c.resultado !== 'en_curso' || dano <= 0) return;
  if (j.estado === 'TRANSICION' || j.estado === 'RENDIDO') return;
  const F = faseCfg(c, cfg);
  const P = cfg.jefe.postura;
  const mult = (j.estado === 'ATURDIDO' ? P.mult_dano_aturdido : 1) * F.mult_dano_recibido;
  const piso = j.fase < 3 ? F.hasta_vida : cfg.jefe.vida_fin_pelea;
  j.vida = Math.max(piso, j.vida - dano * mult);
  j.tSinDano = 0;
  const e = extJefe(j);
  const rayas = Math.floor((cfg.jefe.vida - j.vida + 1e-6) / cfg.jefe.vida_por_raya);
  while (e.rayas < rayas) c.eventos.push({ t: 'raya_borrada', raya: ++e.rayas });
  if (j.vida <= piso) {
    if (j.fase < 3) empezarTransicion(c, cfg);
    else rendirse(c);
    return;
  }
  if (j.estado === 'SENTADO') ir(c, 'NEUTRAL');
  // Con `solo_en_recuperacion`, la postura solo sube si el disparo cae en la ventana de castigo.
  if (F.postura_max > 0 && j.estado !== 'ATURDIDO' && (!P.solo_en_recuperacion || j.estado === 'RECUPERACION')) {
    j.postura += dano * (quemarropa ? P.mult_quemarropa : 1);
    if (j.postura >= F.postura_max) {
      j.postura = 0;
      if (j.estado === 'ACTIVO') j.aturdidoPendiente = true;
      else aturdir(c);
    }
  }
}

function actualizarPostura(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  const j = c.jefe;
  const P = cfg.jefe.postura;
  if (faseCfg(c, cfg).postura_max > 0 && j.estado !== 'ATURDIDO' && j.tSinDano >= P.decae_tras_ms) {
    j.postura = Math.max(0, j.postura - (P.decae_por_s * dtMs) / 1000);
  }
}

/** Rebrota (fase 1): tras 6 s sin daño la raya en curso se regenera; nunca devuelve una raya borrada. */
function actualizarRebrota(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  const j = c.jefe;
  const R = cfg.jefe.rebrota;
  if (j.fase !== 1 || j.estado === 'TRANSICION' || j.tSinDano < R.sin_dano_ms) return;
  const raya = cfg.jefe.vida_por_raya;
  const techo = Math.ceil(j.vida / raya - 1e-9) * raya;
  j.vida = Math.min(techo, j.vida + (R.por_s * dtMs) / 1000);
}

function actualizarViento(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  const j = c.jefe;
  const e = extJefe(j);
  const V = cfg.jefe.viento;
  if (j.fase !== 2 || j.estado === 'TRANSICION' || j.estado === 'RENDIDO') {
    e.vientoFase = 'espera';
    j.vientoMs = V.cada_ms;
    return;
  }
  // Nunca empieza durante el aviso de venados u oso.
  const bloqueado = j.estado === 'TELEGRAPH' && (j.ataque === 'venados' || j.ataque === 'zarpazo_oso');
  // Un ataque bloqueante en aviso cancela la racha que iba a empezar y reinicia la espera.
  if (bloqueado && e.vientoFase !== 'racha') {
    e.vientoFase = 'espera';
    j.vientoMs = V.cada_ms;
    return;
  }
  j.vientoMs -= dtMs;
  if (e.vientoFase === 'espera' && j.vientoMs <= 0 && !bloqueado) {
    e.vientoFase = 'aviso';
    j.vientoMs = V.aviso_ms;
    e.vientoDir = rotar({ x: 1, y: 0 }, rand(c) * 360);
  } else if (e.vientoFase === 'aviso' && j.vientoMs <= 0 && !bloqueado) {
    e.vientoFase = 'racha';
    j.vientoMs = V.duracion_ms;
  } else if (e.vientoFase === 'racha') {
    empujarJugador(c, cfg, { x: (e.vientoDir.x * V.empuje_px_s * dtMs) / 1000, y: (e.vientoDir.y * V.empuje_px_s * dtMs) / 1000 });
    c.jugador.desvioRodadaMs = Math.max(c.jugador.desvioRodadaMs, 100);
    c.jugador.desvioRodadaGrados = V.desvio_rodada_grados;
    if (j.vientoMs <= 0) {
      e.vientoFase = 'espera';
      j.vientoMs = V.cada_ms;
    }
  }
}

/** Camina según la fase: fase 1 se interpone hacia la salida, fase 2 cambia de rumbo cada 600 ms, fase 3 se acerca. */
function moverJefe(c: EstadoCombate, cfg: ConfigCombate, F: FaseConfig, dtMs: number): void {
  const j = c.jefe;
  const e = extJefe(j);
  const paso = (F.velocidad * dtMs) / 1000;
  const aJ = normalizar({ x: c.jugador.x - j.x, y: c.jugador.y - j.y });
  const dist = distancia(j, c.jugador);
  let d = { x: 0, y: 0 };
  let largo = paso;
  if (j.fase === 1) {
    const sal = cfg.arena.entrada;
    const h = normalizar({ x: sal.x - c.jugador.x, y: sal.y - c.jugador.y });
    const meta = { x: c.jugador.x + h.x * F.distancia_preferida_px, y: c.jugador.y + h.y * F.distancia_preferida_px };
    const ir = destinoRodeando(cfg, F.hitbox_radio_px, j, meta);
    d = normalizar({ x: ir.x - j.x, y: ir.y - j.y });
    largo = Math.min(paso, distancia(j, ir));
  } else if (j.fase === 2) {
    e.rumboMs -= dtMs;
    if (e.rumboMs <= 0) {
      e.rumboMs += 600;
      const pref = F.distancia_preferida_px;
      const base = dist > pref + 8 ? aJ : dist < pref - 8 ? { x: -aJ.x, y: -aJ.y } : { x: -aJ.y, y: aJ.x };
      e.rumbo = rotar(base, (rand(c) - 0.5) * 120);
    }
    d = e.rumbo;
  } else {
    d = aJ;
    largo = Math.min(paso, Math.max(0, dist - F.distancia_preferida_px));
  }
  let p = limitarALaArena({ x: j.x + d.x * largo, y: j.y + d.y * largo }, cfg.arena.radio_px - F.hitbox_radio_px);
  if (cfg.arena.lumbre.solida) p = sacarDeCirculo(p, cfg.arena.lumbre, cfg.arena.lumbre.radio_px, F.hitbox_radio_px);
  if (cfg.arena.mesa.solida) p = sacarDeRect(p, cfg.arena.mesa, cfg.arena.mesa.ancho_px, cfg.arena.mesa.alto_px, F.hitbox_radio_px);
  j.x = p.x;
  j.y = p.y;
}

function iniciarAtaque(c: EstadoCombate, cfg: ConfigCombate, id: string): void {
  const j = c.jefe;
  const A = ataquePorId(cfg, id);
  j.ataque = id;
  j.golpeIdx = 0;
  if (!A.reactivo) empujarHist(j.hist, id, cfg.jefe.antispam.max_repeticiones_seguidas);
  ir(c, 'TELEGRAPH');
  iniciarAviso(c, cfg, A, 0, duracionAviso(A, 0));
}

function terminarActivo(c: EstadoCombate, cfg: ConfigCombate, resto: number): void {
  const j = c.jefe;
  const A = ataquePorId(cfg, j.ataque ?? '');
  const total = A.golpes ?? A.embestidas ?? 1;
  // El aturdimiento pendiente se cumple antes de encadenar el siguiente golpe.
  const hayOtroGolpe = j.golpeIdx + 1 < total;
  if (hayOtroGolpe && j.aturdidoPendiente) {
    aturdir(c);
    return;
  }
  if (hayOtroGolpe) {
    j.golpeIdx++;
    // Conteo: el compás es fijo (el golpe siguiente cae `compas_ms` después del anterior).
    const inicio = A.golpes ? A.telegraph_ms - ((A.compas_ms ?? 0) - A.activo_ms) : 0;
    ir(c, 'TELEGRAPH', inicio + resto);
    iniciarAviso(c, cfg, A, j.golpeIdx, duracionAviso(A, j.golpeIdx) - inicio);
    return;
  }
  DEFS[A.id].alTerminar?.(c, cfg, A);
  if (j.aturdidoPendiente) {
    aturdir(c);
    return;
  }
  ir(c, 'RECUPERACION', resto);
  c.eventos.push({ t: 'recuperacion', ataque: A.id });
}

export function pasoJefe(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  if (c.resultado !== 'en_curso') return;
  const j = c.jefe;
  const e = extJefe(j);
  const F = faseCfg(c, cfg);
  const disparo = c.eventos.some((ev) => ev.t === 'disparo');
  j.tEstado += dtMs;
  j.tSinDano += dtMs;
  j.enfriamientoContra = Math.max(0, j.enfriamientoContra - dtMs);
  actualizarPostura(c, cfg, dtMs);
  actualizarRebrota(c, cfg, dtMs);
  switch (j.estado) {
    case 'SENTADO':
      if (disparo) ir(c, 'NEUTRAL');
      break;
    case 'NEUTRAL': {
      const contra = j.fase === 3 ? F.ataques.find((a) => a.reactivo) : undefined;
      if (contra && disparo && j.enfriamientoContra <= 0 && distancia(j, c.jugador) <= (contra.disparo_cerca_px ?? 0)) {
        j.enfriamientoContra = contra.enfriamiento_ms ?? 0;
        iniciarAtaque(c, cfg, contra.id);
        break;
      }
      const hueco = j.cadena > 0 ? F.combo_hueco_ms : F.hueco_neutral_ms;
      if (j.tEstado >= hueco) iniciarAtaque(c, cfg, elegirAtaque(c, cfg));
      else moverJefe(c, cfg, F, dtMs);
      break;
    }
    case 'TELEGRAPH': {
      const A = ataquePorId(cfg, j.ataque ?? '');
      const dur = duracionAviso(A, j.golpeIdx);
      if (e.destino) {
        const k = Math.min(1, dtMs / Math.max(dtMs, dur - j.tEstado + dtMs));
        j.x += (e.destino.x - j.x) * k;
        j.y += (e.destino.y - j.y) * k;
      }
      if (j.tEstado >= dur) {
        ir(c, 'ACTIVO', j.tEstado - dur);
        iniciarActivo(c, cfg, A, j.golpeIdx);
      }
      break;
    }
    case 'ACTIVO': {
      const A = ataquePorId(cfg, j.ataque ?? '');
      DEFS[A.id].tick?.(c, cfg, A, dtMs);
      const dur = duracionActivo(A);
      if (j.tEstado >= dur) terminarActivo(c, cfg, j.tEstado - dur);
      break;
    }
    case 'RECUPERACION': {
      const A = ataquePorId(cfg, j.ataque ?? '');
      if (j.tEstado >= A.recuperacion_ms) {
        const max = cfg.jefe.combos.fase2_max_cadena;
        j.cadena = j.fase === 2 && A.encadena && j.cadena < max - 1 && rand(c) < cfg.jefe.combos.fase2_prob_encadenar ? j.cadena + 1 : 0;
        j.ataque = null;
        ir(c, 'NEUTRAL', j.tEstado - A.recuperacion_ms);
      }
      break;
    }
    case 'ATURDIDO':
      if (j.tEstado >= cfg.jefe.postura.aturdimiento_ms) {
        j.cadena = 0;
        ir(c, 'NEUTRAL');
      }
      break;
    case 'TRANSICION': {
      const dur = cfg.jefe.fases[j.fase - 2].transicion_ms;
      if (j.tEstado >= dur) {
        limpiarTodo(c);
        recargarTrasTransicion(c, cfg);
        c.eventos.push({ t: 'transicion_fin', fase: j.fase });
        ir(c, 'NEUTRAL');
      }
      break;
    }
    case 'RENDIDO':
      pasoRendido(c, cfg, F, dtMs, disparo);
      break;
  }
  // El viento va después de la máquina: así ve el aviso que empieza en este mismo paso.
  actualizarViento(c, cfg, dtMs);
  actualizarZonas(c, cfg, dtMs);
  actualizarInvocaciones(c, cfg, dtMs);
}

/**
 * Rendición con confesión. El jefe camina al centro (a la lumbre, si esta es sólida: se sienta junto a ella) a
 * `vel_mult` de su velocidad y dice `rendicion.lineas` frases, una cada `linea_cada_ms` (la primera al rendirse).
 * Disparar o tocarlo termina la pelea, pero no antes de `lineas × linea_cada_ms`, ni antes de llegar, y el disparo que
 * lo rinde no cuenta. El jugador no puede caer (`golpearJugador` y `esInvulnerable` lo rechazan en RENDIDO).
 */
function pasoRendido(c: EstadoCombate, cfg: ConfigCombate, F: FaseConfig, dtMs: number, disparo: boolean): void {
  const j = c.jefe;
  const e = extJefe(j);
  const R = cfg.jefe.rendicion;
  const L = cfg.arena.lumbre;
  const parar = L.solida ? L.radio_px + F.hitbox_radio_px + 4 : 0;
  const d = distancia(j, L);
  if (d > parar) {
    const s = Math.min((F.velocidad * R.vel_mult * dtMs) / 1000, d - parar);
    j.x += ((L.x - j.x) / d) * s;
    j.y += ((L.y - j.y) / d) * s;
  }
  while (e.lineasDichas < R.lineas && j.tEstado - dtMs >= e.lineasDichas * R.linea_cada_ms - 1e-9) {
    c.eventos.push({ t: 'confesion', linea: ++e.lineasDichas });
  }
  // El paso en que se rindió (tEstado == dtMs) no puede ganar, y tampoco antes de terminar la confesión ni de llegar.
  if (j.tEstado <= dtMs + 1e-9 || j.tEstado < R.lineas * R.linea_cada_ms - 1e-9 || distancia(j, L) > parar + 1e-6) return;
  if (disparo || distancia(j, c.jugador) <= cfg.jugador.hitbox_radio_px + F.hitbox_radio_px + 4) {
    c.resultado = 'victoria';
    limpiarTodo(c);
    c.eventos.push({ t: 'victoria' });
  }
}
