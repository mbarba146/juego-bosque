// Ayuda de las pruebas de movimiento y disparo del combate.
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate, pasoCombate } from '../../../src/game/combate/combate';
import type { EntradaCombate, EstadoCombate, MejorasCombate } from '../../../src/game/combate/tipos';

export const cfg = cargarConfig(datos);
export const sinMejoras: MejorasCombate = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
export const quieto: EntradaCombate = { dx: 0, dy: 0, rodar: false, disparar: false, frasco: false };

export function nuevo(mejoras: MejorasCombate = sinMejoras, semilla = 7): EstadoCombate {
  const c = crearCombate(cfg, mejoras, semilla);
  return c;
}

/**
 * Jefe despierto pero sin atacar nunca (hueco neutral infinito). Sigue caminando: las pruebas deben comparar
 * contra `c.jefe.x/y` en cada paso y no contra la posición inicial. `nuevo()` lo deja SENTADO (como `crearCombate`).
 */
export function congelar(c: EstadoCombate): void {
  c.jefe.estado = 'NEUTRAL';
  c.jefe.tEstado = -1e9;
}

export function entrada(p: Partial<EntradaCombate> = {}): EntradaCombate {
  return { ...quieto, ...p };
}

/** Avanza `ms` en pasos de `dt` con la misma entrada (solo en el primer paso las pulsaciones `rodar` y `frasco`). */
export function avanzar(c: EstadoCombate, ms: number, e: Partial<EntradaCombate> = {}, dt = 10): void {
  const pasos = Math.round(ms / dt);
  for (let i = 0; i < pasos; i++) {
    const en = entrada(e);
    if (i > 0) {
      en.rodar = false;
      en.frasco = false;
    }
    pasoCombate(c, en, cfg, dt);
  }
}

/** Un paso suelto. */
export function paso(c: EstadoCombate, e: Partial<EntradaCombate> = {}, dt = 10): void {
  pasoCombate(c, entrada(e), cfg, dt);
}
