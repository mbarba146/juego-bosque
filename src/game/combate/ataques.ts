// DUEÑO: agente B
// Registro de ataques del jefe, zonas e invocaciones. El detalle de cada ataque está en ataques_f1/f2/f3.
import { circuloTocaCono, circuloTocaFranja, circuloTocaRect, puntoEnCirculo } from './geometria';
import { ATAQUES_F1 } from './ataques_f1';
import { ATAQUES_F2, moverConejo } from './ataques_f2';
import { ATAQUES_F3 } from './ataques_f3';
import { golpearJugador } from './jugador';
import type { AtaqueConfig, ConfigCombate, EstadoCombate, Vec } from './tipos';
import { extJefe, type DefAtaque, type Zona } from './tipos_jefe';

const MS_RENOVAR = 100;
/** Ms de antelación del bostezo respecto al sueño. PENDIENTE: mover a combate.json. */
const AVISO_BOSTEZO_MS = 500;

export const DEFS: Record<string, DefAtaque> = { ...ATAQUES_F1, ...ATAQUES_F2, ...ATAQUES_F3 };

export function ataquePorId(cfg: ConfigCombate, id: string): AtaqueConfig {
  for (const f of cfg.jefe.fases) {
    const a = f.ataques.find((x) => x.id === id);
    if (a) return a;
  }
  throw new Error(`ataque desconocido: ${id}`);
}

export function duracionAviso(a: AtaqueConfig, golpe: number): number {
  return DEFS[a.id].duracionAviso?.(a, golpe) ?? a.telegraph_ms;
}

export function duracionActivo(a: AtaqueConfig): number {
  return DEFS[a.id].duracionActivo?.(a) ?? a.activo_ms;
}

/** Al INICIO del aviso: fija dirección y zonas, y emite el evento con la forma exacta. */
export function iniciarAviso(c: EstadoCombate, cfg: ConfigCombate, a: AtaqueConfig, golpe: number, ms: number): void {
  DEFS[a.id].aviso(c, cfg, a, golpe);
  const e = extJefe(c.jefe);
  e.golpeo = golpe === 0 ? false : e.golpeo;
  c.eventos.push({ t: 'aviso', ataque: a.id, x: e.ox, y: e.oy, dir: { ...c.jefe.apunta }, golpe, ms });
}

/** Al pasar a ACTIVO: crea los golpes y quita los avisos de ese ataque. */
export function iniciarActivo(c: EstadoCombate, cfg: ConfigCombate, a: AtaqueConfig, golpe: number): void {
  DEFS[a.id].activo(c, cfg, a, golpe);
  c.zonas = c.zonas.filter((z) => !(z.dueno === a.id && z.tipo === 'aviso'));
  const e = extJefe(c.jefe);
  c.eventos.push({ t: 'activo', ataque: a.id, x: e.ox, y: e.oy, dir: { ...c.jefe.apunta }, golpe });
}

export function quitarAvisos(c: EstadoCombate): void {
  c.zonas = c.zonas.filter((z) => z.tipo !== 'aviso');
}

/** Borra todas las zonas e invocaciones (cambio de fase, fin del combate). */
export function limpiarTodo(c: EstadoCombate): void {
  c.zonas = [];
  c.invocaciones = [];
}

/** Lo rojo es lo que pega: el hitbox (círculo de radio `pr`) toca la forma dibujada, en todas las formas. */
export function jugadorEnZona(z: Zona, p: Vec, pr: number): boolean {
  const f = z.forma;
  switch (f.tipo) {
    case 'circulo':
      return puntoEnCirculo(z, f.r + pr, p);
    case 'cono':
      return circuloTocaCono(z, f.dir, f.r, f.anguloGrados, pr, p);
    case 'franja':
      return circuloTocaFranja({ x: f.ax, y: f.ay }, { x: f.bx, y: f.by }, f.ancho, pr, p);
    case 'rect':
      return circuloTocaRect(z, f.ancho, f.alto, pr, p);
  }
}

