// Núcleo del jugador con un entorno mínimo (un rectángulo y blancos redondos): sin jefe ni arena.
import { describe, expect, it } from 'vitest';
import { cfg, nuevo } from './ayuda';
import { esInvulnerableNucleo, golpearNucleo, pasoJugadorNucleo } from '../../../src/game/combate/nucleo_jugador';
import { rayoContraCirculo } from '../../../src/game/combate/geometria';
import type { EntradaCombate } from '../../../src/game/combate/tipos';
import type { Anfitrion, Entorno, EventoJugador, GolpeDisparo } from '../../../src/game/combate/tipos_jugador';

interface Blanco { x: number; y: number; radio: number; id: string }
interface Mundo { h: Anfitrion & { eventos: EventoJugador[] }; ent: Entorno; disparos: GolpeDisparo[][] }

/** Rectángulo de ±300 px, un terreno liso y los blancos que se pidan. El jugador nace en el origen. */
function mundo(blancos: Blanco[] = [], ayuda = false): Mundo {
  const j = nuevo().jugador;
  j.x = 0;
  j.y = 0;
  const h = { jugador: j, eventos: [] as EventoJugador[], rng: 11, multDano: 1, multRecarga: 1 };
  const disparos: GolpeDisparo[][] = [];
  const ent: Entorno = {
    resolver: (p) => ({ x: Math.max(-300, Math.min(300, p.x)), y: Math.max(-300, Math.min(300, p.y)) }),
    terreno: () => ({ velMult: 1, empujePxS: { x: 0, y: 0 } }),
    blancoAyuda: () => (ayuda && blancos.length ? blancos[0] : null),
    rayo: (o, u, tMax) => {
      let mejor: { t: number; blanco: string; bloquea: boolean } | null = null;
      for (const b of blancos) {
        const t = rayoContraCirculo(o, u, b, b.radio);
        if (t !== null && t <= tMax && (!mejor || t < mejor.t)) mejor = { t, blanco: b.id, bloquea: false };
      }
      return mejor;
    },
    alcance: () => 1000,
    aplicarDisparo: (g) => void disparos.push(g),
  };
  return { h, ent, disparos };
}

const quieto: EntradaCombate = { dx: 0, dy: 0, rodar: false, disparar: false, frasco: false };
const paso = (m: Mundo, e: Partial<EntradaCombate> = {}, dt = 10): void => pasoJugadorNucleo(m.h, m.ent, { ...quieto, ...e }, cfg, dt);
const tipos = (m: Mundo): string[] => m.h.eventos.map((e) => e.t);

/** Empieza a rodar y avanza hasta que la rodada lleve al menos `ms`. */
function rodarHasta(m: Mundo, ms: number): void {
  paso(m, { rodar: true, dx: 1 });
  while (m.h.jugador.tRodada < ms) paso(m, { dx: 1 });
}

describe('núcleo del jugador: i-frames de la rodada (40 a 360 ms)', () => {
  it('antes de 40 ms el golpe entra; dentro de la ventana se esquiva; después de 360 ms entra otra vez', () => {
    for (const [ms, esperado] of [[30, 'entro'], [50, 'esquivado'], [200, 'esquivado'], [350, 'esquivado'], [370, 'entro']] as const) {
      const m = mundo();
      rodarHasta(m, ms);
      expect(golpearNucleo(m.h, m.ent, cfg, 10, 'x', { x: -50, y: 0 }), `a ${ms} ms`).toBe(esperado);
    }
  });

  it('un golpe que entra deja 700 ms de invulnerabilidad; uno esquivado no', () => {
    const m = mundo();
    expect(golpearNucleo(m.h, m.ent, cfg, 10, 'x', { x: 0, y: 50 })).toBe('entro');
    expect(m.h.jugador.vida).toBe(m.h.jugador.vidaMax - 10);
    expect(esInvulnerableNucleo(m.h.jugador)).toBe(true);
    expect(golpearNucleo(m.h, m.ent, cfg, 10, 'x', { x: 0, y: 50 })).toBe('invulnerable');
    expect(m.h.jugador.vida).toBe(m.h.jugador.vidaMax - 10);
    const r = mundo();
    rodarHasta(r, 100);
    golpearNucleo(r.h, r.ent, cfg, 10, 'x', { x: 0, y: 50 });
    expect(r.h.jugador.tInvuln).toBe(0);
  });

  it('esquiva perfecta: solo en los primeros 120 ms de i-frames, una vez por rodada, y da stamina', () => {
    const m = mundo();
    rodarHasta(m, 50);
    const antes = m.h.jugador.stamina;
    golpearNucleo(m.h, m.ent, cfg, 10, 'x', { x: 0, y: 50 });
    expect(tipos(m)).toContain('esquiva_perfecta');
    expect(m.h.jugador.stamina).toBeCloseTo(antes + 12.5, 6);
    m.h.eventos.length = 0;
    golpearNucleo(m.h, m.ent, cfg, 10, 'x', { x: 0, y: 50 });
    expect(tipos(m)).not.toContain('esquiva_perfecta');
    const tarde = mundo();
    rodarHasta(tarde, 250);
    golpearNucleo(tarde.h, tarde.ent, cfg, 10, 'x', { x: 0, y: 50 });
    expect(tipos(tarde)).not.toContain('esquiva_perfecta');
  });

  it('el golpe empuja 16 px en dirección contraria a quien lo dio', () => {
    const m = mundo();
    golpearNucleo(m.h, m.ent, cfg, 10, 'x', { x: 0, y: -40 });
    expect(m.h.jugador.y).toBeCloseTo(16, 6);
    expect(m.h.jugador.x).toBeCloseTo(0, 6);
  });
});

