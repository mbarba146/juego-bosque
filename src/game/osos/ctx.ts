// Contexto de un paso del monte y utilidades compartidas por oso.ts, ataques_oso.ts y campo.ts.
// Sin dependencias de otros módulos de osos para evitar ciclos. Lógica pura y determinista.
import type { Vec } from '../combate/tipos';
import type { Anfitrion, ConfigNucleo, Entorno, EstadoJugador } from '../combate/tipos_jugador';
import { cancelarRecarga, golpearNucleo } from '../combate/nucleo_jugador';
import type { GameData, State } from '../tipos';
import type { LimitesMonte } from './limites';
import type { AtaqueOso, ConfigIndividuo, ConfigTipoOso, EstadoMonte, EstadoOso, Oso } from './tipos';

export interface Ctx {
  state: State;
  data: GameData;
  m: EstadoMonte;
  j: EstadoJugador;
  cfgN: ConfigNucleo;
  host: Anfitrion;
  ent: Entorno;
  dtMs: number;
  /** Límites que dan las mejoras compradas (ya aplicados al jugador). */
  lim: LimitesMonte;
  /** Sin escopeta los osos no detectan (red de seguridad). */
  escopeta: boolean;
  /** Las rachas de la ventisca encogen la detección. */
  racha: boolean;
}

/** Estados con la guardia abierta: el daño entra completo (osos-v3 §5.3). */
const ABIERTOS: ReadonlySet<EstadoOso> = new Set<EstadoOso>(['ALERTA', 'RECUPERACION', 'ATURDIDO', 'FURIA', 'RETIRADA']);

export function esAbierto(e: EstadoOso): boolean {
  return ABIERTOS.has(e);
}

/** Estados en los que el oso está en pelea (para la regeneración del jugador y la barra del oso). */
export function enPelea(o: Oso): boolean {
  return o.estado !== 'DEAMBULAR' && o.estado !== 'VOLVER' && o.estado !== 'MUERTO';
}

export function emitir(c: Ctx, e: State['events'][number]): void {
  c.state.events.push(e);
}

/**
 * Daña al jugador con un golpe del oso. Los i-frames y la invulnerabilidad tras golpe valen como en la arena.
 * Devuelve true si la vida bajó. `empuje` es un vector en px.
 */
export function danarJugador(c: Ctx, o: Oso, ataque: AtaqueOso, dano: number, empuje: Vec): boolean {
  const n0 = c.state.events.length;
  const r = golpearNucleo(c.host, c.ent, c.cfgN, dano, ataque, { x: o.x, y: o.y }, empuje);
  if (r !== 'entro') return false;
  // El golpe recibido dice qué oso lo dio (las vistas y las pruebas lo emparejan con su aviso).
  for (let i = n0; i < c.state.events.length; i++) {
    const e = c.state.events[i];
    if (e.t === 'golpe_jugador') e.deOso = o.id;
  }
  c.m.sinDanoMs = 0;
  c.m.ultimoAtaque = ataque;
  if (c.data.osos.monte.golpe_cancela_recarga) cancelarRecarga(c.j);
  return true;
}

export function dist(a: Vec, b: Vec): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Unitario de a hacia b; si coinciden, el vector de reserva. */
export function haciaVec(a: Vec, b: Vec, reserva: Vec = { x: 0, y: 1 }): Vec {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  return d < 1e-9 ? { ...reserva } : { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}

/** Gira el unitario `de` hacia `a` como mucho `maxGrados`. */
export function girarHacia(de: Vec, a: Vec, maxGrados: number): Vec {
  const ang = Math.atan2(de.x * a.y - de.y * a.x, de.x * a.x + de.y * a.y);
  const lim = (maxGrados * Math.PI) / 180;
  const g = Math.max(-lim, Math.min(lim, ang));
  const c = Math.cos(g);
  const s = Math.sin(g);
  return { x: de.x * c - de.y * s, y: de.x * s + de.y * c };
}

export function tipoDe(c: Ctx, o: Oso): ConfigTipoOso {
  return c.data.osos.tipos[o.tipo];
}

export function indDe(c: Ctx, o: Oso): ConfigIndividuo {
  return c.data.osos.individuos.find(i => i.id === o.id) as ConfigIndividuo;
}

export function cambiar(o: Oso, e: EstadoOso, durMs = 0): void {
  o.estado = e;
  o.tEstado = 0;
  o.durMs = durMs;
}

/** Troncos antiguos en pie de la zona: sólidos solo para los osos (osos-v3 §2.1). */
export function troncos(c: Ctx): Vec[] {
  const out: Vec[] = [];
  const { zona, monte } = c.data.osos;
  for (const t of c.state.trees) {
    if (t.kind === 'ancient' && t.alive && t.zone === zona) out.push({ x: t.x, y: t.y + monte.tronco_dy });
  }
  return out;
}

export type ResultadoMov = 'libre' | 'tronco' | 'lateral' | 'franja';

/**
 * Mueve al oso `d` px sin salir de su franja ni del mundo. Los troncos lo empujan hacia fuera; si `carga`, el primero
 * que toca se reporta (el oso se queda pegado a él). Devuelve lo que lo detuvo.
 */
export function moverOso(c: Ctx, o: Oso, dx: number, dy: number, carga = false): ResultadoMov {
  const { franja_osos: f, tronco_radio_px: rt, margen_lateral_px: ml } = c.data.osos.monte;
  const w = c.data.balance.world.width;
  const rc = c.data.osos.tipos[o.tipo].cuerpo_radio_px;
  let res = 'libre' as ResultadoMov;
  let x = o.x + dx;
  let y = o.y + dy;
  // El borde lateral manda sobre la franja: en una esquina el oso choca (se aturde) en vez de solo frenar.
  const acotar = (marca: boolean): void => {
    if (x < ml) { x = ml; if (marca) res = 'lateral'; } else if (x > w - ml) { x = w - ml; if (marca) res = 'lateral'; }
    if (y < f.y_min) { y = f.y_min; if (marca && res !== 'lateral') res = 'franja'; } else if (y > f.y_max) { y = f.y_max; if (marca && res !== 'lateral') res = 'franja'; }
  };
  acotar(true);
  for (const t of troncos(c)) {
    const d = Math.hypot(x - t.x, y - t.y);
    const r = rt + rc;
    if (d >= r) continue;
    if (d < 1e-9) { y = t.y + r; } else { x = t.x + ((x - t.x) / d) * r; y = t.y + ((y - t.y) / d) * r; }
    if (carga && res !== 'lateral') res = 'tronco';
  }
  // El empuje de un tronco no puede sacar al oso del mundo ni de su franja (J8).
  acotar(false);
  o.x = x;
  o.y = y;
  return res;
}
