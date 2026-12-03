// Bot validador de los osos (osos-v3 §15). Juega con `pasoMonte` y entradas legales, y solo mira lo que la pantalla
// muestra: la pose de cada oso (su estado), la forma del aviso en el suelo, su barra de vida y la vida, stamina, frascos y
// cartuchos propios. Nunca lee el azar del juego: sus errores salen de un generador aparte.
// Los perfiles son los mismos números del bot de la arena (tests/unit/combate/bot.ts).
import { bought } from '../ayuda';
import { PERFILES, type Perfil } from '../combate/bot';
import { distancia, distanciaPuntoSegmento, normalizar, rotar, sacarDeCirculo } from '../../../src/game/combate/geometria';
import { makeRng } from '../../../src/game/rules';
import type { Vec } from '../../../src/game/combate/tipos';
import type { GameEvent, Input, State } from '../../../src/game/tipos';
import type { IdOso, Oso } from '../../../src/game/osos/tipos';
import { data, monteListo, paso, ponerArbolesAntiguos, soloOso } from './ayuda_osos';

export { PERFILES, type Perfil };

/** Mejoras de combate en el orden de prioridad del diseño (vida, frascos, daño, recarga), como en la arena. */
export const MEJORAS = ['vida_1', 'frasco_3', 'cuidar_1', 'recarga_1', 'vida_2', 'frasco_4', 'cuidar_2', 'recarga_2'];

const MARGEN = 2;
const DIRS: Vec[] = Array.from({ length: 16 }, (_, i) => rotar({ x: 1, y: 0 }, i * 22.5));
const ABIERTOS = new Set(['ALERTA', 'RECUPERACION', 'ATURDIDO', 'FURIA', 'RETIRADA']);
/** Franja donde el bot prefiere quedarse: fuera de ella el oso lo suelta. */
const Y_BOT = { min: 680, max: 892 };

export function vivos(s: State): Oso[] {
  return s.monte.osos.filter(o => o.estado !== 'MUERTO');
}

/** El oso vivo más cercano (el que el bot pelea). */
export function blanco(s: State): Oso | null {
  const j = s.monte.jugador;
  let mejor: Oso | null = null;
  for (const o of vivos(s)) if (!mejor || distancia(o, j) < distancia(mejor, j)) mejor = o;
  return mejor;
}

export function abierto(o: Oso): boolean {
  return ABIERTOS.has(o.estado);
}

/** Un peligro visible: su forma y los ms que faltan para que golpee en el punto del jugador. */
export type Forma =
  | { tipo: 'cono'; o: Vec; dir: Vec; r: number; grados: number }
  | { tipo: 'franja'; a: Vec; b: Vec; ancho: number }
  | { tipo: 'circulo'; o: Vec; r: number };
/** `lado`: dirección del salto (la respuesta enseñada es rodar perpendicular a ella). */
export interface Amenaza { oso: IdOso; forma: Forma; tAct: number; lado?: Vec }

/** ¿El centro del jugador en `p` queda dentro de la forma (con margen)? Los golpes del oso miran el centro del jugador. */
export function toca(f: Forma, p: Vec): boolean {
  switch (f.tipo) {
    case 'circulo': return distancia(f.o, p) <= f.r + MARGEN;
    case 'franja': return distanciaPuntoSegmento(p, f.a, f.b) <= f.ancho / 2 + MARGEN;
    case 'cono': {
      const d = distancia(f.o, p);
      if (d > f.r + MARGEN) return false;
      if (d < MARGEN + 1) return true;
      const cos = ((p.x - f.o.x) * f.dir.x + (p.y - f.o.y) * f.dir.y) / d;
      const ang = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
      return ang <= f.grados / 2 + (Math.asin(Math.min(1, MARGEN / d)) * 180) / Math.PI;
    }
  }
}

/** Memoria del bot sobre un aviso (sus errores con ese aviso). */
interface Memoria { ignorar: boolean; panico: boolean }

/** Ms de aviso restantes que se ven, más el viaje de la embestida hasta el punto del jugador. */
function viaje(o: Oso, p: Vec, desde: Vec): number {
  const E = data.osos.ataques.embestida;
  const s = (p.x - desde.x) * o.dirAtaque.x + (p.y - desde.y) * o.dirAtaque.y;
  return (Math.max(0, s) * 1000) / E.vel_px_s;
}

