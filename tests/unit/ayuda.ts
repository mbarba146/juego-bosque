// Ayudantes de las pruebas unitarias: datos reales del juego y partidas armadas a mano.
import balance from '../../data/balance.json';
import cartas from '../../data/cartas.json';
import layout from '../../data/mundo_layout.json';
import { newState } from '../../src/game/estado';
import { step } from '../../src/game/step';
import type { Balance, Carta, GameData, Input, Layout, State } from '../../src/game/tipos';

export const data: GameData = {
  balance: balance as unknown as Balance,
  cartas: cartas.cartas as Carta[],
  layout: layout as unknown as Layout,
};

export const NO_INPUT: Input = { dx: 0, dy: 0 };

/** Partida nueva sin árboles, animales ni clientes: cada prueba coloca solo lo que necesita. */
export function emptyState(seed = 7): State {
  const s = newState(data, seed);
  s.trees = [];
  s.animals = [];
  s.customers = [];
  s.spawnT = 1e9; // que no lleguen clientes solos
  return s;
}

/** Corre n pasos con la misma entrada. */
export function run(state: State, n: number, input: Input = NO_INPUT): void {
  for (let i = 0; i < n; i++) step(state, input, data);
}

export function circle(id: string): [number, number] {
  return data.layout.upgrade_circles[id];
}
