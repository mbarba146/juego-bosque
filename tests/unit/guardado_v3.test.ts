// Guardado v3: ida y vuelta del monte, rechazo de lo manipulado y migración de guardados v2 hechos a mano.
import { describe, expect, it } from 'vitest';
import { newState } from '../../src/game/estado';
import { SAVE_VERSION, deserialize, serialize } from '../../src/game/guardado';
import type { State } from '../../src/game/tipos';
import { bought, data } from './ayuda';
import { crearCtx } from '../../src/game/osos/campo';
import { recibirDisparo } from '../../src/game/osos/oso_dano';
import { pasoMonte } from '../../src/game/osos/monte';
import { STEP } from '../../src/game/rules';

const HASTA_Z4 = ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'vendedor', 'lenador', 'cazador', 'cajera', 'carretero', 'hacha_acero'];

/** Un guardado v3 como lo escribe serialize, ya como objeto para manipularlo. */
function v3(s: State): { version: number; state: Record<string, any> } {
  return JSON.parse(serialize(s));
}

/**
 * Un guardado v2 hecho a mano: lo que escribía la versión anterior (sin `monte` ni `seg`, con osos como animales,
 * 3 árboles antiguos y 2 robles en la zona 5, 2 jabalíes allí y 3 en la zona 4).
 */
function hacerV2(s: State): string {
  const o = v3(s);
  o.version = 2;
  const st = o.state;
  delete st.monte;
  for (const e of st.employees) delete e.seg;
  st.trees = st.trees.filter((t: any) => t.zone !== 5);
  st.animals = st.animals.filter((a: any) => a.zone !== 5 && !(a.zone === 4 && a.kind === 'boar'));
  let id = 100;
  const arbol = (kind: string, x: number, y: number) => ({ id: id++, kind, x, y, hp: 28, alive: true, respawnT: 0, zone: 5, variant: 0 });
  st.trees.push(arbol('ancient', 310, 890), arbol('ancient', 120, 700), arbol('ancient', 200, 800), arbol('oak', 60, 760), arbol('oak', 250, 720));
  const bicho = (kind: string, zone: number, x: number, y: number) => ({
    id: id++, kind, x, y, homeX: x, homeY: y, hp: 12, alive: true, respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: 1, zone, stunCd: 0,
  });
  st.animals.push(bicho('bear', 5, 100, 650), bicho('bear', 5, 220, 820), bicho('boar', 5, 40, 600), bicho('boar', 5, 300, 900));
  st.animals.push(bicho('boar', 4, 90, 1100), bicho('boar', 4, 200, 1200), bicho('boar', 4, 280, 1300));
  return JSON.stringify(o);
}

/** Partida con las compras indicadas y las 12 primeras cartas leídas. */
function partida(compras: string[]): State {
  const s = newState(data, 5);
  bought(s, compras);
  s.cards.found = Array.from({ length: 12 }, (_, i) => i + 1);
  return s;
}

