import type { ConfigCombate, EstadoCombate } from '../game/combate/tipos';
import type { VistaCombate } from '../ui/combate';

/** Vista de la interfaz a partir del estado (la interfaz no lee el juego). */
export function vistaDe(c: EstadoCombate, cfg: ConfigCombate): VistaCombate {
  const j = cfg.jugador, p = c.jugador, jf = cfg.jefe;
  // Las 20 rayas son los 20 años: a vida llena se ven las 20 encendidas (la raya que se gasta es la de arriba).
  const rem = Math.max(0, c.jefe.vida / jf.vida_por_raya);
  const rayas = Math.ceil(rem - 1e-9);
  return {
    vida: p.vida, vidaMax: p.vidaMax,
    stamina: (p.stamina / j.stamina_max) * j.stamina_segmentos, staminaMax: j.stamina_segmentos,
    cartuchos: p.cartuchos, cartuchosMax: cfg.escopeta.capacidad, recargando: p.recargaMs > 0, frascos: p.frascos,
    rayasJefe: rayas, rayasTotal: jf.rayas, restoRaya: rayas === 0 ? 0 : Math.min(1, rem - (rayas - 1)),
    fase: jf.fases.find(f => f.id === c.jefe.fase)?.rotulo ?? '',
    faltaStamina: {
      rodar: Math.max(0, (j.rodada_costo - p.stamina) / j.rodada_costo),
      disparar: Math.max(0, (cfg.escopeta.costo_stamina - p.stamina) / Math.max(1, cfg.escopeta.costo_stamina)),
    },
  };
}
