import { describe, it, expect } from 'vitest';
import { textos, validarTextos, type Textos } from '../../../src/game/narrativa/textos';

const t = textos();

describe('caídas por oso', () => {
  it('la palabra de la caída por oso es la misma que la de la otra caída: toda caída la cobra él', () => {
    expect(t.oso.caida.palabra).toBe(t.caida.palabra);
  });
  it('la línea de disculpa por los osos existe junto a los demás textos de caída por oso', () => {
    expect(t.oso.caida.disculpa.trim().length).toBeGreaterThan(0);
  });
  it('falta de cualquier texto de caída por oso se detecta al validar', () => {
    for (const k of ['palabra', 'despertar', 'disculpa', 'perdida', 'perdida_sin_monedas'] as const) {
      const roto = structuredClone(t) as Textos;
      roto.oso.caida[k] = '';
      expect(validarTextos(roto).join()).toContain(`oso.caida.${k}`);
    }
  });
});
