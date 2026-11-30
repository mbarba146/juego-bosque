// Bot validador de la pelea. Juega con `pasoCombate` y entradas legales: solo mira lo que la pantalla
// muestra (pose y zonas de aviso, zonas activas, invocaciones, su propia stamina y cartuchos). Nunca lee
// el azar futuro: su propio azar (errores) sale de un generador aparte.
import datos from '../../../data/combate.json';
import { makeRng } from '../../../src/game/rules';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate, pasoCombate } from '../../../src/game/combate/combate';
import { resolverSolidos } from '../../../src/game/combate/jugador';
import { ataquePorId, duracionAviso } from '../../../src/game/combate/ataques';
import {
  distancia, limitarALaArena, normalizar, puntoEnCirculo, puntoEnCono, puntoEnFranja, puntoEnRect, rotar,
} from '../../../src/game/combate/geometria';
import type { ConfigCombate, EntradaCombate, EstadoCombate, MejorasCombate, Vec, Zona } from '../../../src/game/combate/tipos';

export const cfgReal = cargarConfig(datos);

export interface Perfil {
  nombre: string;
  /** Ms desde que empieza un aviso hasta que el bot lo ve. */
  reaccionMs: number;
  /** Probabilidad de equivocarse con cada aviso: 70 % lo ignora y 30 % rueda en pánico (en cuanto lo ve). */
  error: number;
  /** Probabilidad de curarse en mal momento cada vez que quiere curarse. */
  curaMala: number;
  /** Probabilidad de disparar en el neutral de la fase 3 (lo castiga la contra). */
  disparoApurado: number;
  /** Guarda stamina para una rodada antes de disparar. */
  reserva: boolean;
  /** Distancia (px, del jugador al borde del jefe) desde la que prefiere disparar. */
  distanciaTiro: number;
}

export const PERFILES: Record<'perfecto' | 'bueno' | 'novato', Perfil> = {
  perfecto: { nombre: 'perfecto', reaccionMs: 0, error: 0, curaMala: 0, disparoApurado: 0, reserva: true, distanciaTiro: 0 },
  bueno: { nombre: 'bueno', reaccionMs: 200, error: 0.1, curaMala: 0.05, disparoApurado: 0.1, reserva: true, distanciaTiro: 20 },
  novato: { nombre: 'novato', reaccionMs: 350, error: 0.4, curaMala: 0.35, disparoApurado: 0.4, reserva: false, distanciaTiro: 50 },
};

/** Mejoras por cantidad de niveles, en el orden de prioridad del diseño (vida, frascos, daño, recarga). */
export function mejorasPorNiveles(n: number): MejorasCombate {
  const m: MejorasCombate = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
  const orden: (keyof MejorasCombate)[] = ['vida', 'frascos', 'dano', 'recarga'];
  for (let i = 0; i < n; i++) m[orden[i % 4]] += 1;
  return m;
}

const MARGEN = 2;
const DIRS: Vec[] = Array.from({ length: 16 }, (_, i) => rotar({ x: 1, y: 0 }, i * 22.5));

/** Peligro visible: una forma en el suelo y los ms que faltan para que dañe. */
export interface Amenaza {
  dueno: string;
  forma: Zona['forma'];
  x: number;
  y: number;
  tAct: number;
  /** Zonas que no dañan pero frenan (cobija): se sale caminando. */
  suave: boolean;
}

