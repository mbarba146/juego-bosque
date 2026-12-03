// Sonido por distancia (plan-v3 §1a). Puro: sin WebAudio ni DOM. Cada evento pertenece a un grupo y el grupo decide
// desde dónde suena y a qué distancia se apaga. Los números salen de data/config.json, bloque audio.distancia.
import type { GameEvent } from '../game/tipos';

export interface Tramo { lleno_px: number; silencio_px: number }

export interface ConfigDistancia {
  tienda: Tramo;
  empleados: Tramo;
  /** Volumen mínimo del aviso de hora pico: se oye bajito desde cualquier sitio. */
  piso_llamada: number;
  /** Por debajo de este volumen no se crea ningún oscilador. */
  corte: number;
}

export interface Punto { x: number; y: number }

export type Grupo = 'tienda' | 'empleados' | 'llamada' | 'propios' | 'osos' | 'mudo';

/** Volumen entre 0 y 1: lleno hasta `lleno`, silencio desde `silencio`, y una curva suave en medio. */
export function gananciaPorDistancia(d: number, lleno: number, silencio: number): number {
  if (d <= lleno) return 1;
  if (d >= silencio) return 0;
  const t = (d - lleno) / (silencio - lleno);
  return 1 - t * t * (3 - 2 * t);
}

/** Grupo de un evento. El `switch` es exhaustivo: si se añade un tipo de GameEvent y falta aquí, no compila. */
export function grupoDe(e: GameEvent): Grupo {
  switch (e.t) {
    case 'sale': case 'tip': case 'scarf_coin': case 'angry': case 'patience_critical':
    case 'combo': case 'combo_break': case 'rush_start': case 'rush_end': case 'coins':
      return 'tienda';
    case 'hit': case 'felled': case 'caught':
      return e.by === 'emp' ? 'empleados' : 'propios';
    case 'rush_warning':
      return 'llamada';
    case 'drop': case 'buy': case 'hire': case 'card_open': case 'zone_open': case 'stun': case 'arena_open':
      return 'propios';
    case 'oso_alerta': case 'oso_aviso': case 'oso_fijado': case 'oso_activo': case 'oso_recuperacion':
    case 'oso_choque': case 'oso_golpeado': case 'oso_furia': case 'oso_retirada': case 'oso_muere':
      return 'osos';
    // Sin sonido en este módulo (los del jugador en el monte los suena sonido_osos).
    case 'cart_load': case 'cart_unload': case 'card_drop': case 'customer': case 'respawn':
    case 'arena_enter': case 'arena_fall': case 'arena_win': case 'final_inicio': case 'final_paso': case 'final_fin':
    case 'disparo': case 'rodada': case 'esquiva_perfecta': case 'sin_stamina': case 'recarga_inicio': case 'recarga_fin':
    case 'frasco_inicio': case 'frasco_cura': case 'frasco_interrumpido': case 'golpe_jugador':
    case 'botin_recogido': case 'ventisca': case 'monte_entra': case 'monte_sale': case 'oso_caida':
      return 'mudo';
    default: {
      const nunca: never = e;
      return nunca;
    }
  }
}

/** Dónde suena el evento: su posición si la trae (empleados y osos), si no null (sin atenuar). */
function posicionDe(e: GameEvent): Punto | null {
  const p = e as { x?: unknown; y?: unknown };
  return typeof p.x === 'number' && typeof p.y === 'number' ? { x: p.x, y: p.y } : null;
}

/** Volumen (0 a 1) con el que debe sonar `e` para un jugador en `oyente`, con el mostrador en `mostrador`. */
export function gananciaDeEvento(e: GameEvent, oyente: Punto, mostrador: Punto, cfg: ConfigDistancia): number {
  const aMostrador = Math.hypot(oyente.x - mostrador.x, oyente.y - mostrador.y);
  switch (grupoDe(e)) {
    case 'tienda':
      return gananciaPorDistancia(aMostrador, cfg.tienda.lleno_px, cfg.tienda.silencio_px);
    case 'llamada':
      return Math.max(cfg.piso_llamada, gananciaPorDistancia(aMostrador, cfg.tienda.lleno_px, cfg.tienda.silencio_px));
    case 'empleados': case 'osos': {
      const p = posicionDe(e);
      if (!p) return 1;
      return gananciaPorDistancia(Math.hypot(oyente.x - p.x, oyente.y - p.y), cfg.empleados.lleno_px, cfg.empleados.silencio_px);
    }
    case 'propios': case 'mudo':
      return 1;
  }
}
