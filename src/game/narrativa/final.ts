// La escena final como datos: un solo paso, la cinemática (src/cinematica), y lo que el mundo deja de hacer cuando
// termina. La película no tiene texto ni reloj aquí: su duración la da el propio módulo de la película. Sin dibujo.

/** El único paso de la escena final. */
export const PASO_FINAL = 'cinematica';
export type PasoFinal = typeof PASO_FINAL;

/** Lo que el mundo deja de hacer en la partida terminada. */
export interface BanderasFinal {
  sinSaludo: boolean;
  nieve: boolean;
  sinRebrote: boolean;
  sinNiebla: boolean;
}

/** Con la partida terminada, todas encendidas y para siempre. */
export const BANDERAS_TERMINADO: Readonly<BanderasFinal> = Object.freeze({
  sinSaludo: true, nieve: true, sinRebrote: true, sinNiebla: true,
});