describe('guardado v3', () => {
  it('es la versión 3', () => {
    expect(SAVE_VERSION).toBe(3);
    expect(v3(newState(data, 1)).version).toBe(3);
  });

  it('ida y vuelta del monte: caídas, monedas perdidas, vida, frascos y aviso de entrada', () => {
    const s = partida([...HASTA_Z4, 'escopeta', 'camino_z5']);
    s.monte.caidas = 3;
    s.monte.monedasPerdidas = 540;
    s.monte.jugador.vida = 37.5;
    s.monte.jugador.frascos = 1;
    s.monte.entradaVista = true;
    const b = deserialize(serialize(s), data)!;
    expect(b).not.toBeNull();
    expect([b.monte.caidas, b.monte.monedasPerdidas, b.monte.jugador.vida, b.monte.jugador.frascos, b.monte.entradaVista]).toEqual([3, 540, 37.5, 1, true]);
    expect(b).toEqual(s);
  });

  it('ida y vuelta tras cazar un oso: kills.bear se guarda y se carga', () => {
    const s = partida([...HASTA_Z4, 'escopeta', 'camino_z5']);
    const o = s.monte.osos[0];
    o.furiaUsada = true;
    o.x = 84; o.y = 842;
    s.player.x = 120; s.player.y = 842;
    s.monte.jugador.x = 120; s.monte.jugador.y = 842;
    recibirDisparo(crearCtx(s, data, 16), o, { blanco: 'x', bloquea: false, perdigones: 8, dano: 1e6, recorridoMin: 40, punto: { x: 0, y: 0 } });
    s.events = [];
    pasoMonte(s, { dx: 0, dy: 0 }, data, STEP);
    s.events = [];
    expect(s.stats.kills.bear).toBe(1);
    const b = deserialize(serialize(s), data);
    expect(b).not.toBeNull();
    expect(b!.stats.kills.bear).toBe(1);
    expect(b!.stats.zoneKills[data.osos.zona]).toBe(s.stats.zoneKills[data.osos.zona]);
  });

  it('solo se guardan los campos del monte que tocan; los osos, el botín y la ventisca no', () => {
    const s = newState(data, 1);
    s.monte.botin.push({ id: 1, x: 1, y: 2, n: 4, t: 9, recogeMs: 0 });
    s.monte.osos[0].vida = 5;
    s.monte.ventisca.fase = 'racha';
    const m = v3(s).state.monte;
    expect(Object.keys(m).sort()).toEqual(['caidas', 'entradaVista', 'frascos', 'monedasPerdidas', 'vida']);
    const b = deserialize(serialize(s), data)!;
    expect(b.monte.botin).toEqual([]);
    expect(b.monte.osos[0].vida).toBe(data.osos.tipos.pardo.vida);
    expect(b.monte.ventisca.fase).toBe('calma');
  });

  it('un guardado en modo caído se carga como juego en curso', () => {
    const s = newState(data, 1);
    s.mode = 'caido';
    expect(deserialize(serialize(s), data)?.mode).toBe('play');
    const o = v3(s);
    o.state.mode = 'caido';
    expect(deserialize(JSON.stringify(o), data)?.mode).toBe('play');
  });

  describe('un guardado manipulado se rechaza', () => {
    const malo = (cambia: (st: Record<string, any>) => void): State | null => {
      const o = v3(newState(data, 1));
      cambia(o.state);
      return deserialize(JSON.stringify(o), data);
    };

    it('base: sin cambios carga', () => {
      expect(malo(() => undefined)).not.toBeNull();
    });

    it.each([
      ['vida negativa', (st: any) => { st.monte.vida = -1; }],
      ['vida en cero', (st: any) => { st.monte.vida = 0; }],
      ['vida que no es número', (st: any) => { st.monte.vida = 'mucha'; }],
      ['caídas no enteras', (st: any) => { st.monte.caidas = 1.5; }],
      ['caídas negativas', (st: any) => { st.monte.caidas = -2; }],
      ['monedas perdidas no enteras', (st: any) => { st.monte.monedasPerdidas = 0.5; }],
      ['frascos negativos', (st: any) => { st.monte.frascos = -1; }],
      ['vida absurda', (st: any) => { st.monte.vida = 1e12; }],
      ['frascos no enteros', (st: any) => { st.monte.frascos = 1.5; }],
      ['entradaVista que no es booleano', (st: any) => { st.monte.entradaVista = 1; }],
      ['falta el monte', (st: any) => { delete st.monte; }],
      ['monte con un campo de más', (st: any) => { st.monte.osos = []; }],
      ['monte nulo en un v3', (st: any) => { st.monte = null; }],
      ['un oso como animal', (st: any) => { st.animals.push({ ...st.animals[0], id: 999, kind: 'bear' }); }],
      ['un empleado con tramo no entero', (st: any) => {
        st.employees.push({ id: 5, kind: 'carretero', idx: 0, x: 1, y: 1, face: 1, phase: 'wait', seg: 0.5, target: 0, hitT: 0, chaseT: 0, t: 0, carry: [] });
      }],
    ])('%s', (_nombre, cambia) => {
      expect(malo(cambia)).toBeNull();
    });
  });
});

