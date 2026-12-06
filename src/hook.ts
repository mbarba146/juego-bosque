// What a check can read and drive: the one-shot's game-state hook, so a
// one-shot's scripted runs carry over when it grows into this layout. A canvas
// shows nothing to page snapshots, so Playwright drives the game through here.
//
//   window.game         scene, state, press(code), hold(code, on), joystick(dx, dy), step(n, draw), cinematica; with
//                       the core loop marked (loop()), events too
//   window.GAME_CLOCK   a clock a check may inject before the game starts
//   window.GAME_AUDIO   an AudioContext a check may inject
//   ?manual=1           the loop does not run; only step() moves the game (no en el build publicado)
//   ?scene=<name>       start in that scene
//   ?seed=<n>           the seed, instead of data/config.json's
//
// Players never see any of it. window.game is set once the game can be driven; a library that
// starts after the page loads (Phaser, PixiJS) sets it then, and until then window.game is the
// canvas (an element's id is a window property), so a check waits for window.game.step.

/** The hook the checks call, as window.game. */
export interface GameHook {
  readonly scene: string;
  readonly state: unknown;
  /** The key (a KeyboardEvent.code) goes down for one step. */
  press(code: string): void;
  /** The key is held down, or let go. */
  hold(code: string, on: boolean): void;
  /** Pone el joystick virtual en (dx, dy), cada eje de -1 a 1, hasta que se llame de nuevo (0, 0 lo suelta). */
  joystick(dx: number, dy: number): void;
  /** Runs n steps of the game, then draws unless draw is false. */
  step(n?: number, draw?: boolean): void;
  /** The core loop's log: the loop() steps (act, result, reward). A check empties it after each step. */
  readonly events?: unknown[];
  /** El estado del combate dentro de la arena (null fuera de ella). Con la arena activa, step(n) avanza n pasos de combate. */
  readonly combate?: unknown;
  /**
   * La película final (también en dist/): si está en pantalla, su fase ('sale' mientras se apaga el HUD, 'blanco',
   * 'pelicula'), su instante y su duración en ms, y si el juego de Phaser está en pausa y con el bucle dormido.
   */
  readonly cinematica?: {
    activa: boolean; fase: string | null; t: number; duracion: number; phaserPausado: boolean; phaserDormido: boolean;
  };
  /** Solo en desarrollo y en el build de un solo archivo: gana la pelea de inmediato. Nunca existe en dist/. */
  __vencerJefe?(): void;
  /** Solo en desarrollo y en el build de un solo archivo: velocidad e instante (ms) de la película y las marcas que sonaron. */
  __pelicula?: { velocidad(v: number): void; ir(ms: number): void; oidas(): string[] };
  /** Solo en desarrollo y en el build de un solo archivo: coloca al jugador en (x, y) del mundo (sirve para entrar al monte). */
  __colocar?(x: number, y: number): void;
  /** Solo en desarrollo y en el build de un solo archivo: fija la vida de un oso (por su id). */
  __vidaOso?(id: string, vida: number): void;
  /** Solo en desarrollo y en el build de un solo archivo: pone la ventisca en esa fase desde su inicio. */
  __racha?(fase: 'calma' | 'aviso' | 'racha'): void;
  /** Solo en desarrollo y en el build de un solo archivo: cuántas texturas tiene el juego sin contar los textos cacheados (para probar que no crecen por cuadro). */
  __texturas?(): number;
}

/** A clock in seconds. */
export interface Clock {
  now(): number;
}

declare global {
  interface Window {
    game?: GameHook;
    GAME_CLOCK?: Clock;
    GAME_AUDIO?: AudioContext;
  }
}

/** The address options. */
export const params = new URLSearchParams(location.search);

/**
 * True when ?manual=1 is in the address: the loop does not run. Solo en desarrollo y en el build de un solo archivo
 * (el de las pruebas): en el sitio publicado un enlace con ?manual=1 no congela el juego (análisis de seguridad S1, B3).
 */
export const manual = (import.meta.env.DEV || import.meta.env.MODE === 'single') && params.get('manual') === '1';

/** The clock a check injected, else the page's own. */
export const clock: Clock = window.GAME_CLOCK ?? { now: () => performance.now() / 1000 };

/** The seed from ?seed=, else the fallback. */
export function seedFrom(fallback: number): number {
  return Number(params.get('seed')) || fallback;
}

let compartido: AudioContext | null = null;

/** An AudioContext a check injected, else the game's single one (created on first use, from a gesture). */
export function audioContext(): AudioContext {
  return window.GAME_AUDIO ?? (compartido ??= new AudioContext());
}

/** Puts the hook on window.game. */
export function install(hook: GameHook): void {
  window.game = hook;
}
