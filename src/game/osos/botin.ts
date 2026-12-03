// El botín del oso: montones de carne en el suelo (osos-v3 §7).
import { derive } from '../estado';
import { dist, emitir, type Ctx } from './ctx';

/** Los montones envejecen y desaparecen (dentro y fuera del monte). */
export function envejecerBotin(c: Ctx): void {
  const dura = c.data.osos.botin.dura_s;
  const b = c.m.botin;
  for (let i = b.length - 1; i >= 0; i--) {
    b[i].t += c.dtMs / 1000;
    if (b[i].t >= dura) b.splice(i, 1);
  }
}

/** Recoge sola una pieza cada `cada_ms` mientras el jugador esté cerca y le quepa en la carga. */
export function pasoBotin(c: Ctx): void {
  const cfg = c.data.osos.botin;
  const s = c.state;
  for (let i = c.m.botin.length - 1; i >= 0; i--) {
    const b = c.m.botin[i];
    if (dist(b, c.j) > cfg.radio_px) continue;
    b.recogeMs += c.dtMs;
    while (b.recogeMs >= cfg.cada_ms && b.n > 0 && s.carry.length < derive(s, c.data).capacity) {
      b.recogeMs -= cfg.cada_ms;
      b.n -= 1;
      s.carry.push('meat_bear');
      emitir(c, { t: 'botin_recogido', x: b.x, y: b.y, n: 1 });
    }
    if (b.n <= 0) c.m.botin.splice(i, 1);
    else b.recogeMs = Math.min(b.recogeMs, cfg.cada_ms);
  }
}
