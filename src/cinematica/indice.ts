// API pública de la cinemática. El HTML de revisión (y después el juego) importan solo de aquí.
//
//   const cine = crearCinematica(canvas);
//   cine.alTerminar(saltada => { … });
//   cine.reproducir();
//
// Para láminas de la película entera:
//   node scripts/cine-lamina.mjs --modulo src/cinematica/indice.ts --ficha pelicula --t 96000,99000 --salida <png>
//   node scripts/cine-lamina.mjs --modulo src/cinematica/indice.ts --plano P3.8 --p 0,0.5,1 --salida <png>
export type { AmbienteId, Lienzo, Plano } from './nucleo/tipos';
export { ALTO, ANCHO, SEGURA_Y0, SEGURA_Y1 } from './nucleo/tipos';
export { crearLienzo } from './nucleo/bufer';
export { PLANOS } from './planos/indice';
export { DURACION_MS, TIEMPOS, plano, tiempoDe, type SalidaCine, type Tiempo } from './planos/tiempos';
export { AJUSTES, encuadrar, golpe, pan, sacudida, seguir } from './tiempo/camara';
export {
  FICHAS, LINEA, crearLinea, cuadro, duracionTotal, inicioDe, pintar, planoEn, sonidosEntre,
  type Estado, type LineaTiempo, type OpcionesTiempo,
} from './tiempo/linea_tiempo';
export { ajuste, crearCinematica, type Cinematica, type OpcionesCine } from './tiempo/reproductor';
export { ANILLO, SALTAR_MS, anillo, crearSaltar, type Saltar } from './tiempo/saltar';
export { destello, radioTotal, velo, vinetaRecuerdo } from './tiempo/transiciones';
