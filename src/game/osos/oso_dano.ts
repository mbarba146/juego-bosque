// El daño que recibe un oso: piel gruesa, la furia que no se salta, la regla 3 y la muerte con su botín (osos-v3 §5.4 y §7).
import type { GolpeDisparo } from '../combate/tipos_jugador';
import { registerAction } from '../cartas';
import { cambiar, emitir, esAbierto, tipoDe, type Ctx } from './ctx';
import type { Oso } from './tipos';

/** Un disparo que alcanzó al oso: piel gruesa fuera de las ventanas y el daño nunca salta la furia (regla 5). */
export function recibirDisparo(c: Ctx, o: Oso, g: GolpeDisparo): void {
  if (o.estado === 'MUERTO') return;
  const t = tipoDe(c, o);
  const A = c.data.osos.ataques.aplastar;
  const abierto = esAbierto(o.estado);
  const dano = g.dano * (abierto ? 1 : t.piel_mult);
  const antes = o.vida;
  // Mientras no haya tenido su furia, la vida no baja del 50 % menos 1 (ni siquiera con un disparo que lo mataría).
  const piso = o.furiaUsada ? 0 : Math.min(antes, t.furia_bajo * o.vidaMax - 1);
  o.vida = Math.max(piso, antes - dano);
  o.tSinDano = 0;
  emitir(c, { t: 'oso_golpeado', oso: o.id, x: g.punto.x, y: g.punto.y, abierto, dano: antes - o.vida });
  // Regla 3: dos disparos seguidos a quemarropa fuera de ventana.
  if (!abierto && g.recorridoMin <= A.disparo_pegado_px) {
    o.disparosPegados += 1;
    if (o.disparosPegados >= A.disparos_pegados) o.forzarAplastar = true;
  } else if (!abierto) o.disparosPegados = 0;
  if (o.vida <= 0) { matar(c, o); return; }
  if (o.estado === 'DEAMBULAR') {
    cambiar(o, 'ALERTA', t.alerta_por_disparo_ms);
    o.proximo = null;
    emitir(c, { t: 'oso_alerta', oso: o.id, x: o.x, y: o.y, porDisparo: true });
  }
}

function matar(c: Ctx, o: Oso): void {
  const t = tipoDe(c, o);
  cambiar(o, 'MUERTO');
  o.respawnT = t.respawn_s;
  o.dobleEnCurso = false;
  if (c.m.ficha === o.id) c.m.ficha = null;
  c.m.botin.push({ id: c.m.nextBotinId++, x: o.x, y: o.y, n: t.carne, t: 0, recogeMs: c.data.osos.botin.cada_ms });
  const s = c.state;
  const zona = c.data.osos.zona;
  s.stats.kills.bear = (s.stats.kills.bear ?? 0) + 1;
  s.stats.zoneKills[zona] = (s.stats.zoneKills[zona] ?? 0) + 1;
  emitir(c, { t: 'oso_muere', oso: o.id, x: o.x, y: o.y, carne: t.carne });
  registerAction(s, c.data, zona, o.x, o.y);
}
