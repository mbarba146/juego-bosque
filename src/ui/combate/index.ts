// Interfaz del combate en DOM: botones de dos pulgares y HUD. Módulo independiente: quien lo monte le da la vista.
import './combate.css';
import type { IdBoton } from './asignar';
import { crearBotones, type EntradaCombateUi } from './botones';
import { crearHud } from './hud';
import { cartelPausa, cuentaReanudar, pantallaCaida, textoFlotante, type OpcionesCaida } from './pantallas';
import type { VistaCombate } from './vista';

export type { EntradaCombateUi } from './botones';
export type { VistaCombate } from './vista';
export { asignarBoton } from './asignar';
export { SonidoCombate } from './sonido';

export interface OpcionesUiCombate {
  /** Combates jugados: tras 3 se quitan las etiquetas de los botones. */
  combatesJugados: number;
  /** Textos de los botones (vienen de data/*.json). */
  etiquetas: Record<IdBoton, string>;
  rayasTotal: number;
  /** El jugador toca el botón de pausa del HUD. */
  onPausa(): void;
}

export interface UiCombate {
  mostrar(): void;
  ocultar(): void;
  /** rodar y frasco: true una sola vez por pulsación; disparar: mientras se mantiene. */
  leerEntrada(): EntradaCombateUi;
  pintar(vista: VistaCombate): void;
  pantallaCaida(o: Omit<OpcionesCaida, 'host'>): () => void;
  textoFlotante(texto: string, estiloLetra?: 'normal' | 'letra-perfecta' | 'susurro'): HTMLElement;
  cuentaReanudar(onFin: () => void): () => void;
  /** Cartel de pausa pedida por el jugador (suelta los botones); al tocarlo llama a `onSeguir`. Devuelve cómo quitarlo. */
  cartelPausa(onSeguir: () => void): () => void;
  destruir(): void;
}

export function crearUiCombate(root: HTMLElement, opciones: OpcionesUiCombate): UiCombate {
  const caja = document.createElement('div');
  caja.className = 'cb-ui';
  caja.hidden = true;
  root.appendChild(caja);
  const hud = crearHud(caja, opciones.rayasTotal, opciones.onPausa);
  const botones = crearBotones(caja, { combatesJugados: opciones.combatesJugados, etiquetas: opciones.etiquetas });
  return {
    mostrar() { caja.hidden = false; },
    ocultar() { caja.hidden = true; botones.soltar(); },
    leerEntrada: () => botones.leer(),
    pintar(v) { hud.pintar(v); botones.pintar(v); },
    pantallaCaida: o => pantallaCaida({ ...o, host: caja }),
    textoFlotante: (t, e) => textoFlotante(caja, t, e),
    cuentaReanudar: f => cuentaReanudar(caja, f),
    cartelPausa(onSeguir) { botones.soltar(); return cartelPausa(root, { titulo: 'PAUSA', seguir: 'Toca para seguir' }, onSeguir); },
    destruir() { botones.destruir(); caja.remove(); },
  };
}
export { cartelPausa, pantallaCaida, textoFlotante, cuentaReanudar } from './pantallas';
