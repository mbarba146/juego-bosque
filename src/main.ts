// La página: une la lógica (src/game), el dibujo en Phaser (src/render) y la interfaz en DOM (src/ui).
// Implementa design/spec-maqueta.md. Lo que leen las pruebas está en hook.ts.
import * as Phaser from 'phaser';
import balance from '../data/balance.json';
import cartasJson from '../data/cartas.json';
import combateJson from '../data/combate.json';
import textosJson from '../data/textos.json';
import config from '../data/config.json';
import layout from '../data/mundo_layout.json';
import ososJson from '../data/osos.json';
import { cruzaPortal } from './game/arena';
import { beginResume, closeCard } from './game/cartas';
import { reanudarAlCargar } from './game/final';
import { cargarConfig } from './game/combate/config';
import { newState } from './game/estado';
import { cargarConfigOsos } from './game/osos/config';
import { MAX_SAVE_CHARS, SAVE_BACKUP_KEY, SAVE_KEY, deserialize, respaldarV2Original, serialize } from './game/guardado';
import { STEP } from './game/rules';
import { skipCelebration } from './game/zonas';
import { step } from './game/step';
import type { Balance, Carta, GameData, GameEvent, Input, Layout, State } from './game/tipos';
import { audioContext, clock, install, manual, params, seedFrom } from './hook';
import { crearBucleArena, mostrarTexto, type BucleArena } from './arena/bucle';
import { crearPeliculaJuego, type PeliculaJuego } from './arena/cinematica';
import { textos } from './game/narrativa/textos';
import { crearLetrero } from './arena/letrero';
import { iconoDeForma } from './arena/iconos_ataque';
import { eventosDelMonte } from './render/monte_eventos';
import { SonidoOsos } from './render/osos/sonido_osos';
import { SonidoCombate } from './ui/combate';
import { pantallaCaida } from './ui/combate/pantallas';
import { gananciaPorDistancia } from './ui/audio_distancia';
import { crearUiMonte, etiquetaBarra, vistaDeMonte } from './ui/monte';
import { MundoScene, type RenderBridge } from './render/escena';
import { Sonido } from './ui/audio';
import { cargarSonidoCine } from './ui/audio_cine';
import { createCartasUi } from './ui/carta';
import { createHud } from './ui/hud';
import { createInicio } from './ui/inicio';
import { createJoystick } from './ui/joystick';
import { createPausa } from './ui/pausa';

// ---- Datos: todo valor de juego viene de data/*.json ---------------------------------------
const data: GameData = {
  balance: balance as unknown as Balance,
  cartas: cartasJson.cartas as Carta[],
  layout: layout as unknown as Layout,
  osos: cargarConfigOsos(ososJson),
  combate: cargarConfig(combateJson),
};

const app = document.querySelector<HTMLElement>('#app')!;
const world = document.querySelector<HTMLElement>('#world')!;

// ---- Guardado (clave bosque.save.v2, ux.md §5) ----------------------------------------------
let resetting = false;
// Las pruebas guiadas (?manual=1) son deterministas y no guardan; con ?persist=1 sí cargan y guardan (pruebas del guardado).
const persist = !manual || params.get('persist') === '1';
function loadSave(): State | null {
  if (!persist) return null; // las pruebas guiadas son deterministas: ni cargan ni guardan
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
    } else {
      respaldarV2Original(text, localStorage); // el v2 se migra a v3: el original queda a salvo antes del primer guardado
    }
    return s;
  } catch {
    return null;
  }
}

const saved = loadSave();
let state: State = saved ?? newState(data, seedFrom(config.seed));
// Cerró el juego a media película final: se repite desde el principio (la abre `pelicula` al entrar a jugar).
reanudarAlCargar(state, data);
let lastSavedTick = state.tick;
let lastSaveAt = -1e9;
let persistAsked = false;
let saveFailed = false;

