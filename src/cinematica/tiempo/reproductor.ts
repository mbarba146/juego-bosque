// Reproductor: el ÚNICO sitio que mira el reloj (el de requestAnimationFrame) y el DOM. Pinta como mucho 30
// cuadros por segundo, se pausa si la pestaña se oculta y escala por enteros (tecnica-cinematica.md §5).
import { crearLienzo } from '../nucleo/bufer';
import { ALTO, ANCHO, SEGURA_Y0, SEGURA_Y1 } from '../nucleo/tipos';
import { AJUSTES } from './camara';
import { cuadro, duracionTotal, pintar, sonidosEntre, type Estado } from './linea_tiempo';
import { anillo, crearSaltar } from './saltar';

export interface OpcionesCine {
  sinRecortables?: boolean;
  /** 1 = normal. El panel de revisión usa 0,5 y 2. */
  velocidad?: number;
  /** Repite el tramo [desde, hasta) en ms; null = no repite. */
  repetir?: [number, number] | null;
  /** Mantener 1,2 s para saltar (por defecto, sí). */
  saltar?: boolean;
  /** Fuerza el movimiento reducido; sin esto se lee `prefers-reduced-motion`. */
  reducido?: boolean;
  /** Elemento que da el tamaño disponible (por defecto, el padre del canvas). */
  contenedor?: HTMLElement;
}

export interface Cinematica {
  reproducir(): void;
  pausar(): void;
  /** Salta a un instante (ms) y lo pinta; no cambia si está en pausa o no. */
  ir(ms: number): void;
  /** Duración en ms con las opciones actuales. */
  readonly duracion: number;
  tiempo(): number;
  pausada(): boolean;
  ajustar(o: OpcionesCine): void;
  /** Al llegar al final (`saltada` = false) o al saltarla (`saltada` = true). Una vez por reproducción. */
  alTerminar(fn: (saltada: boolean) => void): void;
  alSonido(fn: (id: string, ms: number) => void): void;
  /** Después de pintar cada cuadro (para el panel de revisión). El estado es reutilizado: no lo guardes. */
  alCuadro(fn: (ms: number, e: Estado) => void): void;
  destruir(): void;
}

/**
 * Escala entera por ancho y recorte vertical centrado: cuántas filas del lienzo caben y cuántas se quitan
 * arriba. En pantallas anchas la escala baja hasta que quepa al menos la zona segura (336 filas).
 */
export function ajuste(anchoCSS: number, altoCSS: number): { escala: number; filas: number; recorte: number } {
  const escala = Math.max(1, Math.min(Math.floor(anchoCSS / ANCHO), Math.floor(altoCSS / (SEGURA_Y1 - SEGURA_Y0))));
  const filas = Math.max(1, Math.min(ALTO, Math.floor(altoCSS / escala)));
  return { escala, filas, recorte: Math.floor((ALTO - filas) / 2) };
}

const PASO = 1000 / 30;

