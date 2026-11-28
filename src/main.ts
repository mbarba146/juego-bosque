// La página: une la lógica (src/game), el dibujo en Phaser (src/render) y la interfaz en DOM (src/ui).
// Implementa design/spec-maqueta.md. Lo que leen las pruebas está en hook.ts.
import * as Phaser from 'phaser';
import balance from '../data/balance.json';
import cartasJson from '../data/cartas.json';
import config from '../data/config.json';
import layout from '../data/mundo_layout.json';
import { closeCard } from './game/cartas';
import { newState } from './game/estado';
import { MAX_SAVE_CHARS, SAVE_BACKUP_KEY, SAVE_KEY, deserialize, serialize } from './game/guardado';
import { STEP } from './game/rules';
import { step } from './game/step';
import type { Balance, Carta, GameData, GameEvent, Input, Layout, State } from './game/tipos';
import { clock, install, manual, params, seedFrom } from './hook';
import { MundoScene, type RenderBridge } from './render/escena';
import { Sonido } from './ui/audio';
import { createCartasUi } from './ui/carta';
import { createHud } from './ui/hud';
import { createInicio } from './ui/inicio';
import { createJoystick } from './ui/joystick';

// ---- Datos: todo valor de juego viene de data/*.json ---------------------------------------
const data: GameData = {
  balance: balance as unknown as Balance,
  cartas: cartasJson.cartas as Carta[],
  layout: layout as unknown as Layout,
};

const app = document.querySelector<HTMLElement>('#app')!;
const world = document.querySelector<HTMLElement>('#world')!;

// ---- Guardado (clave bosque.save.v1, ux.md §5) ----------------------------------------------
let resetting = false;
function loadSave(): State | null {
  if (manual) return null; // las pruebas guiadas son deterministas: ni cargan ni guardan
  try {
    // ?reset=1 es una ayuda de desarrollo: en un build publicado no existe, para que un enlace
    // no pueda borrarle la partida a nadie. El borrado del jugador es el del diario (onReset).
    if (import.meta.env.DEV && params.get('reset') === '1') localStorage.removeItem(SAVE_KEY);
    const text = localStorage.getItem(SAVE_KEY);
    if (!text) return null;
    const s = deserialize(text, data); // valida todo: el almacenamiento no es de confianza
    if (!s) { // dañado, manipulado o de otra versión: se aparta y se empieza de cero
      localStorage.removeItem(SAVE_KEY);
      // La copia es solo para poder rescatar una partida; si es enorme no se guarda.
      if (text.length <= MAX_SAVE_CHARS) localStorage.setItem(SAVE_BACKUP_KEY, text);
    }
    return s;
  } catch {
    return null;
  }
}

const saved = loadSave();
let state: State = saved ?? newState(data, seedFrom(config.seed));
let lastSavedTick = state.tick;
let lastSaveAt = -1e9;
let persistAsked = false;
let saveFailed = false;

function save(): void {
  if (manual || resetting) return;
  try {
    localStorage.setItem(SAVE_KEY, serialize(state));
    lastSavedTick = state.tick;
    lastSaveAt = clock.now();
    saveFailed = false;
    if (!persistAsked) { persistAsked = true; void navigator.storage?.persist?.(); }
  } catch {
    saveFailed = true; // modo privado o cuota llena: el juego sigue
  }
  app.classList.toggle('no-save', saveFailed);
}

// ---- Pantallas: título, juego y pausa por salir de la página --------------------------------
type Screen = 'title' | 'play' | 'paused';
let screen: Screen = params.get('scene') === 'play' ? 'play' : 'title';

// ---- Entrada: joystick, teclado (desarrollo y pruebas) y el joystick del hook ----------------
const joy = createJoystick(app);
const keys = new Set<string>();
const hookJoy: Input = { dx: 0, dy: 0 };
const taps = new Set<string>();

function currentInput(): Input {
  if (joy.input.dx || joy.input.dy) return joy.input;
  if (hookJoy.dx || hookJoy.dy) return hookJoy;
  const k = (a: string, b: string): number => (keys.has(a) || keys.has(b) ? 1 : 0);
  return { dx: k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), dy: k('ArrowDown', 'KeyS') - k('ArrowUp', 'KeyW') };
}

// ---- Sonido ------------------------------------------------------------------------------------
const sound = new Sonido(config.volume.value);
sound.muted = state.settings.muted;
const unlock = (): void => sound.start();
addEventListener('pointerup', unlock);

// ---- Interfaz --------------------------------------------------------------------------------------
let viewZoom = 1;
const hud = createHud(app, data.layout.ui.total_cards, openDiary, toggleMute);
hud.setMuted(state.settings.muted);

const cartas = createCartasUi(app, data, {
  onCardClosed() {
    closeCard(state);
    joy.release(); // el joystick arranca suelto después de leer
    save();
  },
  onDiaryClosed() {
    state.mode = 'play';
    joy.release();
  },
  onReset() {
    try { const t = localStorage.getItem(SAVE_KEY); if (t) localStorage.setItem(SAVE_BACKUP_KEY, t); localStorage.removeItem(SAVE_KEY); } catch { /* sin almacenamiento */ }
    resetting = true;
    location.reload();
  },
});