/** ¿El círculo del jugador en `p` toca la forma? (con margen). */
export function tocaForma(a: Pick<Amenaza, 'forma' | 'x' | 'y'>, p: Vec, pr: number): boolean {
  const f = a.forma;
  const r = pr + MARGEN;
  switch (f.tipo) {
    case 'circulo':
      return puntoEnCirculo(a, f.r + r, p);
    case 'cono': {
      if (!puntoEnCono(a, f.dir, f.r + r, f.anguloGrados, p)) {
        // Borde lateral del cono: el círculo del jugador puede rozarlo aunque su centro quede fuera.
        const u = normalizar(f.dir);
        for (const s of [-1, 1]) {
          const b = rotar(u, (s * f.anguloGrados) / 2);
          if (puntoEnFranja(a, { x: a.x + b.x * f.r, y: a.y + b.y * f.r }, 2 * r, p)) return true;
        }
        return false;
      }
      return true;
    }
    case 'franja':
      return puntoEnFranja({ x: f.ax, y: f.ay }, { x: f.bx, y: f.by }, f.ancho + 2 * r, p) || distancia({ x: f.ax, y: f.ay }, p) <= f.ancho / 2 + r || distancia({ x: f.bx, y: f.by }, p) <= f.ancho / 2 + r;
    case 'rect':
      return puntoEnRect(a, f.ancho + 2 * r, f.alto + 2 * r, p);
  }
}

/** Memoria del bot sobre el aviso en curso (para sus errores). */
interface Memoria {
  clave: string;
  ignorar: boolean;
  panico: boolean;
  extraMs: number;
}

/** Lee los peligros visibles. Las franjas que avanzan (venados, jabalí) se ven como su carril restante. */
export function leerAmenazas(c: EstadoCombate, cfg: ConfigCombate, reaccionMs: number, mem: Memoria | null): Amenaza[] {
  const out: Amenaza[] = [];
  const j = c.jefe;
  const pr = cfg.jugador.hitbox_radio_px;
  let tAviso = Infinity;
  let visible = false;
  if (j.estado === 'TELEGRAPH' && j.ataque) {
    tAviso = duracionAviso(ataquePorId(cfg, j.ataque), j.golpeIdx) - j.tEstado;
    visible = j.tEstado >= reaccionMs + (mem?.extraMs ?? 0) && !mem?.ignorar;
  }
  for (const z of c.zonas) {
    if (z.tipo === 'aviso') {
      if (visible) out.push({ dueno: z.dueno, forma: z.forma, x: z.x, y: z.y, tAct: tAviso, suave: z.dueno === 'cobija' });
    } else if (z.tipo === 'frena') {
      out.push({ dueno: z.dueno, forma: z.forma, x: z.x, y: z.y, tAct: 0, suave: true });
    } else if (z.tipo === 'dano' && !z.golpeada && z.dano > 0) {
      if (mem?.ignorar && z.dueno === j.ataque) continue;
      if ((z.vx || z.vy) && z.forma.tipo === 'franja') {
        const v = Math.hypot(z.vx ?? 0, z.vy ?? 0);
        const u = { x: (z.vx ?? 0) / v, y: (z.vy ?? 0) / v };
        const resto = (v * (z.activaMs - z.tMs)) / 1000;
        const f = z.forma;
        const s = (c.jugador.x - f.bx) * u.x + (c.jugador.y - f.by) * u.y;
        const carril = { ...f, bx: f.bx + u.x * resto, by: f.by + u.y * resto };
        out.push({ dueno: z.dueno, forma: carril, x: z.x, y: z.y, tAct: Math.max(0, ((s - pr) * 1000) / v), suave: false });
      } else {
        out.push({ dueno: z.dueno, forma: z.forma, x: z.x, y: z.y, tAct: 0, suave: false });
      }
    }
  }
  return out;
}

/** Velocidad al caminar que el bot espera tener en `p` (sabe lo lenta que es su propia caminata). */
function velocidad(c: EstadoCombate, cfg: ConfigCombate, p: Vec): number {
  const a = cfg.arena;
  let v = cfg.jugador.velocidad;
  if (c.jugador.lentoMs > 0) v *= c.jugador.lentoMult;
  if (c.jugador.bloqueoMs > 0) v *= cfg.jugador.velocidad_disparando_mult;
  if (Math.hypot(p.x, p.y) > a.radio_px - a.niebla_ancho_px) v *= a.niebla_velocidad_mult;
  return v;
}

