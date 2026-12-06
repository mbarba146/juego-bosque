// Sonido de la película final con el sintetizador del juego (src/ui/audio.ts): un timbre sobrio por cada marca de la
// película (`alSonido` del reproductor: golpes a la puerta, el trato, los disparos) y, mientras dura, un fondo de viento
// y lumbre hecho de ruido filtrado. Todo sale por la ganancia `out` del juego, así que respeta su volumen; en silencio
// no se crea ningún nodo, y si se silencia a media película el fondo se apaga (y vuelve al quitar el silencio).
// Las recetas son datos (data/config.json, audio.cine) y su tabla es lógica pura; los nodos están en audio_cine_nodos.ts.
import { crearFondo, tocar, type Fondo } from './audio_cine_nodos';

/** Una capa de una receta: un tono (oscilador) o un golpe de ruido filtrado. Volumen relativo a la salida del juego. */
export type Capa =
  | { onda: OscillatorType; hz: number; hasta_hz?: number; vol: number; ms: number; retraso_ms?: number }
  | { ruido: BiquadFilterType; hz: number; q?: number; vol: number; ms: number; retraso_ms?: number };

export interface FondoCine {
  /** ms de la subida del fondo al empezar. */
  entrada_ms: number;
  /** Ruido por un pasabanda; una oscilación lenta (`rafaga_hz`, ± `rafaga`) mueve su volumen. */
  viento: { hz: number; q: number; vol: number; rafaga_hz: number; rafaga: number };
  /** Chasquidos sueltos (`chasquidos_s` por segundo) por un pasaaltos. */
  lumbre: { hz: number; vol: number; chasquidos_s: number };
}

export interface ConfigSonidoCine {
  /** ms de la rampa con que se apaga el fondo al terminar, al saltar o al silenciar. */
  rampa_ms: number;
  fondo: FondoCine;
  /** Receta de cada marca de los planos (`sonidos[].id`). */
  marcas: Record<string, Capa[]>;
}

const ONDAS = ['sine', 'square', 'sawtooth', 'triangle'];
const FILTROS = ['lowpass', 'highpass', 'bandpass'];
const positivo = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** La receta de una marca, o null si no tiene (entonces no suena). */
export function recetaDe(cfg: ConfigSonidoCine, id: string): readonly Capa[] | null {
  return Object.hasOwn(cfg.marcas, id) ? cfg.marcas[id] : null;
}

/** Lee y valida `audio.cine` de data/config.json; lanza con la lista de problemas si algo está mal. */
export function cargarSonidoCine(raw: unknown): ConfigSonidoCine {
  const c = raw as ConfigSonidoCine, e: string[] = [];
  if (!positivo(c?.rampa_ms)) e.push('rampa_ms');
  const v = c?.fondo?.viento, l = c?.fondo?.lumbre;
  if (!positivo(c?.fondo?.entrada_ms)) e.push('fondo.entrada_ms');
  for (const k of ['hz', 'q', 'vol', 'rafaga_hz'] as const) if (!positivo(v?.[k])) e.push(`fondo.viento.${k}`);
  if (!(typeof v?.rafaga === 'number' && v.rafaga >= 0 && v.rafaga < v.vol)) e.push('fondo.viento.rafaga (de 0 a menos que vol)');
  for (const k of ['hz', 'vol', 'chasquidos_s'] as const) if (!positivo(l?.[k])) e.push(`fondo.lumbre.${k}`);
  for (const [id, capas] of Object.entries(c?.marcas ?? {})) {
    if (!Array.isArray(capas) || capas.length === 0) { e.push(`marcas.${id}: sin capas`); continue; }
    capas.forEach((k, i) => {
      const r = `marcas.${id}[${i}]`;
      const tono = 'onda' in k, ruido = 'ruido' in k;
      if (tono === ruido) e.push(`${r}: lleva "onda" o "ruido", uno de los dos`);
      if (tono && !ONDAS.includes(k.onda)) e.push(`${r}.onda`);
      if (ruido && !FILTROS.includes(k.ruido)) e.push(`${r}.ruido`);
      for (const n of ['hz', 'vol', 'ms'] as const) if (!positivo(k[n])) e.push(`${r}.${n}`);
      if (k.vol > 1) e.push(`${r}.vol (como mucho 1)`);
      if (tono && k.hasta_hz !== undefined && !positivo(k.hasta_hz)) e.push(`${r}.hasta_hz`);
      if (ruido && k.q !== undefined && !positivo(k.q)) e.push(`${r}.q`);
      if (k.retraso_ms !== undefined && !(typeof k.retraso_ms === 'number' && k.retraso_ms >= 0)) e.push(`${r}.retraso_ms`);
    });
  }
  if (e.length) throw new Error(`config.json audio.cine inválido: ${e.join('; ')}`);
  return c;
}

/** Lo que el sonido de la película necesita del juego: su salida (null sin audio o en silencio) y el aviso de silencio. */
export interface SalidaJuego {
  salida(): { ac: AudioContext; out: GainNode } | null;
  alSilenciar(fn: (muted: boolean) => void): () => void;
}

export interface SonidoCine {
  /** La película empezó: arranca el fondo, si hay sonido. */
  empezar(): void;
  /** Una marca de la película (`alSonido`). */
  marca(id: string): void;
  /** Fin o salto: el fondo baja con la rampa y se desconecta; deja de seguir el silencio del juego. */
  terminar(): void;
  /** Las marcas que sonaron de verdad (para el gancho de pruebas). */
  readonly oidas: readonly string[];
}

export function crearSonidoCine(juego: SalidaJuego, cfg: ConfigSonidoCine): SonidoCine {
  let fondo: Fondo | null = null, vivo = false, dejar = (): void => {};
  const oidas: string[] = [];
  /** Sin nodos si no hay salida (silencio o sin contexto todavía); `marca` lo reintenta tras el primer toque. */
  const arrancar = (): void => {
    if (!vivo || fondo) return;
    const s = juego.salida();
    if (!s) return;
    try { fondo = crearFondo(s.ac, s.out, cfg.fondo); } catch { fondo = null; } // sin audio: la película sigue igual
  };
  const parar = (): void => { fondo?.parar(cfg.rampa_ms); fondo = null; };
  return {
    oidas,
    empezar() {
      if (vivo) return;
      vivo = true;
      dejar = juego.alSilenciar(m => (m ? parar() : arrancar()));
      arrancar();
    },
    marca(id) {
      const s = vivo ? juego.salida() : null, receta = recetaDe(cfg, id);
      if (!s || !receta) return;
      arrancar();
      try { tocar(s.ac, s.out, receta); oidas.push(id); } catch { /* sin audio: la película sigue igual */ }
    },
    terminar() {
      vivo = false;
      dejar();
      parar();
    },
  };
}
