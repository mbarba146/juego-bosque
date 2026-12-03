// Interfaz del monte (zona 5): los botones de dos pulgares de la arena (Rodar, Disparar y Frasco, los mismos de
// src/ui/combate) SIN la barra del jefe, más la barra de vida, stamina y cartuchos para la tercera fila del HUD.
import '../combate/combate.css';
import './monte.css';
import type { IdBoton } from '../combate/asignar';
import { crearBotones, type EntradaCombateUi } from '../combate/botones';
import { pantallaCaida, textoFlotante, type OpcionesCaida } from '../combate/pantallas';
import type { VistaCombate } from '../combate/vista';
import { crearBarraMonte, type BarraMonte } from './barra';

export { vistaDeMonte, etiquetaBarra } from './vista';
export { crearBarraMonte } from './barra';
export type { BarraMonte } from './barra';

export interface OpcionesUiMonte {
  /** Textos de los botones (vienen de data/*.json: `ui.arena_labels`). */
  etiquetas: Record<IdBoton, string>;
  /** Primera entrada: los botones llevan su etiqueta. Después se quitan, como en los tres primeros combates. */
  primeraVez: boolean;
  /** Fila del HUD donde va la barra (la tercera). Si falta, la barra va dentro de la capa de botones. */
  filaBarra?: HTMLElement;
  /** Texto de lector de pantalla de la barra. */
  etiquetaBarra?(v: VistaCombate): string;
}

export interface UiMonte {
  mostrar(): void;
  ocultar(): void;
  /** rodar y frasco: true una sola vez por pulsación; disparar: mientras se mantiene. */
  leerEntrada(): EntradaCombateUi;
  pintar(vista: VistaCombate): void;
  /** Quita las etiquetas de los botones (pasados los 2,5 s de la primera entrada). */
  quitarEtiquetas(): void;
  pantallaCaida(o: Omit<OpcionesCaida, 'host'>): () => void;
  textoFlotante(texto: string, estiloLetra?: 'normal' | 'letra-perfecta' | 'susurro'): HTMLElement;
  readonly barra: BarraMonte;
  destruir(): void;
}

export function crearUiMonte(root: HTMLElement, o: OpcionesUiMonte): UiMonte {
  const caja = document.createElement('div');
  caja.className = 'cb-ui mt-ui';
  caja.hidden = true;
  root.appendChild(caja);
  const botones = crearBotones(caja, { combatesJugados: o.primeraVez ? 0 : 3, etiquetas: o.etiquetas });
  const barra = crearBarraMonte(o.filaBarra ?? caja, o.etiquetaBarra);
  return {
    barra,
    mostrar() { caja.hidden = false; barra.mostrar(); },
    ocultar() { caja.hidden = true; barra.ocultar(); botones.soltar(); },
    leerEntrada: () => botones.leer(),
    pintar(v) { barra.pintar(v); botones.pintar(v); },
    quitarEtiquetas() { caja.querySelectorAll('.cb-btn').forEach(b => b.classList.add('sin-etiqueta')); },
    pantallaCaida: x => pantallaCaida({ ...x, host: caja }),
    textoFlotante: (t, e) => textoFlotante(caja, t, e),
    destruir() { botones.destruir(); barra.destruir(); caja.remove(); },
  };
}
