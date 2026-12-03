// HUD en HTML sobre el canvas (design/ux-v2.md §6): fila 1 fija (monedas, carga, cartas, pausa) y fila 2 contextual
// (hora pico, combo, empleados, arena; máximo dos a la vez) precedida de la tira de la tienda, siempre visible. También: el cartel de hora pico, el indicador de
// pausa con su cuenta de tres puntos (§1) y la celebración al abrir una zona (§3).
// Texto nítido, env(safe-area-inset-*) en el CSS y botones reales de 44 pt.
import { arenaRemaining, arenaStatus, entryCost } from '../game/arena';
import { totalCost } from '../game/mejoras';
import { workingCount } from '../game/empleados';
import { derive } from '../game/estado';
import { rushRemaining } from '../game/rush';
import { resumenTienda, type ResumenTienda } from '../game/tira';
import type { Category, GameData, State } from '../game/tipos';
import config from '../../data/config.json';
import { ICONOS, icon } from './iconos';

export interface Hud {
  update(state: State, data: GameData): void;
  pop(kind: 'coins' | 'wood' | 'cards'): void;
  /** Centro del icono de monedas en píxeles del juego (para las monedas que vuelan). */
  coinTarget(gameScale: number): { x: number; y: number } | null;
  setMuted(muted: boolean): void;
  /** Tercera fila: solo la barra del monte (vida, stamina y cartuchos) vive aquí. */
  readonly fila3: HTMLElement;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent?.appendChild(e);
  return e;
}

interface Callbacks {
  onDiary(): void;
  onPause(): void;
  /** Un toque durante la celebración de una zona (para saltarla). */
  onSkip(): void;
}

