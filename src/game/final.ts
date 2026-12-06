// Escena final: un solo paso, la cinemática. Su duración la da la película (src/cinematica), no un reloj del juego: aquí
// solo se sabe si está en curso, cómo empieza y qué deja al terminar (o al saltarla). Lógica pura (sin Phaser ni DOM).
//
//   iniciarFinal       al caer el jefe (src/arena/bucle.ts) y al recargar a media película (reanudarAlCargar)
//   terminarFinal      al acabar o saltar la película (src/arena/cinematica.ts): el mundo queda terminado
import { guardarCartaFinal, idCartaFinal } from './cartas';
import { BANDERAS_TERMINADO, PASO_FINAL, type BanderasFinal, type PasoFinal } from './narrativa/final';
import type { GameData, State } from './tipos';

/** Banderas del mundo: todas con la partida terminada; ninguna antes (la película tapa el mundo mientras dura). */
export function banderasFinal(state: State): BanderasFinal | null {
  return state.arena.terminado ? { ...BANDERAS_TERMINADO } : null;
}

/** El paso en curso ('cinematica') o null si no hay escena. */
export function pasoActual(state: State): PasoFinal | null {
  return state.mode === 'final' && state.final ? state.final.paso : null;
}

/**
 * PUNTO DE ENTRADA DE LA ESCENA FINAL. Idempotente: no repite la escena ni el evento, y con la partida terminada solo
 * devuelve al juego. La película la abre src/arena/cinematica.ts al ver el modo 'final'.
 */
export function iniciarFinal(state: State): void {
  state.arena.inside = false;
  state.arena.won = true;
  if (state.arena.terminado) { state.mode = 'play'; return; }
  if (state.final) return;
  state.mode = 'final';
  state.player.moving = false;
  state.final = { paso: PASO_FINAL };
  state.events.push({ t: 'final_inicio' });
}

/**
 * Al cargar: una partida ganada y sin terminar (se cerró a media película, o un guardado de antes de la película) la
 * empieza otra vez desde el principio. Un guardado viejo con la carta del jefe abierta en pantalla la cierra: esa carta
 * ya no se lee, queda en el diario. Devuelve si relanzó la escena.
 */
export function reanudarAlCargar(state: State, data: GameData): boolean {
  if (!state.arena.won || state.arena.terminado) return false;
  if (state.mode === 'card' && state.cards.open !== null && state.cards.open === idCartaFinal(data)) {
    state.cards.open = null;
    state.mode = 'play';
  }
  if (state.mode !== 'play') return false;
  iniciarFinal(state);
  return true;
}

/** Al despertar de la escena el jugador está junto a la lumbre del puesto (la salida de la base). */
function alDespertar(state: State, data: GameData): void {
  state.player.x = data.layout.player.start[0];
  state.player.y = data.layout.player.start[1];
  state.player.face = 1;
  state.player.moving = false;
}

/**
 * Fin de la película (acabó o se saltó): la partida queda terminada, el jugador junto a la lumbre, sin clientes, y la
 * carta del jefe en el diario sin abrirse. Se vuelve directo al juego. Devuelve false si no había escena en curso.
 */
export function terminarFinal(state: State, data: GameData): boolean {
  if (state.mode !== 'final' || !state.final) return false;
  state.final = null;
  state.arena.terminado = true;
  state.mode = 'play';
  alDespertar(state, data);
  state.customers = [];
  guardarCartaFinal(state, data);
  return true;
}
