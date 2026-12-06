// La película final dentro de la partida. Al caer el jefe (o al volver a una partida que se cerró a media película)
// pausa Phaser, abre la capa (src/render/cinematica_capa.ts) y la hace sonar con el sintetizador del juego; al acabar o
// al saltarla deja el mundo terminado (terminarFinal), lo guarda, reanuda Phaser y vuelve directo al juego, sin
// pantallas con texto. Mientras dura, el juego no simula ni dibuja y sus entradas no hacen nada (la capa se lleva los
// toques y el modo 'final' no avanza). Con el teléfono de lado la película espera, como el juego.
import type { Game } from 'phaser';
import { pasoActual, terminarFinal } from '../game/final';
import type { GameData, State } from '../game/tipos';
import { abrirPelicula, precargarPelicula, type CapaPelicula, type FaseCapa } from '../render/cinematica_capa';
import { crearSonidoCine, type ConfigSonidoCine, type SalidaJuego } from '../ui/audio_cine';

export interface DepsPelicula {
  game: Game;
  app: HTMLElement;
  data: GameData;
  estado(): State;
  sonido: SalidaJuego;
  cfgSonido: ConfigSonidoCine;
  /** Teléfono de lado (el mismo aviso que bloquea el juego). */
  deLado: MediaQueryList;
  guardar(): void;
  /** Ya de vuelta en el mundo terminado. */
  alVolver(): void;
}

/** Lo que lee el gancho de pruebas (en todos los builds): la película y si Phaser está en pausa. */
export interface InfoPelicula {
  activa: boolean;
  fase: FaseCapa | null;
  /** Instante y duración de la película en ms (0 hasta que corre). */
  t: number;
  duracion: number;
  phaserPausado: boolean;
  phaserDormido: boolean;
}

/** Solo en desarrollo y en el build de un solo archivo (gancho `__pelicula`). */
export interface ControlPelicula {
  velocidad(v: number): void;
  ir(ms: number): void;
  /** Marcas que sonaron de verdad en la última película. */
  oidas(): string[];
}

export interface PeliculaJuego {
  /** Hay película en pantalla (también mientras se apaga el HUD y sube el blanco). */
  readonly activa: boolean;
  /** Al caer el jefe: transición desde la arena; `desmontar` se llama con la pantalla ya tapada. */
  desdeArena(desmontar: () => void): void;
  /** Si la partida está a media película (recargó), Phaser ya corre y no hay capa, la abre desde P0.1 sin transición. */
  revisar(): void;
  info(): InfoPelicula;
  readonly control: ControlPelicula;
}

export function crearPeliculaJuego(d: DepsPelicula): PeliculaJuego {
  let capa: CapaPelicula | null = null;
  let oidas: readonly string[] = [], corria = false;
  // Pausa: el juego no simula ni dibuja (pause) y su requestAnimationFrame se detiene (sleep). Al volver, el bucle
  // se despierta solo si corría antes (en las pruebas guiadas puede estar dormido a propósito).
  const pausarPhaser = (): void => {
    if (!d.game.isPaused) corria = d.game.loop.running;
    d.game.pause();
    d.game.loop.sleep();
  };
  const reanudarPhaser = (): void => { d.game.resume(); if (corria) d.game.loop.wake(); };
  const segunLado = (): void => {
    const p = capa?.pelicula();
    if (p && d.deLado.matches) p.pausar();
    else if (p && p.pausada()) p.reproducir();
  };
  d.deLado.addEventListener('change', segunLado);

  function abrir(hudMs: number, blancoMs: number, tapar: () => void): void {
    const sonido = crearSonidoCine(d.sonido, d.cfgSonido);
    oidas = sonido.oidas;
    capa = abrirPelicula({
      app: d.app, hudMs, blancoMs,
      alTapar() { tapar(); pausarPhaser(); },
      alEmpezar() { sonido.empezar(); segunLado(); },
      alSonido: id => sonido.marca(id),
      alTerminar() {
        sonido.terminar();
        capa = null;
        terminarFinal(d.estado(), d.data);
        reanudarPhaser();
        d.guardar();
        d.alVolver();
      },
    });
  }

  return {
    get activa() { return capa !== null; },
    desdeArena(desmontar) {
      if (capa) { desmontar(); return; }
      precargarPelicula().catch(() => { /* la capa lo reintenta y, si falla, deja el mundo terminado */ });
      abrir(d.data.layout.ui.pelicula.hud_ms, d.data.layout.ui.pelicula.blanco_ms, desmontar);
    },
    revisar() {
      // Con Phaser aún arrancando no se podría dormir su bucle: main.ts lo vuelve a pedir cuando ya corre.
      if (capa || !d.game.isRunning || pasoActual(d.estado()) === null) return;
      pausarPhaser();
      abrir(0, 0, () => {});
    },
    info() {
      const p = capa?.pelicula() ?? null;
      return {
        activa: capa !== null, fase: capa?.fase() ?? null, t: p?.tiempo() ?? 0, duracion: p?.duracion ?? 0,
        phaserPausado: d.game.isPaused, phaserDormido: !d.game.loop.running,
      };
    },
    control: {
      velocidad(v) { capa?.pelicula()?.ajustar({ velocidad: v }); },
      ir(ms) { capa?.pelicula()?.ir(ms); },
      oidas: () => [...oidas],
    },
  };
}
