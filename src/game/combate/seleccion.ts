// DUEÑO: agente B
// Selección del siguiente ataque del jefe (jefe-combate §7.2).
import { rand } from '../rules';
import { distancia } from './geometria';
import type { AtaqueConfig, ConfigCombate, EstadoCombate, FaseConfig } from './tipos';

export function distanciaJefeJugador(c: EstadoCombate): number {
  return distancia(c.jefe, c.jugador);
}

export function faseCfg(c: EstadoCombate, cfg: ConfigCombate): FaseConfig {
  return cfg.jefe.fases[c.jefe.fase - 1];
}

export function buscarAtaque(cfg: ConfigCombate, fase: number, id: string): AtaqueConfig {
  const a = cfg.jefe.fases[fase - 1].ataques.find((x) => x.id === id);
  if (!a) throw new Error(`ataque desconocido: ${id}`);
  return a;
}

/** Lanzamientos distintos de cobija con zonas todavía vivas. */
export function cobijasActivas(c: EstadoCombate): number {
  const casts = new Set<number>();
  for (const z of c.zonas) if (z.dueno === 'cobija' && z.tipo === 'frena' && z.cast !== undefined) casts.add(z.cast);
  return casts.size;
}

/** Restos de pinos vivos (máximo de la arena; ya no son sólidos, pero siguen contando). */
export function pinosActivos(c: EstadoCombate): number {
  return c.zonas.filter((z) => z.dueno === 'pinos' && z.tipo === 'muro').length;
}

export const MAX_PINOS = 8;
const PINOS_POR_ATAQUE = 4;

/** hist[1] es el último ataque usado; hist[0], el anterior. */
export function elegirAtaque(c: EstadoCombate, cfg: ConfigCombate): string {
  const j = c.jefe;
  const F = faseCfg(c, cfg);
  const maxRep = cfg.jefe.antispam.max_repeticiones_seguidas;
  const h = j.hist;
  const tercera = (id: string): boolean => h.length >= maxRep && h.slice(-maxRep).every((x) => x === id);
  if (j.forzado) {
    const f = j.forzado;
    j.forzado = null;
    // Un forzado fuera de su distancia máxima se pierde (no se guarda para después).
    const A = F.ataques.find((a) => a.id === f);
    if (A && !tercera(f) && distanciaJefeJugador(c) <= (A.distancia_max_px ?? Infinity)) return f;
  }
  const dist = distanciaJefeJugador(c);
  let cand = F.ataques.filter(
    (a) =>
      !a.reactivo &&
      !tercera(a.id) &&
      dist <= (a.distancia_max_px ?? Infinity) &&
      !(a.id === 'cobija' && cobijasActivas(c) >= (a.max_activas ?? Infinity)) &&
      !(a.id === 'pinos' && pinosActivos(c) + PINOS_POR_ATAQUE > MAX_PINOS),
  );
  if (cand.length === 0) cand = F.ataques.filter((a) => !a.reactivo && !tercera(a.id));
  if (cand.length === 0) cand = F.ataques.filter((a) => !a.reactivo);
  const ultimo = h[h.length - 1];
  const pesos = cand.map((a) => a.peso * (a.id === ultimo ? cfg.jefe.antispam.mult_peso_si_fue_el_ultimo : 1));
  let r = rand(c) * pesos.reduce((s, p) => s + p, 0);
  for (let i = 0; i < cand.length; i++) {
    r -= pesos[i];
    if (r <= 0) return cand[i].id;
  }
  return cand[cand.length - 1].id;
}

/** Guarda el ataque en el historial; el largo es `max_repeticiones_seguidas`, lo justo para detectar la repetición prohibida. */
export function empujarHist(hist: string[], id: string, largo = 2): void {
  hist.push(id);
  while (hist.length > Math.max(1, largo)) hist.shift();
}
