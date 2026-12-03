// Un jugador automático para las pruebas: juega la partida completa con la lógica pura (sin render) hasta tener
// pagable la entrada de la arena. Sigue el plan de compras de economia-v2 §5.1/§10.1 y elige qué talar o cazar
// por valor por segundo (precio × piezas / (golpes + camino + su parte del viaje a la base)).
// Es un perfil "medio" simple: no es un jugador humano, y sus tiempos son una aproximación a la simulación de diseño.
import { arenaStatus, entryCost } from '../../src/game/arena';
import { closeCard } from '../../src/game/cartas';
import { sellableCount, stockOf } from '../../src/game/almacen';
import { derive, dist } from '../../src/game/estado';
import { catchUpTarget, costOf, isAvailable, progressOf } from '../../src/game/mejoras';
import { skipCelebration } from '../../src/game/zonas';
import { queueOf } from '../../src/game/estado';
import { enMonte } from '../../src/game/osos/monte';
import type { Oso } from '../../src/game/osos/tipos';
import { step } from '../../src/game/step';
import type { GameData, Input, State } from '../../src/game/tipos';

/** Orden de compras de economia-v2 §5.1 (las opcionales que el diseño simula también entran). */
export const PLAN = [
  'mochila', 'hacha_hierro', 'botas', 'camino_z2', 'mochila_grande', 'fila_larga', 'camino_z3', 'vendedor', 'lenador',
  'cazador', 'cajera', 'letrero', 'camino_z4', 'botas_monte', 'hacha_acero', 'carretero', 'carreta', 'cazador_2',
  'lenador_2', 'ahumadero', 'camino_z5', 'escopeta', 'cuidar_1',
];

interface Target { x: number; y: number; kind: 'tree' | 'animal' | 'point' | 'oso'; reach: number; stay?: boolean }

export interface Hito { id: string; t: number }

export class Bot {
  readonly hitos: Hito[] = [];
  private seen = new Set<string>();
  /** Segundos que lleva esperando junto al mostrador a que atiendan a la fila. */
  private stayT = 0;

  constructor(private readonly s: State, private readonly data: GameData) {}

  private mark(id: string): void {
    if (this.seen.has(id)) return;
    this.seen.add(id);
    this.hitos.push({ id, t: this.s.t });
  }

  private watch(): void {
    const s = this.s;
    for (const id of s.upgrades.bought) this.mark(id);
    for (const id of s.cards.found) if (id !== s.cards.open) this.mark(`carta_${id}`);
    const st = arenaStatus(s, this.data);
    if (st === 'payable' || st === 'open') this.mark('arena_pagable');
    if (st === 'open') this.mark('arena_pagada');
  }

  /** La siguiente mejora del plan cuyos requisitos ya están comprados. */
  private nextPlan(): string | null {
    const s = this.s;
    for (const id of PLAN) {
      if (s.upgrades.bought.includes(id)) continue;
      const up = this.data.balance.upgrades.find(u => u.id === id)!;
      if (up.requires.every(r => s.upgrades.bought.includes(r))) return id;
    }
    return null;
  }

  private have(item: string): number {
    return (this.s.stock[item] ?? 0) + this.s.carry.filter(i => i === item).length;
  }

  /** Qué hace falta traer: recurso específico faltante para la compra (o la entrada de la arena), o null si basta con lo ganado. */
  private needItems(): { items: string[]; any: boolean } | null {
    const s = this.s, d = this.data;
    const next = this.nextPlan();
    if (next) {
      const up = d.balance.upgrades.find(u => u.id === next)!;
      const cost = costOf(s, d, up);
      const p = progressOf(s, next);
      const out: string[] = [];
      for (const [k, n] of Object.entries(cost.items)) if (this.have(k) + (p.items[k] ?? 0) < n) out.push(k);
      if (out.length) return { items: out, any: false };
      return null;
    }
    const a = arenaStatus(s, d);
    if (a === 'payable') {
      const cost = entryCost(s, d);
      const p = s.arena.progress;
      const out: string[] = [];
      let any = false;
      for (const [k, n] of Object.entries(cost.items)) {
        const left = n - (p.items[k] ?? 0);
        if (k === 'firewood_any') {
          const fw = stockOf(s, d, 'firewood') + s.carry.filter(i => d.balance.resources[i].category === 'firewood').length;
          if (fw < left) any = true;
        } else if (this.have(k) < left) out.push(k);
      }
      return out.length || any ? { items: out, any } : null;
    }
    return null;
  }