/** Lo que la pantalla muestra como peligro. Los avisos se ven tras `reaccionMs` y no se ven si el bot los ignora. */
export function leerAmenazas(s: State, reaccionMs: number, mem: Map<string, Memoria>): Amenaza[] {
  const A = data.osos.ataques;
  const p = s.monte.jugador;
  const out: Amenaza[] = [];
  for (const o of vivos(s)) {
    if (o.estado !== 'AVISO' && o.estado !== 'ACTIVO') continue;
    const m = mem.get(o.id);
    if (m?.ignorar) continue;
    if (o.estado === 'AVISO' && o.tEstado < reaccionMs) continue;
    const resto = o.estado === 'AVISO' ? Math.max(0, o.durMs - o.tEstado) : 0;
    if (o.estado === 'ACTIVO' && o.golpeo) continue;
    const c = { x: o.x, y: o.y };
    if (o.ataque === 'zarpazo') {
      const r = A.zarpazo.radio_px + (o.estado === 'AVISO' ? A.zarpazo.paso_px : A.zarpazo.paso_px * Math.max(0, 1 - o.tEstado / A.zarpazo.activo_ms));
      out.push({ oso: o.id, forma: { tipo: 'cono', o: c, dir: o.dirAtaque, r, grados: A.zarpazo.cono_grados }, tAct: resto });
    } else if (o.ataque === 'aplastar') {
      out.push({ oso: o.id, forma: { tipo: 'circulo', o: c, r: A.aplastar.radio_px[o.tipo] }, tAct: resto });
    } else if (o.ataque === 'salto') {
      // El círculo se ve donde va a caer; cae al terminar el aviso más el vuelo.
      const t = o.estado === 'AVISO' ? resto + A.salto.vuelo_ms : Math.max(0, A.salto.vuelo_ms - o.tEstado);
      out.push({ oso: o.id, forma: { tipo: 'circulo', o: { ...o.saltoA }, r: A.salto.radio_px[o.tipo] }, tAct: t, lado: o.dirAtaque });
    } else if (o.ataque === 'embestida') {
      const largo = A.embestida.largo_px - (o.estado === 'ACTIVO' ? o.recorrido : 0);
      const b = { x: c.x + o.dirAtaque.x * largo, y: c.y + o.dirAtaque.y * largo };
      out.push({ oso: o.id, forma: { tipo: 'franja', a: c, b, ancho: A.embestida.ancho_px }, tAct: resto + viaje(o, p, c) });
    }
  }
  return out;
}

/** Dónde queda el jugador al caminar a `p`: bordes de la zona y cuerpos de los osos (como el entorno del monte). */
export function resolver(s: State, p: Vec): Vec {
  const z = data.balance.zones[`zone_${data.osos.zona}`];
  let q = { x: Math.max(8, Math.min(data.balance.world.width - 8, p.x)), y: Math.max(z.y_min + 8, p.y) };
  for (const o of vivos(s)) q = sacarDeCirculo(q, o, data.osos.tipos[o.tipo].cuerpo_radio_px);
  return q;
}

function velocidad(s: State): number {
  const j = s.monte.jugador;
  const J = data.combate.jugador;
  let v = J.velocidad;
  if (j.bloqueoMs > 0) v *= J.velocidad_disparando_mult;
  if (j.curaMs > 0) v *= J.frasco_velocidad_mult;
  return v;
}

/** Ms que tarda en salir de todas las amenazas caminando en `d` (Infinity si no sale). */
export function tiempoSalida(s: State, d: Vec, am: Amenaza[]): { t: number; p: Vec } {
  let p: Vec = { x: s.monte.jugador.x, y: s.monte.jugador.y };
  let t = 0;
  const v = velocidad(s);
  for (let i = 0; i < 30; i++) {
    if (!am.some(a => toca(a.forma, p))) return { t, p };
    const q = resolver(s, { x: p.x + d.x * 4, y: p.y + d.y * 4 });
    const avance = distancia(p, q);
    if (avance < 0.5) return { t: Infinity, p };
    t += (avance * 1000) / v;
    p = q;
  }
  return { t: Infinity, p };
}

/** Cualquier cosa que decida la entrada de un paso del monte. */
export interface Piloto { decidir(s: State): Input }

const ADELANTO_RODADA_MS = 90;

/** El bot con un perfil del validador. Con `meta` cruza hacia ese punto en vez de pelear (J10). */
export class Bot implements Piloto {
  private azar: () => number;
  private mem = new Map<string, Memoria>();
  private curaMala: boolean | null = null;
  private apurado = false;
  private previo = '';

