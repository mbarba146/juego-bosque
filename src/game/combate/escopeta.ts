// DUEÑO: agente A
// Escopeta del jugador: disparo con rayos instantáneos y recarga. Lógica pura y determinista.
import type { ConfigCombate, EstadoCombate, Vec, Zona } from './tipos';
import { distancia, normalizar, rayoContraCirculo, rayoContraRect, rotar } from './geometria';
import { matarInvocacion } from './ataques';
import { danarJefe } from './jefe';
import type { ExtrasSolido } from './jugador';
import { rand } from '../rules';

/** Daño de un perdigón (sin multiplicadores) según su recorrido: lleno hasta 16 px, baja lineal hasta ×0,25 a 96 px, 0 pasados 112 px. */
export function danoPorRecorrido(cfg: ConfigCombate, recorrido: number): number {
  const E = cfg.escopeta;
  if (recorrido > E.alcance_max_px) return 0;
  if (recorrido <= E.dano_pleno_hasta_px) return E.dano_por_perdigon;
  if (recorrido >= E.dano_min_desde_px) return E.dano_por_perdigon * E.dano_min_mult;
  const f = (recorrido - E.dano_pleno_hasta_px) / (E.dano_min_desde_px - E.dano_pleno_hasta_px);
  return E.dano_por_perdigon * (1 - (1 - E.dano_min_mult) * f);
}

/** Dirección de disparo: la mira, corregida hacia el centro del jefe si está a alcance y a no más de `aim_assist_deg`. */
export function direccionDeDisparo(c: EstadoCombate, cfg: ConfigCombate): Vec {
  const j = c.jugador;
  const mira = normalizar(j.mira);
  const hacia = { x: c.jefe.x - j.x, y: c.jefe.y - j.y };
  const d = Math.hypot(hacia.x, hacia.y);
  const radio = cfg.jefe.fases[c.jefe.fase - 1].hitbox_radio_px;
  if (d < 1e-6 || d - radio > cfg.escopeta.alcance_max_px) return mira;
  const cos = (mira.x * hacia.x + mira.y * hacia.y) / d;
  const grados = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  return grados <= cfg.escopeta.aim_assist_deg + 1e-9 ? { x: hacia.x / d, y: hacia.y / d } : mira;
}

/** Distancia a la que el rayo sale del círculo de la arena (la niebla se come los perdigones). */
function salidaDeArena(o: Vec, u: Vec, radio: number): number {
  const b = o.x * u.x + o.y * u.y;
  const disc = b * b - (o.x * o.x + o.y * o.y - radio * radio);
  return disc < 0 ? 0 : -b + Math.sqrt(disc);
}

/** Rayo contra una franja (rectángulo orientado de a a b con el ancho dado). */
function rayoContraFranja(o: Vec, u: Vec, z: Extract<Zona['forma'], { tipo: 'franja' }>): number | null {
  const lx = z.bx - z.ax;
  const ly = z.by - z.ay;
  const largo = Math.hypot(lx, ly);
  if (largo < 1e-9) return rayoContraCirculo(o, u, { x: z.ax, y: z.ay }, z.ancho / 2);
  const e = { x: lx / largo, y: ly / largo };
  const rel = { x: o.x - (z.ax + z.bx) / 2, y: o.y - (z.ay + z.by) / 2 };
  const o2 = { x: rel.x * e.x + rel.y * e.y, y: -rel.x * e.y + rel.y * e.x };
  const u2 = { x: u.x * e.x + u.y * e.y, y: -u.x * e.y + u.y * e.x };
  return rayoContraRect(o2, u2, { x: 0, y: 0 }, largo, z.ancho);
}

type Golpe =
  | { t: number; tipo: 'jefe' }
  | { t: number; tipo: 'bloqueo' }
  | { t: number; tipo: 'invocacion'; id: number };

