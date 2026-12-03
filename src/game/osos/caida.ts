// La caída por oso (osos-v3 §8): pierdes la carga y el 15 % de las monedas (tope 300) y despiertas en la base.
import { derive } from '../estado';
import type { GameData, State } from '../tipos';
import { recargarCompleto } from '../combate/nucleo_jugador';
import { emitir, type Ctx } from './ctx';
import { reiniciarOsos } from './oso';
import { calmarVentisca } from './ventisca';

/** Caídas totales: las de la arena más las del monte. Gancho para la historia nueva. */
export function caidasTotales(state: State): number {
  return state.arena.deaths + state.monte.caidas;
}

/** Monedas que cuesta una caída con esa cartera. */
export function monedasPerdidas(data: GameData, coins: number): number {
  const k = data.osos.caida;
  return Math.max(0, Math.min(k.tope_monedas, Math.floor(coins * k.porcentaje_monedas)));
}

/** Pone al jugador del monte entero y quieto: vida, frascos, stamina y cartuchos completos. */
export function curarTodo(c: Ctx): void {
  const j = c.j;
  j.vida = j.vidaMax;
  j.frascos = c.lim.frascosMax;
  recargarCompleto(j, c.cfgN);
  j.rodando = false;
  j.tRodada = 0;
  j.rodadaRecMs = 0;
  j.tInvuln = 0;
  j.curaMs = 0;
  j.curaAplicada = false;
  j.bloqueoMs = 0;
  j.retrocesoMs = 0;
  j.bufer = { accion: null, ms: 0 };
}

/** Todo ocurre en este mismo paso de lógica. */
export function caer(c: Ctx): void {
  const { state: s, data, m } = c;
  const k = data.osos.caida;
  const carga = s.carry.length;
  const monedas = monedasPerdidas(data, s.coins);
  if (k.pierde_carga) s.carry = [];
  s.coins -= monedas;
  m.caidas += 1;
  m.monedasPerdidas += monedas;
  reiniciarOsos(c, false);
  calmarVentisca(c);
  const spawn = derive(s, data).respawnAt === 'cabana' ? data.layout.landmarks.cabin_respawn : data.layout.player.start;
  c.j.x = spawn[0];
  c.j.y = spawn[1];
  s.player.x = spawn[0];
  s.player.y = spawn[1];
  s.player.moving = false;
  curarTodo(c);
  if (m.dentro) emitir(c, { t: 'monte_sale' }); // quien oye la salida (música, ventisca) la recibe también al caer
  m.dentro = false;
  m.ultimaCaida = { ataque: m.ultimoAtaque, monedas, carga };
  m.caidoMs = k.pantalla_s * 1000;
  s.mode = 'caido';
  emitir(c, { t: 'oso_caida', ataque: m.ultimoAtaque, monedas, carga, caidas: m.caidas });
}

/** La pantalla de caída (mode 'caido'): corre su reloj y vuelve a 'play' al acabar o con un toque pasado `saltable_desde_s`. */
export function avanzarCaida(state: State, data: GameData, dt: number, toque: boolean): void {
  const m = state.monte;
  const k = data.osos.caida;
  m.caidoMs = Math.max(0, m.caidoMs - dt * 1000);
  const transcurrido = k.pantalla_s * 1000 - m.caidoMs;
  if (m.caidoMs <= 0 || (toque && transcurrido >= k.saltable_desde_s * 1000)) {
    m.caidoMs = 0;
    state.mode = 'play';
  }
}
