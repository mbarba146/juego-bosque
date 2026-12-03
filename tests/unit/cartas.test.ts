// Cartas: el sorteo de card_drops (economia-v2 §9), las puertas que piden carta y las reglas de lectura (src/game/cartas.ts).
import { describe, expect, it } from 'vitest';
import {
  beginResume, closeCard, doorPayable, pickupCard, readCards, registerAction,
} from '../../src/game/cartas';
import { poleMarks, poleSize, poleText } from '../../src/game/poste';
import { textos } from '../../src/game/narrativa/textos';
import { allSprites } from '../../src/render/sprites';
import { rayasSegmentos } from '../../src/ui/rayas';
import { bought, data, emptyState, run, stand, waiting } from './ayuda';

const CD = data.balance.card_drops;

/** Hace n acciones del jugador en la zona dada; devuelve el id de la primera carta que cae. */
function acciones(s: ReturnType<typeof emptyState>, n: number, zone = 1): number | null {
  for (let i = 0; i < n; i++) {
    const id = registerAction(s, data, zone, 100, 2100);
    if (id !== null) return id;
  }
  return null;
}

describe('sorteo de cartas', () => {
  it('la carta 1 cae en la acción número card_drops[1].value y no antes', () => {
    const s = emptyState();
    const n = Number(CD.cards[0].value);
    expect(acciones(s, n - 1)).toBeNull();
    expect(registerAction(s, data, 1, 100, 2100)).toBe(1);
  });

  it('cae siempre la siguiente en orden y nunca dos sobres a la vez', () => {
    const s = emptyState();
    s.cards.actions = 3;
    expect(acciones(s, 1)).toBe(1);
    expect(s.cards.loot?.id).toBe(1);
    expect(registerAction(s, data, 1, 100, 2100)).toBeNull(); // ya hay un sobre en el suelo
  });

  it('respeta la separación mínima min_gap_s entre cartas', () => {
    const s = emptyState();
    s.cards.found = [1];
    s.rush.count = 1; // la carta 2 va tras la primera hora pico
    s.cards.sinceDropT = CD.min_gap_s - 1;
    expect(acciones(s, 60)).toBeNull();
    s.cards.sinceDropT = CD.min_gap_s + 1;
    expect(acciones(s, 60)).toBe(2);
  });

  it('la carta 2 espera a la primera hora pico terminada', () => {
    const s = emptyState();
    s.cards.found = [1];
    s.cards.sinceDropT = 999;
    expect(acciones(s, 60)).toBeNull();
    s.rush.count = 1;
    expect(acciones(s, 60)).toBe(2);
  });

  it('las cartas de monedas esperan lo ganado en la zona (con la variación fija de la partida)', () => {
    const s = emptyState();
    s.cards.found = [1, 2];
    s.cards.sinceDropT = 999;
    const def = CD.cards.find(c => c.id === 3)!;
    s.earned = Math.floor(def.earned_in_zone! * s.cards.jitter[2]) - 5;
    expect(acciones(s, 60)).toBeNull();
    s.earned += 10;
    expect(acciones(s, 60)).toBe(3);
  });

  it('la variación es fija por partida y está dentro de ±earned_jitter', () => {
    const a = emptyState(1);
    const b = emptyState(2);
    for (const j of a.cards.jitter) expect(Math.abs(j - 1)).toBeLessThanOrEqual(CD.earned_jitter + 1e-9);
    expect(a.cards.jitter).not.toEqual(b.cards.jitter);
    expect(a.cards.jitter.length).toBe(CD.cards.length);
  });

  it('no cae si la zona más honda abierta es menor que min_zone', () => {
    const s = emptyState();
    s.cards.found = [1, 2, 3];
    s.cards.sinceDropT = 999;
    s.stats.zoneKills[2] = 1;
    s.world.deepest = 1;
    s.earned = 1e6;
    expect(acciones(s, 60, 1)).toBeNull();
    s.world.deepest = 2;
    expect(acciones(s, 60, 2)).toBe(4);
  });

  it('la puerta nunca espera a la carta: cuando se puede pagar salvo por la carta, cae en la siguiente acción', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2']);
    s.cards.found = [1, 2, 3, 4, 5];
    s.cards.sinceDropT = 999;
    s.earned = 0; // sin hito de monedas
    s.coins = 10; s.stock.wood = 3;
    expect(doorPayable(s, data, 'camino_z3')).toBe(false);
    expect(acciones(s, 60, 2)).toBeNull();
    s.coins = 200; s.stock.wood = 20;
    expect(doorPayable(s, data, 'camino_z3')).toBe(true);
    expect(registerAction(s, data, 2, 100, 1800)).toBe(6);
  });

  it('una carta intermedia no frena una puerta posterior que ya se puede pagar', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2']);
    s.cards.found = [1, 2, 3, 4]; // sigue la 5, que no es de puerta; la puerta es la 6
    s.cards.sinceDropT = 999;
    s.earned = 0; // sin hito de monedas
    s.coins = 10; s.stock.wood = 3;
    expect(acciones(s, 60, 2)).toBeNull();
    s.coins = 200; s.stock.wood = 20;
    expect(doorPayable(s, data, 'camino_z3')).toBe(true);
    expect(registerAction(s, data, 2, 100, 1800)).toBe(5);
  });

  it('un hito elegible cae como máximo en la pity_actions-ésima acción (garantía)', () => {
    const s = emptyState();
    s.cards.found = [1, 2];
    s.cards.sinceDropT = 999;
    s.earned = 1e6;
    let n = 0;
    while (registerAction(s, data, 1, 100, 2100) === null) { n++; if (n > 100) break; }
    expect(n + 1).toBeLessThanOrEqual(CD.pity_actions);
  });

  it('la carta 15 no cae nunca por el sorteo: la entrega el jefe', () => {
    const s = emptyState();
    s.cards.found = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
    s.world.deepest = 5;
    s.cards.sinceDropT = 1e6; s.earned = 1e9;
    expect(acciones(s, 500, 5)).toBeNull();
    expect(CD.cards.find(c => c.id === 15)?.trigger).toBe('boss_defeated');
  });

  it('la carta 14 es la puerta de la arena y cae al comprar la escopeta', () => {
    const s = emptyState();
    s.cards.found = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    s.world.deepest = 5;
    s.cards.sinceDropT = 999;
    expect(acciones(s, 60, 5)).toBeNull();
    s.upgrades.bought.push('escopeta');
    expect(registerAction(s, data, 5, 100, 700)).toBe(14);
  });

  it('el mismo ritmo de cartas es determinista con la misma semilla', () => {
    const una = (): number[] => {
      const s = emptyState(9);
      const out: number[] = [];
      for (let i = 0; i < 400; i++) {
        s.cards.sinceDropT += 5; s.earned += 15; s.rush.count = 3;
        const id = registerAction(s, data, 1, 100, 2100);
        if (id !== null) { out.push(i); s.cards.found.push(id); s.cards.loot = null; }
      }
      return out;
    };
    expect(una()).toEqual(una());
  });
});

