import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate, pasoCombate } from '../../../src/game/combate/combate';
import { danarJefe } from '../../../src/game/combate/jefe';
import type { EntradaCombate } from '../../../src/game/combate/tipos';

const cfg = cargarConfig(datos);
const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };

describe('config', () => {
  it('acepta el JSON real', () => {
    expect(cfg.jefe.fases).toHaveLength(3);
    expect(cfg.jefe.vida).toBe(cfg.jefe.rayas * cfg.jefe.vida_por_raya);
  });

  it('falla con mensaje claro si falta un campo', () => {
    const copia = JSON.parse(JSON.stringify(datos));
    delete copia.escopeta.recarga_ms;
    expect(() => cargarConfig(copia)).toThrow(/escopeta\.recarga_ms/);
    const otra = JSON.parse(JSON.stringify(datos));
    otra.jefe.fases[1].ataques[0].telegraph_ms = 'x';
    expect(() => cargarConfig(otra)).toThrow(/jefe\.fases\[1\]\.ataques\[0\]\.telegraph_ms/);
    const sinBloque = JSON.parse(JSON.stringify(datos));
    delete sinBloque.jefe.viento;
    expect(() => cargarConfig(sinBloque)).toThrow(/jefe\.viento/);
  });
});

describe('crearCombate', () => {
  it('valores base', () => {
    const c = crearCombate(cfg, sin, 1);
    expect(c.jugador.vida).toBe(100);
    expect(c.jugador.frascos).toBe(2);
    expect(c.jugador.cartuchos).toBe(2);
    expect(c.jugador.x).toBe(0);
    expect(c.jugador.y).toBe(96);
    expect(c.jugador.mira).toEqual({ x: 0, y: -1 });
    expect(c.jefe.vida).toBe(cfg.jefe.vida);
    expect(c.jefe.fase).toBe(1);
    expect(c.jefe.estado).toBe('SENTADO');
    expect(c.jefe.x).toBe(cfg.arena.jefe_inicio.x);
    expect(c.jefe.y).toBe(cfg.arena.jefe_inicio.y);
    expect(c.resultado).toBe('en_curso');
  });

  it('mejoras: vida 100/125/150 y frascos 2/3/4', () => {
    const vidas = [0, 1, 2].map(n => crearCombate(cfg, { ...sin, vida: n }, 1).jugador.vida);
    const frascos = [0, 1, 2].map(n => crearCombate(cfg, { ...sin, frascos: n }, 1).jugador.frascos);
    expect(vidas).toEqual([100, 125, 150]);
    expect(frascos).toEqual([2, 3, 4]);
  });

  it('mejoras de daño y recarga quedan como multiplicadores', () => {
    const c = crearCombate(cfg, { ...sin, dano: 2, recarga: 2 }, 1);
    expect(c.multDano).toBeCloseTo(1.24);
    expect(c.multRecarga).toBeCloseTo(0.5);
    const d = crearCombate(cfg, { ...sin, recarga: 1 }, 1);
    expect(d.multRecarga).toBeCloseTo(0.75);
  });
});

describe('pasoCombate', () => {
  const entradas: EntradaCombate[] = [
    { dx: 1, dy: 0, rodar: false, disparar: false, frasco: false },
    { dx: 0, dy: -1, rodar: true, disparar: true, frasco: false },
    { dx: -1, dy: -1, rodar: false, disparar: true, frasco: true },
  ];

  it('es determinista 30 s, pasa por las 3 fases con jugador y cuenta los mismos avisos', () => {
    const DT = 1000 / 60;
    // Camina, dispara al norte y rueda: el primer disparo despierta al jefe.
    const jugada: EntradaCombate[] = [
      { dx: 1, dy: 0, rodar: false, disparar: false, frasco: false },
      { dx: 0, dy: -1, rodar: false, disparar: true, frasco: false },
      { dx: -1, dy: 0, rodar: true, disparar: false, frasco: false },
    ];
    const correr = (semilla: number) => {
      const c = crearCombate(cfg, sin, semilla);
      c.jugador.vida = c.jugador.vidaMax = 1e6;
      const avisosPorFase = [0, 0, 0, 0];
      const log: string[] = [];
      for (let i = 0; i < 1800; i++) {
        // Cada 10 s, un golpe fuerte real empuja al jefe a la fase siguiente (con su transición).
        if (i === 600 || i === 1200) danarJefe(c, cfg, 400, false);
        const e = jugada[Math.floor(i / 25) % jugada.length];
        pasoCombate(c, e, cfg, DT);
        for (const ev of c.eventos) {
          if (ev.t === 'aviso') avisosPorFase[c.jefe.fase]++;
          if (ev.t === 'aviso' || ev.t === 'activo' || ev.t === 'cambio_fase') log.push(`${i}:${JSON.stringify(ev)}`);
        }
      }
      return { c, avisosPorFase, log };
    };
    const a = correr(42);
    const b = correr(42);
    expect(a.c).toEqual(b.c);
    expect(a.log).toEqual(b.log);
    expect(a.avisosPorFase).toEqual(b.avisosPorFase);
    expect(a.c.resultado).toBe('en_curso');
    expect(a.c.jefe.fase).toBe(3);
    expect(a.c.tMs).toBeCloseTo(30000);
    expect(a.avisosPorFase[1]).toBeGreaterThan(0);
    expect(a.avisosPorFase[2]).toBeGreaterThan(0);
    expect(a.avisosPorFase[3]).toBeGreaterThan(0);
    expect(correr(43).log).not.toEqual(a.log);
  });

  it('no hace nada si el combate ya terminó', () => {
    const c = crearCombate(cfg, sin, 1);
    c.resultado = 'victoria';
    const antes = JSON.stringify(c);
    pasoCombate(c, entradas[0], cfg, 16);
    expect(JSON.stringify(c)).toBe(antes);
  });

  it('el jugador camina y no sale de la arena', () => {
    const c = crearCombate(cfg, sin, 1);
    for (let i = 0; i < 1200; i++) pasoCombate(c, { dx: 0, dy: 1, rodar: false, disparar: false, frasco: false }, cfg, 1000 / 60);
    expect(Math.hypot(c.jugador.x, c.jugador.y)).toBeLessThanOrEqual(cfg.arena.radio_px + 1e-6);
  });

  it('una caída se registra al llegar la vida a 0', () => {
    const c = crearCombate(cfg, sin, 1);
    c.jugador.vida = 0;
    pasoCombate(c, entradas[0], cfg, 16);
    expect(c.resultado).toBe('caida');
    expect(c.eventos.some(e => e.t === 'caida')).toBe(true);
  });
});

describe('pureza de src/game/combate', () => {
  it('no usa Math.random, Date.now ni performance.now', () => {
    const dir = join(__dirname, '../../../src/game/combate');
    const prohibidos = ['Math.random', 'Date.now', 'performance.now'];
    for (const f of readdirSync(dir)) {
      const ruta = join(dir, f);
      if (!statSync(ruta).isFile()) continue;
      const texto = readFileSync(ruta, 'utf8');
      for (const p of prohibidos) expect(texto.includes(p), `${f} usa ${p}`).toBe(false);
    }
  });
});
