// El entorno de la arena para el núcleo del jugador: sólidos, niebla, el jefe como blanco y sus rayos.
// Sale de jugador.ts y escopeta.ts (que quedan como fachadas con las mismas exportaciones) para que no se importen entre sí.
import type { ConfigCombate, EstadoCombate, Vec, Zona } from './tipos';
import type { Entorno, GolpeDisparo } from './tipos_jugador';
import { distancia, limitarALaArena, normalizar, rayoContraCirculo, rayoContraRect, sacarDeCirculo, sacarDeRect } from './geometria';
import { matarInvocacion } from './ataques';
import { danarJefe } from './jefe';

/** Campos opcionales que B pone en zonas e invocaciones sólidas. */
export interface ExtrasSolido {
  solida?: boolean;
  bloqueaPerdigones?: boolean;
  vidaPerdigones?: number;
}

/** Radio del cuerpo del jefe para caminar: hitbox de su fase menos 4 px. */
export function radioCuerpoJefe(c: EstadoCombate, cfg: ConfigCombate): number {
  return cfg.jefe.fases[c.jefe.fase - 1].hitbox_radio_px - 4;
}

/** Empuja un círculo de radio `r` fuera de un segmento con grosor (franja). */
function sacarDeFranja(p: Vec, z: Extract<Zona['forma'], { tipo: 'franja' }>, r: number): Vec {
  const abx = z.bx - z.ax;
  const aby = z.by - z.ay;
  const l2 = abx * abx + aby * aby;
  const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p.x - z.ax) * abx + (p.y - z.ay) * aby) / l2));
  return sacarDeCirculo(p, { x: z.ax + abx * t, y: z.ay + aby * t }, z.ancho / 2, r);
}

