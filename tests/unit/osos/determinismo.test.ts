// Determinismo, azar prohibido y reglas sueltas del monte: sin escopeta, botín, ventisca, entrada y salida, regeneración.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bought } from '../ayuda';
import { enMonte, fueraDelMonte, puedeTalar } from '../../../src/game/osos/monte';
import { acechar, avanzar, colocar, data, inmortal, monteListo, paso, ponerArbolesAntiguos, soloOso } from './ayuda_osos';
import type { Input } from '../../../src/game/tipos';

function partida(seed: number) {
  const s = monteListo(172, 800, seed);
  ponerArbolesAntiguos(s);
  for (const o of s.monte.osos) acechar(o, 'embestida', 300);
  return s;
}

/** Entradas de mentira, pero fijas: un generador propio de la prueba. */
function entradaFalsa(): (i: number) => Input {
  let k = 12345;
  const r = (): number => { k = (Math.imul(k, 1103515245) + 12345) & 0x7fffffff; return k / 0x7fffffff; };
  return () => ({ dx: r() * 2 - 1, dy: r() * 2 - 1, rodar: r() < 0.03, disparar: r() < 0.5, frasco: r() < 0.01 });
}

describe('determinismo', () => {
  it('misma semilla y mismas entradas dan el mismo estado tras 3 000 pasos', () => {
    const a = partida(42);
    const b = partida(42);
    avanzar(a, 3000, entradaFalsa());
    avanzar(b, 3000, entradaFalsa());
    expect(a.monte).toEqual(b.monte);
    expect(a.rng).toBe(b.rng);
    expect([a.player.x, a.player.y, a.coins]).toEqual([b.player.x, b.player.y, b.coins]);
  });
  it('otra semilla da otra pelea', () => {
    const a = partida(42);
    const b = partida(43);
    avanzar(a, 600, entradaFalsa());
    avanzar(b, 600, entradaFalsa());
    expect(a.monte.osos.map(o => [o.x, o.y])).not.toEqual(b.monte.osos.map(o => [o.x, o.y]));
  });
  it('src/game/osos no usa Math.random, Date.now ni performance.now', () => {
    const dir = new URL('../../../src/game/osos/', import.meta.url);
    const archivos = readdirSync(dir).filter(f => f.endsWith('.ts'));
    expect(archivos.length).toBeGreaterThan(8);
    for (const f of archivos) expect(readFileSync(new URL(f, dir), 'utf8'), f).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('reglas del monte', () => {
  it('sin escopeta los osos no detectan', () => {
    const s = monteListo(130, 842);
    s.upgrades.bought = [];
    soloOso(s, 'pardo_a');
    avanzar(s, 120);
    expect(s.monte.osos[0].estado).toBe('DEAMBULAR');
    expect(enMonte(s, data)).toBe(false);
  });
  it('el botín se recoge de a una pieza cada 80 ms mientras quepa, y caduca a los 90 s', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 84, 842, 120, 842);
    s.monte.botin.push({ id: 1, x: 120, y: 842, n: 4, t: 0, recogeMs: 80 });
    s.carry = Array(data.balance.player.carry_capacity - 2).fill('wood');
    avanzar(s, 30);
    expect(s.carry.filter(i => i === 'meat_bear').length).toBe(2);
    expect(s.monte.botin[0].n).toBe(2);
    colocar(s, o, 84, 842, 300, 950);
    s.monte.botin[0].t = 89.9;
    avanzar(s, 10);
    expect(s.monte.botin).toEqual([]);
  });
  it('la ventisca cicla calma, aviso y racha, y en racha detectan a 55 y no a 95', () => {
    const s = monteListo(84 + 70, 842);
    soloOso(s, 'pardo_a').pausaMs = 1e9;
    s.monte.dentro = true;
    s.monte.ventisca = { fase: 'racha', t: 0, calmaS: 20 };
    avanzar(s, 30);
    expect(s.monte.osos[0].estado).toBe('DEAMBULAR');
    s.monte.ventisca = { fase: 'calma', t: 0, calmaS: 20 };
    avanzar(s, 30);
    expect(s.monte.osos[0].estado).toBe('ALERTA');
    const t = monteListo(100, 600);
    soloOso(t, 'cano');
    const fases: string[] = [];
    avanzar(t, 60 * 40, undefined, []).forEach(r => { if (r.e.t === 'ventisca') fases.push(r.e.fase); });
    expect(fases.slice(0, 3)).toEqual(['aviso', 'racha', 'calma']);
  });
  it('al salir se rellenan frascos y el hacha espera tras disparar', () => {
    const s = monteListo(172, 940);
    soloOso(s, 'pardo_a');
    paso(s, { dx: 0, dy: 0, disparar: true });
    expect(puedeTalar(s)).toBe(false);
    s.monte.jugador.frascos = 0;
    s.player.y = 1000;
    fueraDelMonte(s, data, 1 / 60);
    expect(s.monte.dentro).toBe(false);
    expect(s.monte.jugador.frascos).toBe(2);
    expect(puedeTalar(s)).toBe(true);
  });
  it('la vida vuelve a 5/s tras 5 s sin daño ni osos en pelea, y a 25/s fuera', () => {
    const s = monteListo(172, 950);
    for (const o of s.monte.osos) { o.estado = 'MUERTO'; o.respawnT = 1e9; }
    paso(s);
    s.monte.jugador.vida = 50;
    avanzar(s, 240);
    expect(s.monte.jugador.vida).toBe(50);
    avanzar(s, 120);
    expect(s.monte.jugador.vida).toBeCloseTo(55, 0);
    s.player.y = 1000;
    for (let i = 0; i < 60; i++) fueraDelMonte(s, data, 1 / 60);
    expect(s.monte.jugador.vida).toBeCloseTo(80, 0);
  });
  it('las mejoras de vida suben la vida máxima del monte', () => {
    const s = monteListo();
    paso(s);
    expect([s.monte.jugador.vidaMax, s.monte.frascosMax]).toEqual([100, 2]);
    s.monte.jugador.vida = 40;
    s.monte.jugador.frascos = 1;
    bought(s, ['vida_1', 'frasco_3']);
    paso(s);
    // La diferencia (25 de vida, 1 frasco) se suma una sola vez a lo que había, no se rellena todo.
    expect([s.monte.jugador.vidaMax, s.monte.jugador.vida, s.monte.frascosMax, s.monte.jugador.frascos]).toEqual([125, 65, 3, 2]);
    paso(s);
    expect([s.monte.jugador.vida, s.monte.jugador.frascos]).toEqual([65, 2]);
  });
});
