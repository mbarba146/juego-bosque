// Criterios J9 a J13 de osos-v3 §15: la caída, el cruce, la escopeta como requisito, el costo de un paso y la velocidad.
import { describe, expect, it } from 'vitest';
import { bought } from '../ayuda';
import { caidasTotales } from '../../../src/game/osos/caida';
import { crearCtx } from '../../../src/game/osos/campo';
import { danarJugador } from '../../../src/game/osos/ctx';
import { isAvailable } from '../../../src/game/mejoras';
import { acechar, avanzar, data, inmortal, monteListo, ponerArbolesAntiguos, paso, type Registro } from './ayuda_osos';

const MS = 1000 / 60;

describe('J9 la caída por oso', () => {
  function caer(monedas: number) {
    const s = monteListo(172, 800);
    s.coins = monedas;
    s.carry = ['wood', 'meat', 'wood'];
    s.stock = { wood: 7 };
    paso(s);
    const j = s.monte.jugador;
    // Gasta todo antes de caer: la caída es la que lo rellena, no el estado de partida.
    j.frascos = 0;
    j.stamina = 0;
    j.cartuchos = 0;
    j.rodando = true;
    const o = s.monte.osos[0];
    danarJugador(crearCtx(s, data, MS), o, 'embestida', 1000, { x: 0, y: 0 });
    expect(s.monte.jugador.vida).toBe(0);
    const eventos = paso(s);
    return { s, eventos };
  }
  for (const [monedas, pierde] of [[0, 0], [10, 1], [1000, 150], [2000, 300], [5000, 300]] as const) {
    it(`con ${monedas} monedas pierde ${pierde}`, () => {
      const { s, eventos } = caer(monedas);
      expect(s.coins).toBe(monedas - pierde);
      expect(s.monte.monedasPerdidas).toBe(pierde);
      expect(eventos.find(e => e.t === 'oso_caida')).toMatchObject({ monedas: pierde, carga: 3, caidas: 1, ataque: 'embestida' });
    });
  }
  it('vacía la carga, cuenta la caída, deja al jugador en la base con todo lleno y no toca el almacén', () => {
    const { s } = caer(1000);
    const j = s.monte.jugador;
    expect(s.carry).toEqual([]);
    expect(s.monte.caidas).toBe(1);
    expect(caidasTotales(s)).toBe(1);
    expect([s.player.x, s.player.y]).toEqual(data.layout.player.start);
    expect([j.vida, j.frascos, j.cartuchos, j.stamina, j.rodando]).toEqual([j.vidaMax, 2, 2, 100, false]);
    expect(s.stock).toEqual({ wood: 7 });
    expect(s.mode).toBe('caido');
    expect(s.monte.caidoMs).toBe(3200);
    expect(s.monte.osos.every(o => o.estado === 'DEAMBULAR' && o.vida === o.vidaMax)).toBe(true);
  });
  it('la caída emite monte_sale una sola vez y deja el monte como fuera', () => {
    const { s, eventos } = caer(100);
    expect(eventos.filter(e => e.t === 'monte_sale')).toHaveLength(1);
    expect(s.monte.dentro).toBe(false);
  });
  it('con cabaña despierta en la cabaña', () => {
    const s = monteListo(172, 800);
    bought(s, ['cabana']);
    paso(s);
    danarJugador(crearCtx(s, data, MS), s.monte.osos[0], 'zarpazo', 1000, { x: 0, y: 0 });
    paso(s);
    expect([s.player.x, s.player.y]).toEqual(data.layout.landmarks.cabin_respawn);
  });
});

