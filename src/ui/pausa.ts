// Menú de pausa (ux-v2 §6.1): Seguir, Sonido, Diario y Empezar de nuevo (mantener presionado, sin confirm() del navegador).
export interface Pausa {
  open(): void;
  close(): void;
  readonly isOpen: boolean;
  setMuted(muted: boolean): void;
}

interface Callbacks {
  onResume(): void;
  onMute(): void;
  onDiary(): void;
  onReset(): void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent.appendChild(e);
  return e;
}

export function createPausa(root: HTMLElement, holdSeconds: number, cb: Callbacks): Pausa {
  const veil = el('div', 'pause-menu', root);
  veil.hidden = true;
  veil.setAttribute('role', 'dialog');
  veil.setAttribute('aria-modal', 'true');
  veil.setAttribute('aria-label', 'Pausa');
  const box = el('div', 'pause-box', veil);
  el('h2', '', box, 'Pausa');
  const resume = el('button', 'big', box, 'Seguir');
  resume.type = 'button';
  const sound = el('button', 'big alt', box, 'Sonido: sí');
  sound.type = 'button';
  const diary = el('button', 'big alt', box, 'Diario');
  diary.type = 'button';
  const hold = el('button', 'danger', box);
  hold.type = 'button';
  const bar = el('span', 'hold-bar', hold);
  el('span', 'hold-text', hold, 'Empezar de nuevo (mantén presionado)');

  let isOpen = false;
  resume.addEventListener('click', () => cb.onResume());
  sound.addEventListener('click', () => cb.onMute());
  diary.addEventListener('click', () => cb.onDiary());

  let start = 0;
  let raf = 0;
  function tick(): void {
    const p = Math.min(1, (performance.now() - start) / (holdSeconds * 1000));
    bar.style.transform = `scaleX(${p})`;
    if (p >= 1) { cancel(); cb.onReset(); return; }
    raf = requestAnimationFrame(tick);
  }
  function cancel(): void { cancelAnimationFrame(raf); bar.style.transform = 'scaleX(0)'; }
  hold.addEventListener('pointerdown', e => { e.preventDefault(); start = performance.now(); raf = requestAnimationFrame(tick); });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) hold.addEventListener(t, cancel);

  return {
    open() { veil.hidden = false; isOpen = true; cancel(); resume.focus({ preventScroll: true }); },
    close() { veil.hidden = true; isOpen = false; cancel(); },
    get isOpen() { return isOpen; },
    setMuted(m) { sound.textContent = m ? 'Sonido: no' : 'Sonido: sí'; },
  };
}