  /** Está listo para pagar el siguiente círculo (monedas y recursos juntos). */
  private readyToBuy(): { x: number; y: number } | null {
    const s = this.s, d = this.data;
    const next = this.nextPlan();
    if (next) {
      const up = d.balance.upgrades.find(u => u.id === next)!;
      if (!isAvailable(s, up)) return null;
      const cost = costOf(s, d, up);
      const p = progressOf(s, next);
      if (s.coins < cost.coins - p.coins) return null;
      for (const [k, n] of Object.entries(cost.items)) if (this.have(k) + (p.items[k] ?? 0) < n) return null;
      const pos = d.layout.upgrade_circles[next];
      return { x: pos[0], y: pos[1] };
    }
    if (arenaStatus(s, d) === 'payable' && this.needItems() === null) {
      const c = d.layout.landmarks.arena_circle;
      return { x: c[0], y: c[1] };
    }
    return null;
  }

  /** Valor por segundo de un objetivo, contando su parte del viaje de vuelta a la base. */
  private score(kind: 'tree' | 'animal', e: { x: number; y: number; zone: number; kind: string }, wanted: Set<string> | null, any: boolean): number {
    const s = this.s, d = this.data, stats = derive(s, d);
    const cfg = kind === 'tree' ? d.balance.trees[e.kind] : d.balance.animals[e.kind];
    const item = kind === 'tree' ? (cfg as typeof d.balance.trees.pine).item : (cfg as typeof d.balance.animals.rabbit).meat_type;
    const yieldN = kind === 'tree' ? (cfg as typeof d.balance.trees.pine).wood : (cfg as typeof d.balance.animals.rabbit).meat;
    if (wanted && !wanted.has(item) && !(any && d.balance.resources[item].category === 'firewood')) return 0;
    if (yieldN > stats.capacity - s.carry.length && s.carry.length > 0) return 0;
    const price = d.balance.resources[item].price * (d.balance.resources[item].category === 'meat' ? stats.meatMult : 1);
    const hits = Math.ceil(cfg.hp / stats.damage);
    const hitTime = hits * d.balance.player.hit_interval_s;
    const walk = dist(s.player.x, s.player.y, e.x, e.y) / stats.speed;
    const away = Math.max(0, d.layout.counter.y - e.y) / stats.speed;
    const perLoad = Math.max(1, stats.capacity / yieldN);
    const flee = kind === 'animal' ? 1.2 : 0;
    const value = wanted ? 1e3 + price * yieldN : price * yieldN;
    return value / (hitTime + walk + flee + (2 * away) / perLoad);
  }

  private pickTarget(wanted: Set<string> | null, any: boolean): Target | null {
    const s = this.s;
    let best: Target | null = null;
    let bestScore = 0;
    for (const t of s.trees) {
      if (!t.alive || t.zone > s.world.deepest) continue;
      const sc = this.score('tree', t, wanted, any);
      if (sc > bestScore) { bestScore = sc; best = { x: t.x, y: t.y, kind: 'tree', reach: this.data.balance.player.action_range - 6 }; }
    }
    for (const a of s.animals) {
      if (!a.alive || a.zone > s.world.deepest) continue;
      const sc = this.score('animal', a, wanted, any);
      if (sc > bestScore) { bestScore = sc; best = { x: a.x, y: a.y, kind: 'animal', reach: this.data.balance.player.action_range - 6 }; }
    }
    return best;
  }