describe('J10 cruzar el monte por el camino central', () => {
  /** Camina de y = 950 al umbral por x = 172. El que rueda lo hace cuando un aviso lo amenaza, tras 200 ms. */
  function cruza(seed: number, rueda: boolean): boolean {
    const s = monteListo(172, 950, seed);
    ponerArbolesAntiguos(s);
    paso(s);
    let espera = -1;
    let ya = '';
    for (let i = 0; i < 1500 && s.mode === 'play'; i++) {
      let entrada: { dx: number; dy: number; rodar?: boolean } = { dx: Math.max(-1, Math.min(1, (172 - s.player.x) / 8)), dy: -1 };
      const amenaza = s.monte.osos.find(o => (o.estado === 'AVISO' || o.estado === 'ACTIVO') && Math.hypot(o.x - s.player.x, o.y - s.player.y) < 150);
      if (rueda && amenaza) {
        const clave = `${amenaza.id}${amenaza.golpeIdx}${amenaza.ataque}${amenaza.estado === 'AVISO' ? '' : 'a'}`;
        const listo = amenaza.ataque === 'embestida' ? amenaza.fijado : true;
        if (listo && espera < 0) espera = i;
        if (espera >= 0 && i - espera >= 200 / MS && ya !== clave.replace(/a$/, '')) {
          ya = clave.replace(/a$/, '');
          const dir = amenaza.dirAtaque;
          const alejar = { x: s.player.x - amenaza.x, y: s.player.y - amenaza.y };
          entrada = amenaza.ataque === 'embestida' ? { dx: -dir.y, dy: dir.x, rodar: true } : { dx: alejar.x, dy: alejar.y, rodar: true };
        }
      } else espera = -1;
      paso(s, entrada);
      if (s.player.y < data.osos.monte.franja_osos.y_min) return true;
    }
    return false;
  }
  const SEMILLAS = Array.from({ length: 100 }, (_, i) => i + 1);

  it('el que solo camina llega vivo en al menos el 60 % de 100 semillas', () => {
    const vivos = SEMILLAS.filter(sd => cruza(sd, false)).length;
    expect(vivos).toBeGreaterThanOrEqual(60);
  });
  it('el que rueda ante los avisos llega vivo en al menos el 90 % de 100 semillas', () => {
    const vivos = SEMILLAS.filter(sd => cruza(sd, true)).length;
    expect(vivos).toBeGreaterThanOrEqual(90);
  });
});

describe('J11 la escopeta es requisito del paso a la zona 5', () => {
  it('sin escopeta no se puede comprar el paso; con ella sí', () => {
    const paso5 = data.balance.upgrades.find(u => u.id === 'camino_z5')!;
    expect(paso5.requires).toContain('escopeta');
    const s = monteListo();
    s.upgrades.bought = ['hacha_acero', 'carretero'];
    s.cards.found = Array.from({ length: 30 }, (_, i) => i + 1);
    expect(isAvailable(s, paso5)).toBe(false);
    s.upgrades.bought.push('escopeta');
    expect(isAvailable(s, paso5)).toBe(true);
  });
});

describe('J12 costo de la lógica', () => {
  it('10 000 pasos con los tres osos en pelea tardan menos de 500 ms', () => {
    const s = monteListo(160, 790);
    ponerArbolesAntiguos(s);
    inmortal(s);
    for (const o of s.monte.osos) acechar(o, 'zarpazo', 300);
    const t0 = performance.now();
    const log: Registro[] = [];
    avanzar(s, 10000, i => ({ dx: Math.sin(i / 50) * 0.5, dy: 0, disparar: i % 30 < 10 }), log);
    const ms = performance.now() - t0;
    expect(log.some(r => r.e.t === 'oso_aviso')).toBe(true);
    expect(ms).toBeLessThan(500);
  });
});

describe('J13 velocidad en la zona 5', () => {
  function recorrido(botas: boolean): number {
    const s = monteListo(100, 800);
    if (botas) bought(s, ['botas']);
    for (const o of s.monte.osos) { o.estado = 'MUERTO'; o.respawnT = 1e9; o.x = -500; }
    paso(s);
    const x0 = s.player.x;
    avanzar(s, 60, { dx: 1, dy: 0 });
    return s.player.x - x0;
  }
  it('85 px/s con y sin botas', () => {
    expect(recorrido(false)).toBeCloseTo(85, 3);
    expect(recorrido(true)).toBeCloseTo(85, 3);
  });
});
