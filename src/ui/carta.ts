// Vista de carta y diario en HTML (design/arte.md §5 y design/ux.md §4): el texto se escribe letra a letra,
// un toque lo completa y otro cierra. El diario (botón ✉ del HUD) permite releer y reiniciar la partida.
import type { Carta, GameData } from '../game/tipos';
import { ICONOS, icon } from './iconos';
import { dibujarRayas } from './rayas';

export interface CartasUi {
  /** Abre la carta; `instant` muestra el texto completo (releer desde el diario). */
  open(id: number, instant?: boolean): void;
  openDiary(found: number[]): void;
  readonly cardOpen: boolean;
  readonly diaryOpen: boolean;
  closeDiary(): void;
}

interface Callbacks {
  /** El jugador cerró una carta recién encontrada: se reanuda el juego. */
  onCardClosed(): void;
  onDiaryClosed(): void;
  onReset(): void;
}

/** Clases de voz del velo: la letra (`voz-*`) y, para el demonio y la falsa, las hojas que siguen moviéndose. */
export function claseVoz(c: { voz: string; falsa?: boolean }): string {
  return `voz-${c.falsa ? 'tu falsa' : c.voz}${c.voz === 'bosque' || c.falsa ? ' hojas' : ''}`;
}

/** Separa las marcas de la firma ("[conejito]", "[conejito orejas abajo]", "[bufanda]") del texto que se escribe. */
export function partesFirma(firma: string, falsa: boolean): { conejo: boolean; orejasAbajo: boolean; bufanda: boolean; texto: string } {
  const conejo = firma.includes('[conejito');
  return {
    conejo,
    orejasAbajo: conejo && (falsa || firma.includes('orejas abajo')),
    bufanda: firma.includes('[bufanda'),
    texto: firma.replace(/\[[^\]]*\]/g, '').trim(),
  };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent?.appendChild(e);
  return e;
}

