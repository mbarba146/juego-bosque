// Letrero del portón: la inscripción fija, la línea según las caídas y las rayas, anclado sobre la puerta del mundo.
// Es DOM sobre el lienzo; se coloca con la cámara del mundo (CSSOM, sin estilos en línea en el HTML).
import './integracion.css';
import { arenaStatus } from '../game/arena';
import { dist } from '../game/estado';
import { lineaPuerta, rayasPuerta } from '../game/narrativa/puerta';
import { textos } from '../game/narrativa/textos';
import type { GameData, State } from '../game/tipos';

export interface Letrero {
  update(state: State): void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent.appendChild(e);
  return e;
}

/** La línea del bosque se ve si tiene texto y la partida no está ganada: tras el final el bosque ya no escribe. */
export function mostrarLinea(texto: string, ganada: boolean): boolean {
  return texto !== '' && !ganada;
}

/** Dibuja las rayas de la puerta: manojos de cinco (cuatro trazos y uno cruzado) y sueltas. */
export function pintarRayas(caja: HTMLElement, caidas: number): void {
  caja.replaceChildren();
  const r = rayasPuerta(caidas);
  for (let m = 0; m < r.manojos; m++) {
    const g = el('span', 'raya-manojo', caja);
    for (let i = 0; i < 4; i++) el('i', 'raya', g);
  }
  if (r.sueltas > 0) {
    const g = el('span', 'raya-sueltas', caja);
    for (let i = 0; i < r.sueltas; i++) el('i', 'raya', g);
  }
  caja.dataset.total = String(r.total);
  caja.setAttribute('role', 'img');
  caja.setAttribute('aria-label', String(r.total));
}

/** `cam()` da la vista actual del mundo (x, y, ancho en px de mundo) y `lienzo()` el rectángulo del canvas en pantalla. */
export function crearLetrero(
  app: HTMLElement, data: GameData,
  cam: () => { x: number; y: number; w: number; h: number } | null,
  lienzo: () => DOMRect | null,
): Letrero {
  const caja = el('div', 'letrero-puerta', app);
  caja.hidden = true;
  const inscripcion = el('div', 'letrero-inscripcion', caja);
  const linea = el('div', 'letrero-linea', caja);
  const rayas = el('div', 'letrero-rayas', caja);
  let ultimo = '';

  return {
    update(state) {
      const [px, py] = data.layout.landmarks.arena_door;
      const v = cam(), r = lienzo();
      const cerca = state.mode === 'play' && dist(state.player.x, state.player.y, px, py) <= data.layout.landmarks.arena_sign_range;
      if (!cerca || !v || !r) { caja.hidden = true; return; }
      const t = textos();
      const l = lineaPuerta(state.arena.deaths, state.arena.cabinAt !== null, state.arena.cabinAt);
      const ganada = arenaStatus(state, data) === 'won';
      const clave = `${state.arena.deaths}|${state.arena.cabinAt}|${ganada}`;
      if (clave !== ultimo) {
        ultimo = clave;
        inscripcion.textContent = t.puerta.inscripcion;
        linea.textContent = l.texto;
        linea.hidden = !mostrarLinea(l.texto, ganada);
        linea.dataset.torcido = String(l.torcido);
        pintarRayas(rayas, state.arena.deaths);
        rayas.hidden = state.arena.deaths === 0;
      }
      caja.hidden = false;
      const k = r.width / v.w;
      const sx = r.left - app.getBoundingClientRect().left + (px - v.x) * k;
      const sy = r.top - app.getBoundingClientRect().top + (py - 64 - v.y) * k;
      const ancho = caja.offsetWidth || 220;
      const x = Math.min(Math.max(8, sx - ancho / 2), Math.max(8, app.clientWidth - ancho - 8));
      // Tope superior: nunca bajo las filas del HUD ni bajo la muesca (se mide la fila 2, o la 1 si no hay).
      // En el monte la fila 3 (vida, stamina y cartuchos) también cuenta: el letrero nunca la tapa (R2 M2).
      const hud3 = app.querySelector<HTMLElement>('.hud3');
      const hudEl = app.querySelector<HTMLElement>('.hud2:not([hidden])') ?? app.querySelector<HTMLElement>('.hud');
      const base = app.getBoundingClientRect().top;
      const visible = (e: HTMLElement | null): e is HTMLElement => !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && !e.hidden;
      const fondo = Math.max(visible(hudEl) ? hudEl.getBoundingClientRect().bottom - base : 0, visible(hud3) ? hud3.getBoundingClientRect().bottom - base : 0);
      const tope = fondo > 0 ? fondo + 8 : 8;
      caja.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(sy - caja.offsetHeight, tope))}px)`;
    },
  };
}
