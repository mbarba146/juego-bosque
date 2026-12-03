// Lo que las mejoras compradas dan al jugador del monte: una sola fórmula pura que comparten el paso del monte y el guardado.
import { derive } from '../estado';
import type { GameData, State } from '../tipos';

export interface LimitesMonte {
  /** La escopeta está comprada. */
  shotgun: boolean;
  vidaMax: number;
  frascosMax: number;
  multDano: number;
  multRecarga: number;
}

/** Nivel de una mejora de combate, entero y dentro de [0, max]. */
export function nivelMejora(v: number | undefined, max: number): number {
  return Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v as number))) : 0;
}

/** Límites del jugador del monte para esas compras. Pura: no toca ningún estado. */
export function limitesJugadorMonte(bought: readonly string[], data: GameData): LimitesMonte {
  const st = derive({ upgrades: { bought } } as State, data);
  const cfg = data.combate.mejoras;
  const lv = {
    vida: nivelMejora(st.combat.vida, cfg.vida.niveles), dano: nivelMejora(st.combat.dano, cfg.dano.niveles),
    recarga: nivelMejora(st.combat.recarga, cfg.recarga.niveles), frascos: nivelMejora(st.combat.frascos, cfg.frascos.niveles),
  };
  return {
    shotgun: st.shotgun,
    vidaMax: data.combate.jugador.vida + cfg.vida.por_nivel * lv.vida,
    frascosMax: data.combate.jugador.frascos + cfg.frascos.por_nivel * lv.frascos,
    multDano: 1 + cfg.dano.por_nivel_mult * lv.dano,
    multRecarga: 1 - cfg.recarga.por_nivel_mult * lv.recarga,
  };
}

/**
 * Aplica al jugador del monte lo que las compras subieron desde la última vez: si el máximo sube, la vida y los frascos
 * actuales suben lo mismo. El estado previo es el propio `monte` (vidaMax del jugador y frascosMax), no una caché aparte;
 * un máximo que no sube no se toca. Devuelve los límites vigentes.
 */
export function sincronizarMejoras(state: State, data: GameData): LimitesMonte {
  const lim = limitesJugadorMonte(state.upgrades.bought, data);
  const m = state.monte;
  const j = m.jugador;
  if (lim.vidaMax > j.vidaMax) {
    j.vida += lim.vidaMax - j.vidaMax;
    j.vidaMax = lim.vidaMax;
  }
  if (lim.frascosMax > m.frascosMax) {
    j.frascos += lim.frascosMax - m.frascosMax;
    m.frascosMax = lim.frascosMax;
  }
  return lim;
}