/** Ms que tarda en salir de todas las amenazas `duras` caminando en la dirección `d` (Infinity si no sale). */
export function tiempoSalida(c: EstadoCombate, cfg: ConfigCombate, d: Vec, duras: Amenaza[]): { t: number; p: Vec } {
  const pr = cfg.jugador.hitbox_radio_px;
  let p = { x: c.jugador.x, y: c.jugador.y };
  let t = 0;
  for (let i = 0; i < 30; i++) {
    if (!duras.some((a) => tocaForma(a, p, pr))) return { t, p };
    const v = velocidad(c, cfg, p);
    const q = resolverSolidos(c, cfg, { x: p.x + d.x * 4, y: p.y + d.y * 4 }, true);
    const avance = distancia(p, q);
    if (avance < 0.5) return { t: Infinity, p };
    t += (avance * 1000) / v;
    p = q;
  }
  return { t: Infinity, p };
}

/** Cualquier cosa que decida la entrada de un paso. */
export interface Piloto {
  decidir(c: EstadoCombate, cfg: ConfigCombate): EntradaCombate;
}

const ADELANTO_RODADA_MS = 90;
const CASTIGO = new Set(['RECUPERACION', 'ATURDIDO', 'SENTADO']);

export class Bot implements Piloto {
  private azar: () => number;
  private mem: Memoria | null = null;
  private curaMala: boolean | null = null;
  private neutral = -1;
  private apurado = false;

  constructor(readonly perfil: Perfil, semilla: number) {
    this.azar = makeRng((semilla * 7919 + 17) | 0);
  }

