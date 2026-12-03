// Ayudantes de las pruebas unitarias: datos reales del juego y partidas armadas a mano.
import balance from '../../data/balance.json';
import cartas from '../../data/cartas.json';
import combateJson from '../../data/combate.json';
import layout from '../../data/mundo_layout.json';
import ososJson from '../../data/osos.json';
import { cargarConfig } from '../../src/game/combate/config';
import { cargarConfigOsos } from '../../src/game/osos/config';
import { derive, deepestZone, makeCustomer, newState, queueSlotX } from '../../src/game/estado';
import { step } from '../../src/game/step';
import type { Balance, Carta, Customer, GameData, Input, Layout, State } from '../../src/game/tipos';

export const data: GameData = {
  balance: balance as unknown as Balance,
  cartas: cartas.cartas as Carta[],
  layout: layout as unknown as Layout,
  osos: cargarConfigOsos(ososJson),
  combate: cargarConfig(combateJson),
};

export const NO_INPUT: Input = { dx: 0, dy: 0 };

/** Partida nueva sin árboles, animales ni clientes: cada prueba coloca solo lo que necesita. Sin hora pico ni llegadas solas. */
export function emptyState(seed = 7): State {
  const s = newState(data, seed);
  s.trees = [];
  s.animals = [];
  s.customers = [];
  s.spawnT = 1e9; // que no lleguen clientes solos
  s.rush.nextAt = 1e9; // ni hora pico
  return s;
}

/** Corre n pasos con la misma entrada. */
export function run(state: State, n: number, input: Input = NO_INPUT): void {
  for (let i = 0; i < n; i++) step(state, input, data);
}

export function runSeconds(state: State, seconds: number, input: Input = NO_INPUT): void {
  run(state, Math.round(seconds * 60), input);
}

export function circle(id: string): [number, number] {
  return data.layout.upgrade_circles[id];
}

/** Marca mejoras como compradas y recalcula la zona más honda (sin celebración). */
export function bought(s: State, ids: string[]): void {
  for (const id of ids) if (!s.upgrades.bought.includes(id)) s.upgrades.bought.push(id);
  s.world.deepest = Math.min(5, deepestZone(derive(s, data)));
}

export function stand(s: State): void {
  s.player.x = data.layout.counter.stand_x;
  s.player.y = data.layout.counter.stand_y;
}

/** Un cliente esperando en el lugar `i` de la fila. */
export function waiting(s: State, i: number, cat: 'firewood' | 'meat', wants: number): Customer {
  const c = makeCustomer(s, data, queueSlotX(data, i), 'waiting', cat);
  c.scarf = false;
  c.wants = wants;
  s.customers.push(c);
  return c;
}