  private decide(): Target | null {
    const s = this.s, d = this.data;
    const stats = derive(s, d);
    const counter: Target = { x: d.layout.counter.stand_x, y: d.layout.counter.stand_y, kind: 'point', reach: 3, stay: true };
    const box = d.layout.landmarks.drop_box;
    const hasCart = (stats.hires.carretero ?? 0) > 0;
    const farZone = s.world.deepest >= 4;
    const sellPoint: Target = hasCart && farZone ? { x: box[0], y: box[1], kind: 'point', reach: 3 } : counter;

    // 1. Comprar si ya alcanza.
    const buy = this.readyToBuy();
    if (buy) return { x: buy.x, y: buy.y, kind: 'point', reach: 4, stay: true };

    // 1b. Recoger el sobre de la carta que cayó (sin leerla no abre la puerta siguiente).
    if (s.cards.loot) return { x: s.cards.loot.x, y: s.cards.loot.y, kind: 'point', reach: 4 };

    // 2. Monedas en el mostrador esperando (sin vendedora hay que recogerlas); necesarias si la compra siguiente las pide.
    const next = this.nextPlan();
    if (stats.seller === 0 && s.groundCoins > 0) {
      const cc = d.layout.counter;
      if (next) {
        const up = d.balance.upgrades.find(u => u.id === next)!;
        if (s.coins + s.groundCoins >= costOf(s, d, up).coins - progressOf(s, next).coins) return { x: cc.coin_x, y: cc.coin_y, kind: 'point', reach: 3 };
      }
      if (s.groundCoins >= 6 && dist(s.player.x, s.player.y, cc.coin_x, cc.coin_y) < 140) return { x: cc.coin_x, y: cc.coin_y, kind: 'point', reach: 3 };
    }

    // 3. Atender la fila (sin vendedora): quedarse mientras haya a quién y con qué.
    if (stats.seller === 0 && queueOf(s).some(c => !c.scarf) && sellableCount(s, d, 'firewood') + sellableCount(s, d, 'meat') > 0
      && dist(s.player.x, s.player.y, counter.x, counter.y) < 30 && this.stayT < 25) {
      this.stayT += 1 / 60;
      return counter;
    }

    // 4. Llevar la carga cuando está llena (o no cabe más) o cuando hay hora pico y no hay vendedora.
    const wantInfo = this.needItems();
    const wanted = wantInfo ? new Set(wantInfo.items) : null;
    const target = this.pickTarget(wanted, wantInfo?.any ?? false);
    const full = s.carry.length >= stats.capacity || (s.carry.length > 0 && !target);
    const direct = arenaStatus(s, d) === 'payable' && next === null && s.carry.length > 0 && wantInfo !== null
      && s.carry.some(i => (i === 'wood_ancient' || i === 'meat_bear') && wanted?.has(i)) && (s.carry.length >= stats.capacity - 3);
    if (direct) { const c = d.layout.landmarks.arena_circle; return { x: c[0], y: c[1], kind: 'point', reach: 4, stay: true }; }
    if (full || (s.carry.length >= Math.ceil(stats.capacity * 0.75) && !wanted)) {
      this.stayT = 0;
      return sellPoint;
    }

    // 5. Talar o cazar. Los osos se cazan primero: sin ellos, los árboles antiguos de su territorio son una trampa.
    const oso = wanted?.has('meat_bear') && stats.shotgun && s.carry.length < stats.capacity ? this.osoMasCercano() : null;
    if (oso) return { x: oso.x, y: oso.y, kind: 'oso', reach: 0 };
    if (target) return target;
    if (s.carry.length > 0) return sellPoint;
    // Nada que hacer: esperar junto al mostrador.
    return counter;
  }

  /** Un paso del bot y del juego. */
  tick(): void {
    const s = this.s, d = this.data;
    if (s.mode === 'card') { closeCard(s, d); return; }
    if (s.mode === 'zone') { skipCelebration(s, d); step(s, { dx: 0, dy: 0 }, d); return; }
    if (s.mode !== 'play') { step(s, { dx: 0, dy: 0 }, d); return; }
    const t = this.decide();
    let input: Input = { dx: 0, dy: 0 };
    if (enMonte(s, d)) input = this.controlMonte(t);
    else if (t) {
      const dd = dist(s.player.x, s.player.y, t.x, t.y);
      if (dd > t.reach) input = { dx: (t.x - s.player.x) / dd, dy: (t.y - s.player.y) / dd };
    }
    step(s, input, d);
    s.events.length = 0;
    if (s.tick % 60 === 0) this.watch();
  }

  /** Juega hasta que `done` sea cierto o pasen `maxSeconds` de partida. */
  playUntil(done: () => boolean, maxSeconds: number): void {
    while (!done() && this.s.t < maxSeconds) this.tick();
    this.watch();
  }

  // ---- El monte (zona 5): el bot rueda los ataques de los osos y dispara en sus ventanas ----------------------------

  private vivos(): Oso[] {
    return this.s.monte.osos.filter(o => o.estado !== 'MUERTO');
  }

  private osoMasCercano(): Oso | null {
    const p = this.s.player;
    let best: Oso | null = null;
    let bd = Infinity;
    for (const o of this.vivos()) {
      const dd = dist(p.x, p.y, o.x, o.y);
      if (dd < bd) { bd = dd; best = o; }
    }
    return best;
  }

  /** Ms que faltan para que el golpe de `o` llegue al jugador (Infinity si no ataca). */
  private msParaGolpe(o: Oso): number {
    const A = this.data.osos.ataques;
    const j = this.s.monte.jugador;
    if (o.estado !== 'AVISO' && o.estado !== 'ACTIVO') return Infinity;
    const doble = o.golpeIdx === 1;
    const aviso = (base: number): number => (o.estado === 'AVISO' ? base - o.tEstado : 0);
    if (o.ataque === 'embestida') {
      const viaje = (Math.max(0, dist(o.x, o.y, j.x, j.y) - 16) / A.embestida.vel_px_s) * 1000;
      return aviso(doble ? A.embestida.doble.aviso_ms : A.embestida.aviso_ms) + viaje;
    }
    if (o.ataque === 'zarpazo') return aviso(doble ? A.zarpazo.doble.aviso_ms : A.zarpazo.aviso_ms);
    return aviso(A.aplastar.aviso_ms);
  }

