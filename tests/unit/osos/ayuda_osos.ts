// Ayudantes de las pruebas del monte: una partida con escopeta en la zona 5 y un avance paso a paso que guarda los eventos.
import { bought, data, emptyState } from '../ayuda';
import { pasoMonte } from '../../../src/game/osos/monte';
import { STEP } from '../../../src/game/rules';
import type { GameEvent, Input, State } from '../../../src/game/tipos';
import type { IdOso, Oso } from '../../../src/game/osos/tipos';

export { data };
export const NADA: Input = { dx: 0, dy: 0 };

/** Un evento con el paso en que salió y la distancia entre su oso (si tiene) y el jugador en ese momento. */
export interface Registro { paso: number; e: GameEvent; dist: number }

/** Partida con la escopeta comprada y el jugador en (x, y) de la zona 5, sin Ã¡rboles, animales ni clientes. */
export function monteListo(x = 172, y = 940, seed = 7): State {
  const s = emptyState(seed);
  bought(s, ['escopeta']);
  s.player.x = x;
  s.player.y = y;
  s.monte.jugador.x = x;
  s.monte.jugador.y = y;
  return s;
}

export function oso(s: State, id: IdOso): Oso {
  return s.monte.osos.find(o => o.id === id) as Oso;
}

/** Deja vivo solo a `id`; los otros quedan muertos y sin reaparecer. */
export function soloOso(s: State, id: IdOso): Oso {
  for (const o of s.monte.osos) {
    if (o.id === id) continue;
    o.estado = 'MUERTO';
    o.respawnT = 1e9;
    o.x = -500;
    o.y = -500;
  }
  return oso(s, id);
}

/** Pone un oso en (x, y) y al jugador en su sitio. */
export function colocar(s: State, o: Oso, ox: number, oy: number, px: number, py: number): void {
  o.x = ox; o.y = oy; o.destino = { x: ox, y: oy };
  s.player.x = px; s.player.y = py;
  s.monte.jugador.x = px; s.monte.jugador.y = py;
}

export function ponerArbolesAntiguos(s: State): void {
  s.trees = data.layout.landmarks.antiguos.map(([x, y], i) => ({
    id: i + 1, kind: 'ancient', x, y, hp: 99, alive: true, respawnT: 0, zone: 5, variant: 0,
  }));
}

const PASOS = new WeakMap<Registro[], number>();

/** Un paso de `pasoMonte` con `s.events` limpio; devuelve los eventos que salieron. */
export function paso(s: State, entrada: Input = NADA): GameEvent[] {
  s.events = [];
  pasoMonte(s, entrada, data, STEP);
  return s.events;
}

/** Corre `n` pasos con una entrada fija o una función que la decide cada paso; guarda los eventos con su paso. */
export function avanzar(s: State, n: number, entrada: Input | ((i: number) => Input) = NADA, log: Registro[] = []): Registro[] {
  for (let i = 0; i < n; i++) {
    if (s.mode !== 'play') break;
    const k = (PASOS.get(log) ?? 0) + 1;
    PASOS.set(log, k);
    for (const e of paso(s, typeof entrada === 'function' ? entrada(i) : entrada)) {
      const o = 'oso' in e ? s.monte.osos.find(x => x.id === e.oso) : undefined;
      log.push({ paso: k, e, dist: o ? Math.hypot(o.x - s.player.x, o.y - s.player.y) : 0 });
    }
  }
  return log;
}

export function avanzarHasta(s: State, cond: () => boolean, max: number, entrada: Input = NADA, log: Registro[] = []): boolean {
  for (let i = 0; i < max && !cond(); i++) avanzar(s, 1, entrada, log);
  return cond();
}

/** Vida enorme para probar peleas largas sin caer. Da un paso antes para que las mejoras ya estén aplicadas. */
export function inmortal(s: State): void {
  paso(s);
  s.monte.jugador.vidaMax = 1e9;
  s.monte.jugador.vida = 1e9;
}

/** Pone a un oso a acechar ya, con su próximo ataque dicho. */
export function acechar(o: Oso, prox: 'zarpazo' | 'embestida', ms = 200): void {
  o.estado = 'ACECHO';
  o.tEstado = 0;
  o.acechoMs = ms;
  o.proximo = prox;
}

export function esperarMs(ms: number): number {
  return Math.ceil(ms / (STEP * 1000));
}
