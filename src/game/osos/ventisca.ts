// La ventisca: reloj de calma, aviso y racha (osos-v3 §9). Solo corre con el jugador en la zona 5.
import { rand } from '../rules';
import { emitir, type Ctx } from './ctx';
import type { FaseVentisca } from './tipos';

function nuevaCalma(c: Ctx): number {
  const [a, b] = c.data.osos.ventisca.calma_s;
  return a + rand(c.state) * (b - a);
}

/** Vuelve a la calma con un reloj nuevo (al entrar, al salir y al caer). No emite evento. */
export function calmarVentisca(c: Ctx): void {
  const v = c.m.ventisca;
  v.fase = 'calma';
  v.t = 0;
  v.calmaS = nuevaCalma(c);
}

/** Un paso del reloj. Emite `ventisca { fase }` en cada cambio. */
export function pasoVentisca(c: Ctx): void {
  const cfg = c.data.osos.ventisca;
  const v = c.m.ventisca;
  v.t += c.dtMs / 1000;
  let siguiente: FaseVentisca | null = null;
  if (v.fase === 'calma' && v.t >= v.calmaS) siguiente = 'aviso';
  else if (v.fase === 'aviso' && v.t >= cfg.aviso_s) siguiente = 'racha';
  else if (v.fase === 'racha' && v.t >= cfg.racha_s) siguiente = 'calma';
  if (!siguiente) return;
  v.fase = siguiente;
  v.t = 0;
  if (siguiente === 'calma') v.calmaS = nuevaCalma(c);
  emitir(c, { t: 'ventisca', fase: siguiente });
}