  decidir(c: EstadoCombate, cfg: ConfigCombate): EntradaCombate {
    const e: EntradaCombate = { dx: 0, dy: 0, rodar: false, disparar: false, frasco: false };
    const P = this.perfil;
    const j = c.jugador;
    const b = c.jefe;
    const pr = cfg.jugador.hitbox_radio_px;
    for (const ev of c.eventos) {
      if (ev.t !== 'aviso') continue;
      const r = this.azar();
      this.mem = { clave: `${ev.ataque}:${ev.golpe}:${c.tMs}`, ignorar: r < P.error * 0.7, panico: r >= P.error * 0.7 && r < P.error, extraMs: 0 };
    }
    if (j.dormidoMs > 0 || j.rodando) return e;
    const haciaJefe = normalizar({ x: b.x - j.x, y: b.y - j.y });
    const apuntar = (d: Vec): void => {
      e.dx = d.x;
      e.dy = d.y;
    };
    if (b.estado === 'RENDIDO') {
      apuntar(haciaJefe);
      e.disparar = true;
      return e;
    }
    const am = leerAmenazas(c, cfg, P.reaccionMs, this.mem);
    const duras = am.filter((a) => !a.suave && a.tAct < 1500);
    const encima = duras.filter((a) => tocaForma(a, j, pr));
    const suaves = am.filter((a) => a.suave && tocaForma(a, j, pr));
    const F = cfg.jefe.fases[b.fase - 1];
    const dist = distancia(j, b);
    const alcance = dist - F.hitbox_radio_px;
    const reserva = P.reserva ? cfg.jugador.rodada_costo : 0;
    const puedeDisparar = j.cartuchos > 0 && j.curaMs <= 0 && j.stamina >= cfg.escopeta.costo_stamina + reserva;

    // 1. Esquivar lo que va a caer encima.
    if (encima.length > 0) {
      const tMin = Math.min(...encima.map((a) => a.tAct));
      if (this.mem?.panico && b.estado === 'TELEGRAPH' && j.stamina >= cfg.jugador.rodada_costo && j.curaMs <= 0) {
        this.mem.panico = false;
        apuntar(this.dirRodada(c, cfg, duras, suaves.length > 0));
        e.rodar = true;
        return e;
      }
      let mejor: { d: Vec; t: number; costo: number } | null = null;
      for (const d of DIRS) {
        const s = tiempoSalida(c, cfg, d, duras);
        const costo = s.t + 3 * distancia(s.p, b);
        if (s.t + 60 <= tMin && (!mejor || costo < mejor.costo)) mejor = { d, t: s.t, costo };
      }
      if (mejor && tMin - mejor.t > 400 && puedeDisparar && alcance <= 40) {
        apuntar(haciaJefe);
        e.disparar = true;
        return e;
      }
      if (mejor) {
        apuntar(mejor.d);
        return e;
      }
      if (j.stamina >= cfg.jugador.rodada_costo && j.curaMs <= 0) {
        if (tMin <= ADELANTO_RODADA_MS) {
          apuntar(this.dirRodada(c, cfg, duras, suaves.length > 0));
          e.rodar = true;
          return e;
        }
        if (tMin > 250 && puedeDisparar && alcance <= 40) {
          apuntar(haciaJefe);
          e.disparar = true;
          return e;
        }
        return e;
      }
      let huida = DIRS[0];
      let tH = Infinity;
      for (const d of DIRS) {
        const s = tiempoSalida(c, cfg, d, encima);
        if (s.t < tH) [huida, tH] = [d, s.t];
      }
      apuntar(huida);
      return e;
    }

    // 2. Conejos cerca: dispararles o alejarse.
    const conejos = c.invocaciones.filter((v) => v.tipo === 'conejo').sort((p, q) => distancia(p, j) - distancia(q, j));
    if (conejos.length > 0 && distancia(conejos[0], j) < 60) {
      const n = conejos[0];
      if (j.cartuchos > 0 && j.curaMs <= 0 && j.stamina >= cfg.escopeta.costo_stamina) {
        apuntar(normalizar({ x: n.x - j.x, y: n.y - j.y }));
        e.disparar = true;
        return e;
      }
      if (distancia(n, j) < 14 && j.stamina >= cfg.jugador.rodada_costo) {
        apuntar(normalizar({ x: j.x - n.x, y: j.y - n.y }));
        e.rodar = true;
        return e;
      }
      apuntar(this.caminar(c, cfg, { x: j.x * 2 - n.x, y: j.y * 2 - n.y }, am));
      return e;
    }

    // 3. Salir de la cobija.
    if (suaves.length > 0) {
      let d0 = DIRS[0];
      let t0 = Infinity;
      for (const d of DIRS) {
        const s = tiempoSalida(c, cfg, d, suaves);
        if (s.t + 0.5 * distancia(s.p, b) < t0) [d0, t0] = [d, s.t + 0.5 * distancia(s.p, b)];
      }
      apuntar(d0);
      return e;
    }

    // 4. Curarse.
    const quiere = j.vida <= 45 && j.frascos > 0 && j.vida < j.vidaMax && j.curaMs <= 0;
    if (!quiere) this.curaMala = null;
    else if (this.curaMala === null) this.curaMala = this.azar() < P.curaMala;
    if (quiere) {
      const resto = b.estado === 'RECUPERACION' && b.ataque ? ataquePorId(cfg, b.ataque).recuperacion_ms - b.tEstado : 0;
      const seguro = duras.length === 0 && (resto >= 700 || b.estado === 'ATURDIDO' || b.estado === 'TRANSICION' || (b.estado === 'NEUTRAL' && dist > 90 && b.fase !== 3));
      if (seguro || this.curaMala) {
        e.frasco = true;
        apuntar({ x: -haciaJefe.x, y: -haciaJefe.y });
        return e;
      }
    }

    // 5. Atacar o acomodarse.
    if (b.estado === 'NEUTRAL' && b.fase === 3) {
      if (this.neutral !== b.hist.length + c.tMs - b.tEstado) {
        this.neutral = b.hist.length + c.tMs - b.tEstado;
        this.apurado = this.azar() < P.disparoApurado;
      }
      if (!this.apurado && dist <= 64) {
        const meta = dist < 50 ? { x: j.x - haciaJefe.x * 20, y: j.y - haciaJefe.y * 20 } : { x: j.x, y: j.y };
        apuntar(this.caminar(c, cfg, meta, am));
        return e;
      }
    }
    const castigo = CASTIGO.has(b.estado) || b.estado === 'TELEGRAPH' || b.fase < 3;
    if (castigo && puedeDisparar) {
      if (alcance < P.distanciaTiro - 8 && j.bloqueoMs <= 0) {
        apuntar(this.caminar(c, cfg, { x: j.x - haciaJefe.x * 20, y: j.y - haciaJefe.y * 20 }, am));
        return e;
      }
      apuntar(haciaJefe);
      e.disparar = alcance <= Math.max(40, P.distanciaTiro + 8);
      return e;
    }
    // Sin cartuchos o sin stamina: mantener distancia mientras se recupera.
    const lejos = F.hitbox_radio_px + 40;
    const meta = dist < lejos ? { x: j.x - haciaJefe.x * 20, y: j.y - haciaJefe.y * 20 } : { x: j.x, y: j.y };
    apuntar(this.caminar(c, cfg, meta, am));
    return e;
  }

