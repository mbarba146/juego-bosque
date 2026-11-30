// Sonido del combate: síntesis simple con osciladores y ruido (como src/ui/audio.ts).
import type { EventoCombate } from '../../game/combate/tipos';

/** Un timbre distinto por forma de aviso (círculo, cono, franja...), indexado por el id de ataque que llegue; por defecto, uno neutro. */
export type FormaAviso = 'circulo' | 'cono' | 'franja' | 'rect' | 'otra';

export interface OpcionesSonido {
  /** Forma de aviso de cada ataque (la sabe quien monta la interfaz, desde data/combate.json). */
  formaDe?: (ataque: string) => FormaAviso;
  volumen?: number;
}

const TIMBRE: Record<FormaAviso, { f: number; tipo: OscillatorType; sube: number }> = {
  circulo: { f: 220, tipo: 'triangle', sube: 330 },
  cono: { f: 300, tipo: 'sawtooth', sube: 420 },
  franja: { f: 180, tipo: 'square', sube: 180 },
  rect: { f: 260, tipo: 'square', sube: 200 },
  otra: { f: 240, tipo: 'triangle', sube: 240 },
};

export class SonidoCombate {
  private out: GainNode;
  private ruido: AudioBuffer;
  muted = false;
  private volumen: number;

  constructor(private readonly ac: AudioContext, private readonly o: OpcionesSonido = {}) {
    this.volumen = o.volumen ?? 0.5;
    this.out = ac.createGain();
    this.out.gain.value = this.volumen;
    this.out.connect(ac.destination);
    // Ruido determinista (generador congruencial): sin Math.random.
    const n = Math.floor(ac.sampleRate * 0.5);
    this.ruido = ac.createBuffer(1, n, ac.sampleRate);
    const d = this.ruido.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.out.gain.value = m ? 0 : this.volumen;
  }

  private tono(f: number, dur: number, tipo: OscillatorType, vol: number, delay = 0, hasta?: number): void {
    const t = this.ac.currentTime + delay;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private soplo(dur: number, vol: number, corte: number, delay = 0): void {
    const t = this.ac.currentTime + delay;
    const s = this.ac.createBufferSource();
    s.buffer = this.ruido;
    const fl = this.ac.createBiquadFilter();
    fl.type = 'bandpass';
    fl.frequency.value = corte;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl).connect(g).connect(this.out);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  /** Suena un evento del contrato; los que no tienen sonido propio se ignoran. */
  evento(e: EventoCombate): void {
    if (this.muted) return;
    switch (e.t) {
      case 'disparo': this.soplo(0.09, 0.6, 1800); this.tono(110, 0.12, 'square', 0.3, 0, 45); this.tono(2400, 0.04, 'square', 0.12); break; // seco y metálico
      case 'rodada': this.soplo(0.18, 0.25, 700); break;
      case 'golpe_jugador': this.tono(140, 0.2, 'sawtooth', 0.4, 0, 50); this.soplo(0.1, 0.4, 500); break;
      case 'impacto_jefe': this.tono(180, 0.08, 'square', 0.25, 0, 90); break;
      case 'esquiva_perfecta': this.tono(660, 0.08, 'triangle', 0.3); this.tono(990, 0.12, 'triangle', 0.3, 0.07); break;
      case 'sin_stamina': this.tono(90, 0.07, 'square', 0.3, 0, 70); break; // "tac" sordo
      case 'aviso': {
        const t = TIMBRE[this.o.formaDe?.(e.ataque) ?? 'otra'];
        this.tono(t.f, 0.22, t.tipo, 0.3, 0, t.sube);
        break;
      }
      case 'aturdido': this.tono(500, 0.35, 'sine', 0.3, 0, 120); break;
      case 'cambio_fase': this.tono(80, 0.7, 'sawtooth', 0.4, 0, 40); this.soplo(0.6, 0.3, 300); break;
      case 'frasco_cura': this.tono(520, 0.1, 'sine', 0.3); this.tono(780, 0.16, 'sine', 0.3, 0.09); break;
      case 'recarga_fin': this.tono(1200, 0.05, 'square', 0.15); break;
      default: break;
    }
  }
}