describe('lo que pasa del máximo vigente se recorta', () => {
  const con = (cambia: (st: Record<string, any>) => void): State | null => {
    const o = v3(newState(data, 1));
    cambia(o.state);
    return deserialize(JSON.stringify(o), data);
  };

  it('una vida de 999 carga con la vida máxima', () => {
    const b = con(st => { st.monte.vida = 999; });
    expect(b?.monte.jugador.vida).toBe(data.combate.jugador.vida);
  });

  it('con la vida base bajada a 80, un guardado con vida 100 carga con 80 en lugar de perder la partida', () => {
    const bajo = { ...data, combate: { ...data.combate, jugador: { ...data.combate.jugador, vida: 80 } } };
    const o = v3(newState(data, 1));
    o.state.monte.vida = 100;
    const b = deserialize(JSON.stringify(o), bajo);
    expect(b).not.toBeNull();
    expect(b?.monte.jugador.vida).toBe(80);
    expect(b?.monte.jugador.vidaMax).toBe(80);
  });

  it('con los frascos base bajados, un guardado con más frascos carga recortado', () => {
    const bajo = { ...data, combate: { ...data.combate, jugador: { ...data.combate.jugador, frascos: 0 } } };
    const o = v3(newState(data, 1));
    o.state.monte.frascos = data.combate.jugador.frascos;
    const b = deserialize(JSON.stringify(o), bajo);
    expect(b?.monte.jugador.frascos).toBe(0);
  });
});