function save(): void {
  if (!persist || resetting) return;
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
// La pelea, la película final y el letrero del portón se crean cuando existe el juego de Phaser (más abajo).
let bucle: BucleArena | null = null;
let pelicula: PeliculaJuego | null = null;
let letrero: ReturnType<typeof crearLetrero> | null = null;

function currentInput(): Input {
  if (joy.input.dx || joy.input.dy) return joy.input;
  if (hookJoy.dx || hookJoy.dy) return hookJoy;
  const k = (a: string, b: string): number => (keys.has(a) || keys.has(b) ? 1 : 0);
  return { dx: k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), dy: k('ArrowDown', 'KeyS') - k('ArrowUp', 'KeyW') };
}

/** Lo que mueve el paso: en el monte suma rodar, disparar y frasco (botones o teclado); en la caída, un toque para saltarla. */
function entradaDelPaso(): Input {
  const base = currentInput();
  if (state.mode === 'caido') { const r = saltarCaida; saltarCaida = false; return { dx: 0, dy: 0, rodar: r }; }
  if (!monteMostrado) return base;
  const u = uiMonte.leerEntrada();
  const k = (...c: string[]): boolean => { const on = c.some(x => taps.has(x)); for (const x of c) taps.delete(x); return on; };
  return {
    dx: base.dx, dy: base.dy,
    rodar: u.rodar || k('ShiftLeft', 'ShiftRight'),
    frasco: u.frasco || k('KeyQ'),
    disparar: u.disparar || keys.has('Space') || taps.has('Space'),
  };
}

// ---- Sonido ------------------------------------------------------------------------------------
const sound = new Sonido(config.volume.value, { cfg: config.audio.distancia, mostrador: data.layout.counter });
sound.muted = state.settings.muted;
const unlock = (): void => sound.start();
addEventListener('pointerup', unlock);

// ---- Interfaz --------------------------------------------------------------------------------------
let viewZoom = 1;
const hud = createHud(app, data, {
  onDiary: openDiary,
  onPause: openPause,
  onSkip() { skipCelebration(state, data); },
});
hud.setMuted(state.settings.muted);

// ---- El monte (zona 5): botones, barra, pantalla de caída y sonido de los osos --------------------
const textoOso = textosJson.oso;
let monteMostrado = false;
let saltarCaida = false;
let caidaVista = false;
let etiquetasQuitadas = state.monte.entradaVista;
let sonidoOsos: SonidoOsos | null = null;
let sonidoJugador: SonidoCombate | null = null;
const uiMonte = crearUiMonte(app, {
  etiquetas: data.layout.ui.arena_labels,
  primeraVez: !state.monte.entradaVista,
  filaBarra: hud.fila3,
  etiquetaBarra: v => etiquetaBarra(v, textoOso.barra),
});

/** Muestra u oculta la interfaz del monte según el estado, pinta la barra y monta la pantalla de caída. */
function syncMonteUi(): void {
  const m = state.monte;
  // Solo se ve jugando: con el diario, una carta, la pausa o la caída abiertos la capa se oculta (y suelta los punteros).
  const dentro = m.dentro && !(bucle?.activa() ?? false) && (state.mode === 'play' || state.mode === 'resume');
  if (dentro !== monteMostrado) {
    monteMostrado = dentro;
    if (dentro) {
      uiMonte.mostrar();
      if (!m.entradaVista) mostrarTexto(app, textoOso.entrada, data.osos.monte.aviso_entrada_ms / 1000, 'aviso-monte'); // el aviso de la primera entrada
    } else uiMonte.ocultar();
    if (!(bucle?.activa() ?? false)) joy.limitarIzquierda(dentro); // dos pulgares: el joystick solo vive a la izquierda
    else if (!dentro) uiMonte.ocultar();
  }
  if (dentro) {
    uiMonte.pintar(vistaDeMonte(m.jugador, data.combate));
    if (m.entradaVista && !etiquetasQuitadas) { etiquetasQuitadas = true; uiMonte.quitarEtiquetas(); }
  }
  if (state.mode === 'caido' && !caidaVista) {
    caidaVista = true;
    joy.release();
    const forma = m.ultimaCaida?.ataque === 'embestida' ? 'franja' : m.ultimaCaida?.ataque === 'zarpazo' ? 'cono' : 'circulo';
    pantallaCaida({ palabra: textoOso.caida.palabra, linea: textoOso.caida.disculpa, icono: iconoDeForma(forma), host: app, onFin: () => { saltarCaida = true; } });
  } else if (state.mode !== 'caido' && caidaVista) {
    caidaVista = false;
    const c = m.ultimaCaida;
    const perdida = c && c.monedas > 0 ? textoOso.caida.perdida.replace('{monedas}', String(c.monedas)) : textoOso.caida.perdida_sin_monedas;
    mostrarTexto(app, `${textoOso.caida.despertar} ${perdida}`, data.layout.ui.wake_text_s);
  }
}