describe('reglas de lectura', () => {
  it('una acción del empleado no suelta carta: solo cuentan las del jugador', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'lenador']);
    s.trees = [{ id: 1, kind: 'pine', x: 120, y: 2100, hp: 1, alive: true, respawnT: 0, zone: 1, variant: 0 }];
    s.player.x = 300; s.player.y = 2300;
    let felledByEmployee = 0;
    for (let i = 0; i < 60 * 60; i++) {
      run(s, 1);
      felledByEmployee += s.events.filter(e => e.t === 'felled' && e.by === 'emp').length;
      s.events.length = 0;
    }
    expect(felledByEmployee).toBeGreaterThan(0); // el leñador sí taló
    expect(s.stats.trees).toBe(0);
    expect(s.cards.actions).toBe(0);
    expect(s.cards.found).toEqual([]);
  });

  it('control: talar sí cuenta como acción del jugador', () => {
    const s = emptyState();
    s.trees = [{ id: 1, kind: 'pine', x: 100, y: 2100, hp: 1, alive: true, respawnT: 0, zone: 1, variant: 0 }];
    s.player.x = 100; s.player.y = 2100;
    run(s, 60);
    expect(s.cards.actions).toBe(1);
  });

  it('la reacción del mundo ocurre al leer (cerrar), no al recoger', () => {
    const s = emptyState();
    s.cards.found = [1, 2, 3, 4];
    s.cards.loot = { id: 5, x: s.player.x, y: s.player.y };
    pickupCard(s, data);
    expect(s.cards.open).toBe(5);
    expect(s.scarfPending).toBe(false);
    expect(readCards(s)).not.toContain(5);
    closeCard(s, data);
    expect(s.scarfPending).toBe(true);
    expect(readCards(s)).toContain(5);
  });

  it('al cerrar una carta hay una cuenta de pause_resume_s antes de reanudar', () => {
    const s = emptyState();
    s.mode = 'card'; s.cards.found = [1]; s.cards.open = 1;
    closeCard(s, data);
    expect(s.mode).toBe('resume');
    expect(s.resumeT).toBe(data.layout.ui.pause_resume_s);
    run(s, Math.round(data.layout.ui.pause_resume_s * 60) - 3);
    expect(s.mode).toBe('resume');
    run(s, 6);
    expect(s.mode).toBe('play');
  });

  it('durante la lectura y la cuenta el mundo está congelado: nadie pierde paciencia ni suben las colas', () => {
    const s = emptyState();
    stand(s);
    const c = waiting(s, 0, 'firewood', 1);
    s.mode = 'card';
    const t0 = s.t; const p0 = c.patience;
    run(s, 600);
    expect(s.t).toBe(t0);
    expect(c.patience).toBe(p0);
    beginResume(s, data);
    run(s, 20);
    expect(s.t).toBe(t0);
    expect(c.patience).toBe(p0);
  });
});

