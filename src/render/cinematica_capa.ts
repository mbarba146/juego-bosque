// Capa de la película final dentro del juego: un <canvas> a pantalla completa sobre Phaser. La película (src/cinematica,
// solo por su índice) llega con import() diferido: va en un chunk aparte y no pesa en el arranque. Al caer el jefe el
// HUD se apaga, sube el blanco y entra P0.1; al recargar a media película entra directa. Cero texto encima: ni elementos
// con letras ni aria-label; el anillo de saltar (mantener 1,2 s) lo pinta la propia película. Solo dibuja y avisa: lo
// que pasa en la partida lo decide quien la abre (src/arena/cinematica.ts).
import './cinematica_capa.css';
import type { Cinematica } from '../cinematica/indice';

type Pelicula = typeof import('../cinematica/indice');
let cargando: Promise<Pelicula> | null = null;

/** Pide el módulo de la película (una sola vez). Llamarlo antes de abrir la capa adelanta la descarga. */
export function precargarPelicula(): Promise<Pelicula> {
  return (cargando ??= import('../cinematica/indice'));
}

export interface OpcionesCapa {
  app: HTMLElement;
  /** ms en que se apaga el HUD y ms de blanco antes de P0.1 (0 y 0: entra directa). */
  hudMs: number;
  blancoMs: number;
  /** El blanco ya tapa la pantalla: aquí se desmonta la arena y se pausa Phaser. */
  alTapar(): void;
  /** La película empezó a correr. */
  alEmpezar(): void;
  /** Una marca de sonido de la película. */
  alSonido(id: string): void;
  /** Acabó (false) o se saltó (true; también si la película no pudo cargarse). La capa y el reproductor ya no existen. */
  alTerminar(saltada: boolean): void;
}

export type FaseCapa = 'sale' | 'blanco' | 'pelicula';

export interface CapaPelicula {
  fase(): FaseCapa;
  /** El reproductor, en cuanto la película corre (null antes). */
  pelicula(): Cinematica | null;
}

export function abrirPelicula(o: OpcionesCapa): CapaPelicula {
  const { app } = o;
  const capa = document.createElement('div');
  capa.className = 'pelicula-capa';
  capa.setAttribute('aria-hidden', 'true'); // no hay nada que leer: solo la película
  app.style.setProperty('--pelicula-hud-ms', `${o.hudMs}ms`);
  app.style.setProperty('--pelicula-blanco-ms', `${o.blancoMs}ms`);
  app.classList.add('pelicula-sale');
  app.appendChild(capa);
  // Espacio y Enter mantenidos saltan la película: que no los reciba un botón del HUD que tuviera el foco.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  let fase: FaseCapa = 'sale', cine: Cinematica | null = null, viva = true;
  const relojes: number[] = [];

  function terminar(saltada: boolean): void {
    if (!viva) return;
    viva = false;
    for (const id of relojes) clearTimeout(id);
    cine?.destruir();
    cine = null;
    capa.remove();
    app.classList.remove('pelicula-sale', 'en-pelicula');
    app.style.removeProperty('--pelicula-hud-ms');
    app.style.removeProperty('--pelicula-blanco-ms');
    o.alTerminar(saltada);
  }

  async function entrar(): Promise<void> {
    app.classList.add('en-pelicula');
    o.alTapar();
    let mod: Pelicula;
    try {
      mod = await precargarPelicula();
    } catch {
      cargando = null; // sin la película no se deja al jugador ante un blanco: el mundo queda terminado igual
      terminar(true);
      return;
    }
    if (!viva) return;
    const canvas = document.createElement('canvas');
    capa.appendChild(canvas);
    capa.classList.add('pelicula');
    fase = 'pelicula';
    cine = mod.crearCinematica(canvas, { contenedor: capa });
    cine.alSonido(id => o.alSonido(id));
    // Después de su cuadro: el reproductor avisa desde dentro de su requestAnimationFrame.
    cine.alTerminar(saltada => queueMicrotask(() => terminar(saltada)));
    cine.reproducir();
    o.alEmpezar();
  }

  relojes.push(window.setTimeout(() => { fase = 'blanco'; capa.classList.add('blanco'); }, o.hudMs));
  relojes.push(window.setTimeout(() => { void entrar(); }, o.hudMs + o.blancoMs));
  return { fase: () => fase, pelicula: () => cine };
}