  constructor(readonly perfil: Perfil, semilla: number, readonly meta: Vec | null = null) {
    this.azar = makeRng((semilla * 7919 + 17) | 0);
  }

  decidir(s: State): Input {
    const e: Input = { dx: 0, dy: 0 };
    const P = this.perfil;
    const j = s.monte.jugador;
    const J = data.combate.jugador;
    const E = data.combate.escopeta;
    for (const ev of s.events) {
      if (ev.t !== 'oso_aviso') continue;
      const r = this.azar();
      this.mem.set(ev.oso, { ignorar: r < P.error * 0.7, panico: r >= P.error * 0.7 && r < P.error });
    }
    if (j.rodando || j.dormidoMs > 0) return e;
    const ir = (d: Vec): void => { e.dx = d.x; e.dy = d.y; };
    const o = blanco(s);
    const am = leerAmenazas(s, P.reaccionMs, this.mem);
    const duras = am.filter(a => a.tAct < 1500);
    const encima = duras.filter(a => toca(a.forma, j));
    const puedeRodar = j.stamina >= J.rodada_costo && j.curaMs <= 0;

    // 1. Esquivar lo que va a caer encima: caminando si da tiempo; si no, rodar justo antes del golpe.
    if (encima.length > 0) {
      const tMin = Math.min(...encima.map(a => a.tAct));
      const m = this.mem.get(encima[0].oso);
      const deAviso = vivos(s).some(x => x.id === encima[0].oso && x.estado === 'AVISO');
      if (m?.panico && deAviso && puedeRodar) {
        m.panico = false;
        ir(this.dirRodada(s, duras));
        e.rodar = true;
        return e;
      }
      let mejor: { d: Vec; costo: number } | null = null;
      for (const d of DIRS) {
        const r = tiempoSalida(s, d, duras);
        const costo = r.t + (o ? 3 * distancia(r.p, o) : 0) + (this.meta ? 0 : this.fueraDeFranja(r.p));
        if (r.t + 60 <= tMin && (!mejor || costo < mejor.costo)) mejor = { d, costo };
      }
      if (mejor) { ir(mejor.d); return e; }
      if (puedeRodar) {
        if (tMin <= ADELANTO_RODADA_MS) { ir(this.dirRodada(s, duras)); e.rodar = true; }
        return e;
      }
      let huida = DIRS[0];
      let tH = Infinity;
      for (const d of DIRS) {
        const r = tiempoSalida(s, d, encima);
        if (r.t < tH) [huida, tH] = [d, r.t];
      }
      ir(huida);
      return e;
    }
    if (this.meta) { ir(this.caminar(s, this.meta, am)); return e; }
    if (!o) return e;

    const d = distancia(j, o);
    const alc = d - data.osos.tipos[o.tipo].hitbox_radio_px;
    const hacia = normalizar({ x: o.x - j.x, y: o.y - j.y });
    const lejos = (k: number): Vec => ({ x: j.x - hacia.x * k, y: j.y - hacia.y * k });

    // 2. Curarse en un momento seguro (o en uno malo, según el perfil). Si no es seguro, tomar distancia.
    const quiere = j.vida <= 45 && j.frascos > 0 && j.vida < j.vidaMax && j.curaMs <= 0;
    if (!quiere) this.curaMala = null;
    else if (this.curaMala === null) this.curaMala = this.azar() < P.curaMala;
    if (quiere) {
      const resto = o.durMs - o.tEstado;
      const seguro = duras.length === 0 && (o.estado === 'ATURDIDO' || o.estado === 'RETIRADA'
        || (o.estado === 'RECUPERACION' && resto >= 600)
        || (['ACECHO', 'DEAMBULAR', 'VOLVER'].includes(o.estado) && d > 90));
      if (seguro || this.curaMala) {
        e.frasco = true;
        ir({ x: -hacia.x, y: -hacia.y });
        return e;
      }
      if (o.estado === 'ACECHO') { ir(this.caminar(s, lejos(20), am)); return e; }
    }

    // Un empujón lo dejó en el refugio o el umbral: volver a la franja (ahí el oso no lo ve).
    if (j.y < Y_BOT.min || j.y > Y_BOT.max) {
      ir(this.caminar(s, { x: j.x, y: Math.max(Y_BOT.min + 8, Math.min(Y_BOT.max - 8, j.y)) }, am));
      return e;
    }

    // 3. Castigar en la ventana; el novato a veces dispara también en el acecho (piel gruesa).
    if (o.estado === 'ACECHO' && this.previo !== `${o.id}:ACECHO`) this.apurado = this.azar() < P.disparoApurado;
    this.previo = `${o.id}:${o.estado}`;
    const reserva = P.reserva ? J.rodada_costo : 0;
    const puedeDisparar = j.cartuchos > 0 && j.curaMs <= 0 && j.stamina >= E.costo_stamina + reserva;
    const despierto = o.estado === 'DEAMBULAR' || o.estado === 'VOLVER';
    // Un acecho de más de 3 s se rompe acercándose y disparando aunque sea contra la piel (lo haría una persona; ver
    // «oso que rodea sin atacar» en el informe del validador).
    const impaciente = o.estado === 'ACECHO' && o.tEstado > 3000;
    const ventana = abierto(o) || despierto || impaciente || (this.apurado && o.estado === 'ACECHO');
    if (ventana && puedeDisparar) {
      if (alc < P.distanciaTiro - 8 && j.bloqueoMs <= 0) { ir(this.caminar(s, lejos(20), am)); return e; }
      ir(hacia);
      e.disparar = alc <= Math.max(40, P.distanciaTiro + 8);
      return e;
    }
    // 4. Neutral: aguantar a media distancia para que ataque (sin pegarse: 30 px lo hace aplastar).
    if (d < 36) ir(this.caminar(s, lejos(20), am));
    else if (d > (ventana ? 60 : 100)) ir(this.caminar(s, { x: o.x, y: o.y }, am));
    return e;
  }