describe('poste', () => {
  const p = data.layout.pole;

  it('tiene 20 marcas en cuatro manojos de cinco', () => {
    expect(p.groups).toEqual([5, 5, 5, 5]);
    expect(poleMarks(p).length).toBe(20);
  });

  it('las marcas no se tocan: 1 px de ancho y 1 px de separación como mínimo', () => {
    const marks = poleMarks(p);
    for (const m of marks) expect(m.w).toBeGreaterThanOrEqual(1);
    for (let i = 0; i < marks.length; i++) for (let j = i + 1; j < marks.length; j++) {
      const a = marks[i], b = marks[j];
      const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
      const gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
      expect(Math.max(gapX, gapY), `marcas ${i} y ${j}`).toBeGreaterThanOrEqual(1);
    }
    const { w, h } = poleSize(p);
    for (const m of marks) expect(m.x + m.w <= w && m.y + m.h <= h).toBe(true);
  });

  it('el sprite dibujado tiene exactamente 20 marcas separadas que se pueden contar', () => {
    const rows = allSprites().find(s => s.key === 'poste')!.frames[0];
    const seen = rows.map(r => [...r].map(() => false));
    let blobs = 0;
    const fill = (x: number, y: number): void => {
      if (y < 0 || y >= rows.length || x < 0 || x >= rows[0].length || seen[y][x] || rows[y][x] !== 'k') return;
      seen[y][x] = true;
      fill(x + 1, y); fill(x - 1, y); fill(x, y + 1); fill(x, y - 1);
    };
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'k' && !seen[y][x]) { blobs++; fill(x, y); } }));
    expect(blobs).toBe(20);
  });

  it('dice lo de hoy al acercarse, nada de lejos y el texto nuevo solo tras LEER la carta de las rayas del poste (la 4)', () => {
    const s = emptyState();
    expect(p.after_card).toBe(4);
    s.player.x = p.x + p.range + 20; s.player.y = p.y;
    expect(poleText(s, data)).toBeNull();
    s.player.x = p.x + 5;
    expect(poleText(s, data)).toBe(p.text);
    s.cards.found = Array.from({ length: p.after_card }, (_, i) => i + 1);
    s.cards.open = p.after_card; // la tiene abierta: aún no la leyó
    expect(poleText(s, data)).toBe(p.text);
    s.mode = 'card';
    closeCard(s, data);
    expect(poleText(s, data)).toBe(p.text_after);
  });

  it('el poste del layout dice lo mismo que las etapas del poste de textos.json', () => {
    const e = textos().objetos.poste.etapas;
    expect([p.text, p.text_after]).toEqual(e.map(x => x.texto));
    expect(p.after_card).toBe(e[1].carta);
  });
});

describe('clienta de la bufanda', () => {
  it('deja una moneda y se va sin llevarse nada ni contar como venta, aunque el jugador esté en el mostrador', () => {
    const s = emptyState();
    stand(s);
    s.player.x += 60; // lejos de las monedas: no las recoge y se pueden contar
    s.stock.wood = 2;
    const c = waiting(s, 0, 'firewood', 1);
    c.scarf = true; c.wants = 0;
    run(s, Math.round(60 * (data.layout.customers.scarf_pause_s + 0.5)));
    expect(s.groundCoins).toBe(data.balance.customers.scarf_coin);
    expect(s.stock.wood).toBe(2);
    expect(c.phase).toBe('leaving');
    expect(s.stats.sales).toBe(0);
  });

  it('no se va antes de la pausa y no bloquea al siguiente cliente', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 4;
    const scarf = waiting(s, 0, 'firewood', 1);
    scarf.scarf = true; scarf.wants = 0;
    const next = waiting(s, 1, 'firewood', 2);
    run(s, Math.round(60 * data.layout.customers.scarf_pause_s * 0.5));
    expect(scarf.phase).toBe('waiting');
    run(s, 60 * 12);
    expect(next.served).toBe(2);
  });
});

describe('cartas.json', () => {
  it('ninguna carta pasa de 90 palabras y cada una trae su campo rayas entero', () => {
    for (const c of data.cartas) {
      expect(c.texto.split(/\s+/).filter(Boolean).length, `carta ${c.id}`).toBeLessThanOrEqual(90);
      expect(Number.isInteger(c.rayas), `rayas de la carta ${c.id}`).toBe(true);
    }
  });

  it('hay 15 cartas, cada una con su entrada en el sorteo y la marca falsa solo en la 10', () => {
    expect(data.cartas.map(c => c.id)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(CD.cards.map(c => c.id)).toEqual(data.cartas.map(c => c.id));
    expect(data.cartas.filter(c => c.falsa).map(c => c.id)).toEqual([10]);
  });

  it('las cartas del bosque no llevan rayas', () => {
    for (const c of data.cartas.filter(k => k.voz === 'bosque')) expect(c.rayas).toBe(0);
  });

  it('las rayas se dibujan en manojos: 20 rayas = 16 verticales y 4 cruzadas', () => {
    const seg = rayasSegmentos(20);
    expect(seg.length).toBe(20);
    expect(seg.filter(r => r.x1 !== r.x2).length).toBe(4);
    expect(rayasSegmentos(0).length).toBe(0);
  });
});