describe('núcleo del jugador: búfer de 150 ms', () => {
  it('una pulsación de rodar durante la recuperación se ejecuta si la recuperación acaba antes de 150 ms', () => {
    const m = mundo();
    m.h.jugador.rodadaRecMs = 100;
    paso(m, { rodar: true });
    for (let i = 0; i < 12; i++) paso(m);
    expect(tipos(m)).toContain('rodada');
  });

  it('pero se pierde si hace falta esperar más de 150 ms', () => {
    const m = mundo();
    m.h.jugador.rodadaRecMs = 200;
    paso(m, { rodar: true });
    for (let i = 0; i < 25; i++) paso(m);
    expect(tipos(m)).not.toContain('rodada');
  });
});

describe('núcleo del jugador: stamina', () => {
  it('rodar cuesta 25 y la stamina espera 500 ms antes de regenerar a 45/s', () => {
    const m = mundo();
    paso(m, { rodar: true });
    expect(m.h.jugador.stamina).toBe(75);
    for (let i = 0; i < 40; i++) paso(m);
    expect(m.h.jugador.stamina).toBe(75);
    for (let i = 0; i < 20; i++) paso(m);
    expect(m.h.jugador.stamina).toBeGreaterThan(75);
    expect(m.h.jugador.stamina).toBeLessThanOrEqual(75 + 45 * 0.3);
  });

  it('sin stamina suficiente no rueda y avisa', () => {
    const m = mundo();
    m.h.jugador.stamina = 10;
    paso(m, { rodar: true });
    expect(tipos(m)).toContain('sin_stamina');
    expect(m.h.jugador.rodando).toBe(false);
  });
});

describe('núcleo del jugador: recarga y frasco', () => {
  it('rodar cancela la recarga en curso', () => {
    const m = mundo();
    m.h.jugador.cartuchos = 0;
    paso(m);
    expect(m.h.jugador.recargando).toBe(true);
    paso(m, { rodar: true });
    expect(m.h.jugador.recargando).toBe(false);
    expect(m.h.jugador.recargaMs).toBe(0);
  });

  it('el frasco cura 40 a los 600 ms y un golpe lo interrumpe', () => {
    const m = mundo();
    m.h.jugador.vida = 30;
    paso(m, { frasco: true });
    for (let i = 0; i < 61; i++) paso(m);
    expect(m.h.jugador.vida).toBe(70);
    const n = mundo();
    n.h.jugador.vida = 30;
    paso(n, { frasco: true });
    for (let i = 0; i < 20; i++) paso(n);
    golpearNucleo(n.h, n.ent, cfg, 5, 'x', { x: 0, y: 50 });
    expect(tipos(n)).toContain('frasco_interrumpido');
    for (let i = 0; i < 100; i++) paso(n);
    expect(n.h.jugador.vida).toBe(25);
  });
});

describe('núcleo del jugador: cuerpos al moverse', () => {
  it('al rodar y al ser empujado los cuerpos no estorban; al caminar sí', () => {
    const m = mundo();
    const usos: boolean[] = [];
    const base = m.ent.resolver;
    m.ent.resolver = (p, conCuerpos) => (usos.push(conCuerpos), base(p, conCuerpos));
    paso(m, { dx: 1 });
    expect(usos).toEqual([true]);
    usos.length = 0;
    golpearNucleo(m.h, m.ent, cfg, 5, 'x', { x: -20, y: 0 });
    expect(usos).toEqual([false]);
    const r = mundo();
    const usosR: boolean[] = [];
    const baseR = r.ent.resolver;
    r.ent.resolver = (p, conCuerpos) => (usosR.push(conCuerpos), baseR(p, conCuerpos));
    paso(r, { rodar: true, dx: 1 });
    paso(r, { dx: 1 });
    expect(usosR.length).toBeGreaterThan(0);
    expect(usosR.every((v) => v === false)).toBe(true);
  });
});
