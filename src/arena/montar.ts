// Monta la pelea: crea el combate, corre la lógica a paso fijo con la entrada del joystick y de la interfaz,
// pinta la interfaz y expone pausar/reanudar/paso/destruir. Sirve dentro de un Phaser.Game ya creado o con uno propio.
import * as Phaser from 'phaser';
import { crearCombate, pasoCombate } from '../game/combate/combate';
import type { ConfigCombate, EntradaCombate, EstadoCombate, EventoCombate, MejorasCombate, Resultado } from '../game/combate/tipos';
import { STEP } from '../game/rules';
import { hitStopDe } from '../render/arena/efectos';
import { ArenaScene } from '../render/arena/escena_arena';
import type { UiCombate, VistaCombate } from '../ui/combate';

export interface OpcionesMontar {
  /** Juego Phaser ya existente: se le añade la escena. Si falta, se crea uno propio dentro de `padre`. */
  juego?: Phaser.Game;
  padre?: HTMLElement;
  cfg: ConfigCombate;
  mejoras: MejorasCombate;
  semilla: number;
  ui?: UiCombate;
  sonido?: { evento(e: EventoCombate): void };
  leerJoystick(): { dx: number; dy: number };
  alTerminar(resultado: Resultado, ultimoAtaque: string | null): void;
  /** Solo avanza con `paso(n)` (pruebas). */
  manual?: boolean;
  /** Si devuelve true la lógica no avanza (teléfono de lado, app en pausa), aunque el dibujo siga. */
  bloqueado?(): boolean;
  /** Estado de partida (poses de la demo): se usa en lugar de crearCombate. */
  estadoInicial?: EstadoCombate;
}

export interface ArenaMontada {
  estado(): EstadoCombate;
  pausar(): void;
  reanudar(): void;
  /** Avanza `n` pasos de lógica de forma síncrona (con la entrada dada, o con la del joystick y la interfaz). */
  paso(n: number, entrada?: Partial<EntradaCombate>): void;
  /** Añade eventos al dibujo (poses de la demo y pruebas); no toca la lógica. */
  inyectarEventos(e: EventoCombate[]): void;
  destruir(): void;
  readonly escena: ArenaScene;
}

const SIN_ENTRADA: EntradaCombate = { dx: 0, dy: 0, rodar: false, disparar: false, frasco: false };

/** Vista de la interfaz a partir del estado (la interfaz no lee el juego). */
export function vistaDe(c: EstadoCombate, cfg: ConfigCombate): VistaCombate {
  const j = cfg.jugador, p = c.jugador, jf = cfg.jefe;
  const rem = Math.max(0, (c.jefe.vida - jf.vida_fin_pelea) / jf.vida_por_raya);
  const rayas = Math.ceil(rem - 1e-9);
  return {
    vida: p.vida, vidaMax: p.vidaMax,
    stamina: (p.stamina / j.stamina_max) * j.stamina_segmentos, staminaMax: j.stamina_segmentos,
    cartuchos: p.cartuchos, cartuchosMax: cfg.escopeta.capacidad, recargando: p.recargaMs > 0, frascos: p.frascos,
    rayasJefe: rayas, rayasTotal: jf.rayas, restoRaya: rayas === 0 ? 0 : Math.min(1, rem - (rayas - 1)),
    fase: jf.fases.find(f => f.id === c.jefe.fase)?.rotulo ?? '',
    faltaStamina: {
      rodar: Math.max(0, (j.rodada_costo - p.stamina) / j.rodada_costo),
      disparar: Math.max(0, (cfg.escopeta.costo_stamina - p.stamina) / Math.max(1, cfg.escopeta.costo_stamina)),
    },
  };
}

/** Tamaño lógico del lienzo: cada píxel de arte ocupa un número entero de píxeles físicos (como el mundo). */
function medidas(el: HTMLElement): { W: number; H: number; zoom: number } {
  const r = el.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const k = Math.max(1, Math.floor((r.width * dpr) / 270));
  return { W: Math.floor((r.width * dpr) / k), H: Math.floor((r.height * dpr) / k), zoom: k / dpr };
}

export function montarArena(o: OpcionesMontar): ArenaMontada {
  const cfg = o.cfg;
  const c: EstadoCombate = o.estadoInicial ?? crearCombate(cfg, o.mejoras, o.semilla);
  let pausado = false, terminado = false, acum = 0, hitStop = 0;
  let acumEventos: EventoCombate[] = [];
  const dtMs = STEP * 1000;
  const reducido = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const unPaso = (e: EntradaCombate): void => {
    if (hitStop > 0) { hitStop -= dtMs; return; } // el hit-stop salta pasos de lógica; el dibujo sigue
    pasoCombate(c, e, cfg, dtMs);
    if (c.eventos.length) {
      acumEventos.push(...c.eventos);
      if (o.sonido) for (const ev of c.eventos) o.sonido.evento(ev);
      hitStop = Math.max(hitStop, hitStopDe(c.eventos));
    }
    if (!terminado && c.resultado !== 'en_curso') { terminado = true; o.alTerminar(c.resultado, c.ultimoAtaqueRecibido); }
  };

  const entradaViva = (): EntradaCombate => {
    const j = o.leerJoystick(), u = o.ui?.leerEntrada();
    return { dx: j.dx, dy: j.dy, rodar: !!u?.rodar, disparar: !!u?.disparar, frasco: !!u?.frasco };
  };

  const escena = new ArenaScene({
    estado: () => c, cfg, reducirMovimiento: reducido,
    eventos: () => { const e = acumEventos; acumEventos = []; return e; },
    antesDeDibujar(ms) {
      if (!pausado && !o.manual && !terminado && !o.bloqueado?.()) {
        acum = Math.min(acum + ms, 100);
        let entrada = entradaViva();
        while (acum >= dtMs) {
          unPaso(entrada);
          entrada = { ...entrada, rodar: false, frasco: false }; // los toques puntuales valen un solo paso
          acum -= dtMs;
        }
      }
      o.ui?.pintar(vistaDe(c, cfg));
    },
  });

  let juego = o.juego, propio = false;
  if (!juego) {
    const padre = o.padre ?? document.body;
    const m = medidas(padre);
    juego = new Phaser.Game({
      type: Phaser.WEBGL, parent: padre, width: m.W, height: m.H, pixelArt: true, roundPixels: true, antialias: false,
      backgroundColor: '#1a1220', scale: { mode: Phaser.Scale.NONE, zoom: m.zoom },
      input: { mouse: false, touch: false, keyboard: false, gamepad: false }, audio: { noAudio: true }, banner: false,
      fps: { target: 60 }, scene: [],
    });
    propio = true;
  }
  const g = juego;
  g.scene.add('arena', escena, true);
  if (propio) {
    addEventListener('resize', () => {
      const m = medidas(o.padre ?? document.body);
      g.scale.setZoom(m.zoom);
      g.scale.resize(m.W, m.H);
    });
  }

  return {
    escena,
    estado: () => c,
    pausar() { pausado = true; },
    reanudar() { pausado = false; acum = 0; },
    paso(n, entrada) {
      for (let i = 0; i < n; i++) {
        const base = entrada ? { ...SIN_ENTRADA, ...entrada } : entradaViva();
        unPaso(base);
      }
    },
    inyectarEventos(e) { acumEventos.push(...e); },
    destruir() {
      pausado = true;
      if (propio) g.destroy(true);
      else g.scene.remove('arena');
    },
  };
}
