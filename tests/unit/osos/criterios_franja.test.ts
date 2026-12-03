// Criterio J8 de osos-v3 §15: ningún oso sale de su franja ni de su correa (troncos, bordes y embestida).
import { describe, expect, it } from 'vitest';
import { crearCtx } from '../../../src/game/osos/campo';
import { empezarAviso } from '../../../src/game/osos/ataques_oso';
import { moverOso } from '../../../src/game/osos/ctx';
import { colocar, data, inmortal, monteListo, paso, ponerArbolesAntiguos, soloOso } from './ayuda_osos';

const MS = 1000 / 60;

describe('J8 ningún oso pisa fuera de su franja', () => {
  it('60 000 pasos con un jugador que los provoca desde el refugio', () => {
    const s = monteListo(172, 940);
    ponerArbolesAntiguos(s);
    inmortal(s);
    const f = data.osos.monte.franja_osos;
    let fuera = 0;
    for (let i = 0; i < 60000; i++) {
      paso(s, { dx: Math.sin(i / 90), dy: Math.sin(i / 400) * 0.5, disparar: i % 40 < 20 });
      s.player.y = Math.max(f.y_max + 4, Math.min(985, s.player.y));
      s.monte.jugador.y = s.player.y;
      for (const o of s.monte.osos) if (o.y < f.y_min - 1e-6 || o.y > f.y_max + 1e-6) fuera++;
    }
    expect(fuera).toBe(0);
  });
});

describe('J8 ampliado: el empuje de un tronco ni la correa sacan al oso de su sitio', () => {
  it('un tronco en el borde de la franja no empuja al oso fuera (parte baja y umbral)', () => {
    const f = data.osos.monte.franja_osos;
    const w = data.balance.world.width;
    for (const [tx, ty] of [[310, 890], [150, 690], [40, 880], [44, 700]]) {
      for (let k = 0; k < 40; k++) {
        const s = monteListo(172, 940);
        ponerArbolesAntiguos(s);
        const o = soloOso(s, 'pardo_a');
        // Sobre el borde de la franja, a distancias distintas del centro del tronco y empujando desde cada lado.
        const y = k % 2 === 0 ? f.y_max : f.y_min;
        const x = tx + (k - 20) * 0.7;
        colocar(s, o, x, y, 172, 940);
        const c = crearCtx(s, data, MS);
        for (const [dx, dy] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
          moverOso(c, o, dx, dy, true);
          expect(o.y, `y en (${x}, ${y}) tronco (${tx}, ${ty})`).toBeGreaterThanOrEqual(f.y_min - 1e-9);
          expect(o.y).toBeLessThanOrEqual(f.y_max + 1e-9);
          expect(o.x).toBeGreaterThanOrEqual(8 - 1e-9);
          expect(o.x).toBeLessThanOrEqual(w - 8 + 1e-9);
        }
      }
    }
  });
  it('en una esquina el borde lateral manda sobre la franja (choque, no solo freno)', () => {
    const f = data.osos.monte.franja_osos;
    const s = monteListo(172, 940);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 9, f.y_max - 1, 172, 940);
    expect(moverOso(crearCtx(s, data, MS), o, -5, 5, true)).toBe('lateral');
  });
  it('la embestida frena en seco en la correa, sin aturdirse ni salir de ella', () => {
    const s = monteListo(250, 842);
    inmortal(s);
    const o = soloOso(s, 'pardo_a');
    const [gx, gy] = data.osos.individuos[0].guarida;
    const correa = data.osos.tipos.pardo.correa_px;
    colocar(s, o, gx + correa - 40, gy, 250, 842);
    empezarAviso(crearCtx(s, data, MS), o, 'embestida', 0);
    let maxD = 0;
    let choque = false;
    for (let i = 0; i < 200 && (o.estado === 'AVISO' || o.estado === 'ACTIVO'); i++) {
      for (const e of paso(s)) if (e.t === 'oso_choque') choque = true;
      maxD = Math.max(maxD, Math.hypot(o.x - gx, o.y - gy));
    }
    expect(maxD).toBeLessThanOrEqual(correa + 1e-6);
    expect(maxD).toBeGreaterThan(correa - 1);
    expect(choque).toBe(false);
    expect(o.estado).not.toBe('ATURDIDO');
  });
});