export function createCartasUi(root: HTMLElement, data: GameData, cb: Callbacks): CartasUi {
  const ui = data.layout.ui;

  // ---- Carta ----
  const veil = el('div', 'card-veil', root);
  veil.hidden = true;
  veil.setAttribute('role', 'dialog');
  veil.setAttribute('aria-modal', 'true');
  const paper = el('div', 'paper', veil);
  paper.tabIndex = -1;
  const head = el('div', 'paper-head', paper);
  const headText = el('span', '', head);
  const tally = el('span', 'paper-tally', head);
  const heading = el('h2', 'paper-title', paper);
  heading.id = 'paper-title';
  veil.setAttribute('aria-labelledby', 'paper-title');
  const body = el('p', 'paper-body', paper);
  // Dos tramos: lo escrito y lo que falta (invisible), para que el papel no cambie de alto mientras se escribe.
  const shownEl = el('span', 'shown', body);
  const restEl = el('span', 'rest', body);
  const sign = el('div', 'paper-sign', paper);
  const hint = el('div', 'paper-hint', veil, 'toca para continuar');
  // Hojas que se mueven en la pausa cuando la carta es del bosque o imita tu letra (narrativa-v3, pendiente 13).
  const leaves = el('div', 'leaves', veil);
  for (let i = 0; i < 4; i++) el('i', '', leaves);

  let timer = 0;
  let full = '';
  let shown = 0;
  let typing = false;
  let openedAt = 0;
  let fromDiary = false;
  let current: Carta | null = null;

  function finishTyping(): void {
    window.clearTimeout(timer);
    typing = false;
    shown = full.length;
    shownEl.textContent = full;
    restEl.textContent = '';
    veil.dataset.complete = 'true';
    sign.hidden = false;
    hint.hidden = false;
  }

  function typeNext(): void {
    if (shown >= full.length) { finishTyping(); return; }
    shown++;
    shownEl.textContent = full.slice(0, shown);
    restEl.textContent = full.slice(shown);
    const ch = full[shown - 1];
    const pause = ch === '.' ? ui.type_pause_s * 1000 : 0;
    timer = window.setTimeout(typeNext, 1000 / ui.type_cps + pause);
  }

  function renderSign(c: Carta): void {
    sign.textContent = '';
    const p = partesFirma(c.firma, !!c.falsa);
    if (p.conejo) {
      const rabbit = icon(p.orejasAbajo ? ICONOS.conejoOrejasAbajo : ICONOS.conejo, 2);
      rabbit.setAttribute('role', 'img');
      rabbit.setAttribute('aria-label', 'firma: un conejito');
      sign.appendChild(rabbit);
    }
    if (p.texto) {
      // Con el conejito el texto va debajo y sin raya; solo, lleva la raya de las firmas escritas.
      const linea = el('div', 'paper-sign-text', sign, p.conejo ? p.texto : `— ${p.texto}`);
      if (p.bufanda) {
        const b = icon(ICONOS.bufanda, 2);
        b.setAttribute('role', 'img');
        b.setAttribute('aria-label', 'firma: una bufanda amarilla');
        linea.appendChild(b);
      }
    }
  }

  function open(id: number, instant = false): void {
    const c = data.cartas.find(k => k.id === id);
    if (!c) return;
    current = c;
    fromDiary = instant;
    veil.hidden = false;
    veil.dataset.complete = 'false';
    veil.dataset.card = String(id);
    veil.className = `card-veil ${claseVoz(c)}`;
    headText.textContent = `Carta ${id} de ${ui.total_cards}`;
    dibujarRayas(tally, c.rayas);
    heading.textContent = c.titulo;
    full = c.texto;
    shown = 0;
    shownEl.textContent = '';
    restEl.textContent = full;
    renderSign(c);
    sign.hidden = true;
    hint.hidden = true;
    window.clearTimeout(timer); // un open encima de otro no deja dos escritores corriendo
    openedAt = performance.now();
    paper.focus({ preventScroll: true });
    if (instant) finishTyping();
    else { typing = true; timer = window.setTimeout(typeNext, 250); }
  }

  function close(): void {
    window.clearTimeout(timer);
    veil.hidden = true;
    current = null;
    if (fromDiary) { fromDiary = false; diaryBtnFocus(); } else cb.onCardClosed();
  }

  function tap(): void {
    if (veil.hidden) return;
    if (typing) { finishTyping(); return; }
    if (performance.now() - openedAt < ui.card_close_guard_s * 1000) return; // evita cerrarla con el pulgar del joystick
    close();
  }
  veil.addEventListener('pointerup', e => { e.preventDefault(); tap(); });
  veil.addEventListener('keydown', e => {
    if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); tap(); }
  });

  // ---- Diario ----
  const diary = el('div', 'diary', root);
  diary.hidden = true;
  diary.setAttribute('role', 'dialog');
  diary.setAttribute('aria-modal', 'true');
  diary.setAttribute('aria-label', 'Diario de cartas');
  const dHead = el('div', 'diary-head', diary);
  const dTitle = el('h2', '', dHead);
  const grid = el('div', 'diary-grid', diary);
  const foot = el('div', 'diary-foot', diary);
  const back = el('button', 'big', foot, 'Volver');
  back.type = 'button';
  const holdWrap = el('button', 'danger', foot);
  holdWrap.type = 'button';
  const holdBar = el('span', 'hold-bar', holdWrap);
  el('span', 'hold-text', holdWrap, 'Empezar de nuevo (mantén presionado)');

  let diaryOpen = false;
  function diaryBtnFocus(): void { (grid.querySelector('button') as HTMLElement | null)?.focus(); }

  function closeDiary(): void {
    diary.hidden = true;
    diaryOpen = false;
    cb.onDiaryClosed();
  }
  back.addEventListener('click', closeDiary);

  // Mantener presionado: la barra se llena y borra la partida (nada de confirm() del navegador).
  let holdStart = 0;
  let holdRaf = 0;
  function holdTick(): void {
    const p = Math.min(1, (performance.now() - holdStart) / (ui.reset_hold_s * 1000));
    holdBar.style.transform = `scaleX(${p})`;
    if (p >= 1) { cancelHold(); cb.onReset(); return; }
    holdRaf = requestAnimationFrame(holdTick);
  }
  function startHold(): void { holdStart = performance.now(); holdRaf = requestAnimationFrame(holdTick); }
  function cancelHold(): void { cancelAnimationFrame(holdRaf); holdBar.style.transform = 'scaleX(0)'; }
  holdWrap.addEventListener('pointerdown', e => { e.preventDefault(); startHold(); });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) holdWrap.addEventListener(t, cancelHold);

  function openDiary(found: number[]): void {
    dTitle.textContent = `Diario · ${found.length}/${ui.total_cards}`;
    grid.textContent = '';
    for (let id = 1; id <= ui.total_cards; id++) {
      const c = data.cartas.find(k => k.id === id);
      if (found.includes(id) && c) {
        const b = el('button', `slot found voz-${c.falsa ? 'tu' : c.voz}`, grid);
        b.type = 'button';
        el('b', '', b, String(id));
        el('span', '', b, c.titulo);
        b.addEventListener('click', () => open(id, true));
      } else {
        const s = el('div', 'slot locked', grid);
        s.setAttribute('aria-label', `Carta ${id}: todavía no la encuentras`);
        el('b', '', s, '?');
      }
    }
    diary.hidden = false;
    diaryOpen = true;
    cancelHold();
    (back as HTMLElement).focus({ preventScroll: true });
  }

  return {
    open, openDiary, closeDiary,
    get cardOpen() { return !veil.hidden && current !== null; },
    get diaryOpen() { return diaryOpen; },
  };
}
