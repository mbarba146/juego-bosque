// Eventos del monte y forma del aviso en el suelo (osos-v3 §6 y §14.2). Solo tipos; `tipos.ts` los reexporta.
import type { EventoCombate, Vec } from '../combate/tipos';
import type { AtaqueOso, FaseVentisca, IdOso } from './tipos';

/** Eventos del jugador que el monte reutiliza tal cual del combate (el golpe recibido añade qué oso lo dio, en ). */
export type EventoJugadorMonte =
  | Extract<EventoCombate, {
    t: 'disparo' | 'rodada' | 'esquiva_perfecta' | 'sin_stamina' | 'recarga_inicio' | 'recarga_fin'
      | 'frasco_inicio' | 'frasco_cura' | 'frasco_interrumpido';
  }>
  | (Extract<EventoCombate, { t: 'golpe_jugador' }> & { deOso?: IdOso });

/** Eventos del monte: salen por `state.events` junto con los del resto del juego. */
export type EventoMonte =
  | EventoJugadorMonte
  | { t: 'oso_alerta'; oso: IdOso; x: number; y: number; porDisparo: boolean }
  | { t: 'oso_aviso'; oso: IdOso; ataque: AtaqueOso; forma: FormaAviso; ms: number }
  | { t: 'oso_fijado'; oso: IdOso; ataque: AtaqueOso; dir: Vec }
  | { t: 'oso_activo'; oso: IdOso; ataque: AtaqueOso; x: number; y: number; dir: Vec; golpe: number }
  | { t: 'oso_recuperacion'; oso: IdOso; ataque: AtaqueOso }
  | { t: 'oso_choque'; oso: IdOso; x: number; y: number; contraArbol: boolean }
  | { t: 'oso_golpeado'; oso: IdOso; x: number; y: number; abierto: boolean; dano: number }
  | { t: 'oso_furia'; oso: IdOso }
  | { t: 'oso_retirada'; oso: IdOso }
  | { t: 'oso_muere'; oso: IdOso; x: number; y: number; carne: number }
  | { t: 'botin_recogido'; x: number; y: number; n: number }
  | { t: 'ventisca'; fase: FaseVentisca }
  | { t: 'monte_entra' }
  | { t: 'monte_sale' }
  | { t: 'oso_caida'; ataque: AtaqueOso | null; monedas: number; carga: number; caidas: number };

/**
 * Forma que el dibujo pinta en el suelo durante el aviso (osos-v3 §6). Cono, franja y el círculo de `aplastar` nacen en el
 * centro del oso; el círculo del `salto` nace en el punto de caída, fijado al empezar el aviso.
 */
export type FormaAviso =
  | { tipo: 'cono'; x: number; y: number; dir: Vec; radio: number; grados: number }
  | { tipo: 'franja'; x: number; y: number; dir: Vec; largo: number; ancho: number }
  | { tipo: 'circulo'; x: number; y: number; radio: number };