export function createHud(root: HTMLElement, data: GameData, cb: Callbacks): Hud {
  const ui = data.layout.ui;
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
  const meatIcon = icon(ICONOS.carne, 1);
  carryPill.appendChild(meatIcon);
  const meatNum = el('span', 'num', carryPill);
  const capNum = el('span', 'cap', carryPill);

  const cardsBtn = el('button', 'pill btn', hud);
  cardsBtn.type = 'button';
  cardsBtn.appendChild(icon(ICONOS.sobre, 2));
  const cardsNum = el('span', 'num', cardsBtn);
  const dot = el('i', 'dot', cardsBtn);
  dot.hidden = true;
  cardsBtn.addEventListener('click', cb.onDiary);

  const pauseBtn = el('button', 'pill btn sq', hud);
  pauseBtn.type = 'button';
  pauseBtn.setAttribute('aria-label', 'Pausa');
  pauseBtn.appendChild(icon(ICONOS.pausa, 2));
  pauseBtn.addEventListener('click', cb.onPause);

  // Fila 2: píldoras contextuales (máximo dos).
  const row2 = el('div', 'hud2', root);
  // Tira de la tienda (plan-v3 §1b): siempre visible, sin toques. Fila, un separador y lo que falta (o ✓).
  const tira = el('div', 'pill tira', row2);
  tira.setAttribute('role', 'status');
  tira.appendChild(icon(ICONOS.persona, 2));
  const tiraFila = el('span', 'num', tira);
  el('i', 'sep', tira);
  const tiraOk = el('span', 'ok', tira, '✓');
  tiraOk.setAttribute('aria-hidden', 'true');
  const tiraCat: Record<Category, { grupo: HTMLElement; num: HTMLElement }> = { firewood: mkFalta(ICONOS.tronco), meat: mkFalta(ICONOS.carne) };
  const tiraBang = el('span', 'bang', tira);
  tiraBang.setAttribute('aria-hidden', 'true');
  function mkFalta(rows: string[]): { grupo: HTMLElement; num: HTMLElement } {
    const grupo = el('span', 'falta', tira);
    grupo.appendChild(icon(rows, 2));
    const num = el('span', 'num', grupo);
    return { grupo, num };
  }
  let tiraPrev: ResumenTienda | null = null;
  const rushPill = el('div', 'pill small rush', row2);
  rushPill.appendChild(icon(ICONOS.campana, 2));
  const rushTxt = el('span', 'num', rushPill);
  const rushBar = el('span', 'bar', rushPill);
  const rushFill = el('i', '', rushBar);
  const comboPill = el('div', 'pill small combo', row2);
  const comboTxt = el('span', 'num', comboPill);
  const comboBar = el('span', 'bar', comboPill);
  const comboFill = el('i', '', comboBar);
  const staffPill = el('div', 'pill small', row2);
  staffPill.appendChild(icon(ICONOS.empleado, 2));
  const staffTxt = el('span', 'num', staffPill);
  const arenaPill = el('div', 'pill small', row2);
  arenaPill.appendChild(icon(ICONOS.puerta, 2));
  const arenaTxt = el('span', 'num', arenaPill);

  // Fila 3: la barra del monte (osos-v3 §3.4); vacía fuera de la zona 5.
  const row3 = el('div', 'hud3', root);

  // Cartel de la hora pico y su resumen.
  const banner = el('div', 'banner', root);
  banner.hidden = true;

  // Indicador de pausa y cuenta de reanudar (tres puntos).
  const pausePill = el('div', 'pause-pill', root);
  pausePill.hidden = true;
  pausePill.setAttribute('role', 'status');
  const pauseIco = icon(ICONOS.pausa, 2);
  pausePill.appendChild(pauseIco);
  const pauseWord = el('span', '', pausePill, 'PAUSA');
  const dots = el('span', 'dots', pausePill);
  const dotEls = [0, 1, 2].map(() => el('i', '', dots));
  dots.hidden = true;

  // Celebración al abrir una zona.
  const cine = el('div', 'cine', root);
  cine.hidden = true;
  el('div', 'cine-bar top', cine);
  el('div', 'cine-bar bottom', cine);
  const cineTitle = el('div', 'cine-title', cine);
  const cineName = el('div', 'cine-name', cineTitle);
  const cineSub = el('div', 'cine-sub', cineTitle);
  const cineChips = el('div', 'cine-chips', cine);
  el('div', 'cine-skip', cine, 'toca para saltar');
  cine.addEventListener('pointerup', e => { e.preventDefault(); cb.onSkip(); });
  const toast = el('div', 'toast', root);
  toast.hidden = true;
  let toastTimer = 0;
  let lastZone = 0;
  let wasZone = false;

  const live = el('div', 'sr-only', root);
  live.setAttribute('aria-live', 'polite');

  const pills: Record<string, HTMLElement> = { coins: coinsPill, wood: carryPill, cards: cardsBtn };
  let lastCards = -1;
  let unread = false;
  let resumeTotal = 0;
  const seenPill = new Set<string>();
  let lastPhase = '';

  const setText = (e: HTMLElement, t: string): void => { if (e.textContent !== t) e.textContent = t; };
  const mmss = (s: number): string => `0:${String(Math.ceil(s)).padStart(2, '0')}`;

  // Ícono de 16 px de cada ficha de "lo nuevo", elegido por palabra clave (ux-v2 §3.5).
  function iconoDeFicha(f: string): string[] {
    const t = f.toLowerCase();
    if (/animal|jabal|oso/.test(t)) return ICONOS.conejo;
    if (/carne/.test(t)) return ICONOS.carne;
    if (/empleado|contrat/.test(t)) return ICONOS.empleado;
    if (/rbol/.test(t)) return ICONOS.tronco;
    return ICONOS.sobre;
  }

  /** La palabra de una categoría: la primera del nombre de su primer recurso ("leña de pino" → "leña"). */
  function palabraDe(cat: Category): string {
    const r = Object.values(data.balance.resources).find(x => x.category === cat);
    return (r?.label ?? cat).split(' ')[0];
  }

  function updateTira(state: State): void {
    const r = resumenTienda(state, data);
    const tx = config.tira;
    setText(tiraFila, String(r.fila));
    const falta = r.nivel !== 'ok';
    tiraOk.hidden = falta;
    tira.dataset.nivel = r.nivel;
    for (const cat of ['firewood', 'meat'] as Category[]) {
      const g = tiraCat[cat];
      g.grupo.hidden = r.falta[cat] <= 0;
      setText(g.num, `×${r.falta[cat]}`);
      // Cuando un número sube, da un salto corto (sin sonido).
      if (tiraPrev && r.falta[cat] > tiraPrev.falta[cat]) { g.num.classList.remove('pop'); void g.num.offsetWidth; g.num.classList.add('pop'); }
    }
    setText(tiraBang, r.nivel === 'critico' ? '!!' : r.nivel === 'urge' ? '!' : '');
    tiraBang.hidden = r.nivel !== 'urge' && r.nivel !== 'critico';
    const partes = (['firewood', 'meat'] as Category[]).filter(c => r.falta[c] > 0).map(c => `${palabraDe(c)} ${r.falta[c]}`);
    let txt = `${tx.etiqueta}: ${tx.en_fila.replace('{n}', String(r.fila))}. `;
    txt += falta ? `${tx.falta} ${partes.join(', ')}` : tx.nada_falta;
    if (r.nivel === 'urge') txt += `. ${tx.urge}`;
    if (r.nivel === 'critico') txt += `. ${tx.critico}`;
    if (tira.getAttribute('aria-label') !== txt) tira.setAttribute('aria-label', txt);
    tiraPrev = r;
  }

  function featureChips(zone: number): string[] {
    return ui.zone_features[`zone_${zone}`] ?? [];
  }

  function updateCine(state: State): void {
    const c = state.celebration;
    const on = state.mode === 'zone' && c !== null;
    cine.hidden = !on;
    if (on && c) {
      if (lastZone !== c.zone) {
        lastZone = c.zone;
        const z = data.balance.zones[`zone_${c.zone}`];
        cineName.textContent = z.name.toUpperCase();
        cineSub.textContent = `Zona ${c.zone} de 6`;
        cineChips.textContent = '';
        for (const f of featureChips(c.zone)) {
          const chip = el('span', 'chip', cineChips);
          chip.appendChild(icon(iconoDeFicha(f), 2));
          chip.appendChild(document.createTextNode(f));
        }
      }
      const t = c.t;
      cineTitle.classList.toggle('on', t >= ui.zone_pan_end_s + 0.2 && t < ui.zone_hold_end_s);
      [...cineChips.children].forEach((ch, i) => ch.classList.toggle('on', t >= ui.zone_hold_end_s - 1.2 + i * 0.15 && t < ui.zone_hold_end_s));
      cine.classList.toggle('can-skip', t >= ui.zone_skip_guard_s);
    }
    // Al terminar (o saltar) la celebración, "lo nuevo" se queda 2,5 s como un aviso pequeño bajo el HUD.
    if (wasZone && !on) {
      toast.textContent = featureChips(lastZone).join(' · ');
      toast.hidden = toast.textContent === '';
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => { toast.hidden = true; }, ui.feature_toast_s * 1000);
    }
    wasZone = on;
  }

  return {
    fila3: row3,
    update(state, data) {
      const stats = derive(state, data);
      const res = data.balance.resources;
      const wood = state.carry.filter(i => res[i].category === 'firewood').length;
      const meat = state.carry.length - wood;
      setText(coinsNum, String(state.coins));
      coinsPill.setAttribute('aria-label', `Monedas: ${state.coins}`);
      setText(woodNum, String(wood));
      // La carga solo muestra carne cuando ya hay animales (ux-v2 §6.2: la Linde solo tiene leña).
      const showMeat = state.world.deepest >= 2 || meat > 0;
      meatIcon.hidden = !showMeat;
      meatNum.hidden = !showMeat;
      setText(meatNum, String(meat));
      setText(capNum, `/${stats.capacity}`);
      carryPill.classList.toggle('full', state.carry.length >= stats.capacity);
      carryPill.setAttribute('aria-label', `Carga: ${wood} leña, ${meat} carne, de ${stats.capacity}`);
      const found = state.cards.found.length;
      setText(cardsNum, `${found}/${ui.total_cards}`);
      cardsBtn.setAttribute('aria-label', `Diario: ${found} de ${ui.total_cards} cartas`);
      if (found !== lastCards) {
        if (lastCards >= 0) { unread = true; live.textContent = `Carta ${found} de ${ui.total_cards} encontrada`; }
        lastCards = found;
      }
      if (state.mode === 'diary') unread = false;
      dot.hidden = !unread;

      // Fila 2: la tira de la tienda siempre; después, por prioridad: Arena > Hora pico > Combo > Empleados; máximo dos.
      updateTira(state);
      const cand: [string, HTMLElement, boolean][] = [];
      const a = arenaStatus(state, data);
      cand.push(['arena', arenaPill, a === 'payable' || a === 'open']);
      cand.push(['rush', rushPill, state.rush.phase === 'warning' || state.rush.phase === 'active']);
      cand.push(['combo', comboPill, state.combo.n >= 2]);
      const staff = workingCount(state, data);
      cand.push(['staff', staffPill, staff.total > 0]);
      let shown = 0;
      for (const [name, pill, want] of cand) {
        const on = want && shown < 2;
        if (on) shown++;
        if (on && pill.hidden !== false && !seenPill.has(name)) {
          seenPill.add(name);
          pill.classList.remove('pop'); void pill.offsetWidth; pill.classList.add('pop');
        }
        pill.hidden = !on;
      }
      const r = state.rush;
      setText(rushTxt, r.phase === 'warning' ? '¡Hora pico!' : mmss(rushRemaining(state, data)));
      rushFill.style.transform = `scaleX(${r.phase === 'active' ? 1 - r.t / data.balance.rush.duration_s : 1 - r.t / data.balance.rush.warning_s})`;
      setText(comboTxt, `x${state.combo.n}`);
      comboPill.classList.toggle('big', state.combo.n >= 5);
      comboFill.style.transform = `scaleX(${Math.max(0, 1 - state.combo.t / data.balance.rush.combo.decay_s)})`;
      setText(staffTxt, `${staff.working}/${staff.total}`);
      // Píldora de la entrada: lo pagado de lo que cuesta (recursos reales, nunca monedas) o "Abierta".
      setText(arenaTxt, a === 'open' ? 'Abierta' : `${totalCost(entryCost(state, data)) - arenaRemaining(state, data)}/${totalCost(entryCost(state, data))}`);

      // Cartel de hora pico (1,5 s) y resumen (2,5 s).
      let text = '';
      if (r.phase === 'warning' && r.t < ui.banner_s) text = '¡HORA PICO!';
      if (r.phase === 'summary' && r.last) text = `Atendiste ${r.last.served} · Propinas +${r.last.tips} · Mejor combo x${r.last.best}`;
      banner.hidden = text === '';
      setText(banner, text);
      if (r.phase !== lastPhase) { lastPhase = r.phase; banner.classList.toggle('summary', r.phase === 'summary'); }

      // Pausa: el mundo desaturado, "PAUSA" con ícono y, al reanudar, tres puntos que se llenan.
      const paused = state.mode === 'card' || state.mode === 'diary' || state.mode === 'pause';
      const resuming = state.mode === 'resume';
      root.classList.toggle('paused', paused);
      root.classList.toggle('modo-carta', state.mode === 'card');
      pausePill.hidden = !(paused || resuming);
      dots.hidden = !resuming;
      pauseIco.hidden = resuming;
      pauseWord.hidden = resuming;
      if (resuming) {
        resumeTotal = Math.max(resumeTotal, state.resumeT);
        const done = Math.floor((1 - state.resumeT / (resumeTotal || 1)) * 3 + 1e-6);
        dotEls.forEach((d, i) => d.classList.toggle('on', i < done));
      } else resumeTotal = 0;
      root.classList.toggle('in-zone', state.mode === 'zone');
      updateCine(state);
    },
    pop(kind) {
      const p = pills[kind];
      if (!p) return;
      p.classList.remove('pop');
      void p.offsetWidth; // reinicia la animación
      p.classList.add('pop');
    },
    coinTarget(gameScale) {
      const rect = coinIcon.getBoundingClientRect();
      const world = root.querySelector('#world canvas')?.getBoundingClientRect();
      if (!world || rect.width === 0) return null;
      return { x: (rect.left + rect.width / 2 - world.left) / gameScale, y: (rect.top + rect.height / 2 - world.top) / gameScale };
    },
    setMuted(muted) {
      pauseBtn.dataset.muted = String(muted);
    },
  };
}

