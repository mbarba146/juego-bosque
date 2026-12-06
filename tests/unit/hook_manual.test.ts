// ?manual=1 detiene el bucle del juego: sirve a las pruebas guiadas, pero en el sitio publicado un enlace con ese
// parámetro no debe poder congelar el juego de nadie (análisis de seguridad S1, B3).
import { afterEach, describe, expect, it, vi } from 'vitest';

async function manualCon(search: string): Promise<boolean> {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  vi.stubGlobal('window', {});
  return (await import('../../src/hook')).manual;
}

describe('?manual=1', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('detiene el bucle en desarrollo', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('MODE', 'development');
    expect(await manualCon('?manual=1')).toBe(true);
  });
  it('detiene el bucle en el build de pruebas (un solo archivo)', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('MODE', 'single');
    expect(await manualCon('?manual=1')).toBe(true);
  });
  it('no hace nada en el build publicado', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('MODE', 'production');
    expect(await manualCon('?manual=1')).toBe(false);
  });
  it('sin el parámetro el bucle corre en cualquier build', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('MODE', 'development');
    expect(await manualCon('')).toBe(false);
  });
});
