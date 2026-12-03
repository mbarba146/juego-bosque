// Bloque `ataques` de data/osos.json (osos-v3 §6 y el salto de R8e). Solo tipos; `tipos.ts` lo reexporta.
import type { TipoOso } from './tipos';

export interface ConfigAtaquesOso {
  zarpazo: {
    usar_hasta_px: number; aviso_ms: number; activo_ms: number; recuperacion_ms: number;
    cono_grados: number; radio_px: number; paso_px: number; dano: number; empuje_px: number;
    doble: { aviso_ms: number; giro_max_grados: number; recuperacion_ms: number };
  };
  embestida: {
    usar_desde_px: number; usar_hasta_px: number; aviso_ms: number; fija_en_ms: number;
    vel_px_s: number; largo_px: number; ancho_px: number; dano: number; empuje_px: number;
    recuperacion_ms: number; aturdido_por_choque_ms: number;
    doble: { derrape_ms: number; aviso_ms: number; fija_en_ms: number; recuperacion_ms: number };
  };
  aplastar: {
    pegado_px: number; forzado_px: number; pegado_ms: number; disparos_pegados: number; disparo_pegado_px: number;
    aviso_ms: number; activo_ms: number; recuperacion_ms: number;
    radio_px: Record<TipoOso, number>; dano: Record<TipoOso, number>; empuje_px: number; derribo_ms: number;
  };
  /** Salto corto (R8e): con el jugador entre `usar_desde_px` y `usar_hasta_px`, salta al punto donde estaba al avisar. */
  salto: {
    usar_desde_px: number; usar_hasta_px: number; aviso_ms: number; vuelo_ms: number; alto_px: number;
    recuperacion_ms: number; radio_px: Record<TipoOso, number>; dano: Record<TipoOso, number>; empuje_px: number;
  };
  max_repeticiones: number;
}