/** Aplica arena, sólidos fijos, zonas e invocaciones sólidas y (si `conJefe`) el cuerpo del jefe. */
export function resolverSolidos(c: EstadoCombate, cfg: ConfigCombate, p0: Vec, conJefe: boolean): Vec {
  const a = cfg.arena;
  const r = cfg.jugador.hitbox_radio_px;
  let p = limitarALaArena(p0, a.radio_px);
  for (let i = 0; i < 2; i++) {
    if (a.lumbre.solida) p = sacarDeCirculo(p, a.lumbre, a.lumbre.radio_px, r);
    if (a.mesa.solida) p = sacarDeRect(p, a.mesa, a.mesa.ancho_px, a.mesa.alto_px, r);
    for (const t of a.tocones) p = sacarDeCirculo(p, t, t.radio_px, r);
    for (const z of c.zonas as (Zona & ExtrasSolido)[]) {
      if (!z.solida) continue;
      if (z.forma.tipo === 'circulo') p = sacarDeCirculo(p, z, z.forma.r, r);
      else if (z.forma.tipo === 'rect') p = sacarDeRect(p, z, z.forma.ancho, z.forma.alto, r);
      else if (z.forma.tipo === 'franja') p = sacarDeFranja(p, z.forma, r);
    }
    for (const v of c.invocaciones) if (v.solida) p = sacarDeCirculo(p, v, v.radio, r);
    if (conJefe && c.jefe.estado !== 'SENTADO') p = sacarDeCirculo(p, c.jefe, radioCuerpoJefe(c, cfg), r);
    p = limitarALaArena(p, a.radio_px);
  }
  return p;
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

type Golpe = { t: number; blanco: string | number; bloquea: boolean };

/** El primer cuerpo que toca un perdigón (jefe, cobertura o invocación que se rompe con perdigones), o null. */
function primerGolpe(c: EstadoCombate, cfg: ConfigCombate, o: Vec, u: Vec, tMax: number): Golpe | null {
  const a = cfg.arena;
  let mejor: Golpe | null = null;
  const probar = (t: number | null, g: (t: number) => Golpe): void => {
    if (t === null || t > tMax) return;
    if (mejor === null || t < mejor.t) mejor = g(t);
  };
  probar(rayoContraCirculo(o, u, c.jefe, cfg.jefe.fases[c.jefe.fase - 1].hitbox_radio_px), (t) => ({ t, blanco: 'jefe', bloquea: false }));
  if (a.mesa.bloquea_perdigones) probar(rayoContraRect(o, u, a.mesa, a.mesa.ancho_px, a.mesa.alto_px), (t) => ({ t, blanco: 'bloqueo', bloquea: true }));
  if (a.lumbre.bloquea_perdigones) probar(rayoContraCirculo(o, u, a.lumbre, a.lumbre.radio_px), (t) => ({ t, blanco: 'bloqueo', bloquea: true }));
  for (const z of c.zonas as (Zona & ExtrasSolido)[]) {
    if (!z.bloqueaPerdigones) continue;
    const f = z.forma;
    const t = f.tipo === 'circulo' ? rayoContraCirculo(o, u, z, f.r) : f.tipo === 'rect' ? rayoContraRect(o, u, z, f.ancho, f.alto) : f.tipo === 'franja' ? rayoContraFranja(o, u, f) : null;
    probar(t, (tt) => ({ t: tt, blanco: 'bloqueo', bloquea: true }));
  }
  for (const v of c.invocaciones as (typeof c.invocaciones[number] & ExtrasSolido)[]) {
    const rompe = (v.vidaPerdigones ?? 0) > 0;
    if (!rompe && !v.bloqueaPerdigones) continue;
    probar(rayoContraCirculo(o, u, v, v.radio), (t) => ({ t, blanco: rompe ? v.id : 'bloqueo', bloquea: true }));
  }
  return mejor;
}

/** Entrega el disparo a la arena: primero rompe invocaciones y después daña al jefe (una sola vez). */
function aplicarEnArena(c: EstadoCombate, cfg: ConfigCombate, golpes: GolpeDisparo[]): void {
  for (const g of golpes) if (typeof g.blanco === 'number') matarInvocacion(c, g.blanco, g.perdigones);
  const jefe = golpes.find((g) => g.blanco === 'jefe');
  // En TRANSICION y RENDIDO el jefe no recibe daño: tampoco hay impacto que dibujar.
  if (jefe && c.jefe.estado !== 'TRANSICION' && c.jefe.estado !== 'RENDIDO') {
    const quemarropa = jefe.recorridoMin <= cfg.jefe.postura.quemarropa_px;
    c.eventos.push({ t: 'impacto_jefe', x: jefe.punto.x, y: jefe.punto.y, dano: jefe.dano, quemarropa });
    danarJefe(c, cfg, jefe.dano, quemarropa);
  }
}

/** El entorno de la arena para el núcleo del jugador: sólidos, niebla, el jefe como blanco y sus rayos. */
export function entornoArena(c: EstadoCombate, cfg: ConfigCombate): Entorno {
  const a = cfg.arena;
  return {
    resolver: (p, conCuerpos) => resolverSolidos(c, cfg, p, conCuerpos),
    terreno: (j) => {
      if (Math.hypot(j.x, j.y) <= a.radio_px - a.niebla_ancho_px) return { velMult: 1, empujePxS: { x: 0, y: 0 } };
      const n = normalizar({ x: -j.x, y: -j.y });
      return { velMult: a.niebla_velocidad_mult, empujePxS: { x: n.x * a.niebla_empuje_px_s, y: n.y * a.niebla_empuje_px_s } };
    },
    blancoAyuda: () => ({ x: c.jefe.x, y: c.jefe.y, radio: cfg.jefe.fases[c.jefe.fase - 1].hitbox_radio_px }),
    rayo: (o, u, tMax) => primerGolpe(c, cfg, o, u, tMax),
    alcance: (o, u) => salidaDeArena(o, u, a.radio_px),
    aplicarDisparo: (golpes) => aplicarEnArena(c, cfg, golpes),
  };
}
