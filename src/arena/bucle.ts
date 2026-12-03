// Bucle de la arena dentro de la partida: entrar por el portón, correr la pelea, caer o vencer y volver al mundo.
// Une la lógica del combate (src/game/combate), su escena (montar.ts) y su interfaz (src/ui/combate) con la partida.
import './integracion.css';
import type { Game } from 'phaser';
import combateJson from '../../data/combate.json';
import {
  enterArena, fallInArena, iniciarFinal, mejorasCombate, semillaArena, winArena,
} from '../game/arena';
import { entregarCartaFinal } from '../game/cartas';
import { cargarConfig } from '../game/combate/config';
import type { EstadoCombate, EventoCombate, Resultado } from '../game/combate/tipos';
import { textos } from '../game/narrativa/textos';
import type { GameData, State } from '../game/tipos';
import { audioContext } from '../hook';
import { crearUiCombate, SonidoCombate, type UiCombate } from '../ui/combate';
import { formaAviso, iconoAtaque } from './iconos_ataque';
import { montarArena, type ArenaMontada } from './montar';

export interface DepsArena {
  game: Game;
  app: HTMLElement;
  data: GameData;
  estado(): State;
  /** Joystick de la mitad izquierda (y teclado). */
  leerMovimiento(): { dx: number; dy: number };
  /** Teclas y toques de las pruebas: rodar y frasco valen una sola vez por lectura, disparar mientras se mantiene. */
  leerTeclas(): { rodar: boolean; frasco: boolean; disparar: boolean };
  /** Suelta o limita el joystick según estemos o no dentro de la arena. */
  joystick: { limitarIzquierda(on: boolean): void; release(): void };
  manual: boolean;
  /** La partida no debe avanzar ahora: teléfono de lado o app en pausa. */
  bloqueado(): boolean;
  silenciado(): boolean;
  guardar(): void;
}

export interface BucleArena {
  /** Hay una pelea montada. */
  activa(): boolean;
  /** Intenta entrar (la entrada pagada y el portón cruzado ya se comprobaron). */
  entrar(): boolean;
  /** Estado del combate, o null fuera de la arena. */
  combate(): EstadoCombate | null;
  /** Avanza `n` pasos de combate (modo manual). */
  paso(n: number): void;
  /** La página se oculta: la pelea se pausa. */
  pausarPorSalida(): void;
  /** El jugador vuelve: cuenta de reanudar y sigue. */
  reanudarConCuenta(): void;
  /** Ayuda de pruebas: termina la pelea como victoria. */
  vencer(): void;
  /** Si el mundo debe redibujarse tras volver (modo manual). */
  readonly volvioAlMundo: { n: number };
}

/** Estilo de letra de cada línea de la pelea (el nombre viene de data/textos.json). */
const ESTILO_LETRA: Record<string, 'normal' | 'letra-perfecta' | 'susurro'> = {
  perfecta: 'letra-perfecta', perfecta_se_tuerce: 'letra-perfecta', temblorosa: 'susurro',
};
/** Líneas cuya letra se tuerce un poco (la misma familia que la perfecta, inclinada). */
const SE_TUERCE = new Set(['perfecta_se_tuerce']);

/** Un texto suelto sobre el mundo (el despertar, la línea de la cabaña): aparece, se queda `segundos` y se va. */
export function mostrarTexto(app: HTMLElement, texto: string, segundos: number, clase?: string): void {
  const t = document.createElement('div');
  t.className = clase ? `despertar ${clase}` : 'despertar';
  t.setAttribute('role', 'status');
  t.textContent = texto;
  app.appendChild(t);
  requestAnimationFrame(() => t.classList.add('on'));
  window.setTimeout(() => { t.classList.remove('on'); window.setTimeout(() => t.remove(), 700); }, segundos * 1000);
}