/** Sonido de los osos y del jugador en el monte, con el AudioContext compartido (se crea al primer evento del monte). */
function asegurarSonidoOsos(): boolean {
  if (sonidoOsos) return true;
  try {
    const ac = audioContext();
    if (ac.state === 'suspended') void ac.resume();
    sonidoOsos = new SonidoOsos(ac, { ganancia: gananciaPorDistancia, lleno_px: data.osos.sonido.lleno_px, silencio_px: data.osos.sonido.silencio_px });
    sonidoJugador = new SonidoCombate(ac, {});
    sonidoOsos.setMuted(state.settings.muted);
    sonidoJugador.setMuted(state.settings.muted);
    return true;
  } catch { return false; } // sin audio: el juego sigue igual
}

/** Los eventos del monte de un cuadro con el estado ya actualizado (el reloj de los pasos va aparte, en `relojMonte`). */
function sonarMonte(events: GameEvent[]): void {
  const es = eventosDelMonte(events);
  if (es.length === 0 || !asegurarSonidoOsos()) return;
  for (const e of es) if (e.t === 'disparo' || e.t === 'rodada' || e.t === 'golpe_jugador' || e.t === 'esquiva_perfecta' || e.t === 'sin_stamina') sonidoJugador?.evento(e);
  sonidoOsos?.eventos(es, state.monte, 0);
}

/** Cada cuadro dentro del monte, haya o no eventos: avanza el reloj de los pasos de los osos en acecho. */
function relojMonte(dtMs: number): void {
  if (!state.monte.dentro || !asegurarSonidoOsos()) return;
  sonidoOsos?.eventos([], state.monte, dtMs);
}
queueMicrotask(() => pausaMenu.setMuted(state.settings.muted));

const cartas = createCartasUi(app, data, {
  onCardClosed() {
    closeCard(state, data);
    joy.release(); // el joystick arranca suelto después de leer
    save();
  },
  onDiaryClosed() {
    joy.release();
    if (fromPause) { fromPause = false; state.mode = 'pause'; pausaMenu.open(); return; }
    beginResume(state, data);
  },
  onReset() {
    try { const t = localStorage.getItem(SAVE_KEY); if (t) localStorage.setItem(SAVE_BACKUP_KEY, t); localStorage.removeItem(SAVE_KEY); } catch { /* sin almacenamiento */ }
    resetting = true;
    location.reload();
  },
});

let fromPause = false;
function openPause(): void {
  if (screen !== 'play' || state.mode !== 'play') return;
  state.mode = 'pause';
  joy.release();
  pausaMenu.open();
  hud.update(state, data); // el cartel PAUSA sale en el mismo cuadro (petición del remate visual)
}

function openDiary(): void {
  if (screen !== 'play' || (state.mode !== 'play' && state.mode !== 'pause')) return;
  if (state.mode === 'pause') { fromPause = true; pausaMenu.close(); }
  state.mode = 'diary';
  joy.release();
  cartas.openDiary(state.cards.found);
}

const pausaMenu = createPausa(app, data.layout.ui.reset_hold_s, {
  onResume() { pausaMenu.close(); joy.release(); beginResume(state, data); save(); },
  onMute: () => toggleMute(),
  onDiary: () => openDiary(),
  onReset() {
    try { const t = localStorage.getItem(SAVE_KEY); if (t) localStorage.setItem(SAVE_BACKUP_KEY, t); localStorage.removeItem(SAVE_KEY); } catch { /* sin almacenamiento */ }
    resetting = true;
    location.reload();
  },
});