/** El primer cuerpo que toca un perdigón (jefe, cobertura o invocación que se rompe con perdigones), o null. */
function primerGolpe(c: EstadoCombate, cfg: ConfigCombate, o: Vec, u: Vec, tMax: number): Golpe | null {
  const a = cfg.arena;
  let mejor: Golpe | null = null;
  const probar = (t: number | null, g: (t: number) => Golpe): void => {
    if (t === null || t > tMax) return;
    if (mejor === null || t < mejor.t) mejor = g(t);
  };
  probar(rayoContraCirculo(o, u, c.jefe, cfg.jefe.fases[c.jefe.fase - 1].hitbox_radio_px), (t) => ({ t, tipo: 'jefe' }));
  if (a.mesa.bloquea_perdigones) probar(rayoContraRect(o, u, a.mesa, a.mesa.ancho_px, a.mesa.alto_px), (t) => ({ t, tipo: 'bloqueo' }));
  if (a.lumbre.bloquea_perdigones) probar(rayoContraCirculo(o, u, a.lumbre, a.lumbre.radio_px), (t) => ({ t, tipo: 'bloqueo' }));
  for (const z of c.zonas as (Zona & ExtrasSolido)[]) {
    if (!z.bloqueaPerdigones) continue;
    const f = z.forma;
    const t = f.tipo === 'circulo' ? rayoContraCirculo(o, u, z, f.r) : f.tipo === 'rect' ? rayoContraRect(o, u, z, f.ancho, f.alto) : f.tipo === 'franja' ? rayoContraFranja(o, u, f) : null;
    probar(t, (tt) => ({ t: tt, tipo: 'bloqueo' }));
  }
  for (const v of c.invocaciones as (typeof c.invocaciones[number] & ExtrasSolido)[]) {
    const rompe = (v.vidaPerdigones ?? 0) > 0;
    if (!rompe && !v.bloqueaPerdigones) continue;
    probar(rayoContraCirculo(o, u, v, v.radio), (t) => (rompe ? { t, tipo: 'invocacion', id: v.id } : { t, tipo: 'bloqueo' }));
  }
  return mejor;
}

/**
 * Un disparo: gasta un cartucho y lanza 8 rayos (patrón fijo de ±12° más ±1° con `rand`).
 * El que llama (jugador.ts) ya comprobó cadencia, bloqueos y stamina.
 * Suma el daño de los perdigones y llama UNA vez a `danarJefe`.
 */
export function disparar(c: EstadoCombate, cfg: ConfigCombate): void {
  const j = c.jugador;
  const E = cfg.escopeta;
  if (j.cartuchos <= 0) return;
  const aim = direccionDeDisparo(c, cfg);
  const o: Vec = { x: j.x, y: j.y };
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
  c.eventos.push({ t: 'disparo', x: o.x, y: o.y, dir: { ...aim }, cartuchos: j.cartuchos });
  const tMax = Math.min(E.alcance_max_px, salidaDeArena(o, aim, cfg.arena.radio_px));
  let total = 0;
  let minimo = Infinity;
  let primero: Vec | null = null;
  const rotos = new Map<number, number>();
  for (let i = 0; i < E.perdigones; i++) {
    const base = E.perdigones > 1 ? -E.dispersion_total_grados / 2 + (E.dispersion_total_grados * i) / (E.perdigones - 1) : 0;
    const u = rotar(aim, base + (rand(c) * 2 - 1) * E.jitter_grados);
    const g = primerGolpe(c, cfg, o, u, Math.min(tMax, salidaDeArena(o, u, cfg.arena.radio_px)));
    if (!g) continue;
    const p = { x: o.x + u.x * g.t, y: o.y + u.y * g.t };
    if (g.tipo === 'jefe') {
      total += danoPorRecorrido(cfg, g.t) * c.multDano;
      minimo = Math.min(minimo, g.t);
      primero ??= p;
    } else {
      if (g.tipo === 'invocacion') rotos.set(g.id, (rotos.get(g.id) ?? 0) + 1);
      c.eventos.push({ t: 'impacto_obstaculo', x: p.x, y: p.y });
    }
  }
  for (const [id, n] of rotos) matarInvocacion(c, id, n);
  // En TRANSICION y RENDIDO el jefe no recibe daño: tampoco hay impacto que dibujar.
  if (primero && c.jefe.estado !== 'TRANSICION' && c.jefe.estado !== 'RENDIDO') {
    const quemarropa = minimo <= cfg.jefe.postura.quemarropa_px;
    c.eventos.push({ t: 'impacto_jefe', x: primero.x, y: primero.y, dano: total, quemarropa });
    danarJefe(c, cfg, total, quemarropa);
  }
}

/** Recarga automática: al quedar en 0, o con 1 cartucho tras `recarga_auto_tras_ms` sin disparar. */
export function pasoRecarga(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  const j = c.jugador;
  const E = cfg.escopeta;
  if (!j.recargando && !j.rodando && j.cartuchos < E.capacidad && (j.cartuchos === 0 || j.sinDisparoMs >= E.recarga_auto_tras_ms)) {
    j.recargando = true;
    j.recargaMs = 0;
    c.eventos.push({ t: 'recarga_inicio' });
  }
  if (!j.recargando) return;
  j.recargaMs += dtMs;
  if (j.recargaMs >= E.recarga_ms * c.multRecarga - 1e-9) {
    j.cartuchos = E.capacidad;
    j.recargando = false;
    j.recargaMs = 0;
    c.eventos.push({ t: 'recarga_fin' });
  }
}

export { distancia };
