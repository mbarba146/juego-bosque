// Criterios J1, J5, J6 y J7 de osos-v3 §15: los ataques, los i-frames, la piel y los choques. J2–J4 están en
// criterios_avisos.test.ts y J8 en criterios_franja.test.ts.
import { describe, expect, it } from 'vitest';
import { crearCtx } from '../../../src/game/osos/campo';
import { empezarAviso } from '../../../src/game/osos/ataques_oso';
import { recibirDisparo } from '../../../src/game/osos/oso_dano';
import { danarJugador } from '../../../src/game/osos/ctx';
import type { AtaqueOso, EstadoOso } from '../../../src/game/osos/tipos';
import { avanzar, colocar, data, inmortal, monteListo, paso, ponerArbolesAntiguos, soloOso, type Registro } from './ayuda_osos';

const MS = 1000 / 60;
const A = data.osos.ataques;

/** Respuesta de §6 con 250 ms de reacción. La señal es el aviso (o la fijación de la embestida). */
function respuesta(ataque: AtaqueOso, dir: { x: number; y: number }, desdeOso: { x: number; y: number }) {
  if (ataque === 'embestida') return { dx: -dir.y, dy: dir.x, rodar: true };
  return { dx: desdeOso.x, dy: desdeOso.y, rodar: true };
}

/** Una posición válida en un anillo entre dos radios, repartida por ángulo (100 posiciones distintas). */
function posiciones(r0: number, r1: number) {
  return Array.from({ length: 100 }, (_, i) => {
    const ang = (i * 2.399963) % (Math.PI * 2);
    const r = r0 + ((r1 - r0) * ((i * 37) % 100)) / 99;
    return { x: 180 + Math.cos(ang) * r, y: 790 + Math.sin(ang) * r };
  });
}

function sinDanoCon(ataque: AtaqueOso, r0: number, r1: number, reaccionMs: number, id: 'pardo_a' | 'cano' = 'pardo_a', golpe = 0): number {
  let danos = 0;
  for (const p of posiciones(r0, r1)) {
    const s = monteListo(p.x, p.y);
    const o = soloOso(s, id);
    colocar(s, o, 180, 790, p.x, p.y);
    inmortal(s);
    const vida0 = s.monte.jugador.vida;
    empezarAviso(crearCtx(s, data, MS), o, ataque, golpe);
    const lejos = { x: p.x - 180, y: p.y - 790 };
    const n = Math.hypot(lejos.x, lejos.y);
    const desde = { x: lejos.x / n, y: lejos.y / n };
    let esperaFija = -1;
    let rodo = false;
    for (let i = 0; i < 300 && s.mode === 'play'; i++) {
      const señal = ataque === 'embestida' ? esperaFija : 0;
      if (ataque === 'embestida' && esperaFija < 0 && o.fijado) esperaFija = i;
      const quedan = ataque === 'embestida' ? esperaFija >= 0 && i - esperaFija >= reaccionMs / MS : i >= reaccionMs / MS;
      let entrada = { dx: 0, dy: 0 } as { dx: number; dy: number; rodar?: boolean };
      if (quedan && !rodo && señal !== undefined) {
        rodo = true;
        entrada = respuesta(ataque, o.dirAtaque, desde);
      }
      paso(s, entrada);
      // Un segundo golpe encadenado es otro aviso con su propia reacción (se prueba aparte): aquí termina el primero.
      if (o.estado === 'ACECHO' || o.estado === 'RECUPERACION' || o.estado === 'ATURDIDO' || o.golpeIdx !== golpe) break;
    }
    if (s.monte.jugador.vida < vida0) danos++;
  }
  return danos;
}

describe('J1 reaccionar con 250 ms alcanza (100 posiciones iniciales por ataque)', () => {
  it('zarpazo: rodando hacia atrás no hay daño', () => {
    expect(sinDanoCon('zarpazo', 14, A.zarpazo.usar_hasta_px, 250)).toBe(0);
  });
  it('embestida: rodando de lado tras la fijación no hay daño', () => {
    expect(sinDanoCon('embestida', A.embestida.usar_desde_px, A.embestida.usar_hasta_px, 250)).toBe(0);
  });
  it('aplastar: rodando fuera del círculo no hay daño', () => {
    expect(sinDanoCon('aplastar', 14, A.aplastar.pegado_px, 250)).toBe(0);
  });
});

describe('J1 con los golpes dobles del cano', () => {
  // El segundo golpe de una cadena arranca con su propio aviso (más corto) y la misma respuesta de §6.
  it('el segundo zarpazo (aviso de 380 ms): rodando hacia atrás tras 250 ms no hay daño', () => {
    expect(sinDanoCon('zarpazo', 14, A.zarpazo.usar_hasta_px, 250, 'cano', 1)).toBe(0);
  });
  it('la segunda embestida (fijación a los 400 ms): rodando de lado tras 250 ms no hay daño', () => {
    expect(sinDanoCon('embestida', A.embestida.usar_desde_px, A.embestida.usar_hasta_px, 250, 'cano', 1)).toBe(0);
  });
  it('el primer golpe del cano también se esquiva', () => {
    expect(sinDanoCon('zarpazo', 14, A.zarpazo.usar_hasta_px, 250, 'cano', 0)).toBe(0);
    expect(sinDanoCon('embestida', A.embestida.usar_desde_px, A.embestida.usar_hasta_px, 250, 'cano', 0)).toBe(0);
  });
});