  private fueraDeFranja(p: Vec): number {
    return p.y < Y_BOT.min || p.y > Y_BOT.max ? 40 : 0;
  }

  /** Dirección de caminata hacia `meta` que evita los avisos y la salida de la franja. (0,0) si ya llegó. */
  private caminar(s: State, meta: Vec, am: Amenaza[]): Vec {
    const j = s.monte.jugador;
    if (distancia(j, meta) < 2) return { x: 0, y: 0 };
    let mejor = DIRS[0];
    let costo = Infinity;
    for (const d of DIRS) {
      const q = resolver(s, { x: j.x + d.x * 8, y: j.y + d.y * 8 });
      let k = distancia(q, meta) + (this.meta ? 0 : this.fueraDeFranja(q) / 2);
      if (distancia(q, j) < 2) k += 30;
      for (const a of am) if (toca(a.forma, q)) k += 50;
      if (k < costo) [mejor, costo] = [d, k];
    }
    return mejor;
  }

  /** Rodada: el final fuera de los avisos; entre los buenos, el más cercano al oso (para castigar). */
  private dirRodada(s: State, duras: Amenaza[]): Vec {
    const j = s.monte.jugador;
    const o = blanco(s);
    const largo = data.combate.jugador.rodada_distancia_px;
    let mejor = DIRS[0];
    let costo = Infinity;
    for (const d of DIRS) {
      const fin = resolver({ ...s, monte: { ...s.monte, osos: [] } } as State, { x: j.x + d.x * largo, y: j.y + d.y * largo });
      let k = o ? 0.5 * distancia(fin, o) : 0;
      if (duras.some(a => a.tAct < 800 && toca(a.forma, fin))) k += 1000;
      // Contra el salto, de lado: la caída llega en los i-frames y al lado queda a tiro para castigar.
      for (const a of duras) if (a.lado && a.tAct < 800) k += 40 * Math.abs(d.x * a.lado.x + d.y * a.lado.y);
      if (!this.meta) k += this.fueraDeFranja(fin) * 1.5;
      if (k < costo) [mejor, costo] = [d, k];
    }
    return mejor;
  }
}

export type ModoRutina = 'quieto' | 'tanque' | 'orbitador' | 'caminante';

/**
 * Rutinas que no deben ganar (osos-v3 §15). Ninguna rueda.
 * - 'quieto': gira y dispara; solo toca el joystick el paso en que dispara (para apuntar) y, si un golpe lo saca más de
 *   12 px de su sitio, vuelve a él (si no, el empuje lo deja en el refugio, donde el oso lo suelta).
 * - 'tanque': pegado al oso, dispara sin parar, se cura con 45 de vida o menos.
 * - 'orbitador': camina en círculo a 55 px del oso y dispara cuando puede.
 * - 'caminante': cruza por x = 172 hacia el umbral sin rodar ni disparar (J10).
 */
export class Rutina implements Piloto {
  private sitio: Vec | null = null;

  constructor(readonly modo: ModoRutina) {}

