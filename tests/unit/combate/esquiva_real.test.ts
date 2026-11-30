import { describe, expect, it } from 'vitest';
import { cfg, entrada } from './ayuda';
import { crearCombate, pasoCombate } from '../../../src/game/combate/combate';
import type { EstadoCombate, Vec } from '../../../src/game/combate/tipos';

const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
const DT = 10;

interface Caso {
  id: string;
  fase: 1 | 2;
  jefe: Vec;
  jugador: Vec;
  /** Dirección de la rodada: se queda DENTRO del área, así que solo salvan los i-frames. */
  dir: Vec;
}

/** Un caso por tipo de área: cono, franja que avanza y círculos. */
const CASOS: Caso[] = [
  { id: 'abrazo', fase: 1, jefe: { x: 30, y: 40 }, jugador: { x: 52, y: 40 }, dir: { x: 0, y: 1 } },
  { id: 'venados', fase: 2, jefe: { x: 40, y: -30 }, jugador: { x: 40, y: 50 }, dir: { x: 1, y: 0 } },
  { id: 'pinos', fase: 2, jefe: { x: 40, y: -10 }, jugador: { x: 40, y: 50 }, dir: { x: 0, y: -1 } },
];

function preparar(k: Caso): EstadoCombate {
  const c = crearCombate(cfg, sin, 21);
  c.jefe.fase = k.fase;
  c.jefe.vida = k.fase === 1 ? 300 : 150;
  c.jefe.estado = 'NEUTRAL';
  c.jefe.vientoMs = cfg.jefe.viento.cada_ms;
  c.jefe.x = k.jefe.x;
  c.jefe.y = k.jefe.y;
  c.jugador.x = k.jugador.x;
  c.jugador.y = k.jugador.y;
  c.jefe.forzado = k.id;
  c.jefe.tEstado = 1e6;
  return c;
}

interface Salida {
  tGolpe: number | null;
  perfecta: boolean;
  vida: number;
}

/** Corre el ataque con la entrada real. Si `rodarEn` no es null, pulsa Rodar en ese instante (ms desde el inicio). */
function correr(k: Caso, rodarEn: number | null): Salida {
  const c = preparar(k);
  const s: Salida = { tGolpe: null, perfecta: false, vida: 0 };
  let t = 0;
  let empezo = false;
  for (let i = 0; i < 400; i++) {
    const rodar = rodarEn !== null && t === rodarEn;
    pasoCombate(c, entrada(rodar ? { rodar: true, dx: k.dir.x, dy: k.dir.y } : {}), cfg, DT);
    t += DT;
    if (c.jefe.estado !== 'NEUTRAL') empezo = true;
    // Solo cuenta el ataque forzado: al volver a NEUTRAL termina la prueba.
    if (empezo && c.jefe.estado === 'NEUTRAL') break;
    for (const e of c.eventos) {
      if (e.t === 'golpe_jugador' && s.tGolpe === null) s.tGolpe = t;
      if (e.t === 'esquiva_perfecta') s.perfecta = true;
    }
  }
  s.vida = c.jugador.vida;
  return s;
}

describe('esquiva con rodada real sincronizada con el aviso', () => {
  for (const k of CASOS) {
    describe(k.id, () => {
      const control = correr(k, null);

      it('quieto, el ataque golpea (el escenario es válido)', () => {
        expect(control.tGolpe).not.toBeNull();
        expect(control.vida).toBeLessThan(cfg.jugador.vida);
      });

      it('rodando para que los i-frames cubran el impacto no hay daño', () => {
        const rodarEn = Math.round(((control.tGolpe as number) - 150) / DT) * DT;
        const s = correr(k, rodarEn);
        expect(s.tGolpe).toBeNull();
        expect(s.vida).toBe(cfg.jugador.vida);
      });

      it('la rodada hecha demasiado pronto ya no protege', () => {
        const rodarEn = Math.max(0, Math.round(((control.tGolpe as number) - 600) / DT) * DT);
        const s = correr(k, rodarEn);
        expect(s.tGolpe).not.toBeNull();
      });
    });
  }
});