describe('J5 los i-frames de la rodada valen igual que en la arena', () => {
  /** Rueda y recibe un golpe de oso cuando la rodada lleva `k` pasos. Devuelve si bajó la vida. */
  function golpeEnRodada(k: number): boolean {
    const s = monteListo(172, 800);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 172, 760, 172, 800);
    inmortal(s);
    paso(s, { dx: 1, dy: 0, rodar: true });
    for (let i = 1; i < k; i++) paso(s);
    const v0 = s.monte.jugador.vida;
    danarJugador(crearCtx(s, data, MS), o, 'zarpazo', 20, { x: 0, y: 0 });
    return s.monte.jugador.vida < v0;
  }
  it('en 0-39 ms y 361-400 ms hay daño; entre 40 y 360 no', () => {
    expect(golpeEnRodada(1)).toBe(true); // 16 ms
    expect(golpeEnRodada(2)).toBe(true); // 33 ms
    expect(golpeEnRodada(3)).toBe(false); // 50 ms
    expect(golpeEnRodada(12)).toBe(false); // 200 ms
    expect(golpeEnRodada(21)).toBe(false); // 350 ms
    expect(golpeEnRodada(22)).toBe(true); // 366 ms
    expect(golpeEnRodada(24)).toBe(true); // 400 ms
  });
});

describe('J6 piel gruesa', () => {
  const ESTADOS: [EstadoOso, boolean][] = [
    ['DEAMBULAR', false], ['ACECHO', false], ['AVISO', false], ['ACTIVO', false], ['VOLVER', false],
    ['RECUPERACION', true], ['ATURDIDO', true], ['ALERTA', true], ['FURIA', true], ['RETIRADA', true],
  ];
  for (const [estado, abierto] of ESTADOS) {
    it(`${estado}: el daño entra ${abierto ? 'completo' : 'al 40 %'}`, () => {
      const s = monteListo();
      const o = soloOso(s, 'cano');
      o.estado = estado;
      o.furiaUsada = true;
      const v0 = o.vida;
      recibirDisparo(crearCtx(s, data, MS), o, { blanco: 'cano', bloquea: false, perdigones: 8, dano: 10, recorridoMin: 40, punto: { x: 0, y: 0 } });
      expect(v0 - o.vida).toBeCloseTo(abierto ? 10 : 10 * data.osos.tipos.cano.piel_mult, 6);
    });
  }
  it('un disparo que cruza el 50 % deja la vida en el 50 % menos 1 y no mata antes de la furia', () => {
    const s = monteListo();
    const o = soloOso(s, 'pardo_a');
    o.estado = 'ALERTA';
    o.vida = o.vidaMax * 0.6;
    recibirDisparo(crearCtx(s, data, MS), o, { blanco: 'x', bloquea: false, perdigones: 8, dano: 200, recorridoMin: 10, punto: { x: 0, y: 0 } });
    expect(o.vida).toBe(o.vidaMax * 0.5 - 1);
    expect(o.estado).not.toBe('MUERTO');
  });
});

describe('J7 la embestida contra un tronco o contra el borde de la franja', () => {
  it('contra un tronco en pie aturde 1 600 ms', () => {
    const s = monteListo(150, 676);
    ponerArbolesAntiguos(s);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 150, 780, 150, 676);
    inmortal(s);
    empezarAviso(crearCtx(s, data, MS), o, 'embestida', 0);
    const log: Registro[] = [];
    while (o.estado !== 'ATURDIDO' && log.length < 400) avanzar(s, 1, undefined, log);
    expect(o.estado).toBe('ATURDIDO');
    expect(o.durMs).toBe(1600);
    expect(log.some(r => r.e.t === 'oso_choque' && (r.e as { contraArbol: boolean }).contraArbol)).toBe(true);
  });
  it('contra el borde de la franja frena sin aturdirse', () => {
    const s = monteListo(96, 640);
    const o = soloOso(s, 'cano'); // su guarida (96, 716) deja la franja a menos de su correa
    colocar(s, o, 96, 716, 96, 640);
    inmortal(s);
    empezarAviso(crearCtx(s, data, MS), o, 'embestida', 0);
    const log: Registro[] = [];
    for (let i = 0; i < 150 && o.estado !== 'RECUPERACION'; i++) avanzar(s, 1, undefined, log);
    expect(o.estado).toBe('RECUPERACION');
    expect(o.y).toBe(data.osos.monte.franja_osos.y_min);
    expect(log.some(r => r.e.t === 'oso_choque')).toBe(false);
  });
});
