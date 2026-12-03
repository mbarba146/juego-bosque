// Sonido de los osos (osos-v3 §12) sobre el AudioContext compartido. Los del oso bajan con la distancia al jugador; los
// del jugador (disparo, rodada, golpe...) los sigue sonando `SonidoCombate`, sin cambios.
// La función de ganancia llega por parámetro (la curva única del sonido de la tienda, plan-v3 §1a).
import type { EventoMonte, FaseVentisca, IdOso, EstadoMonte } from '../../game/osos/tipos';

/** (distancia en px, lleno, silencio) -> volumen de 0 a 1. */
export type Ganancia = (distancia: number, lleno: number, silencio: number) => number;

export interface OpcionesSonidoOsos {
  ganancia: Ganancia;
  lleno_px: number;
  silencio_px: number;
  /** Por debajo de este volumen no se crea ningún oscilador. */
  corte?: number;
  volumen?: number;
}

export class SonidoOsos {
  private readonly out: GainNode;
  private readonly ruido: AudioBuffer;
  private readonly corte: number;
  private viento: { gain: GainNode; fuente: AudioBufferSourceNode } | null = null;
  private pasosMs = 0;
  muted = false;
  /** Último estado visto, para ubicar al oso de cada evento. */
  private monte: EstadoMonte | null = null;

  constructor(private readonly ac: AudioContext, private readonly o: OpcionesSonidoOsos) {
    this.corte = o.corte ?? 0.02;
    this.out = ac.createGain();
    this.out.gain.value = o.volumen ?? 0.5;
    this.out.connect(ac.destination);
    const n = Math.floor(ac.sampleRate * 0.5);
    this.ruido = ac.createBuffer(1, n, ac.sampleRate);
    const d = this.ruido.getChannelData(0);
    let s = 987654;
    for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.out.gain.value = m ? 0 : this.o.volumen ?? 0.5;
  }

  private tono(f: number, dur: number, tipo: OscillatorType, vol: number, delay = 0, hasta?: number): void {
    const t = this.ac.currentTime + delay, o = this.ac.createOscillator(), g = this.ac.createGain();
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
    const t = this.ac.currentTime + delay, s = this.ac.createBufferSource(), fl = this.ac.createBiquadFilter(), g = this.ac.createGain();
    s.buffer = this.ruido;
    fl.type = 'bandpass';
    fl.frequency.value = corte;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl).connect(g).connect(this.out);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  /** Volumen de un sonido que viene de (x, y), oído desde el jugador. */
  volumenDesde(x: number, y: number): number {
    const j = this.monte?.jugador;
    if (!j) return 1;
    return this.o.ganancia(Math.hypot(x - j.x, y - j.y), this.o.lleno_px, this.o.silencio_px);
  }

  private posDe(id: IdOso): { x: number; y: number } | null {
    const o = this.monte?.osos.find(v => v.id === id);
    return o ? { x: o.x, y: o.y } : null;
  }