function toggleMute(): void {
  state.settings.muted = !state.settings.muted;
  sound.setMuted(state.settings.muted);
  sonidoOsos?.setMuted(state.settings.muted);
  sonidoJugador?.setMuted(state.settings.muted);
  hud.setMuted(state.settings.muted);
  pausaMenu.setMuted(state.settings.muted);
  save();
}

const inicio = createInicio(app, saved !== null, startPlay);
function startPlay(): void {
  inicio.hide();
  sound.start();
  screen = 'play';
  openPendingCard();
}
/** Carta pendiente al reanudar: abre su vista (también con ?scene=play, que se salta el título). A media película, la película. */
function openPendingCard(): void {
  if (state.mode === 'card' && state.cards.open !== null) cartas.open(state.cards.open);
  pelicula?.revisar();
}
if (screen === 'play') { inicio.hide(); openPendingCard(); }

// Salir de la página: guardar, soltar el joystick y pedir un toque para seguir (ux.md §5.2).
const pausa = createInicio(app, true, () => {
  screen = 'play';
  sound.start();
  if (state.mode === 'arena') bucle?.reanudarConCuenta(); // la pelea sigue tras su propia cuenta
  else if (state.mode === 'play') beginResume(state, data); // la cuenta de reanudar también al volver de otra app (ux-v2 §1.4)
});
pausa.hide();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    save();
    joy.release();
    bucle?.pausarPorSalida(); // dentro de la pelea todo se pausa
    if (screen === 'play' && !pelicula?.activa) { screen = 'paused'; pausa.show('Toca para seguir'); } // la película se pausa sola
  }
});
addEventListener('pagehide', save);

