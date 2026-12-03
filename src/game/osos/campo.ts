// El entorno del núcleo del jugador para el monte (zona 5) y el paso del jugador en él (osos-v3 §14.1).
// Velocidad, rodada, stamina, escopeta y frasco salen de data.combate: aquí no hay ningún número de esos.
import type { EntradaCombate, Vec } from '../combate/tipos';
import type { Anfitrion, Entorno, EstadoJugador, GolpeDisparo } from '../combate/tipos_jugador';
import { pasoJugadorNucleo } from '../combate/nucleo_jugador';
import { rayoContraCirculo, sacarDeCirculo } from '../combate/geometria';
import type { GameData, Input, State } from '../tipos';
import type { Ctx } from './ctx';
import { sincronizarMejoras } from './limites';
import { recibirDisparo } from './oso_dano';

/** Un oso vivo se puede tocar, apuntar y dispara (no los muertos). */
function vivo(o: { estado: string }): boolean {
  return o.estado !== 'MUERTO';
}

/** Borde de la zona para el jugador y para los rayos. */
function limites(data: GameData): { x0: number; x1: number; y0: number; y1: number } {
  const z = data.balance.zones[`zone_${data.osos.zona}`];
  return { x0: 8, x1: data.balance.world.width - 8, y0: z.y_min + 8, y1: data.balance.world.height - 2 };
}

/** El entorno del núcleo para el monte. `ctx` se pide perezoso porque el propio contexto guarda este entorno. */
export function crearEntorno(c: Omit<Ctx, 'ent'>, ctx: () => Ctx): Entorno {
  const { data, m } = c;
  const L = limites(data);
  return {
    resolver(p: Vec, conCuerpos: boolean): Vec {
      let q: Vec = { x: Math.max(L.x0, Math.min(L.x1, p.x)), y: Math.max(L.y0, Math.min(L.y1, p.y)) };
      if (conCuerpos) {
        for (const o of m.osos) {
          if (!vivo(o)) continue;
          q = sacarDeCirculo(q, o, data.osos.tipos[o.tipo].cuerpo_radio_px);
        }
      }
      return q;
    },
    terreno: () => ({ velMult: 1, empujePxS: { x: 0, y: 0 } }),
    blancoAyuda(origen: Vec, mira: Vec) {
      // El oso vivo más cercano al eje de la mira que esté a alcance (la función del núcleo aplica el límite de 15°).
      let mejor: { x: number; y: number; radio: number } | null = null;
      let mejorCos = -2;
      for (const o of m.osos) {
        if (!vivo(o)) continue;
        const r = data.osos.tipos[o.tipo].hitbox_radio_px;
        const dx = o.x - origen.x;
        const dy = o.y - origen.y;
        const d = Math.hypot(dx, dy);
        if (d < 1e-6 || d - r > data.combate.escopeta.alcance_max_px) continue;
        const cos = (dx * mira.x + dy * mira.y) / d;
        if (cos > mejorCos) { mejorCos = cos; mejor = { x: o.x, y: o.y, radio: r }; }
      }
      return mejor;
    },
    rayo(origen: Vec, dir: Vec, tMax: number) {
      let mejor: { t: number; blanco: string | number; bloquea: boolean } | null = null;
      for (const o of m.osos) {
        if (!vivo(o)) continue;
        const t = rayoContraCirculo(origen, dir, o, data.osos.tipos[o.tipo].hitbox_radio_px);
        if (t !== null && t <= tMax && (!mejor || t < mejor.t)) mejor = { t, blanco: o.id, bloquea: false };
      }
      return mejor;
    },
    alcance(origen: Vec, dir: Vec): number {
      // Hasta el borde de la zona.
      let t = Infinity;
      if (dir.x > 1e-9) t = Math.min(t, (L.x1 - origen.x) / dir.x);
      if (dir.x < -1e-9) t = Math.min(t, (L.x0 - origen.x) / dir.x);
      if (dir.y < -1e-9) t = Math.min(t, (L.y0 - origen.y) / dir.y);
      return Math.max(0, t);
    },
    aplicarDisparo(golpes: GolpeDisparo[]): void {
      for (const g of golpes) {
        const o = m.osos.find(x => x.id === g.blanco);
        if (o) recibirDisparo(ctx(), o, g);
      }
    },
  };
}

/** Arma el contexto de un paso. El azar sale de `state.rng` (el anfitrión lo lee y lo escribe ahí). */
export function crearCtx(state: State, data: GameData, dtMs: number): Ctx {
  const m = state.monte;
  const mj = sincronizarMejoras(state, data);
  const host: Anfitrion = {
    jugador: m.jugador,
    // `impacto_obstaculo` (del núcleo) aún no está en GameEvent: la interfaz lo ignoraría en su `switch` exhaustivo.
    eventos: state.events as unknown as Anfitrion['eventos'],
    get rng(): number { return state.rng; },
    set rng(v: number) { state.rng = v; },
    multDano: mj.multDano,
    multRecarga: mj.multRecarga,
  };
  const base: Omit<Ctx, 'ent'> = {
    state, data, m, j: m.jugador, cfgN: data.combate, host, dtMs,
    lim: mj, escopeta: mj.shotgun,
    racha: data.osos.ventisca.afecta_deteccion && m.ventisca.fase === 'racha',
  };
  const c: Ctx = { ...base, ent: crearEntorno(base, () => c) };
  return c;
}

/** Un paso del jugador en el monte con el núcleo compartido. */
export function pasoJugadorMonte(c: Ctx, input: Input): void {
  const e: EntradaCombate = {
    dx: input.dx, dy: input.dy,
    rodar: input.rodar === true, disparar: input.disparar === true, frasco: input.frasco === true,
  };
  pasoJugadorNucleo(c.host, c.ent, e, c.cfgN, c.dtMs);
}

export type { State };