  /** Rueda cuando el golpe más cercano llega dentro de la ventana de i-frames; null si no hace falta. */
  private evitar(): Input | null {
    const j = this.s.monte.jugador;
    let peor: Oso | null = null;
    let ms = Infinity;
    for (const o of this.vivos()) {
      const t = this.msParaGolpe(o);
      if (t < ms) { ms = t; peor = o; }
    }
    if (!peor || ms > 210 || j.rodando || j.rodadaRecMs > 0 || j.stamina < this.data.combate.jugador.rodada_costo) return null;
    let dx: number, dy: number;
    if (peor.ataque === 'aplastar') { dx = j.x - peor.x; dy = j.y - peor.y; }
    else {
      const lado = peor.dirAtaque.x * (j.y - peor.y) - peor.dirAtaque.y * (j.x - peor.x) >= 0 ? 1 : -1;
      dx = -peor.dirAtaque.y * lado; dy = peor.dirAtaque.x * lado;
    }
    return { dx, dy, rodar: true };
  }

  /** Entrada del bot dentro de la zona 5. `t` es a dónde iría fuera de ella (un árbol, el mostrador, el círculo...). */
  private controlMonte(t: Target | null): Input {
    const s = this.s, d = this.data, m = s.monte, j = m.jugador;
    const quieto: Input = { dx: 0, dy: 0 };
    const ev = this.evitar();
    if (ev) return ev;
    if (j.rodando || j.curaMs > 0) return quieto;
    const vivos = this.vivos();
    const enganchado = (o: Oso): boolean => ['ALERTA', 'ACECHO', 'AVISO', 'ACTIVO', 'FURIA', 'RECUPERACION', 'ATURDIDO', 'RETIRADA'].includes(o.estado);
    const cerca = (o: Oso, r: number): boolean => dist(o.x, o.y, j.x, j.y) < r;
    // Frasco cuando no hay un oso encima.
    if (j.vida < 50 && j.frascos > 0 && j.rodadaRecMs <= 0 && !vivos.some(o => enganchado(o) && cerca(o, 110) && o.estado !== 'RECUPERACION' && o.estado !== 'ATURDIDO')) {
      return { dx: 0, dy: 0, frasco: true };
    }
    // El oso contra el que se pelea: el que busca el plan o el que ya se enganchó cerca.
    let rival: Oso | null = null;
    if (t?.kind === 'oso') rival = this.osoMasCercano();
    const pegado = vivos.filter(o => enganchado(o) && cerca(o, 140)).sort((a, b) => dist(a.x, a.y, j.x, j.y) - dist(b.x, b.y, j.x, j.y))[0];
    if (pegado) rival = pegado;
    // El botín del suelo, si no hay peligro.
    if (!pegado && m.botin.length > 0 && s.carry.length < derive(s, d).capacity) {
      const b = m.botin.reduce((x, y) => (dist(x.x, x.y, j.x, j.y) <= dist(y.x, y.y, j.x, j.y) ? x : y));
      const dd = dist(b.x, b.y, j.x, j.y);
      if (dd > 2) return { dx: (b.x - j.x) / dd, dy: (b.y - j.y) / dd };
    }
    if (rival) {
      const dd = dist(rival.x, rival.y, j.x, j.y);
      const ventana = ['RECUPERACION', 'ATURDIDO', 'FURIA', 'RETIRADA'].includes(rival.estado);
      const hacia = { dx: (rival.x - j.x) / (dd || 1), dy: (rival.y - j.y) / (dd || 1) };
      if (ventana) {
        // A bocajarro: el daño de la escopeta cae con la distancia. Un paso de cada tres sin avanzar para no pegarse.
        return dd > 22 || s.tick % 3 === 0 ? { ...hacia, disparar: j.cartuchos > 0 } : { dx: 0, dy: 0, disparar: j.cartuchos > 0 };
      }
      if (rival.estado === 'AVISO' || rival.estado === 'ACTIVO') return quieto;
      if (dd > 60) return hacia;
      // Fuera de sus ventanas la piel gruesa deja el 40 %, pero es daño: se dispara con la stamina de la rodada a salvo.
      const tira = j.cartuchos > 0 && j.stamina >= this.data.combate.jugador.rodada_costo + this.data.combate.escopeta.costo_stamina;
      if (dd < 28) return { dx: -hacia.dx, dy: -hacia.dy };
      return s.tick % 3 === 0 ? { ...hacia, disparar: tira } : { dx: 0, dy: 0, disparar: tira }; // la mira sigue puesta en el oso
    }
    if (!t) return quieto;
    const dd = dist(j.x, j.y, t.x, t.y);
    return dd > t.reach ? { dx: (t.x - j.x) / dd, dy: (t.y - j.y) / dd } : quieto;
  }
}

export { catchUpTarget };
