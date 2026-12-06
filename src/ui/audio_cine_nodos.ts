// Los nodos de WebAudio del sonido de la película (src/ui/audio_cine.ts): las capas de una marca y el fondo de viento y
// lumbre. El ruido se genera aquí, en búferes con un azar fijo (siempre el mismo): sin archivos ni red. Cada nodo se
// desconecta al acabar su fuente, para que nada quede colgado del grafo.
import type { Capa, FondoCine } from './audio_cine';

const RUIDO_S = 2;
const CHASQUIDO_S = 0.006;
const LUMBRE_S = 3;

/** Un generador de números de -1 a 1 con semilla fija (xorshift de 32 bits). */
function azarFijo(semilla: number): () => number {
  let x = semilla | 0 || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) / 4294967296) * 2 - 1; };
}

const ruidos = new WeakMap<AudioContext, AudioBuffer>();
const lumbres = new WeakMap<AudioContext, AudioBuffer>();

/** Ruido blanco de RUIDO_S segundos (uno por contexto; se reutiliza). */
function ruido(ac: AudioContext): AudioBuffer {
  let b = ruidos.get(ac);
  if (!b) {
    b = ac.createBuffer(1, Math.floor(ac.sampleRate * RUIDO_S), ac.sampleRate);
    const d = b.getChannelData(0), azar = azarFijo(0x2545f491);
    for (let i = 0; i < d.length; i++) d[i] = azar();
    ruidos.set(ac, b);
  }
  return b;
}

/** LUMBRE_S segundos de silencio con `porSegundo` chasquidos: unos ms de ruido que se apagan, cada uno con su fuerza. */
function chasquidos(ac: AudioContext, porSegundo: number): AudioBuffer {
  let b = lumbres.get(ac);
  if (!b) {
    const n = Math.floor(ac.sampleRate * LUMBRE_S), largo = Math.max(1, Math.floor(ac.sampleRate * CHASQUIDO_S));
    b = ac.createBuffer(1, n, ac.sampleRate);
    const d = b.getChannelData(0), azar = azarFijo(0x1b873593);
    for (let k = 0; k < Math.round(porSegundo * LUMBRE_S); k++) {
      const i0 = Math.floor(((azar() + 1) / 2) * (n - largo)), fuerza = 0.3 + 0.7 * Math.abs(azar());
      for (let i = 0; i < largo; i++) d[i0 + i] += azar() * fuerza * (1 - i / largo);
    }
    lumbres.set(ac, b);
  }
  return b;
}

/** Suena una receta ya, por `out`. Cada capa: su fuente, su filtro si es ruido y su envolvente, que se apaga sola. */
export function tocar(ac: AudioContext, out: AudioNode, receta: readonly Capa[]): void {
  const t0 = ac.currentTime;
  for (const c of receta) {
    const t = t0 + (c.retraso_ms ?? 0) / 1000, dur = c.ms / 1000;
    const g = ac.createGain();
    g.gain.setValueAtTime(c.vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    let fuente: AudioScheduledSourceNode, filtro: BiquadFilterNode | null = null;
    if ('onda' in c) {
      const o = ac.createOscillator();
      o.type = c.onda;
      o.frequency.setValueAtTime(c.hz, t);
      if (c.hasta_hz) o.frequency.exponentialRampToValueAtTime(c.hasta_hz, t + dur);
      o.connect(g);
      fuente = o;
    } else {
      const s = ac.createBufferSource();
      s.buffer = ruido(ac);
      filtro = ac.createBiquadFilter();
      filtro.type = c.ruido;
      filtro.frequency.value = c.hz;
      if (c.q) filtro.Q.value = c.q;
      s.connect(filtro).connect(g);
      fuente = s;
    }
    g.connect(out);
    fuente.onended = () => { fuente.disconnect(); filtro?.disconnect(); g.disconnect(); };
    fuente.start(t);
    fuente.stop(t + dur + 0.02);
  }
}

export interface Fondo {
  /** Baja a 0 en `rampaMs`, para las fuentes y desconecta todos sus nodos. Una sola vez. */
  parar(rampaMs: number): void;
}

/** Viento y lumbre en bucle, por una ganancia propia que sube en `entrada_ms` y va a `out`. */
export function crearFondo(ac: AudioContext, out: AudioNode, f: FondoCine): Fondo {
  const t = ac.currentTime;
  const maestro = ac.createGain();
  maestro.gain.setValueAtTime(0, t);
  maestro.gain.linearRampToValueAtTime(1, t + f.entrada_ms / 1000);
  maestro.connect(out);
  // Viento: ruido por un pasabanda; una oscilación lenta suma y resta volumen (las ráfagas).
  const viento = ac.createBufferSource();
  viento.buffer = ruido(ac);
  viento.loop = true;
  const banda = ac.createBiquadFilter();
  banda.type = 'bandpass';
  banda.frequency.value = f.viento.hz;
  banda.Q.value = f.viento.q;
  const gViento = ac.createGain();
  gViento.gain.value = f.viento.vol;
  const lfo = ac.createOscillator();
  lfo.frequency.value = f.viento.rafaga_hz;
  const gLfo = ac.createGain();
  gLfo.gain.value = f.viento.rafaga;
  lfo.connect(gLfo).connect(gViento.gain);
  viento.connect(banda).connect(gViento).connect(maestro);
  // Lumbre: chasquidos sueltos por un pasaaltos.
  const lumbre = ac.createBufferSource();
  lumbre.buffer = chasquidos(ac, f.lumbre.chasquidos_s);
  lumbre.loop = true;
  const alto = ac.createBiquadFilter();
  alto.type = 'highpass';
  alto.frequency.value = f.lumbre.hz;
  const gLumbre = ac.createGain();
  gLumbre.gain.value = f.lumbre.vol;
  lumbre.connect(alto).connect(gLumbre).connect(maestro);

  const fuentes = [viento, lfo, lumbre];
  const nodos: AudioNode[] = [viento, banda, gViento, lfo, gLfo, lumbre, alto, gLumbre, maestro];
  for (const s of fuentes) s.start(t);
  let parado = false;
  return {
    parar(rampaMs) {
      if (parado) return;
      parado = true;
      const ahora = ac.currentTime, fin = ahora + rampaMs / 1000;
      maestro.gain.cancelScheduledValues(ahora);
      maestro.gain.setValueAtTime(maestro.gain.value, ahora);
      maestro.gain.linearRampToValueAtTime(0, fin);
      viento.onended = () => { for (const n of nodos) n.disconnect(); };
      for (const s of fuentes) s.stop(fin + 0.02);
    },
  };
}