  /** Dirección de caminata hacia `meta` que evita cobijas, niebla y avisos. (0,0) si ya llegó. */
  private caminar(c: EstadoCombate, cfg: ConfigCombate, meta: Vec, am: Amenaza[]): Vec {
    const j = c.jugador;
    if (distancia(j, meta) < 2) return { x: 0, y: 0 };
    const pr = cfg.jugador.hitbox_radio_px;
    const borde = cfg.arena.radio_px - cfg.arena.niebla_ancho_px - pr;
    let mejor = DIRS[0];
    let costo = Infinity;
    for (const d of DIRS) {
      const q = { x: j.x + d.x * 8, y: j.y + d.y * 8 };
      let k = distancia(q, meta);
      if (Math.hypot(q.x, q.y) > borde) k += 20;
      for (const a of am) if (tocaForma(a, q, pr)) k += a.suave ? 30 : 50;
      if (k < costo) [mejor, costo] = [d, k];
    }
    return mejor;
  }

  /** Rodada: el final debe quedar fuera de los avisos; entre los buenos, el más cercano al jefe. */
  private dirRodada(c: EstadoCombate, cfg: ConfigCombate, duras: Amenaza[], enCobija: boolean): Vec {
    const j = c.jugador;
    const pr = cfg.jugador.hitbox_radio_px;
    const largo = cfg.jugador.rodada_distancia_px * (enCobija ? 0.6 : 1);
    let mejor = DIRS[0];
    let costo = Infinity;
    for (const d of DIRS) {
      const fin = resolverSolidos(c, cfg, limitarALaArena({ x: j.x + d.x * largo, y: j.y + d.y * largo }, cfg.arena.radio_px), false);
      let k = 0.5 * distancia(fin, c.jefe);
      if (duras.some((a) => a.tAct < 800 && tocaForma(a, fin, pr))) k += 1000;
      if (Math.hypot(fin.x, fin.y) > cfg.arena.radio_px - cfg.arena.niebla_ancho_px) k += 60;
      if (k < costo) [mejor, costo] = [d, k];
    }
    return mejor;
  }
}

export interface ResultadoPelea {
  resultado: 'victoria' | 'caida' | 'tiempo';
  tMs: number;
  faseFinal: number;
  ataqueCaida: string | null;
  danoFase: number[];
  msFase: number[];
  golpes: Record<string, number>;
  rodadas: number;
  rodadasConModsSinLeer: number;
}