addEventListener('keydown', e => {
  if (e.code === 'Enter' || e.code === 'Space') { if (screen === 'title') startPlay(); }
  if (!e.repeat) {
    keys.add(e.code);
    if ((bucle?.activa() || state.monte.dentro) && (e.code === 'KeyQ' || e.code.startsWith('Shift'))) taps.add(e.code); // rodar y frasco: un toque
  }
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
  sound.events(events, state.player);
  sonarMonte(events);
  for (const e of events) {
    if (e.t === 'card_open') {
      joy.release();
      cartas.open(e.id);
      save(); // lo más valioso: una carta nunca se pierde
    } else if (e.t === 'oso_caida') {
      save(); // la caída por oso se guarda al instante (decisión 27)
    } else if (e.t === 'buy' || e.t === 'final_inicio') {
      save();
      // La cabaña recién comprada dice su línea (con la partida terminada, nada).
      if (e.t === 'buy' && e.id === 'cabana' && !state.arena.terminado) {
        mostrarTexto(app, textos().puerta.cabana.linea_al_comprar, data.layout.ui.wake_text_s);
      }
      if (e.t === 'buy' && e.id === 'escopeta') mostrarTexto(app, textoOso.escopeta_comprada, data.layout.ui.wake_text_s);
    }
  }
}

// ---- Bucle: paso fijo, el tiempo de cuadro se limita --------------------------------------------
let acc = 0;
const landscape = matchMedia('(orientation: landscape) and (max-height: 500px) and (pointer: coarse)');
function advance(dt: number): void {
  if (screen !== 'play' || landscape.matches) return;
  acc += dt;
  while (acc >= STEP) { step(state, entradaDelPaso(), data, STEP); acc -= STEP; }
  syncMonteUi();
  relojMonte(dt * 1000);
  hud.update(state, data);
  letrero?.update(state);
  if (cruzaPortal(state, data)) bucle?.entrar();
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
let mundoListo: MundoScene | null = null;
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
    mundoListo = scene;
    // En modo manual el bucle de Phaser duerme (loop.sleep() detiene el requestAnimationFrame y ni salir ni volver a la
    // página lo despierta: pause/resume solo ajustan el reloj); solo step() mueve el juego. Lo comprueba arena_tiempo_real.spec.ts.
    if (manual) scene.game.loop.sleep();
    queueMicrotask(() => { if (screen === 'play') pelicula?.revisar(); }); // ready() llega antes de que arranque el bucle
    install({
      get scene() { return screen === 'title' ? 'title' : state.mode; },
      get state() { return state; },
      press(code) { taps.add(code); },
      hold(code, on) { if (on) keys.add(code); else keys.delete(code); },
      joystick(dx, dy) { hookJoy.dx = dx; hookJoy.dy = dy; },
      step(n = 1, draw = true) {
        if (screen === 'title' && (taps.has('Enter') || taps.has('Space'))) startPlay();
        if (bucle?.activa()) { // dentro de la pelea: n pasos de combate (rodar y frasco valen un solo paso)
          bucle.paso(n);
          taps.clear();
          if (draw) game.step(performance.now(), 1000 / 60);
          return;
        }
        for (let i = 0; i < n; i++) {
          if (screen === 'play' && !landscape.matches) { step(state, entradaDelPaso(), data, STEP); syncMonteUi(); relojMonte(STEP * 1000); }
          if (cruzaPortal(state, data) && bucle?.entrar()) { taps.clear(); if (draw) game.step(performance.now(), 1000 / 60); return; }
        }
        taps.clear();
        hud.update(state, data);
        letrero?.update(state);
        if (draw && !pelicula?.activa) scene.drawNow(); // con la película, Phaser en pausa no dibuja
      },
      get combate() { return bucle?.combate() ?? null; },
      get cinematica() { return pelicula?.info(); },
      // Ayuda de pruebas: solo existe en desarrollo y en el build de un solo archivo, nunca en dist/ (decisión 12).
      ...(import.meta.env.DEV || import.meta.env.MODE === 'single' ? {
        __vencerJefe() { bucle?.vencer(); },
        __pelicula: pelicula?.control,
        __colocar(x: number, y: number) { state.player.x = x; state.player.y = y; },
        __vidaOso(id: string, vida: number) { const o = state.monte.osos.find(v => v.id === id); if (o) o.vida = vida; },
        __racha(fase: 'calma' | 'aviso' | 'racha') { state.monte.ventisca.fase = fase; state.monte.ventisca.t = 0; },
        __texturas() { return mundoListo?.textures.getTextureKeys().filter(k => !k.startsWith('txt:')).length ?? 0; }, // sin los textos: textKey los cachea por frase
      } : {}),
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

pelicula = crearPeliculaJuego({
  game, app, data, estado: () => state, sonido: sound, cfgSonido: cargarSonidoCine(config.audio.cine), deLado: landscape,
  guardar: save, alVolver() { joy.release(); hud.update(state, data); },
});
bucle = crearBucleArena({
  game, app, data,
  estado: () => state,
  leerMovimiento: () => currentInput(),
  leerTeclas() {
    const k = (...c: string[]): boolean => { const on = c.some(x => taps.has(x)); for (const x of c) taps.delete(x); return on; };
    return { rodar: k('ShiftLeft', 'ShiftRight'), frasco: k('KeyQ'), disparar: keys.has('Space') || taps.has('Space') };
  },
  joystick: joy,
  manual,
  bloqueado: () => landscape.matches || screen !== 'play',
  silenciado: () => state.settings.muted,
  guardar: save,
  alVencer: desmontar => (pelicula ? pelicula.desdeArena(desmontar) : desmontar()),
});
letrero = crearLetrero(app, data, () => {
  const v = mundoListo?.cameras.main.worldView;
  return v ? { x: v.x, y: v.y, w: v.width, h: v.height } : null;
}, () => game.canvas?.getBoundingClientRect() ?? null);

addEventListener('resize', () => {
  const v = viewMetrics();
  viewZoom = v.zoom;
  game.scale.setZoom(v.zoom);
  game.scale.resize(v.W, v.H);
});

// Guardado periódico por si el navegador cierra la pestaña sin avisar.
setInterval(() => { if (state.tick !== lastSavedTick) save(); }, data.layout.ui.save_interval_s * 1000);
