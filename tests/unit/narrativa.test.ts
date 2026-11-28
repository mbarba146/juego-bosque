// Cambios narrativos v0.2: clienta de la bufanda, poste con marcas, reglas de las cartas y campo `rayas`.
import { describe, expect, it } from 'vitest';
import { closeCard, pickupCard, readCards } from '../../src/game/cartas';
import { makeCustomer, queueSlotX } from '../../src/game/estado';
import { poleMarks, poleSize, poleText } from '../../src/game/poste';
import type { Customer, State } from '../../src/game/tipos';
import { allSprites } from '../../src/render/sprites';
import { rayasSegmentos } from '../../src/ui/rayas';
import { data, emptyState, run } from './ayuda';

function waiting(s: State, i: number, scarf: boolean, wants = 2): Customer {
  s.scarfPending = scarf;
  const c = makeCustomer(s, data, queueSlotX(data, i), 'waiting');
  c.scarf = scarf;
  c.wants = scarf ? 0 : wants;
  s.customers.push(c);
  return c;
}

describe('clienta de la bufanda', () => {
  it('se crea sin pedir carne y las demás sí piden', () => {
    const s = emptyState();
    s.scarfPending = true;
    expect(makeCustomer(s, data, 0, 'arriving').wants).toBe(0);
    for (let i = 0; i < 12; i++) {
      const c = makeCustomer(s, data, 0, 'arriving');
      if (!c.scarf) expect(c.wants).toBeGreaterThanOrEqual(data.balance.customers.buy_min);
      else expect(c.wants).toBe(0);
    }
  });

  it('deja una moneda y se va sin llevarse la carne, aunque el jugador esté junto al mostrador', () => {
    const s = emptyState();
    s.player.x = data.layout.counter.stand_x; s.player.y = data.layout.counter.stand_y;
    s.player.x += 60; // lejos de las monedas: no las recoge y se pueden contar
    s.counter.meat = ['meat_rabbit', 'meat_deer'];
    const c = waiting(s, 0, true);

    run(s, Math.round(60 * (data.layout.customers.scarf_pause_s + 0.5)));

    expect(s.groundCoins).toBe(data.balance.customers.scarf_coin);
    expect(s.counter.meat).toEqual(['meat_rabbit', 'meat_deer']);
    expect(c.phase).toBe('leaving');
    expect(s.stats.sales).toBe(0);
  });

  it('no se va antes de la pausa y no bloquea al siguiente cliente', () => {
    const s = emptyState();
    s.player.x = data.layout.counter.stand_x; s.player.y = data.layout.counter.stand_y;
    s.counter.meat = ['meat_rabbit', 'meat_rabbit'];
    const scarf = waiting(s, 0, true);
    const next = waiting(s, 1, false, 2);

    run(s, Math.round(60 * data.layout.customers.scarf_pause_s * 0.5));
    expect(scarf.phase).toBe('waiting');
    expect(s.counter.meat.length).toBe(2);

    run(s, 60 * 12);
    expect(next.served).toBe(2);
    expect(s.counter.meat.length).toBe(0);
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

  it('dice "Veinte rayas." al acercarse, nada de lejos y "Veinte inviernos." solo tras LEER la carta 6', () => {
    const s = emptyState();
    s.player.x = p.x + p.range + 20; s.player.y = p.y;
    expect(poleText(s, data)).toBeNull();
    s.player.x = p.x + 5;
    expect(poleText(s, data)).toBe(p.text);
    s.cards.found = [1, 2, 3, 4, 5, 6];
    s.cards.open = 6; // la tiene abierta: aún no la leyó
    expect(poleText(s, data)).toBe(p.text);
    s.mode = 'card';
    closeCard(s);
    expect(poleText(s, data)).toBe(p.text_after);
  });
});

describe('reglas de las cartas', () => {
  it('una acción del vendedor no suelta carta: solo cuentan las del jugador', () => {
    const s = emptyState();
    s.upgrades.bought = ['mochila', 'hacha_hierro', 'vendedor'];
    s.counter.meat = Array(14).fill('meat_rabbit');
    for (let i = 0; i < 6; i++) waiting(s, i % 3, false, 2);
    // El jugador, lejos del mostrador: solo atiende el vendedor.
    s.player.x = 300; s.player.y = 900;

    run(s, 60 * 30);

    expect(s.stats.sales).toBeGreaterThanOrEqual(1);
    expect(s.cards.actions).toBe(0);
    expect(s.cards.loot).toBeNull();
    expect(s.cards.found).toEqual([]);
  });

  it('control: talar sí cuenta como acción del jugador', () => {
    const s = emptyState();
    s.trees = [{ id: 1, kind: 'pine', x: 100, y: 900, hp: 1, alive: true, respawnT: 0, zone: 1, variant: 0 }];
    s.player.x = 100; s.player.y = 900;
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
    closeCard(s);
    expect(s.scarfPending).toBe(true);
    expect(readCards(s)).toContain(5);
  });
});

describe('cartas.json', () => {
  it('ninguna carta pasa de 90 palabras y cada una trae su campo rayas entero', () => {
    for (const c of data.cartas) {
      expect(c.texto.split(/\s+/).filter(Boolean).length, `carta ${c.id}`).toBeLessThanOrEqual(90);
      expect(Number.isInteger(c.rayas), `rayas de la carta ${c.id}`).toBe(true);
    }
  });

  it('las rayas de las cartas 1 a 5 son 20, 19, 0, 18 y 16 y las del bosque no llevan', () => {
    expect(data.cartas.map(c => c.rayas)).toEqual([20, 19, 0, 18, 16]);
    for (const c of data.cartas.filter(k => k.voz === 'bosque')) expect(c.rayas).toBe(0);
  });

  it('las rayas se dibujan en manojos: 20 rayas = 16 verticales y 4 cruzadas', () => {
    const seg = rayasSegmentos(20);
    expect(seg.length).toBe(20);
    expect(seg.filter(r => r.x1 !== r.x2).length).toBe(4);
    expect(rayasSegmentos(0).length).toBe(0);
  });
});
