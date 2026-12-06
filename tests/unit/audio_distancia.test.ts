// Sonido por distancia (plan-v3 §1a): la curva, la clasificación y los osciladores que de verdad se crean.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '../../data/config.json';
import layout from '../../data/mundo_layout.json';
import type { GameEvent } from '../../src/game/tipos';
import { gananciaDeEvento, gananciaPorDistancia, grupoDe } from '../../src/ui/audio_distancia';

const cfg = config.audio.distancia;
const mostrador = { x: layout.counter.x, y: layout.counter.y };

describe('curva de distancia', () => {
  it('da los cinco valores de la tabla (±0,01)', () => {
    const esperado: [number, number][] = [[160, 1], [225, 0.84], [290, 0.5], [355, 0.16], [420, 0]];
    for (const [d, g] of esperado) expect(gananciaPorDistancia(d, 160, 420)).toBeCloseTo(g, 1);
    for (const [d, g] of esperado) expect(Math.abs(gananciaPorDistancia(d, 160, 420) - g)).toBeLessThan(0.01);
  });
  it('es 1 más acá de lleno y 0 más allá de silencio', () => {
    expect(gananciaPorDistancia(0, 160, 420)).toBe(1);
    expect(gananciaPorDistancia(9999, 160, 420)).toBe(0);
  });
  it('nunca sube al alejarse', () => {
    let prev = 2;
    for (let d = 0; d <= 500; d += 1) {
      const g = gananciaPorDistancia(d, 100, 260);
      expect(g).toBeLessThanOrEqual(prev);
      prev = g;
    }
  });
});

describe('clasificación de eventos', () => {
  const ev = (e: GameEvent): GameEvent => e;
  it('agrupa como dice el plan', () => {
    expect(grupoDe(ev({ t: 'sale', customerId: 1, coins: 2, item: 'wood' }))).toBe('tienda');
    expect(grupoDe(ev({ t: 'coins', amount: 3 }))).toBe('tienda');
    expect(grupoDe(ev({ t: 'rush_warning' }))).toBe('llamada');
    expect(grupoDe(ev({ t: 'hit', kind: 'tree', id: 1, x: 0, y: 0, face: 1, by: 'emp' }))).toBe('empleados');
    expect(grupoDe(ev({ t: 'hit', kind: 'tree', id: 1, x: 0, y: 0, face: 1 }))).toBe('propios');
    expect(grupoDe(ev({ t: 'drop', item: 'wood', to: 'stock' }))).toBe('propios');
    expect(grupoDe(ev({ t: 'oso_muere', oso: 'pardo' as never, x: 0, y: 0, carne: 1 }))).toBe('osos');
    expect(grupoDe(ev({ t: 'customer', id: 1 }))).toBe('mudo');
  });
  it('la llamada nunca baja del piso y la tienda sí', () => {
    const lejos = { x: mostrador.x, y: mostrador.y - 2000 };
    expect(gananciaDeEvento({ t: 'rush_warning' }, lejos, mostrador, cfg)).toBe(cfg.piso_llamada);
    expect(gananciaDeEvento({ t: 'rush_start' }, lejos, mostrador, cfg)).toBe(0);
  });
});

// ---- AudioContext falso que cuenta osciladores ----
let osciladores = 0;
function contextoFalso(): AudioContext {
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 0 };
  const nodo = (): Record<string, unknown> => ({ connect: (x: unknown) => x, gain: param, frequency: param });
  return {
    currentTime: 0, state: 'running', destination: {}, resume: () => Promise.resolve(),
    createGain: nodo,
    createOscillator: () => { osciladores++; return { ...nodo(), type: 'square', start() {}, stop() {} }; },
  } as unknown as AudioContext;
}

describe('osciladores creados', () => {
  beforeEach(() => {
    osciladores = 0;
    vi.resetModules();
    vi.stubGlobal('location', { search: '' });
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', { GAME_AUDIO: contextoFalso() });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  async function sonido() {
    const { Sonido } = await import('../../src/ui/audio');
    const s = new Sonido(0.5, { cfg, mostrador });
    s.start();
    return s;
  }
  const venta: GameEvent = { t: 'sale', customerId: 1, coins: 2, item: 'wood' };

  it('una venta con el jugador a 450 px crea 0; a 100 px crea los 2 de hoy', async () => {
    const s = await sonido();
    s.events([venta], { x: mostrador.x, y: mostrador.y - 450 });
    expect(osciladores).toBe(0);
    s.events([venta], { x: mostrador.x, y: mostrador.y - 100 });
    expect(osciladores).toBe(2);
  });
  it('un golpe de un empleado a 300 px crea 0; el mismo golpe del jugador crea 1', async () => {
    const s = await sonido();
    const oyente = { x: 100, y: 1000 };
    const golpe = { t: 'hit', kind: 'tree', id: 1, x: 100, y: 1300, face: 1 } as const;
    s.events([{ ...golpe, by: 'emp' }], oyente);
    expect(osciladores).toBe(0);
    s.events([golpe], oyente);
    expect(osciladores).toBe(1);
  });
  it('el primer golpe suena aunque la página lleve menos de 120 ms abierta', async () => {
    // En el CI (Linux, rápido) performance.now() puede valer menos de 120 al llegar aquí; el primer golpe
    // no debe confundirse con "otro golpe hace menos de 120 ms".
    vi.spyOn(performance, 'now').mockReturnValue(50);
    const s = await sonido();
    s.events([{ t: 'hit', kind: 'tree', id: 1, x: 0, y: 0, face: 1 }]);
    expect(osciladores).toBe(1);
  });
  it('sin posición del oyente suena como antes (volumen lleno)', async () => {
    const s = await sonido();
    s.events([venta]);
    expect(osciladores).toBe(2);
  });
});