export function crearBucleArena(d: DepsArena): BucleArena {
  const cfg = cargarConfig(combateJson);
  let arena: ArenaMontada | null = null;
  let ui: UiCombate | null = null;
  let sonido: SonidoCombate | null = null;
  let cancelarCuenta: (() => void) | null = null;
  let quitarCartel: (() => void) | null = null; // pausa pedida con el botón del HUD
  let terminando = false;
  const volvioAlMundo = { n: 0 };

  const crearSonido = (): SonidoCombate | null => {
    try {
      const ac = audioContext(); // el mismo contexto que ya desbloqueó el primer toque
      if (ac.state === 'suspended') void ac.resume();
      const s = new SonidoCombate(ac, { formaDe: id => formaAviso(cfg, id) });
      s.setMuted(d.silenciado());
      return s;
    } catch {
      return null; // sin audio: la pelea sigue igual
    }
  };

  /** Una línea de la pelea (entrada, cambio de fase) sobre el campo, con el momento tal como lo nombra data/textos.json. */
  function decir(momento: string): void {
    const l = textos().pelea.lineas.find(x => x.momento === momento);
    if (l && l.texto && ui) {
      const caja = ui.textoFlotante(l.texto, ESTILO_LETRA[l.letra] ?? 'normal');
      if (SE_TUERCE.has(l.letra)) caja.classList.add('se-tuerce');
    }
  }

  const eventos = {
    evento(e: EventoCombate): void {
      sonido?.evento(e);
      if (e.t === 'cambio_fase') decir(`fase${e.fase}`);
      if (e.t === 'confesion') decir(`rendicion${e.linea}`);
    },
  };

  function desmontar(): void {
    cancelarCuenta?.();
    cancelarCuenta = null;
    quitarCartel?.();
    quitarCartel = null;
    arena?.destruir();
    arena = null;
    ui?.destruir();
    ui = null;
    d.app.classList.remove('en-arena');
    d.joystick.limitarIzquierda(false);
    d.game.scene.wake('mundo');
    volvioAlMundo.n++;
    terminando = false;
  }

  function despertar(): void {
    mostrarTexto(d.app, textos().caida.despertar, d.data.layout.ui.wake_text_s);
  }

  /** Botón de pausa del HUD: la pelea se detiene hasta que el jugador toca el cartel; entonces vuelve la cuenta 3·2·1. */
  function pausarConBoton(): void {
    if (!arena || !ui || terminando || quitarCartel) return;
    cancelarCuenta?.();
    cancelarCuenta = null;
    arena.pausar();
    quitarCartel = ui.cartelPausa(() => { quitarCartel = null; reanudarConCuenta(); });
  }

  function reanudarConCuenta(): void {
    if (!arena || !ui || terminando || quitarCartel) return; // con el cartel de pausa puesto se sigue pausado
    arena.pausar(); // durante la cuenta la pelea sigue quieta
    cancelarCuenta?.();
    cancelarCuenta = ui.cuentaReanudar(() => { cancelarCuenta = null; arena?.reanudar(); });
  }

  function alTerminar(resultado: Resultado, ultimoAtaque: string | null): void {
    if (terminando || !arena || !ui) return;
    terminando = true;
    arena.pausar();
    const st = d.estado();
    if (resultado === 'caida') {
      // La caída cuenta al perder (decisión 27): se confirma y se guarda ya, no al acabar la pantalla de caída.
      // Si la app se cierra durante la animación, la partida ya la tiene; onFin solo desmonta.
      fallInArena(st, d.data);
      d.guardar();
      ui.pantallaCaida({
        palabra: textos().caida.palabra,
        icono: iconoAtaque(cfg, ultimoAtaque),
        onFin: () => {
          desmontar();
          despertar();
        },
      });
      return;
    }
    // Victoria: se confirma y se guarda ya (como la caída). La carta queda entregada y abierta en el guardado, pero su
    // evento card_open espera dormido con el mundo: la arena sigue montada mientras la escena la disuelve (hojas y
    // el papel sobre la nieve) y solo entonces se desmonta, se despierta el mundo y se abre la carta una sola vez.
    winArena(st, d.data);
    if (!entregarCartaFinal(st, d.data)) iniciarFinal(st);
    d.guardar();
    const espera = d.data.layout.ui.victory_hold_ms;
    // Fuera del bucle de dibujo de Phaser: no se quita una escena desde su propio update.
    window.setTimeout(desmontar, espera);
  }

  return {
    volvioAlMundo,
    activa: () => arena !== null,
    combate: () => arena?.estado() ?? null,
    entrar() {
      const st = d.estado();
      if (arena || !enterArena(st, d.data)) return false;
      d.app.classList.add('en-arena');
      d.joystick.limitarIzquierda(true);
        d.game.scene.sleep('mundo');
      const caja = crearUiCombate(d.app, { combatesJugados: st.arena.deaths, etiquetas: d.data.layout.ui.arena_labels, rayasTotal: cfg.jefe.rayas, onPausa: pausarConBoton });
      ui = caja;
      caja.mostrar();
      sonido ??= crearSonido();
      if (sonido) sonido.setMuted(d.silenciado());
      // La entrada de la interfaz se junta con la del teclado y la de las pruebas.
      const unida: UiCombate = {
        ...caja,
        leerEntrada() {
          const u = caja.leerEntrada(), k = d.leerTeclas();
          return { rodar: u.rodar || k.rodar, disparar: u.disparar || k.disparar, frasco: u.frasco || k.frasco };
        },
      };
      arena = montarArena({
        juego: d.game, cfg, mejoras: mejorasCombate(st, d.data), semilla: semillaArena(st), ui: unida,
        sonido: eventos, leerJoystick: d.leerMovimiento, alTerminar, manual: d.manual, bloqueado: d.bloqueado,
      });
      decir('entrada');
      return true;
    },
    paso(n) {
      for (let i = 0; i < n && arena && !terminando; i++) arena.paso(1);
    },
    pausarPorSalida() {
      // Si salía en mitad de la cuenta, la cuenta se cancela: no debe reanudar la pelea detrás del cartel.
      cancelarCuenta?.();
      cancelarCuenta = null;
      arena?.pausar();
    },
    reanudarConCuenta,
    vencer() {
      if (!arena) return;
      arena.estado().resultado = 'victoria';
      arena.paso(2);
    },
  };
}
