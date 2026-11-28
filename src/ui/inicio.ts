// Pantalla de inicio en HTML: título y "Toca para empezar" (o "para seguir" si hay partida guardada).
// El toque (pointerup) desbloquea el audio y arranca el juego.
import { PAL } from '../render/paleta';
import { ARBOL } from '../render/matrices';
import { drawMatrix } from './iconos';

export interface Inicio {
  readonly visible: boolean;
  hide(): void;
  show(text: string): void;
}

export function createInicio(root: HTMLElement, hasSave: boolean, onStart: () => void): Inicio {
  const box = document.createElement('div');
  box.className = 'title';
  box.setAttribute('role', 'button');
  box.tabIndex = 0;
  const tree = document.createElement('canvas');
  tree.className = 'title-tree';
  drawMatrix(tree, ARBOL, PAL);
  const h1 = document.createElement('h1');
  h1.textContent = 'El bosque';
  const tap = document.createElement('p');
  tap.className = 'title-tap';
  tap.textContent = hasSave ? 'Toca para seguir' : 'Toca para empezar';
  box.append(tree, h1, tap);
  root.appendChild(box);

  let visible = true;
  const start = (): void => {
    if (!visible) return;
    visible = false;
    box.hidden = true;
    onStart();
  };
  box.addEventListener('pointerup', e => { e.preventDefault(); start(); });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } });
  return {
    get visible() { return visible; },
    hide() { visible = false; box.hidden = true; },
    show(text) { tap.textContent = text; visible = true; box.hidden = false; },
  };
}
