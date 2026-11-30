// Núcleo del combate: creación del estado y paso fijo. Lógica pura y determinista.
import type { ConfigCombate, EntradaCombate, EstadoCombate, MejorasCombate } from './tipos';
import { pasoJugador } from './jugador';
import { pasoJefe } from './jefe';
import { extJefe } from './tipos_jefe';
import type { EstadoJefe } from './tipos_jefe';

/** Crea el estado inicial. El jefe empieza SENTADO con la vida completa. */
export function crearCombate(cfg: ConfigCombate, mejoras0: MejorasCombate, semilla: number): EstadoCombate {
  const m = cfg.mejoras;
  const nivel = (v: number, max: number): number => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  const mejoras: MejorasCombate = {
    vida: nivel(mejoras0.vida, m.vida.niveles),
    dano: nivel(mejoras0.dano, m.dano.niveles),
    recarga: nivel(mejoras0.recarga, m.recarga.niveles),
    frascos: nivel(mejoras0.frascos, m.frascos.niveles),
  };
  const vidaMax = cfg.jugador.vida + m.vida.por_nivel * mejoras.vida;
  const c: EstadoCombate = {
    rng: semilla | 0,
    tMs: 0,
    resultado: 'en_curso',
    ultimoAtaqueRecibido: null,
    eventos: [],
    multDano: 1 + m.dano.por_nivel_mult * mejoras.dano,
    multRecarga: 1 - m.recarga.por_nivel_mult * mejoras.recarga,
    jugador: {
      x: cfg.arena.jugador_inicio.x,
      y: cfg.arena.jugador_inicio.y,
      mira: { x: 0, y: -1 },
      vida: vidaMax,
      vidaMax,
      stamina: cfg.jugador.stamina_max,
      tSinGastar: 0,
      cartuchos: cfg.escopeta.capacidad,
      recargaMs: 0,
      rodando: false,
      tRodada: 0,
      dirRodada: { x: 0, y: -1 },
      tInvuln: 0,
      frascos: cfg.jugador.frascos + m.frascos.por_nivel * mejoras.frascos,
      curaMs: 0,
      bloqueoMs: 0,
      bufer: { accion: null, ms: 0 },
      dormidoMs: 0,
      sinRegenMs: 0,
      drenajeMs: 0,
      drenajePorS: 0,
      lentoMs: 0,
      lentoMult: 1,
      rodadaMultMs: 0,
      rodadaMult: 1,
      desvioRodadaMs: 0,
      desvioRodadaGrados: 0,
      recargando: false,
      curaAplicada: false,
      cadMs: 1e9,
      sinDisparoMs: 0,
      rodadaRecMs: 0,
      perfectaUsada: false,
      retrocesoMs: 0,
      retrocesoDir: { x: 0, y: 1 },
      dispPrev: false,
      iframesDesdeMs: cfg.jugador.rodada_iframes_desde_ms,
      iframesHastaMs: cfg.jugador.rodada_iframes_hasta_ms,
    },
    jefe: {
      x: cfg.arena.jefe_inicio.x,
      y: cfg.arena.jefe_inicio.y,
      vida: cfg.jefe.vida,
      fase: 1,
      estado: 'SENTADO',
      tEstado: 0,
      ataque: null,
      golpeIdx: 0,
      forzado: null,
      hist: [],
      cadena: 0,
      postura: 0,
      aturdidoPendiente: false,
      tSinDano: 0,
      enfriamientoContra: 0,
      apunta: { x: 0, y: 1 },
      vientoMs: 0,
    },
    zonas: [],
    invocaciones: [],
  };
  extJefe(c.jefe as EstadoJefe);
  return c;
}

/** Decide el resultado: caída si la vida del jugador llegó a 0, victoria si el jefe se rindió y se terminó la pelea. */
export function resolverFin(c: EstadoCombate): void {
  if (c.resultado !== 'en_curso') return;
  if (c.jugador.vida <= 0) {
    c.jugador.vida = 0;
    c.resultado = 'caida';
    c.eventos.push({ t: 'caida', ataque: c.ultimoAtaqueRecibido });
  }
}

/** Un paso de simulación de `dtMs` milisegundos. No hace nada si el combate ya terminó. */
export function pasoCombate(c: EstadoCombate, entrada: EntradaCombate, cfg: ConfigCombate, dtMs: number): void {
  if (c.resultado !== 'en_curso') return;
  c.eventos = [];
  c.tMs += dtMs;
  pasoJugador(c, entrada, cfg, dtMs);
  pasoJefe(c, cfg, dtMs);
  resolverFin(c);
}