describe('migración v2 a v3', () => {
  const sitio = (s: State, x: number, y: number): boolean => s.trees.some(t => t.zone === 5 && t.x === x && t.y === y);

  function comun(b: State): void {
    expect(b.mode).toBe('play');
    expect(b.animals.some(a => a.kind === 'bear')).toBe(false);
    expect(b.animals.filter(a => a.zone === 5)).toHaveLength(0);
    const z5 = b.trees.filter(t => t.zone === 5);
    expect(z5).toHaveLength(4);
    expect(z5.every(t => t.kind === 'ancient' && t.alive)).toBe(true);
    for (const [x, y] of data.layout.landmarks.antiguos) expect(sitio(b, x, y)).toBe(true);
    expect(b.animals.filter(a => a.zone === 4 && a.kind === 'boar')).toHaveLength(5);
    expect(new Set(b.animals.map(a => a.id)).size).toBe(b.animals.length);
    expect(new Set(b.trees.map(t => t.id)).size).toBe(b.trees.length);
    expect([b.monte.caidas, b.monte.monedasPerdidas, b.monte.entradaVista, b.monte.dentro]).toEqual([0, 0, false, false]);
    expect(b.monte.osos).toHaveLength(3);
  }

  it('v2 sin zona 5 queda sin escopeta y sin paso, con los árboles antiguos en su sitio', () => {
    const s = partida(HASTA_Z4.filter(id => id !== 'camino_z4'));
    const b = deserialize(hacerV2(s), data)!;
    expect(b).not.toBeNull();
    comun(b);
    expect(b.upgrades.bought).not.toContain('escopeta');
    expect(b.upgrades.bought).not.toContain('camino_z5');
  });

  it('v2 con zona 5 y escopeta conserva ambas', () => {
    const s = partida([...HASTA_Z4, 'escopeta', 'camino_z5']);
    const b = deserialize(hacerV2(s), data)!;
    expect(b).not.toBeNull();
    comun(b);
    expect(b.upgrades.bought.filter(id => id === 'escopeta')).toHaveLength(1);
    expect(b.upgrades.bought).toContain('camino_z5');
    expect(b.world.deepest).toBe(5);
  });

  it('v2 con zona 5 y sin escopeta la recibe', () => {
    const s = partida([...HASTA_Z4, 'camino_z5']);
    expect(s.upgrades.bought).not.toContain('escopeta');
    const b = deserialize(hacerV2(s), data)!;
    expect(b).not.toBeNull();
    comun(b);
    expect(b.upgrades.bought).toContain('escopeta');
    expect(b.world.deepest).toBe(5);
  });

  it('v2 con osos cazados (kills.bear > 0) migra y conserva la cuenta', () => {
    const s = partida([...HASTA_Z4, 'escopeta', 'camino_z5']);
    const o = JSON.parse(hacerV2(s));
    o.state.stats.kills = { deer: 2, bear: 3 };
    const b = deserialize(JSON.stringify(o), data);
    expect(b).not.toBeNull();
    expect(b!.stats.kills.bear).toBe(3);
    expect(deserialize(serialize(b!), data)).toEqual(b);
  });

  it('conserva monedas, almacén y cartas, y lo migrado se guarda y se carga igual', () => {
    const s = partida([...HASTA_Z4, 'escopeta', 'camino_z5']);
    s.coins = 777;
    s.stock = { wood: 9 };
    const b = deserialize(hacerV2(s), data)!;
    expect([b.coins, b.stock.wood, b.cards.found.length]).toEqual([777, 9, 12]);
    expect(deserialize(serialize(b), data)).toEqual(b);
  });

  it('recorta un pago a medias de una mejora al precio nuevo y devuelve el excedente a las monedas (guardado de otra forma que el real de master; los reales están en migracion_v2_real)', () => {
    const s = partida(HASTA_Z4);
    s.upgrades.progress.escopeta = { coins: 100, items: {}, accC: 0.5, acc: {} };
    const o = JSON.parse(hacerV2(s));
    o.state.upgrades.progress.escopeta.coins = 2100;
    const b = deserialize(JSON.stringify(o), data)!;
    expect(b).not.toBeNull();
    expect(b.upgrades.progress.escopeta.coins).toBe(1500);
    expect(b.coins).toBe(s.coins + 600);
  });

  it('manda a los carreteros a su sitio de espera y pasa su carga al almacén', () => {
    const s = partida([...HASTA_Z4, 'escopeta']);
    s.stock = { wood: 4 };
    s.employees.push(
      { id: 1, kind: 'carretero', idx: 0, x: 200, y: 1800, face: -1, phase: 'down', seg: 0, target: 0, hitT: 0, chaseT: 0, t: 3, carry: ['wood', 'wood', 'meat_deer'] },
      { id: 2, kind: 'carretero', idx: 1, x: 150, y: 2100, face: 1, phase: 'up', seg: 0, target: 0, hitT: 0, chaseT: 0, t: 5, carry: [] },
    );
    s.nextEmployeeId = 3;
    const b = deserialize(hacerV2(s), data)!;
    expect(b).not.toBeNull();
    const [c0, c1] = b.employees.filter(e => e.kind === 'carretero');
    const [w0, w1] = data.layout.landmarks.drop_wait;
    expect([c0.x, c0.y, c0.phase, c0.carry, c0.seg, c0.t]).toEqual([w0[0], w0[1], 'wait', [], 0, 0]);
    expect([c1.x, c1.y, c1.phase, c1.carry]).toEqual([w1[0], w1[1], 'wait', []]);
    expect(b.stock.wood).toBe(6);
    expect(b.stock.meat_deer).toBe(1);
  });

  it('rechaza un v2 manipulado igual que un v3', () => {
    const s = partida(HASTA_Z4);
    const o = JSON.parse(hacerV2(s));
    o.state.coins = -5;
    expect(deserialize(JSON.stringify(o), data)).toBeNull();
    const p = JSON.parse(hacerV2(s));
    p.state.trees = 'no';
    expect(deserialize(JSON.stringify(p), data)).toBeNull();
    const q = JSON.parse(hacerV2(s));
    q.state.rng = 1.5;
    expect(deserialize(JSON.stringify(q), data)).toBeNull();
  });
});