/** Juega una pelea entera con un piloto. Paso de 1/60 s como el juego. */
export function jugarPelea(piloto: Piloto, mejoras: MejorasCombate, semilla: number, maxMs = 300000, cfg = cfgReal): ResultadoPelea {
  const c = crearCombate(cfg, mejoras, semilla);
  const dt = 1000 / 60;
  const r: ResultadoPelea = {
    resultado: 'tiempo', tMs: 0, faseFinal: 1, ataqueCaida: null, danoFase: [0, 0, 0], msFase: [0, 0, 0], golpes: {}, rodadas: 0, rodadasConModsSinLeer: 0,
  };
  while (c.resultado === 'en_curso' && c.tMs < maxMs) {
    const vida = c.jefe.vida;
    const fase = c.jefe.fase;
    const en = piloto.decidir(c, cfg);
    const rodaba = c.jugador.rodando;
    pasoCombate(c, en, cfg, dt);
    if (!rodaba && c.jugador.rodando) {
      r.rodadas++;
    }
    if (c.jefe.vida < vida) r.danoFase[fase - 1] += vida - c.jefe.vida;
    if (c.jefe.estado !== 'TRANSICION' && c.jefe.estado !== 'RENDIDO') r.msFase[c.jefe.fase - 1] += dt;
    for (const ev of c.eventos) if (ev.t === 'golpe_jugador') r.golpes[ev.ataque] = (r.golpes[ev.ataque] ?? 0) + 1;
  }
  r.resultado = c.resultado === 'en_curso' ? 'tiempo' : c.resultado;
  r.tMs = c.tMs;
  r.faseFinal = c.jefe.fase;
  r.ataqueCaida = c.resultado === 'caida' ? c.ultimoAtaqueRecibido : null;
  return r;
}

/**
 * Rutinas que no esquivan (para buscar abusos). Nunca ruedan; solo 'tanque' se cura. Una instancia por pelea (guardan estado).
 * - 'quemarropa': empuja hacia el jefe y dispara sin parar.
 * - 'punto': se queda junto a un punto fijo, apunta al jefe y dispara sin parar.
 * - 'distancia': mantiene 85–105 px del jefe y dispara sin parar.
 * - 'tanque': como 'quemarropa' pero se cura con frasco por debajo de 45 de vida y no se traba contra la mesa.
 */
export class Rutina implements Piloto {
  private px = 0;
  private py = 0;
  private quietoMs = 0;
  private ladoMs = 0;
  private sentido = 1;

  constructor(readonly modo: 'quemarropa' | 'punto' | 'distancia' | 'tanque', readonly punto: Vec = { x: 0, y: 0 }) {}

  decidir(c: EstadoCombate): EntradaCombate {
    const j = c.jugador;
    const b = c.jefe;
    const hacia = normalizar({ x: b.x - j.x, y: b.y - j.y });
    const e: EntradaCombate = { dx: hacia.x, dy: hacia.y, rodar: false, disparar: true, frasco: false };
    if (this.modo === 'tanque') {
      const dt = 1000 / 60;
      const d = distancia(j, b);
      if (Math.hypot(j.x - this.px, j.y - this.py) < 0.2 && d > 30) this.quietoMs += dt;
      else this.quietoMs = 0;
      this.px = j.x;
      this.py = j.y;
      if (this.quietoMs >= 500) {
        this.quietoMs = 0;
        this.ladoMs = 600;
        this.sentido = -this.sentido;
      }
      if (this.ladoMs > 0) {
        this.ladoMs -= dt;
        e.dx = -hacia.y * this.sentido;
        e.dy = hacia.x * this.sentido;
        e.disparar = false;
      }
      if (j.curaMs > 0) e.disparar = false;
      else if (j.vida <= 45 && j.frascos > 0) {
        e.frasco = true;
        e.disparar = false;
      }
      return e;
    }
    if (this.modo === 'quemarropa') return e;
    const dist = distancia(j, b);
    if (this.modo === 'distancia') {
      if (dist < 85) [e.dx, e.dy] = [-hacia.x, -hacia.y];
      e.disparar = dist >= 85 && dist <= 112;
      return e;
    }
    // Se queda a menos de 12 px del punto: apunta (lo que lo acerca un poco al jefe) y vuelve.
    if (distancia(j, this.punto) > 12) {
      const d = normalizar({ x: this.punto.x - j.x, y: this.punto.y - j.y });
      return { dx: d.x, dy: d.y, rodar: false, disparar: false, frasco: false };
    }
    return e;
  }
}
