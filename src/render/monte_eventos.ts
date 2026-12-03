// Qué eventos de `state.events` son del monte (osos-v3 §14): la vista de los osos y su sonido solo reciben estos.
import type { GameEvent } from '../game/tipos';
import type { EventoMonte } from '../game/osos/tipos';

const ETIQUETAS = new Set<string>([
  'disparo', 'rodada', 'esquiva_perfecta', 'sin_stamina', 'recarga_inicio', 'recarga_fin',
  'frasco_inicio', 'frasco_cura', 'frasco_interrumpido', 'golpe_jugador',
  'oso_alerta', 'oso_aviso', 'oso_fijado', 'oso_activo', 'oso_recuperacion', 'oso_choque', 'oso_golpeado',
  'oso_furia', 'oso_retirada', 'oso_muere', 'botin_recogido', 'ventisca', 'monte_entra', 'monte_sale', 'oso_caida',
]);

export function esEventoMonte(e: GameEvent): e is EventoMonte {
  return ETIQUETAS.has(e.t);
}

export function eventosDelMonte(es: readonly GameEvent[]): EventoMonte[] {
  return es.filter(esEventoMonte);
}
