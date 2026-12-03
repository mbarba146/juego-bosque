// El monte (zona 5): estado inicial y la regla de entrada y salida. Lo demás (pasoMonte, osos, botín, ventisca, caída)
// lo construye el agente de la lógica de osos sobre este contrato (design/osos-v3.md §14.2).
import { derive } from '../estado';
import { recargarCompleto } from '../combate/nucleo_jugador';
import type { GameData, Input, State } from '../tipos';
import { envejecerBotin, pasoBotin } from './botin';
import { caer } from './caida';
import { crearCtx, pasoJugadorMonte } from './campo';
import { emitir, enPelea, type Ctx } from './ctx';
import { osoEnGuarida } from './guarida';
import { crearMonte } from './inicial';
import { pasoOsos, reiniciarOsos, pasoOso } from './oso';
import { calmarVentisca, pasoVentisca } from './ventisca';

export { osoEnGuarida, crearMonte };

/**
 * ¿El jugador está en modo monte? Entra al cruzar el borde sur de la zona 5 (y < y_max) con la escopeta comprada y sale
 * al pasar y_max + `histeresis_px` (osos-v3 §3.1). Con el modo ya activo (`state.monte.dentro`) rige la salida. No modifica el estado.
 */
export function enMonte(state: State, data: GameData): boolean {
  if (!derive(state, data).shotgun) return false;
  const z = data.balance.zones[`zone_${data.osos.zona}`];
  const limite = state.monte.dentro ? z.y_max + data.osos.monte.histeresis_px : z.y_max;
  return state.player.y < limite;
}

/** ¿Puede el hacha pegar? No mientras ruedas, bebes ni dentro de `tala_bloqueada_ms` tras rodar o disparar. */
export function puedeTalar(state: State): boolean {
  const m = state.monte;
  if (!m.dentro) return true;
  return m.talaBloqueadaMs <= 0 && !m.jugador.rodando && m.jugador.curaMs <= 0;
}

/** Quita lo que no debe sobrevivir a una entrada o una salida: rodada, frasco, búfer y retroceso. */
function limpiarTransitorio(c: Ctx): void {
  const j = c.j;
  j.rodando = false;
  j.tRodada = 0;
  j.curaMs = 0;
  j.curaAplicada = false;
  j.bufer = { accion: null, ms: 0 };
  j.retrocesoMs = 0;
  j.bloqueoMs = 0;
}

function entrar(c: Ctx): void {
  const { m, state } = c;
  m.dentro = true;
  m.entradaMs = 0;
  m.sinDanoMs = 0;
  limpiarTransitorio(c);
  calmarVentisca(c);
  c.j.x = state.player.x;
  c.j.y = state.player.y;
  emitir(c, { t: 'monte_entra' });
}

/** El jugador sale del monte: frascos, stamina y cartuchos al máximo, los osos a su guarida y la ventisca en calma. */
function salir(c: Ctx): void {
  const { m } = c;
  m.dentro = false;
  limpiarTransitorio(c);
  c.j.frascos = c.lim.frascosMax;
  recargarCompleto(c.j, c.cfgN);
  reiniciarOsos(c, true);
  calmarVentisca(c);
  m.talaBloqueadaMs = 0;
  emitir(c, { t: 'monte_sale' });
}

/** La vida vuelve sola: despacio en la nieve (sin daño ni osos en pelea) y rápido fuera. */
function regenerar(c: Ctx, dentro: boolean): void {
  const { m, j, data, dtMs } = c;
  const k = data.osos.monte;
  if (j.vida >= j.vidaMax) return;
  const dt = dtMs / 1000;
  if (!dentro) { j.vida = Math.min(j.vidaMax, j.vida + k.vida_regen_fuera_por_s * dt); return; }
  if (m.sinDanoMs < k.vida_regen_tras_ms || m.osos.some(enPelea)) return;
  j.vida = Math.min(j.vidaMax, j.vida + k.vida_regen_por_s * dt);
}

/**
 * Un paso del jugador en el monte (lo llama `step` cuando `enMonte`; sustituye a `movePlayer`).
 * Orden: jugador, osos, botín, ventisca, regeneración, caída; al final copia x, y y face a `state.player`.
 */
export function pasoMonte(state: State, input: Input, data: GameData, dt: number): void {
  const c = crearCtx(state, data, dt * 1000);
  const { m, j } = c;
  if (!m.dentro) entrar(c);
  j.x = state.player.x;
  j.y = state.player.y;
  m.entradaMs += c.dtMs;
  if (!m.entradaVista && m.entradaMs >= data.osos.monte.aviso_entrada_ms) m.entradaVista = true;
  m.sinDanoMs += c.dtMs;
  m.talaBloqueadaMs = Math.max(0, m.talaBloqueadaMs - c.dtMs);
  state.player.stunT = 0;
  const n0 = state.events.length;
  pasoJugadorMonte(c, input);
  for (let i = n0; i < state.events.length; i++) {
    const t = state.events[i].t;
    if (t === 'rodada' || t === 'disparo') m.talaBloqueadaMs = data.osos.monte.tala_bloqueada_ms;
  }
  pasoOsos(c);
  envejecerBotin(c);
  pasoBotin(c);
  pasoVentisca(c);
  regenerar(c, true);
  const dx = Math.hypot(input.dx, input.dy) > 1e-3;
  state.player.moving = dx;
  if (Math.abs(input.dx) > 0.15) state.player.face = input.dx > 0 ? 1 : -1;
  state.player.x = j.x;
  state.player.y = j.y;
  if (j.vida <= 0) caer(c);
}

/**
 * Lo que corre cuando el jugador NO está en el monte (lo llama `step` en su lugar): la salida, la vida que vuelve a 25/s,
 * los montones de botín que envejecen y los osos muertos que reaparecen.
 */
export function fueraDelMonte(state: State, data: GameData, dt: number): void {
  const m = state.monte;
  if (!m.dentro && m.jugador.vida >= m.jugador.vidaMax && m.botin.length === 0 && m.osos.every(o => o.estado !== 'MUERTO')) return;
  const c = crearCtx(state, data, dt * 1000);
  if (m.dentro) salir(c);
  regenerar(c, false);
  envejecerBotin(c);
  for (const o of m.osos) if (o.estado === 'MUERTO') pasoOso(c, o);
}
