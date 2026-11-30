import { describe, expect, it } from 'vitest';
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { avanzar, cfg } from './ayuda';
import { crearCombate } from '../../../src/game/combate/combate';
import { danarJefe } from '../../../src/game/combate/jefe';
import type { EstadoCombate } from '../../../src/game/combate/tipos';

const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
/** Modo antiguo de la postura (suma en cualquier estado). */
const cfgLibre = cargarConfig({ ...datos, jefe: { ...datos.jefe, postura: { ...datos.jefe.postura, solo_en_recuperacion: false } } });

function conAtaque(fase: 2 | 3, id: string): EstadoCombate {
  const c = crearCombate(cfg, sin, 11);
  c.jefe.fase = fase;
  c.jefe.vida = cfg.jefe.fases[fase - 2].hasta_vida;
  c.jefe.estado = 'NEUTRAL';
  c.jefe.x = 0;
  c.jefe.y = -40;
  c.jefe.forzado = id;
  c.jefe.tEstado = 1e6;
  c.jugador.vida = c.jugador.vidaMax = 100000;
  c.jugador.x = 90;
  c.jugador.y = 60;
  return c;
}

function hastaActivo(c: EstadoCombate): void {
  for (let i = 0; i < 400 && c.jefe.estado !== 'ACTIVO'; i++) avanzar(c, 10);
  expect(c.jefe.estado).toBe('ACTIVO');
}

describe('aturdimiento pendiente en ataques de varios golpes', () => {
  it('jabali: si la postura se llena en la 1.a embestida, se aturde sin hacer la 2.a', () => {
    const c = conAtaque(2, 'jabali');
    hastaActivo(c);
    expect(c.jefe.golpeIdx).toBe(0);
    danarJefe(c, cfgLibre, cfg.jefe.fases[1].postura_max + 1, false);
    expect(c.jefe.aturdidoPendiente).toBe(true);
    const visto: string[] = [];
    for (let i = 0; i < 300; i++) {
      avanzar(c, 10);
      visto.push(c.jefe.estado);
      if (c.jefe.estado === 'ATURDIDO') break;
    }
    expect(c.jefe.estado).toBe('ATURDIDO');
    expect(visto).not.toContain('TELEGRAPH');
    expect(c.jefe.golpeIdx).toBe(0);
  });

  it('conteo: lo mismo en el primer golpe (si hubiera postura)', () => {
    const c = conAtaque(3, 'conteo');
    hastaActivo(c);
    c.jefe.aturdidoPendiente = true;
    const visto: string[] = [];
    for (let i = 0; i < 100; i++) {
      avanzar(c, 10);
      visto.push(c.jefe.estado);
      if (c.jefe.estado === 'ATURDIDO') break;
    }
    expect(visto).not.toContain('TELEGRAPH');
    expect(c.jefe.estado).toBe('ATURDIDO');
  });

  it('sin aturdimiento pendiente, el jabali sí encadena la 2.a embestida', () => {
    const c = conAtaque(2, 'jabali');
    hastaActivo(c);
    let aviso2 = false;
    for (let i = 0; i < 300 && !aviso2; i++) {
      avanzar(c, 10);
      aviso2 = c.jefe.estado === 'TELEGRAPH' && c.jefe.golpeIdx === 1;
    }
    expect(aviso2).toBe(true);
  });
});