  /** Suena un evento del monte; los del jugador los toca `SonidoCombate`. Con volumen menor al corte no crea nada. */
  evento(e: EventoMonte): void {
    // El viento se apaga también al salir del monte o al caer (no emiten `ventisca calma`) y aunque el juego esté en mudo.
    if (e.t === 'ventisca') { this.ventisca(e.fase); return; }
    if (e.t === 'monte_sale' || e.t === 'oso_caida') { this.ventisca('calma'); return; }
    if (this.muted) return;
    const dePos = (id: IdOso): number => { const p = this.posDe(id); return p ? this.volumenDesde(p.x, p.y) : 0; };
    const v = (base: number, vol: number): number => base * vol;
    switch (e.t) {
      case 'oso_alerta': case 'oso_furia': {
        const vol = e.t === 'oso_alerta' ? this.volumenDesde(e.x, e.y) : dePos(e.oso);
        if (vol < this.corte) return;
        this.tono(70, 0.6, 'sawtooth', v(0.4, vol), 0, 50); this.soplo(0.6, v(0.3, vol), 160);
        break;
      }
      case 'oso_aviso': {
        const vol = this.volumenDesde(e.forma.x, e.forma.y);
        if (vol < this.corte) return;
        if (e.ataque === 'zarpazo') this.tono(300, 0.22, 'sawtooth', v(0.3, vol), 0, 420);
        else if (e.ataque === 'aplastar') this.tono(150, 0.3, 'triangle', v(0.35, vol), 0, 220);
        // El salto: un gruñido que sube mientras se recoge (dura casi todo el aviso).
        else if (e.ataque === 'salto') this.tono(90, 0.5, 'square', v(0.3, vol), 0, 200);
        else this.soplo(0.2, v(0.4, vol), 500);
        break;
      }
      case 'oso_fijado': {
        const vol = dePos(e.oso);
        if (vol >= this.corte && e.ataque === 'embestida') this.tono(1500, 0.05, 'square', v(0.25, vol));
        break;
      }
      case 'oso_recuperacion': {
        const vol = dePos(e.oso);
        if (vol >= this.corte && e.ataque === 'salto') { this.tono(60, 0.2, 'square', v(0.45, vol), 0, 35); this.soplo(0.15, v(0.3, vol), 250); }
        break;
      }
      case 'oso_choque': {
        const vol = this.volumenDesde(e.x, e.y);
        if (vol >= this.corte && e.contraArbol) { this.tono(80, 0.25, 'square', v(0.45, vol), 0, 40); this.soplo(0.12, v(0.3, vol), 300); }
        break;
      }
      case 'oso_golpeado': {
        const vol = this.volumenDesde(e.x, e.y);
        if (vol < this.corte) return;
        if (e.abierto) this.tono(180, 0.08, 'square', v(0.25, vol), 0, 90);
        else this.tono(90, 0.1, 'triangle', v(0.3, vol));
        break;
      }
      case 'oso_muere': {
        const vol = this.volumenDesde(e.x, e.y);
        if (vol >= this.corte) { this.tono(120, 0.5, 'sawtooth', v(0.4, vol), 0, 40); this.soplo(0.4, v(0.25, vol), 200); }
        break;
      }
      default: break;
    }
  }

  /** Procesa los eventos de un paso con el estado ya actualizado (para ubicar a cada oso). */
  eventos(es: readonly EventoMonte[], monte: EstadoMonte, dtMs: number): void {
    this.monte = monte;
    for (const e of es) this.evento(e);
    // Pasos de los osos en acecho: un golpe sordo cada 400 ms.
    this.pasosMs += dtMs;
    if (this.pasosMs >= 400) {
      this.pasosMs -= 400;
      for (const o of monte.osos) {
        if (o.estado !== 'ACECHO' || this.muted) continue;
        const vol = this.volumenDesde(o.x, o.y);
        if (vol >= this.corte) this.tono(65, 0.1, 'sine', 0.3 * vol);
      }
    }
  }

  /** Ruido filtrado en bucle: sube en el aviso, sigue en la racha y baja al terminar. */
  ventisca(fase: FaseVentisca): void {
    if (!this.viento) {
      if (fase === 'calma') return;
      const fuente = this.ac.createBufferSource(), fl = this.ac.createBiquadFilter(), gain = this.ac.createGain();
      fuente.buffer = this.ruido; fuente.loop = true;
      fl.type = 'bandpass'; fl.frequency.value = 600;
      gain.gain.value = 0;
      fuente.connect(fl).connect(gain).connect(this.out);
      fuente.start();
      this.viento = { gain, fuente };
    }
    const objetivo = fase === 'calma' ? 0 : fase === 'aviso' ? 0.12 : 0.22;
    this.viento.gain.gain.setTargetAtTime(this.muted ? 0 : objetivo, this.ac.currentTime, 0.6);
  }

  destruir(): void {
    try { this.viento?.fuente.stop(); } catch { /* ya parado */ }
    this.viento = null;
    this.out.disconnect();
  }
}
