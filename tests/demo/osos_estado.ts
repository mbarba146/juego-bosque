// Estado del monte armado a mano para la demo (sin cargar el juego entero).
import layout from '../../data/mundo_layout.json';
import type { ConfigCombate } from '../../src/game/combate/tipos';
import type { GameData } from '../../src/game/tipos';
import { crearMonte } from '../../src/game/osos/monte';
import type { ConfigOsos, EstadoMonte } from '../../src/game/osos/tipos';

export function crearMonteDemo(osos: ConfigOsos, combate: ConfigCombate): EstadoMonte {
  return crearMonte({ osos, combate, layout } as unknown as GameData);
}
