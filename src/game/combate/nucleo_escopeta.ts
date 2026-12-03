// Núcleo de la escopeta: daño por recorrido, ayuda de puntería, patrón de perdigones, cadencia y recarga.
// No conoce al jefe ni a la arena: el mundo entra por el `Entorno`. Lógica pura y determinista.
import type { Vec } from './tipos';
import type { Anfitrion, ConfigNucleo, Entorno, GolpeDisparo } from './tipos_jugador';
import { normalizar, rotar } from './geometria';
import { rand } from '../rules';

/** Daño de un perdigón (sin multiplicadores) según su recorrido: lleno hasta 16 px, baja lineal hasta ×0,25 a 96 px, 0 pasados 112 px. */
export function danoPorRecorrido(cfg: ConfigNucleo, recorrido: number): number {
  const E = cfg.escopeta;
  if (recorrido > E.alcance_max_px) return 0;
  if (recorrido <= E.dano_pleno_hasta_px) return E.dano_por_perdigon;
  if (recorrido >= E.dano_min_desde_px) return E.dano_por_perdigon * E.dano_min_mult;
  const f = (recorrido - E.dano_pleno_hasta_px) / (E.dano_min_desde_px - E.dano_pleno_hasta_px);
  return E.dano_por_perdigon * (1 - (1 - E.dano_min_mult) * f);
}

/** Dirección hacia un blanco con ayuda: la mira, corregida hacia su centro si está a alcance y a no más de `aim_assist_deg`. */
export function direccionConAyuda(cfg: ConfigNucleo, origen: Vec, mira: Vec, blanco: { x: number; y: number; radio: number } | null): Vec {
  const m = normalizar(mira);
  if (!blanco) return m;
  const hacia = { x: blanco.x - origen.x, y: blanco.y - origen.y };
  const d = Math.hypot(hacia.x, hacia.y);
  if (d < 1e-6 || d - blanco.radio > cfg.escopeta.alcance_max_px) return m;
  const cos = (m.x * hacia.x + m.y * hacia.y) / d;
  const grados = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  return grados <= cfg.escopeta.aim_assist_deg + 1e-9 ? { x: hacia.x / d, y: hacia.y / d } : m;
}

/**
 * Un disparo: gasta un cartucho y lanza los perdigones (patrón fijo más jitter con `rand`).
 * Quien llama ya comprobó cadencia, bloqueos y stamina.
 * Suma por blanco y entrega el disparo UNA vez a `entorno.aplicarDisparo`.
 */
export function dispararNucleo(h: Anfitrion, ent: Entorno, cfg: ConfigNucleo): void {
  const j = h.jugador;
  const E = cfg.escopeta;
  if (j.cartuchos <= 0) return;
  const o: Vec = { x: j.x, y: j.y };
  const aim = direccionConAyuda(cfg, o, j.mira, ent.blancoAyuda(o, normalizar(j.mira)));
  j.cartuchos -= 1;
  if (j.recargando) {
    j.recargando = false;
    j.recargaMs = 0;
  }
  j.cadMs = 0;
  j.sinDisparoMs = 0;
  j.bloqueoMs = E.bloqueo_tras_disparo_ms;
  j.retrocesoMs = E.retroceso_ms;
  j.retrocesoDir = { x: -aim.x, y: -aim.y };
  h.eventos.push({ t: 'disparo', x: o.x, y: o.y, dir: { ...aim }, cartuchos: j.cartuchos });
  const tMax = Math.min(E.alcance_max_px, ent.alcance(o, aim));
  const golpes = new Map<string | number, GolpeDisparo>();
  for (let i = 0; i < E.perdigones; i++) {
    const base = E.perdigones > 1 ? -E.dispersion_total_grados / 2 + (E.dispersion_total_grados * i) / (E.perdigones - 1) : 0;
    const u = rotar(aim, base + (rand(h) * 2 - 1) * E.jitter_grados);
    const g = ent.rayo(o, u, Math.min(tMax, ent.alcance(o, u)));
    if (!g) continue;
    const p = { x: o.x + u.x * g.t, y: o.y + u.y * g.t };
    if (g.bloquea) h.eventos.push({ t: 'impacto_obstaculo', x: p.x, y: p.y });
    const dano = g.bloquea ? 0 : danoPorRecorrido(cfg, g.t) * h.multDano;
    const previo = golpes.get(g.blanco);
    if (previo) {
      previo.perdigones += 1;
      previo.dano += dano;
      previo.recorridoMin = Math.min(previo.recorridoMin, g.t);
    } else {
      golpes.set(g.blanco, { blanco: g.blanco, bloquea: g.bloquea, perdigones: 1, dano, recorridoMin: g.t, punto: p });
    }
  }
  ent.aplicarDisparo([...golpes.values()]);
}

/** Recarga automática: al quedar en 0, o con 1 cartucho tras `recarga_auto_tras_ms` sin disparar. */
export function pasoRecargaNucleo(h: Anfitrion, cfg: ConfigNucleo, dtMs: number): void {
  const j = h.jugador;
  const E = cfg.escopeta;
  if (!j.recargando && !j.rodando && j.cartuchos < E.capacidad && (j.cartuchos === 0 || j.sinDisparoMs >= E.recarga_auto_tras_ms)) {
    j.recargando = true;
    j.recargaMs = 0;
    h.eventos.push({ t: 'recarga_inicio' });
  }
  if (!j.recargando) return;
  j.recargaMs += dtMs;
  if (j.recargaMs >= E.recarga_ms * h.multRecarga - 1e-9) {
    j.cartuchos = E.capacidad;
    j.recargando = false;
    j.recargaMs = 0;
    h.eventos.push({ t: 'recarga_fin' });
  }
}
