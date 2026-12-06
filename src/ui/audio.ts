// Sonido: bips sencillos con WebAudio (golpe, moneda, compra y carta). Arrancan con el primer toque
// (un pointerdown táctil no cuenta como gesto: se desbloquea en pointerup, current-best-practices.md).
import type { GameEvent } from '../game/tipos';
import { audioContext } from '../hook';
import { gananciaDeEvento, type ConfigDistancia, type Punto } from './audio_distancia';

/** Lo que hace falta para atenuar por distancia: los números de config.json y dónde está el mostrador. */
export interface OpcionesDistancia { cfg: ConfigDistancia; mostrador: Punto }

export class Sonido {
  private ac: AudioContext | null = null;
  private out: GainNode | null = null;
  private lastHit = -Infinity; // el primer golpe siempre suena, aunque la página lleve menos de 120 ms abierta
  private hits = 0;
  muted = false;
  /** Volumen del evento que suena ahora (0 a 1), por la distancia. */
  private escala = 1;
  private readonly oyentes = new Set<(muted: boolean) => void>();
  constructor(private readonly volume: number, private readonly distancia?: OpcionesDistancia) {}

  /** Crea o reanuda el contexto: llamar desde un gesto del usuario. */
  start(): void {
    try {
      if (!this.ac) {
        this.ac = audioContext();
        this.out = this.ac.createGain();
        this.out.gain.value = this.muted ? 0 : this.volume;
        this.out.connect(this.ac.destination);
        // En iOS, "ambient" respeta el interruptor de silencio y no corta la música del usuario.
        const nav = navigator as Navigator & { audioSession?: { type: string } };
        if (nav.audioSession) nav.audioSession.type = 'ambient';
      }
      if (this.ac.state !== 'running') void this.ac.resume();
    } catch {
      this.ac = null; // sin audio: el juego sigue igual
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.out) this.out.gain.value = m ? 0 : this.volume;
    for (const fn of this.oyentes) fn(m);
  }

  /** Contexto y ganancia de salida para otro sintetizador (la película final): null sin audio o en silencio. */
  salida(): { ac: AudioContext; out: GainNode } | null {
    return this.ac && this.out && !this.muted ? { ac: this.ac, out: this.out } : null;
  }

  /** Avisa de cada cambio de silencio; devuelve cómo dejar de avisar. */
  alSilenciar(fn: (muted: boolean) => void): () => void {
    this.oyentes.add(fn);
    return () => { this.oyentes.delete(fn); };
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.25, delay = 0, slideTo?: number): void {
    if (!this.ac || !this.out || this.muted) return;
    vol *= this.escala;
    if (vol <= 0) return;
    const t = this.ac.currentTime + delay;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Suena lo que pasó en el paso del juego. Con `oyente` (la posición del jugador) cada evento baja con la distancia. */
  events(events: GameEvent[], oyente?: Punto): void {
    for (const e of events) {
      this.escala = oyente && this.distancia ? gananciaDeEvento(e, oyente, this.distancia.mostrador, this.distancia.cfg) : 1;
      // Con volumen casi nulo no se crea ningún oscilador (y un golpe lejano no gasta el turno de los golpes cercanos).
      if (this.escala < (this.distancia?.cfg.corte ?? 0)) continue;
      switch (e.t) {
        case 'hit': {
          const now = performance.now();
          if (now - this.lastHit < 120) break; // un golpe cada 120 ms como máximo
          this.lastHit = now;
          this.tone(150 + (this.hits++ % 5) * 4, 0.09, 'square', 0.3, 0, 70); // el tono varía un poco, sin azar
          break;
        }
        case 'felled': this.tone(520, 0.08, 'triangle', 0.25); break;
        case 'caught': this.tone(660, 0.1, 'sine', 0.3, 0, 880); break;
        case 'drop': this.tone(300, 0.04, 'square', 0.15); break;
        case 'scarf_coin': this.tone(660, 0.12, 'sine', 0.15); break;
        case 'sale': this.tone(880, 0.07, 'square', 0.18); this.tone(1175, 0.09, 'square', 0.18, 0.07); break;
        case 'coins': this.tone(1320, 0.08, 'triangle', 0.25); break;
        case 'buy': [523, 659, 784].forEach((f, i) => this.tone(f, 0.14, 'square', 0.22, i * 0.1)); break;
        case 'card_open': this.tone(220, 0.35, 'sine', 0.3); this.tone(261, 0.35, 'sine', 0.2, 0.05); this.tone(311, 0.5, 'sine', 0.2, 0.1); break;
        case 'tip': this.tone(1568, 0.06, 'triangle', 0.2); this.tone(2093, 0.1, 'triangle', 0.2, 0.06); break;
        case 'combo': this.tone(660 + Math.min(e.n, 8) * 70, 0.07, 'square', 0.14); break;
        case 'combo_break': this.tone(300, 0.12, 'sawtooth', 0.12, 0, 150); break;
        case 'rush_warning': [440, 440].forEach((f, i) => this.tone(f, 0.12, 'square', 0.2, i * 0.18)); break;
        case 'rush_start': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.1, 'square', 0.22, i * 0.07)); break;
        case 'rush_end': this.tone(784, 0.15, 'sine', 0.25); this.tone(523, 0.3, 'sine', 0.25, 0.15); break;
        case 'angry': this.tone(200, 0.15, 'sawtooth', 0.15, 0, 120); break;
        case 'patience_critical': this.tone(880, 0.05, 'square', 0.1); break;
        case 'zone_open': [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.25, i * 0.22)); break;
        case 'hire': [523, 784].forEach((f, i) => this.tone(f, 0.12, 'square', 0.2, i * 0.1)); break;
        case 'stun': this.tone(180, 0.2, 'sawtooth', 0.22, 0, 90); break;
        case 'arena_open': [330, 392, 494].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.25, i * 0.2)); break;
        default: break;
      }
    }
    this.escala = 1;
  }
}