function openDiary(): void {
  if (screen !== 'play' || state.mode !== 'play') return;
  state.mode = 'diary';
  joy.release();
  cartas.openDiary(state.cards.found);
}

function toggleMute(): void {
  state.settings.muted = !state.settings.muted;
  sound.setMuted(state.settings.muted);
  hud.setMuted(state.settings.muted);
  save();
}

const inicio = createInicio(app, saved !== null, startPlay);
function startPlay(): void {
  inicio.hide();
  sound.start();
  screen = 'play';
  if (state.mode === 'card' && state.cards.open !== null) cartas.open(state.cards.open); // carta pendiente al reanudar
}
if (screen === 'play') inicio.hide();

// Salir de la página: guardar, soltar el joystick y pedir un toque para seguir (ux.md §5.2).
const pausa = createInicio(app, true, () => { screen = 'play'; sound.start(); });
pausa.hide();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    save();
    joy.release();
    if (screen === 'play') { screen = 'paused'; pausa.show('Toca para seguir'); }
  }
});
addEventListener('pagehide', save);

addEventListener('keydown', e => {
  if (e.code === 'Enter' || e.code === 'Space') { if (screen === 'title') startPlay(); }
  if (!e.repeat) keys.add(e.code);
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  sound.start();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); joy.release(); });

// Gestos del navegador que molestan al jugar (ux.md §2.3).
const stop = (e: Event): void => e.preventDefault();
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, stop, { passive: false });
document.addEventListener('touchmove', e => { if (!(e.target as Element).closest('.diary-grid, .paper')) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', stop);

// ---- Eventos del paso hacia el sonido, el guardado y la interfaz -----------------------------
function onEvents(events: GameEvent[]): void {
  sound.events(events);
  for (const e of events) {
    if (e.t === 'card_open') {
      joy.release();
      cartas.open(e.id);
      save(); // lo más valioso: una carta nunca se pierde
    } else if (e.t === 'buy') save();
  }
}

// ---- Bucle: paso fijo, el tiempo de cuadro se limita --------------------------------------------
let acc = 0;
const landscape = matchMedia('(orientation: landscape) and (max-height: 500px) and (pointer: coarse)');
function advance(dt: number): void {
  if (screen !== 'play' || landscape.matches) return;
  acc += dt;
  while (acc >= STEP) { step(state, currentInput(), data, STEP); acc -= STEP; }
  hud.update(state, data);
  const nowS = clock.now();
  if (state.tick !== lastSavedTick && nowS - lastSaveAt > data.layout.ui.save_interval_s) save();
}

// ---- Phaser ---------------------------------------------------------------------------------------
function viewMetrics(): { W: number; H: number; zoom: number } {
  const r = app.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  // Cada píxel de arte ocupa un número entero de píxeles físicos (arte.md §1).
  const k = Math.max(1, Math.floor((r.width * dpr) / 270));
  return { W: Math.floor((r.width * dpr) / k), H: Math.floor((r.height * dpr) / k), zoom: k / dpr };
}
const m = viewMetrics();
viewZoom = m.zoom;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bridge: RenderBridge = {
  data,
  state: () => state,
  tick: advance,
  manual,
  reducedMotion,
  hudCoinTarget: () => hud.coinTarget(viewZoom),
  onEvents,
  hudPop: kind => hud.pop(kind),
  ready(scene) {
    if (manual) scene.game.loop.sleep(); // en modo manual solo step() mueve el juego
    install({
      get scene() { return screen === 'title' ? 'title' : state.mode; },
      get state() { return state; },
      press(code) { taps.add(code); },
      hold(code, on) { if (on) keys.add(code); else keys.delete(code); },
      joystick(dx, dy) { hookJoy.dx = dx; hookJoy.dy = dy; },
      step(n = 1, draw = true) {
        if (screen === 'title' && (taps.has('Enter') || taps.has('Space'))) startPlay();
        for (let i = 0; i < n; i++) {
          if (screen === 'play' && !landscape.matches) step(state, currentInput(), data, STEP);
        }
        taps.clear();
        hud.update(state, data);
        if (draw) scene.drawNow();
      },
    });
  },
};

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: world,
  width: m.W,
  height: m.H,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  backgroundColor: '#1a1220',
  scale: { mode: Phaser.Scale.NONE, zoom: m.zoom },
  input: { mouse: false, touch: false, keyboard: false, gamepad: false },
  audio: { noAudio: true },
  banner: false,
  fps: { target: 60 },
  scene: new MundoScene(bridge),
});

addEventListener('resize', () => {
  const v = viewMetrics();
  viewZoom = v.zoom;
  game.scale.setZoom(v.zoom);
  game.scale.resize(v.W, v.H);
});

// Guardado periódico por si el navegador cierra la pestaña sin avisar.
setInterval(() => { if (state.tick !== lastSavedTick) save(); }, data.layout.ui.save_interval_s * 1000);