  decidir(s: State): Input {
    const j = s.monte.jugador;
    const E = data.combate.escopeta;
    if (this.modo === 'caminante') return { dx: Math.max(-1, Math.min(1, (172 - j.x) / 8)), dy: -1 };
    const o = blanco(s);
    if (!o) return { dx: 0, dy: 0 };
    const h = normalizar({ x: o.x - j.x, y: o.y - j.y });
    const listo = j.cartuchos > 0 && j.stamina >= E.costo_stamina && j.curaMs <= 0 && j.bloqueoMs <= 0 && j.cadMs >= E.cadencia_ms;
    if (this.modo === 'quieto') {
      this.sitio ??= { x: j.x, y: j.y };
      if (distancia(j, this.sitio) > 12) { const v = normalizar({ x: this.sitio.x - j.x, y: this.sitio.y - j.y }); return { dx: v.x, dy: v.y }; }
      return listo ? { dx: h.x, dy: h.y, disparar: true } : { dx: 0, dy: 0 };
    }
    if (this.modo === 'tanque') {
      if (j.curaMs > 0) return { dx: h.x, dy: h.y };
      if (j.vida <= 45 && j.frascos > 0) return { dx: h.x, dy: h.y, frasco: true };
      return { dx: h.x, dy: h.y, disparar: true };
    }
    const d = distancia(j, o);
    const alc = d - data.osos.tipos[o.tipo].hitbox_radio_px;
    if (listo && alc <= 60) return { dx: h.x, dy: h.y, disparar: true };
    const radial = Math.max(-1, Math.min(1, (d - 55) / 10));
    const t = { x: -h.y, y: h.x };
    return { dx: t.x + h.x * radial, dy: t.y + h.y * radial };
  }
}

export interface Resultado {
  resultado: 'victoria' | 'caida' | 'tiempo';
  tMs: number;
  frascos: number;
  golpes: Record<string, number>;
  danoRecibido: number;
  rodadas: number;
}

/** Partida con un solo oso vivo, el jugador a 80 px de su guarida (del lado del camino) y las mejoras dadas. */
export function montarPelea(id: IdOso, niveles: number, semilla: number): State {
  const g = data.osos.individuos.find(i => i.id === id)!;
  const [gx, gy] = g.guarida;
  const s = monteListo(gx + (gx < 180 ? 80 : -80), gy, semilla);
  bought(s, MEJORAS.slice(0, niveles));
  ponerArbolesAntiguos(s);
  soloOso(s, id);
  paso(s);
  return s;
}

/** Una línea legible de un evento para la línea de tiempo de la pelea (sin textos del juego). */
function linea(s: State, tMs: number, ev: GameEvent): string | null {
  const j = s.monte.jugador;
  const o = 'oso' in ev ? s.monte.osos.find(x => x.id === ev.oso) : undefined;
  const d = o ? ` d=${distancia(o, j).toFixed(0)}px` : '';
  const t = `${(tMs / 1000).toFixed(2).padStart(6)}s `;
  switch (ev.t) {
    case 'oso_alerta': return `${t}ALERTA (ruge)${ev.porDisparo ? ' por disparo' : ''}${d}`;
    case 'oso_aviso': return `${t}AVISO ${ev.ataque}${o && o.golpeIdx > 0 ? ' (2.º golpe)' : ''} ${ev.ms} ms${d}`;
    case 'oso_fijado': return `${t}  embestida fijada${d}`;
    case 'oso_activo': return `${t}  GOLPE ${ev.ataque}${d}`;
    case 'oso_recuperacion': return `${t}VENTANA tras ${ev.ataque} (${o?.durMs ?? 0} ms)${d}`;
    case 'oso_choque': return `${t}CHOQUE ${ev.contraArbol ? 'contra árbol' : 'contra el borde'}: aturdido`;
    case 'oso_furia': return `${t}FURIA${d}`;
    case 'oso_retirada': return `${t}RETIRADA${d}`;
    case 'oso_muere': return `${t}OSO MUERE`;
    case 'oso_golpeado': return `${t}    disparo acierta ${ev.dano.toFixed(1)} (${ev.abierto ? 'abierto' : 'piel'}) vida oso ${o ? o.vida.toFixed(0) : '?'}`;
    case 'golpe_jugador': return `${t}  >> JUGADOR GOLPEADO por ${ev.ataque} -${ev.dano} (vida ${j.vida.toFixed(0)})`;
    case 'esquiva_perfecta': return `${t}  esquiva perfecta`;
    case 'rodada': return `${t}  rueda`;
    case 'disparo': return `${t}  dispara (quedan ${ev.cartuchos} cartuchos)${o ? '' : ` d=${(blanco(s) ? distancia(blanco(s) as Oso, j) : 0).toFixed(0)}px`}`;
    case 'frasco_inicio': return `${t}  bebe frasco (quedan ${j.frascos})`;
    case 'frasco_interrumpido': return `${t}  frasco interrumpido`;
    case 'oso_caida': return `${t}JUGADOR CAE (${ev.ataque})`;
    default: return null;
  }
}

