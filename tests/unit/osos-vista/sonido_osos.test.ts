import { describe, expect, it } from 'vitest';
import { crearMonte } from '../../../src/game/osos/monte';
import { SonidoOsos, type Ganancia } from '../../../src/render/osos/sonido_osos';
import { data } from '../ayuda';

function contexto(): { ac: AudioContext; osc: () => number } {
  let n = 0;
  const nodo = (): Record<string, unknown> => {
    const o: Record<string, unknown> = { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} } };
    o.connect = () => o; o.start = () => undefined; o.stop = () => undefined; o.disconnect = () => undefined;
    return o;
  };
  const ac = {
    currentTime: 0, sampleRate: 1000, destination: {},
    createGain: nodo, createBiquadFilter: nodo, createBufferSource: nodo,
    createOscillator: () => { n++; return nodo(); },
    createBuffer: (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) }),
  };
  return { ac: ac as unknown as AudioContext, osc: () => n };
}

// Curva simple de la prueba: lleno hasta `lleno`, silencio desde `silencio`, lineal entre medias.
const lineal: Ganancia = (d, lleno, silencio) => (d <= lleno ? 1 : d >= silencio ? 0 : 1 - (d - lleno) / (silencio - lleno));

describe('SonidoOsos', () => {
  const opciones = { ganancia: lineal, lleno_px: data.osos.sonido.lleno_px, silencio_px: data.osos.sonido.silencio_px };

  it('un rugido a 300 px del jugador no crea ningún oscilador', () => {
    const { ac, osc } = contexto();
    const s = new SonidoOsos(ac, opciones);
    const m = crearMonte(data);
    m.jugador.x = 300; m.jugador.y = 900;
    s.eventos([{ t: 'oso_alerta', oso: 'pardo_a', x: 300, y: 600, porDisparo: false }], m, 16);
    expect(osc()).toBe(0);
  });

  it('el mismo rugido a 40 px suena', () => {
    const { ac, osc } = contexto();
    const s = new SonidoOsos(ac, opciones);
    const m = crearMonte(data);
    m.jugador.x = 300; m.jugador.y = 640;
    s.eventos([{ t: 'oso_alerta', oso: 'pardo_a', x: 300, y: 600, porDisparo: false }], m, 16);
    expect(osc()).toBeGreaterThan(0);
  });

  it('en silencio (muted) no suena nada ni de cerca', () => {
    const { ac, osc } = contexto();
    const s = new SonidoOsos(ac, opciones);
    s.setMuted(true);
    const m = crearMonte(data);
    s.eventos([{ t: 'oso_muere', oso: 'cano', x: m.jugador.x, y: m.jugador.y, carne: 8 }], m, 16);
    expect(osc()).toBe(0);
  });

  /** Contexto que anota el último objetivo de ganancia del bucle de viento (el único nodo con setTargetAtTime). */
  function contextoViento(): { ac: AudioContext; objetivo: () => number | null } {
    let ultimo: number | null = null;
    const base = contexto().ac as unknown as Record<string, unknown>;
    const nodo = (): Record<string, unknown> => {
      const o: Record<string, unknown> = { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v: number) { ultimo = v; } }, frequency: { value: 0 } };
      o.connect = () => o; o.start = () => undefined; o.stop = () => undefined; o.disconnect = () => undefined;
      return o;
    };
    return { ac: { ...base, createGain: nodo, createBiquadFilter: nodo, createBufferSource: nodo } as unknown as AudioContext, objetivo: () => ultimo };
  }

  it('el viento sube con el aviso de la ventisca y baja al salir del monte', () => {
    const { ac, objetivo } = contextoViento();
    const s = new SonidoOsos(ac, opciones);
    const m = crearMonte(data);
    s.eventos([{ t: 'ventisca', fase: 'aviso' }], m, 16);
    expect(objetivo()).toBeGreaterThan(0);
    s.eventos([{ t: 'monte_sale' }], m, 16);
    expect(objetivo()).toBe(0);
  });

  it('el viento baja también al caer durante la racha', () => {
    const { ac, objetivo } = contextoViento();
    const s = new SonidoOsos(ac, opciones);
    const m = crearMonte(data);
    s.eventos([{ t: 'ventisca', fase: 'racha' }], m, 16);
    expect(objetivo()).toBeGreaterThan(0);
    s.eventos([{ t: 'oso_caida', ataque: null, monedas: 0, carga: 0, caidas: 1 }], m, 16);
    expect(objetivo()).toBe(0);
  });

  it('una calma que llega con el juego en mudo también apaga el viento', () => {
    const { ac, objetivo } = contextoViento();
    const s = new SonidoOsos(ac, opciones);
    const m = crearMonte(data);
    s.eventos([{ t: 'ventisca', fase: 'racha' }], m, 16);
    s.setMuted(true);
    s.eventos([{ t: 'monte_sale' }], m, 16);
    s.setMuted(false);
    expect(objetivo()).toBe(0);
  });

  it('un oso en acecho suena sin ningún evento: el reloj de los pasos avanza con el tiempo de cada cuadro', () => {
    const { ac, osc } = contexto();
    const s = new SonidoOsos(ac, opciones);
    const m = crearMonte(data);
    const oso = m.osos[0];
    oso.estado = 'ACECHO';
    oso.x = m.jugador.x + 40; oso.y = m.jugador.y;
    for (let i = 0; i < 20; i++) s.eventos([], m, 16);
    expect(osc()).toBe(0); // 320 ms: aun no toca
    for (let i = 0; i < 10; i++) s.eventos([], m, 16);
    expect(osc()).toBeGreaterThan(0);
  });
});
