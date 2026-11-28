// HUD en HTML sobre el canvas (design/ux.md §0 y §1): monedas, carga, cartas y silencio.
// Texto nítido, env(safe-area-inset-*) en el CSS y botones reales de 44 pt.
import { derive } from '../game/estado';
import type { GameData, State } from '../game/tipos';
import { ICONOS, icon } from './iconos';

export interface Hud {
  update(state: State, data: GameData): void;
  pop(kind: 'coins' | 'wood' | 'cards'): void;
  /** Centro del icono de monedas en píxeles del juego (para las monedas que vuelan). */
  coinTarget(gameScale: number): { x: number; y: number } | null;
  setMuted(muted: boolean): void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  parent?.appendChild(e);
  return e;
}

export function createHud(root: HTMLElement, total: number, onDiary: () => void, onMute: () => void): Hud {
  const hud = el('div', 'hud', root);

  const coinsPill = el('div', 'pill', hud);
  coinsPill.setAttribute('role', 'status');
  const coinIcon = icon(ICONOS.moneda, 2);
  coinsPill.appendChild(coinIcon);
  const coinsNum = el('span', 'num', coinsPill);

  const carryPill = el('div', 'pill', hud);
  carryPill.setAttribute('role', 'status');
  carryPill.appendChild(icon(ICONOS.tronco, 2));
  const woodNum = el('span', 'num', carryPill);
  carryPill.appendChild(icon(ICONOS.carne, 1));
  const meatNum = el('span', 'num', carryPill);
  const capNum = el('span', 'cap', carryPill);

  const cardsBtn = el('button', 'pill btn', hud);
  cardsBtn.type = 'button';
  cardsBtn.appendChild(icon(ICONOS.sobre, 2));
  const cardsNum = el('span', 'num', cardsBtn);
  const dot = el('i', 'dot', cardsBtn);
  dot.hidden = true;
  cardsBtn.addEventListener('click', onDiary);

  const muteBtn = el('button', 'pill btn sq', hud);
  muteBtn.type = 'button';
  muteBtn.addEventListener('click', onMute);
  const muteIcon = icon(ICONOS.bocina, 2);
  muteBtn.appendChild(muteIcon);

  const live = el('div', 'sr-only', root);
  live.setAttribute('aria-live', 'polite');

  const pills: Record<string, HTMLElement> = { coins: coinsPill, wood: carryPill, cards: cardsBtn };
  let lastCards = -1;
  let unread = false;

  function setMutedIcon(muted: boolean): void {
    const next = icon(muted ? ICONOS.bocinaMuda : ICONOS.bocina, 2);
    muteBtn.replaceChild(next, muteBtn.firstChild as Node);
    muteBtn.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar');
    muteBtn.setAttribute('aria-pressed', String(muted));
  }
  setMutedIcon(false);

  return {
    update(state, data) {
      const stats = derive(state, data);
      const wood = state.carry.filter(i => i === 'wood').length;
      const meat = state.carry.length - wood;
      coinsNum.textContent = String(state.coins);
      coinsPill.setAttribute('aria-label', `Monedas: ${state.coins}`);
      woodNum.textContent = String(wood);
      meatNum.textContent = String(meat);
      capNum.textContent = `/${stats.capacity}`;
      carryPill.classList.toggle('full', state.carry.length >= stats.capacity);
      carryPill.setAttribute('aria-label', `Carga: ${wood} madera, ${meat} carne, de ${stats.capacity}`);
      const found = state.cards.found.length;
      cardsNum.textContent = `${found}/${total}`;
      cardsBtn.setAttribute('aria-label', `Diario: ${found} de ${total} cartas`);
      if (found !== lastCards) {
        if (lastCards >= 0) { unread = true; live.textContent = `Carta ${found} de ${total} encontrada`; }
        lastCards = found;
      }
      if (state.mode === 'diary') unread = false;
      dot.hidden = !unread;
    },
    pop(kind) {
      const p = pills[kind];
      if (!p) return;
      p.classList.remove('pop');
      void p.offsetWidth; // reinicia la animación
      p.classList.add('pop');
    },
    coinTarget(gameScale) {
      const r = coinIcon.getBoundingClientRect();
      const world = root.querySelector('#world canvas')?.getBoundingClientRect();
      if (!world || r.width === 0) return null;
      return { x: (r.left + r.width / 2 - world.left) / gameScale, y: (r.top + r.height / 2 - world.top) / gameScale };
    },
    setMuted: setMutedIcon,
  };
}
