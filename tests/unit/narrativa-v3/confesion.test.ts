import { describe, it, expect } from 'vitest';
import { cfg, entrada } from '../combate/ayuda';
import { crearCombate, pasoCombate } from '../../../src/game/combate/combate';
import { textos, validarTextos, type Textos } from '../../../src/game/narrativa/textos';
import type { EventoCombate } from '../../../src/game/combate/tipos';

const t = textos();
/** Lo mismo que hace src/arena/bucle.ts al recibir `confesion`: busca el momento `rendicion<n>` en textos.json. */
const lineaDe = (momento: string) => t.pelea.lineas.find(l => l.momento === momento);

/** Fase 3 con el jefe a un disparo de rendirse; devuelve los eventos `confesion` de toda la confesión. */
function confesion(): EventoCombate[] {
  const c = crearCombate(cfg, { vida: 0, dano: 0, recarga: 0, frascos: 0 }, 5);
  c.jefe.fase = 3;
  c.jefe.vida = 16;
  c.jefe.estado = 'NEUTRAL';
  c.jefe.tEstado = -1e9;
  c.jefe.x = 0;
  c.jefe.y = 40;
  c.jugador.x = 0;
  c.jugador.y = 68;
  c.jugador.mira = { x: 0, y: -1 };
  const vistos: EventoCombate[] = [];
  for (let i = 0; i < 1200; i++) {
    pasoCombate(c, entrada({ disparar: i === 0 }), cfg, 10);
    vistos.push(...c.eventos.filter(e => e.t === 'confesion'));
  }
  return vistos;
}

describe('la confesión del jefe llega a la pantalla', () => {
  it('cada evento `confesion` del combate tiene su línea con texto en textos.json', () => {
    const ev = confesion();
    expect(ev.length).toBe(cfg.jefe.rendicion.lineas);
    for (const e of ev) {
      if (e.t !== 'confesion') continue;
      expect(lineaDe(`rendicion${e.linea}`)?.texto.trim().length ?? 0).toBeGreaterThan(0);
    }
  });
  it('hay una línea por cada línea que data/combate.json manda decir, y la validación avisa si falta una', () => {
    for (let n = 1; n <= cfg.jefe.rendicion.lineas; n++) expect(lineaDe(`rendicion${n}`)).toBeDefined();
    const roto = structuredClone(t) as Textos;
    roto.pelea.lineas = roto.pelea.lineas.filter(l => l.momento !== 'rendicion2');
    expect(validarTextos(roto).length).toBeGreaterThan(0);
  });
});