function avanzar(z: Zona, dtMs: number): void {
  if (!z.vx && !z.vy) return;
  const dx = ((z.vx ?? 0) * dtMs) / 1000;
  const dy = ((z.vy ?? 0) * dtMs) / 1000;
  z.x += dx;
  z.y += dy;
  if (z.forma.tipo === 'franja') {
    z.forma = { ...z.forma, ax: z.forma.ax + dx, ay: z.forma.ay + dy, bx: z.forma.bx + dx, by: z.forma.by + dy };
  }
}

/** Avanza las zonas, aplica sus golpes y efectos, y borra las vencidas. */
export function actualizarZonas(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  const j = c.jefe;
  const e = extJefe(j);
  const pr = cfg.jugador.hitbox_radio_px;
  const p = c.jugador;
  let enCobija = false;
  for (const z of c.zonas.slice()) {
    z.tMs += dtMs;
    avanzar(z, dtMs);
    if (z.tipo === 'dano' && !z.golpeada && z.dano > 0 && jugadorEnZona(z, p, pr)) {
      z.golpeada = true;
      const a = ataquePorId(cfg, z.dueno);
      if (golpearJugador(c, cfg, z.dano, z.dueno, DEFS[z.dueno].empuje?.(c, cfg, a))) e.golpeo = true;
    }
    if (z.tipo === 'frena' && jugadorEnZona(z, p, pr)) enCobija = true;
  }
  c.zonas = c.zonas.filter((z) => z.tMs < z.activaMs);
  const cob = c.zonas.find((z) => z.tipo === 'frena');
  if (enCobija && cob) {
    const ef = ataquePorId(cfg, 'cobija').efecto ?? {};
    // El jugador descuenta estos tiempos solo; basta con renovarlos cada paso que la zona lo toque.
    p.sinRegenMs = Math.max(p.sinRegenMs, MS_RENOVAR);
    p.drenajeMs = Math.max(p.drenajeMs, MS_RENOVAR);
    p.drenajePorS = Number(ef.stamina_drenaje_por_s);
    p.lentoMs = Math.max(p.lentoMs, MS_RENOVAR);
    p.lentoMult = Number(ef.velocidad_mult);
    p.rodadaMultMs = Math.max(p.rodadaMultMs, MS_RENOVAR);
    p.rodadaMult = Number(ef.rodada_mult);
    e.enCobijaMs += dtMs;
    const sueno = Number(ef.adormece_tras_ms);
    if (!e.bostezado && e.enCobijaMs >= sueno - AVISO_BOSTEZO_MS) {
      e.bostezado = true;
      c.eventos.push({ t: 'bostezo' });
    }
    if (e.enCobijaMs >= sueno) {
      p.dormidoMs = Math.max(p.dormidoMs, Number(ef.adormecido_ms));
      c.eventos.push({ t: 'adormecido' });
      e.enCobijaMs = 0;
      e.bostezado = false;
    }
  } else {
    e.enCobijaMs = 0;
    e.bostezado = false;
  }
}

/** Mueve las invocaciones y resuelve sus contactos. */
export function actualizarInvocaciones(c: EstadoCombate, cfg: ConfigCombate, dtMs: number): void {
  c.invocaciones = c.invocaciones.filter((inv) => {
    if (inv.tipo === 'conejo') return moverConejo(c, cfg, inv, dtMs);
    inv.vidaMs -= dtMs;
    return inv.vidaMs > 0;
  });
}

/** Descuenta `n` perdigones a una invocación y la quita si llega a 0. Devuelve true si la quitó (única vía para matar invocaciones). */
export function matarInvocacion(c: EstadoCombate, id: number, n = 1): boolean {
  const i = c.invocaciones.findIndex((x) => x.id === id);
  if (i < 0) return false;
  const inv = c.invocaciones[i];
  inv.vidaPerdigones = (inv.vidaPerdigones ?? 1) - n;
  if (inv.vidaPerdigones > 0) return false;
  c.invocaciones.splice(i, 1);
  return true;
}
