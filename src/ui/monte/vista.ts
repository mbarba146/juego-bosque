// Lo que la interfaz del monte dibuja, armado desde el EstadoJugador (la interfaz no lee el juego).
import type { ConfigCombate, EstadoJugador } from '../../game/combate/tipos';
import type { VistaCombate } from '../combate/vista';

/** Misma vista que la arena, sin jefe: rayas en cero y fase vacía. */
export function vistaDeMonte(p: EstadoJugador, cfg: ConfigCombate): VistaCombate {
  const j = cfg.jugador;
  return {
    vida: p.vida, vidaMax: p.vidaMax,
    stamina: (p.stamina / j.stamina_max) * j.stamina_segmentos, staminaMax: j.stamina_segmentos,
    cartuchos: p.cartuchos, cartuchosMax: cfg.escopeta.capacidad, recargando: p.recargaMs > 0, frascos: p.frascos,
    rayasJefe: 0, rayasTotal: 0, restoRaya: 0, fase: '',
    faltaStamina: {
      rodar: Math.max(0, (j.rodada_costo - p.stamina) / j.rodada_costo),
      disparar: Math.max(0, (cfg.escopeta.costo_stamina - p.stamina) / Math.max(1, cfg.escopeta.costo_stamina)),
    },
  };
}

/** Texto de lector de pantalla de la barra: vida, stamina y cartuchos. El prefijo sale de data (no se escribe aquí). */
export function etiquetaBarra(v: Pick<VistaCombate, 'vida' | 'vidaMax' | 'cartuchos' | 'cartuchosMax' | 'frascos'>, rotulos: { vida: string; cartuchos: string; frascos: string }): string {
  return `${rotulos.vida} ${Math.round(v.vida)}/${Math.round(v.vidaMax)}. ${rotulos.cartuchos} ${v.cartuchos}/${v.cartuchosMax}. ${rotulos.frascos} ${v.frascos}`;
}