export function crearCinematica(canvas: HTMLCanvasElement, opciones: OpcionesCine = {}): Cinematica {
  const o: OpcionesCine = { velocidad: 1, saltar: true, repetir: null, ...opciones };
  const ctx = canvas.getContext('2d')!;
  const lienzo = crearLienzo(), imagen = ctx.createImageData(ANCHO, ALTO), saltar = crearSaltar();
  const medios = window.matchMedia('(prefers-reduced-motion: reduce)');
  let t = 0, jugando = false, seguia = false, terminada = false, sucio = true, vivo = true;
  let previo = -1, idCuadro = 0, recorte = 0;
  let finFn: (saltada: boolean) => void = () => {}, sonidoFn: (id: string, ms: number) => void = () => {};
  let cuadroFn: (ms: number, e: Estado) => void = () => {};
  const total = (): number => duracionTotal(o);

  function medir(): void {
    const caja = o.contenedor ?? canvas.parentElement ?? document.body;
    const a = ajuste(caja.clientWidth || ANCHO, caja.clientHeight || ALTO);
    recorte = a.recorte;
    canvas.width = ANCHO; canvas.height = a.filas;
    canvas.style.width = `${ANCHO * a.escala}px`; canvas.style.height = `${a.filas * a.escala}px`;
    canvas.style.imageRendering = 'pixelated'; canvas.style.touchAction = 'none';
    sucio = true;
  }
  const leerMovimiento = (): void => { AJUSTES.reducido = o.reducido ?? medios.matches; sucio = true; };

  function terminar(saltada: boolean): void {
    t = total(); jugando = false; sucio = true;
    if (!terminada) { terminada = true; finFn(saltada); }
  }
  function pinta(ahora: number): void {
    const e = cuadro(t, lienzo, o);
    if (saltar.activo()) anillo(lienzo, saltar.avance(ahora));
    pintar(lienzo, e, imagen.data);
    ctx.putImageData(imagen, 0, -recorte);
    sucio = false;
    cuadroFn(t, e);
  }
  function tic(ahora: number): void {
    if (!vivo) return;
    idCuadro = requestAnimationFrame(tic);
    if (previo >= 0 && ahora - previo < PASO - 1) return;       // tope de 30 cuadros por segundo
    const dt = previo < 0 ? 0 : Math.min(250, ahora - previo);  // tras un tirón no se salta de golpe
    previo = ahora;
    if (jugando) {
      const antes = t;
      t += dt * (o.velocidad ?? 1);
      sonidosEntre(antes, t, sonidoFn, o);
      if (o.repetir && t >= o.repetir[1]) t = o.repetir[0];
      else if (t >= total()) terminar(false);
      sucio = true;
    }
    if (saltar.activo()) { sucio = true; if (saltar.listo(ahora) && !terminada) terminar(true); }
    if (sucio) pinta(ahora);
  }

  const baja = (ev: Event): void => { if (o.saltar) saltar.pulsar(ev.timeStamp); };
  const sube = (): void => { if (saltar.activo()) { saltar.soltar(); sucio = true; } };
  const esTecla = (ev: KeyboardEvent): boolean =>
    (ev.code === 'Space' || ev.code === 'Enter') && !/^(INPUT|BUTTON|SELECT|TEXTAREA|A)$/.test((ev.target as Element | null)?.tagName ?? '');
  const teclaBaja = (ev: KeyboardEvent): void => { if (esTecla(ev)) { ev.preventDefault(); baja(ev); } };
  const teclaSube = (ev: KeyboardEvent): void => { if (esTecla(ev)) sube(); };
  const visible = (): void => {
    if (document.hidden) { seguia = jugando; jugando = false; sube(); } else if (seguia) { jugando = true; previo = -1; }
  };

  canvas.addEventListener('pointerdown', baja);
  for (const n of ['pointerup', 'pointercancel', 'pointerleave'] as const) canvas.addEventListener(n, sube);
  window.addEventListener('keydown', teclaBaja);
  window.addEventListener('keyup', teclaSube);
  window.addEventListener('blur', sube);
  window.addEventListener('resize', medir);
  document.addEventListener('visibilitychange', visible);
  medios.addEventListener('change', leerMovimiento);
  medir(); leerMovimiento();
  idCuadro = requestAnimationFrame(tic);

  return {
    reproducir() {
      if (t >= total()) t = 0;
      terminada = false; jugando = true; previo = -1;
    },
    pausar() { jugando = false; seguia = false; },
    ir(ms) { t = Math.max(0, Math.min(total(), ms)); terminada = false; sucio = true; },
    get duracion() { return total(); },
    tiempo: () => t,
    pausada: () => !jugando,
    ajustar(n) { Object.assign(o, n); if (t > total()) t = total(); leerMovimiento(); medir(); },
    alTerminar(fn) { finFn = fn; },
    alSonido(fn) { sonidoFn = fn; },
    alCuadro(fn) { cuadroFn = fn; },
    destruir() {
      vivo = false; cancelAnimationFrame(idCuadro);
      canvas.removeEventListener('pointerdown', baja);
      for (const n of ['pointerup', 'pointercancel', 'pointerleave'] as const) canvas.removeEventListener(n, sube);
      window.removeEventListener('keydown', teclaBaja);
      window.removeEventListener('keyup', teclaSube);
      window.removeEventListener('blur', sube);
      window.removeEventListener('resize', medir);
      document.removeEventListener('visibilitychange', visible);
      medios.removeEventListener('change', leerMovimiento);
    },
  };
}
