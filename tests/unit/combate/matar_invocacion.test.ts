import { describe, expect, it } from 'vitest';
import { avanzar, cfg, congelar, nuevo } from './ayuda';
import { matarInvocacion } from '../../../src/game/combate/ataques';

function conConejo(vidaPerdigones: number) {
  const c = nuevo();
  congelar(c);
  c.jefe.x = 0;
  c.jefe.y = -90;
  c.jugador.x = 0;
  c.jugador.y = 40;
  c.jugador.mira = { x: 0, y: -1 };
  c.invocaciones.push({ id: 7, dueno: 'conejos', tipo: 'conejo', x: 0, y: 20, vx: 0, vy: 0, radio: 6, vidaMs: 4000, dano: 8, solida: false, vidaPerdigones });
  return c;
}

describe('una sola función para matar invocaciones', () => {
  it('matarInvocacion descuenta n perdigones de una vez', () => {
    const c = conConejo(2);
    expect(matarInvocacion(c, 7, 1)).toBe(false);
    expect(matarInvocacion(c, 7, 1)).toBe(true);
    const d = conConejo(3);
    expect(matarInvocacion(d, 7, 3)).toBe(true);
    expect(d.invocaciones).toHaveLength(0);
  });

  it('la escopeta mata al conejo con vida 1 y lo deja vivo con vida mayor al número de perdigones que lo alcanzan', () => {
    const uno = conConejo(1);
    avanzar(uno, 20, { disparar: true });
    expect(uno.invocaciones.find((v) => v.id === 7)).toBeUndefined();
    const duro = conConejo(100);
    avanzar(duro, 20, { disparar: true });
    const v = duro.invocaciones.find((w) => w.id === 7)!;
    expect(v.vidaPerdigones).toBeLessThan(100);
    expect(v.vidaPerdigones).toBeGreaterThan(100 - cfg.escopeta.perdigones - 1);
  });
});
