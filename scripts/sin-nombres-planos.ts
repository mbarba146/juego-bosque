// Los nombres cortos de los planos (segunda columna de FILAS en src/cinematica/planos/tiempos.ts) son solo para el panel
// de revisión: el juego no los lleva. Al compilar el juego (vite.config.ts) se vacían en el código de ese archivo, sin
// tocarlo en disco; la película no los usa (solo el id, la duración y la salida). Si el archivo cambia de forma y ya no
// se vacía ninguno, el build falla en vez de publicarlos. Lo vigila tests/unit/cinematica_juego.test.ts.

/** Una fila de FILAS hasta su nombre: `['P3.8', 'El apretón'` (el nombre, entre comillas simples, es el grupo vaciado). */
const FILA = /(\[\s*'P\d+\.\d+'\s*,\s*)'(?:[^'\\\n]|\\.)*'/g;

/** El módulo cuyo código se transforma (rutas de Windows o de POSIX, con o sin consulta de Vite). */
export const TIEMPOS_TS = /[\\/]src[\\/]cinematica[\\/]planos[\\/]tiempos\.ts(\?.*)?$/;

/** El código con el nombre de cada plano cambiado por ''; y cuántos cambió. */
export function vaciarNombres(codigo: string): { codigo: string; vaciados: number } {
  let vaciados = 0;
  const salida = codigo.replace(FILA, (_fila, inicio: string) => { vaciados++; return `${inicio}''`; });
  return { codigo: salida, vaciados };
}
