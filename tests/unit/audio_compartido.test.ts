// Un solo AudioContext para todo el juego: dos contextos (uno creado fuera de un gesto) dejan el segundo mudo en iOS.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let creados = 0;
class ContextoFalso { constructor() { creados++; } }

describe('audioContext() compartido', () => {
  beforeEach(() => {
    creados = 0;
    vi.resetModules();
    vi.stubGlobal('location', { search: '' });
    vi.stubGlobal('window', {});
    vi.stubGlobal('AudioContext', ContextoFalso);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('devuelve siempre el mismo contexto y lo crea una sola vez', async () => {
    const { audioContext } = await import('../../src/hook');
    const a = audioContext(), b = audioContext();
    expect(a).toBe(b);
    expect(creados).toBe(1);
  });

  it('si una prueba inyecta uno, ese gana y no se crea otro', async () => {
    const inyectado = {} as AudioContext;
    (window as { GAME_AUDIO?: AudioContext }).GAME_AUDIO = inyectado;
    const { audioContext } = await import('../../src/hook');
    expect(audioContext()).toBe(inyectado);
    expect(creados).toBe(0);
  });
});