/** Juega una pelea contra un oso. Paso de 1/60 s como el juego. Con `log` guarda la línea de tiempo. */
export function jugarPeleaOso(piloto: Piloto, id: IdOso, niveles: number, semilla: number, maxMs = 180000, log?: string[]): Resultado {
  const s = montarPelea(id, niveles, semilla);
  const r: Resultado = { resultado: 'tiempo', tMs: 0, frascos: 0, golpes: {}, danoRecibido: 0, rodadas: 0 };
  const dt = 1000 / 60;
  let t = 0;
  while (t < maxMs) {
    const en = piloto.decidir(s);
    const evs = paso(s, en);
    t += dt;
    for (const ev of evs) {
      if (ev.t === 'frasco_inicio') r.frascos++;
      if (ev.t === 'rodada') r.rodadas++;
      if (ev.t === 'golpe_jugador') { r.golpes[ev.ataque] = (r.golpes[ev.ataque] ?? 0) + 1; r.danoRecibido += ev.dano; }
      if (log) { const l = linea(s, t, ev); if (l) log.push(l); }
    }
    if (evs.some(ev => ev.t === 'oso_caida') || s.mode !== 'play') { r.resultado = 'caida'; break; }
    if (evs.some(ev => ev.t === 'oso_muere')) { r.resultado = 'victoria'; break; }
  }
  r.tMs = t;
  return r;
}

/** Cruce del monte (J10): los tres osos, del refugio (172, 950) al umbral. True si llega vivo. */
export function cruzar(piloto: Piloto, semilla: number, maxMs = 30000): boolean {
  const s = monteListo(172, 950, semilla);
  ponerArbolesAntiguos(s);
  paso(s);
  for (let t = 0; t < maxMs && s.mode === 'play'; t += 1000 / 60) {
    paso(s, piloto.decidir(s));
    if (s.player.y < data.osos.monte.franja_osos.y_min) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------------------------------------------
// Medición de los criterios P1–P12 y J10 de osos-v3 §15.

export const OSOS: IdOso[] = ['pardo_a', 'pardo_b', 'cano'];

function mediana(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const v = [...xs].sort((a, b) => a - b);
  return v[Math.floor(v.length / 2)];
}

export interface Resumen { n: number; gana: number; sinDano: number; medGanaS: number; medCaeS: number; frascos: number; tiempo: number }

export function resumir(rs: Resultado[]): Resumen {
  const g = rs.filter(r => r.resultado === 'victoria');
  const c = rs.filter(r => r.resultado === 'caida');
  return {
    n: rs.length,
    gana: g.length / rs.length,
    sinDano: g.filter(r => r.danoRecibido === 0).length / rs.length,
    medGanaS: mediana(g.map(r => r.tMs / 1000)),
    medCaeS: mediana(c.map(r => r.tMs / 1000)),
    frascos: rs.reduce((a, r) => a + r.frascos, 0) / rs.length,
    tiempo: rs.filter(r => r.resultado === 'tiempo').length,
  };
}

const semillas = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

export function medirPerfil(perfil: keyof typeof PERFILES, id: IdOso, niveles: number, n: number): Resumen {
  return resumir(semillas(n).map(sd => jugarPeleaOso(new Bot(PERFILES[perfil], sd), id, niveles, sd)));
}

export function medirRutina(modo: ModoRutina, id: IdOso, niveles: number, n: number): Resumen {
  return resumir(semillas(n).map(sd => jugarPeleaOso(new Rutina(modo), id, niveles, sd)));
}

/** J10: fracción que cruza viva, caminando por el camino central o con el bot bueno que rueda. */
export function medirCruce(modo: 'caminante' | 'bueno', n: number): number {
  const meta = { x: 172, y: 660 };
  return semillas(n).filter(sd => cruzar(modo === 'caminante' ? new Rutina('caminante') : new Bot(PERFILES.bueno, sd, meta), sd)).length / n;
}
