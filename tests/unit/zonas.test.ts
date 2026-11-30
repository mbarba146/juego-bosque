// Celebración de zona y pausa que se nota (design/ux-v2.md §1 y §3).
import { describe, expect, it } from 'vitest';
import { beginResume } from '../../src/game/cartas';
import { lastWalkZone, zoneSlots } from '../../src/game/estado';
import { openZone } from '../../src/game/mejoras';
import { step } from '../../src/game/step';
import { celebrationPhase, skipCelebration } from '../../src/game/zonas';
import { NO_INPUT, data, emptyState, run } from './ayuda';

const u = data.layout.ui;

describe('celebración de zona', () => {
  it('abrir una zona congela el juego y avisa', () => {
    const s = emptyState();
    openZone(s, data, 'zone_2');
    expect(s.mode).toBe('zone');
    expect(s.celebration).toEqual({ zone: 2, t: 0 });
    expect(s.world.deepest).toBe(2);
    expect(s.events.some(e => e.t === 'zone_open')).toBe(true);
    const t = s.t;
    run(s, 30);
    expect(s.t).toBe(t); // el reloj del mundo no corre
    expect(s.celebration!.t).toBeGreaterThan(0);
  });

  it('dura zone_total_s, luego una cuenta corta de reanudar y vuelve a jugar', () => {
    const s = emptyState();
    openZone(s, data, 'zone_3');
    run(s, Math.ceil(u.zone_total_s * 60) + 2);
    expect(s.celebration).toBeNull();
    expect(s.mode).toBe('resume');
    run(s, Math.ceil(u.zone_resume_s * 60) + 2);
    expect(s.mode).toBe('play');
  });

  it('un toque no salta durante la guarda y después salta al regreso exprés', () => {
    const s = emptyState();
    openZone(s, data, 'zone_2');
    run(s, 5);
    expect(skipCelebration(s, data)).toBe(false);
    run(s, Math.ceil(u.zone_skip_guard_s * 60));
    expect(skipCelebration(s, data)).toBe(true);
    expect(s.celebration!.t).toBeCloseTo(u.zone_total_s - u.zone_express_s, 6);
    run(s, Math.ceil(u.zone_express_s * 60) + 2);
    expect(s.mode).not.toBe('zone');
  });

  it('los tramos van de la panorámica al regreso en el orden de los datos', () => {
    expect(celebrationPhase(data, 0)).toBe('hold');
    expect(celebrationPhase(data, (u.zone_pan_start_s + u.zone_pan_end_s) / 2)).toBe('pan');
    expect(celebrationPhase(data, (u.zone_pan_end_s + u.zone_hold_end_s) / 2)).toBe('hold');
    expect(celebrationPhase(data, (u.zone_hold_end_s + u.zone_return_end_s) / 2)).toBe('return');
    expect(celebrationPhase(data, u.zone_return_end_s + 0.1)).toBe('end');
  });
});

describe('pausa', () => {
  it('en pausa nada avanza y la cuenta de reanudar devuelve el juego', () => {
    const s = emptyState();
    run(s, 10);
    s.mode = 'pause';
    const t = s.t;
    run(s, 120);
    expect(s.t).toBe(t);
    beginResume(s, data);
    expect(s.mode).toBe('resume');
    run(s, 5);
    expect(s.t).toBe(t); // la cuenta no mueve el mundo
    run(s, Math.ceil(u.pause_resume_s * 60) + 2);
    expect(s.mode).toBe('play');
    step(s, NO_INPUT, data);
    expect(s.t).toBeGreaterThan(t);
  });
});

describe('constantes del mundo que salen de los datos', () => {
  it('la última zona caminable y los huecos por zona salen de balance.zones', () => {
    expect(lastWalkZone(data)).toBe(5);
    expect(zoneSlots(data)).toBe(7);
    const s = emptyState();
    expect(s.world.earnedAt.length).toBe(zoneSlots(data));
    expect(s.stats.zoneActions.length).toBe(zoneSlots(data));
  });

  it('los números de los empleados y de la colocación viven en data/', () => {
    expect(data.balance.employees.shared.recheck_s).toBeGreaterThan(0);
    expect(data.balance.employees.shared.spawn_dx).toBeGreaterThan(0);
    expect(data.balance.employees.shared.arrive_px).toBeGreaterThan(0);
    expect(data.layout.placement.tree_variants).toBe(3);
    expect(data.layout.placement.top_extra).toBeGreaterThanOrEqual(0);
  });
});
