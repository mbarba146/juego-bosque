import { describe, expect, it } from 'vitest';
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate, resolverFin } from '../../../src/game/combate/combate';
import { danarJefe, pasoJefe } from '../../../src/game/combate/jefe';
import { golpearJugador } from '../../../src/game/combate/jugador';
import type { EstadoCombate, EventoCombate } from '../../../src/game/combate/tipos';
import { extJefe } from '../../../src/game/combate/tipos_jefe';

const cfg = cargarConfig(datos);
/** Modo antiguo de la postura (suma en cualquier estado): lo cubren las pruebas de abajo que lo piden. */
const cfgLibre = cargarConfig({ ...datos, jefe: { ...datos.jefe, postura: { ...datos.jefe.postura, solo_en_recuperacion: false } } });
const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
const DT = 1000 / 60;

function nuevo(fase: 1 | 2 | 3 = 1, semilla = 1): EstadoCombate {
  const c = crearCombate(cfg, sin, semilla);
  const j = c.jefe;
  j.fase = fase;
  j.vida = [cfg.jefe.vida, cfg.jefe.fases[0].hasta_vida, cfg.jefe.fases[1].hasta_vida][fase - 1];
  j.estado = 'NEUTRAL';
  j.tEstado = 0;
  j.vientoMs = cfg.jefe.viento.cada_ms;
  j.x = 40;
  j.y = 40;
  c.jugador.x = 70;
  c.jugador.y = 40;
  c.jugador.vida = c.jugador.vidaMax = 100000;
  return c;
}

function paso(c: EstadoCombate, disparo = false): void {
  c.eventos = [];
  c.tMs += DT;
  if (disparo) c.eventos.push({ t: 'disparo', x: c.jugador.x, y: c.jugador.y, dir: { x: 1, y: 0 }, cartuchos: 1 });
  pasoJefe(c, cfg, DT);
  resolverFin(c);
}

function correr(c: EstadoCombate, ms: number, cada?: (ev: EventoCombate[]) => void): void {
  for (let t = 0; t < ms; t += DT) {
    paso(c);
    cada?.(c.eventos);
  }
}

function lanzar(c: EstadoCombate, id: string): void {
  c.jefe.forzado = id;
  c.jefe.tEstado = 1e6;
  paso(c);
}

describe('transición', () => {
  for (const [fase, ms] of [[1, 3000], [2, 3500]] as const) {
    it(`de la fase ${fase}: limpia zonas e invocaciones, recarga al jugador y dura ${ms} ms`, () => {
      const c = nuevo(fase);
      c.zonas.push({ id: 1, dueno: 'cobija', x: 0, y: 0, forma: { tipo: 'circulo', r: 24 }, avisoMs: 0, activaMs: 6000, tMs: 0, dano: 0, tipo: 'frena', cast: 1 });
      c.invocaciones.push({ id: 2, dueno: 'conejos', tipo: 'conejo', x: 0, y: 0, vx: 0, vy: 0, radio: 4, vidaMs: 4000, dano: 8, solida: false });
      c.jugador.stamina = 10;
      c.jugador.cartuchos = 0;
      c.jefe.vida = cfg.jefe.fases[fase - 1].hasta_vida + 1;
      danarJefe(c, cfg, 10, false);
      expect(c.jefe.estado).toBe('TRANSICION');
      expect(c.zonas).toHaveLength(0);
      expect(c.invocaciones).toHaveLength(0);
      let t = 0;
      while (c.jefe.estado === 'TRANSICION' && t < 10000) {
        paso(c);
        t += DT;
      }
      expect(Math.abs(t - ms)).toBeLessThanOrEqual(DT * 1.5);
      expect(c.jugador.stamina).toBe(cfg.jugador.stamina_max);
      expect(c.jugador.cartuchos).toBe(cfg.escopeta.capacidad);
      expect(c.eventos.some((e) => e.t === 'transicion_fin')).toBe(true);
    });
  }

  it('no hay ataques ni daño al jugador durante la transición', () => {
    const c = nuevo(1);
    c.jefe.vida = 151;
    danarJefe(c, cfg, 10, false);
    const vida = c.jugador.vida;
    const avisos: EventoCombate[] = [];
    correr(c, 2900, (ev) => avisos.push(...ev.filter((e) => e.t === 'aviso' || e.t === 'activo')));
    expect(avisos).toHaveLength(0);
    expect(c.jugador.vida).toBe(vida);
  });
});

describe('postura: solo en la ventana de castigo y se pierde si te pegan', () => {
  it('fuera de la ventana (NEUTRAL, TELEGRAPH, ACTIVO) el daño entra y la postura no sube', () => {
    const c = nuevo(1, 8);
    const v0 = c.jefe.vida;
    for (let i = 0; i < 10; i++) danarJefe(c, cfg, 4, true);
    expect(c.jefe.vida).toBeLessThan(v0);
    expect(c.jefe.postura).toBe(0);
    expect(c.jefe.estado).toBe('NEUTRAL');
    lanzar(c, 'abrazo');
    expect(c.jefe.estado).toBe('TELEGRAPH');
    for (let i = 0; i < 10; i++) danarJefe(c, cfg, 4, true);
    expect(c.jefe.postura).toBe(0);
    expect(c.jefe.estado).toBe('TELEGRAPH');
    while (c.jefe.estado !== 'ACTIVO') paso(c);
    for (let i = 0; i < 10; i++) danarJefe(c, cfg, 4, true);
    expect(c.jefe.postura).toBe(0);
    expect(c.jefe.aturdidoPendiente).toBe(false);
  });

  it('en RECUPERACION suma (x mult_quemarropa a quemarropa) y al llegar al máximo queda ATURDIDO', () => {
    const c = nuevo(1);
    c.jefe.estado = 'RECUPERACION';
    danarJefe(c, cfg, 10, false);
    expect(c.jefe.postura).toBe(10);
    c.jefe.postura = 0;
    danarJefe(c, cfg, 10, true);
    expect(c.jefe.postura).toBeCloseTo(10 * cfg.jefe.postura.mult_quemarropa, 6);
    c.jefe.postura = 0;
    const max = cfg.jefe.fases[0].postura_max;
    for (let i = 0; i < 20 && c.jefe.estado === 'RECUPERACION'; i++) danarJefe(c, cfg, max / 4, false);
    expect(c.jefe.estado).toBe('ATURDIDO');
  });

  it('un golpe encajado entre dos ventanas borra lo acumulado', () => {
    const ventana = (c: EstadoCombate): void => {
      c.jefe.estado = 'RECUPERACION';
      danarJefe(c, cfg, 10, true);
      danarJefe(c, cfg, 10, true);
    };
    const unaVentana = 2 * 10 * cfg.jefe.postura.mult_quemarropa;
    const a = nuevo(1);
    ventana(a);
    a.jefe.estado = 'ACTIVO';
    expect(golpearJugador(a, cfg, 10, 'x')).toBe(true);
    ventana(a);
    expect(a.jefe.postura).toBeCloseTo(unaVentana, 6);
    const b = nuevo(1);
    ventana(b);
    ventana(b);
    expect(b.jefe.postura).toBeCloseTo(2 * unaVentana, 6);
  });
});

describe('postura', () => {
  // Disparos de 10 que hacen falta para llenar la postura de la fase 1 (leída de los datos).
  const POSTURA = cfg.jefe.fases[0].postura_max;
  const NORMALES = Math.ceil(POSTURA / 10);
  const QUEMARROPA = Math.ceil(POSTURA / (10 * cfg.jefe.postura.mult_quemarropa));

  it('al llegar al máximo el jefe queda aturdido 2 000 ms con daño x1,5 y sin sumar postura', () => {
    const c = nuevo(1);
    for (let i = 0; i < NORMALES - 1; i++) danarJefe(c, cfgLibre, 10, false);
    expect(c.jefe.estado).toBe('NEUTRAL');
    danarJefe(c, cfgLibre, 10, false);
    expect(c.jefe.estado).toBe('ATURDIDO');
    expect(c.jefe.postura).toBe(0);
    const v = c.jefe.vida;
    danarJefe(c, cfgLibre, 10, false);
    expect(v - c.jefe.vida).toBeCloseTo(15, 6);
    expect(c.jefe.postura).toBe(0);
    let t = 0;
    while (c.jefe.estado === 'ATURDIDO' && t < 5000) {
      paso(c);
      t += DT;
    }
    expect(Math.abs(t - 2000)).toBeLessThanOrEqual(DT * 1.5);
    expect(c.jefe.estado).toBe('NEUTRAL');
  });

  it('a quemarropa la postura suma x1,5', () => {
    const c = nuevo(1);
    for (let i = 0; i < QUEMARROPA - 1; i++) danarJefe(c, cfgLibre, 10, true);
    expect(c.jefe.estado).toBe('NEUTRAL');
    danarJefe(c, cfgLibre, 10, true);
    expect(c.jefe.estado).toBe('ATURDIDO');
  });

  it('si el máximo se alcanza en ACTIVO, el aturdimiento entra al terminar el activo', () => {
    const c = nuevo(1, 8);
    lanzar(c, 'abrazo');
    while (c.jefe.estado !== 'ACTIVO') paso(c);
    for (let i = 0; i < NORMALES; i++) danarJefe(c, cfgLibre, 10, false);
    expect(c.jefe.estado).toBe('ACTIVO');
    expect(c.jefe.aturdidoPendiente).toBe(true);
    while (c.jefe.estado === 'ACTIVO') paso(c);
    expect(c.jefe.estado).toBe('ATURDIDO');
  });

  it('si estaba en el aviso, el ataque se cancela sin golpe', () => {
    const c = nuevo(1, 8);
    lanzar(c, 'abrazo');
    expect(c.jefe.estado).toBe('TELEGRAPH');
    for (let i = 0; i < NORMALES; i++) danarJefe(c, cfgLibre, 10, false);
    expect(c.jefe.estado).toBe('ATURDIDO');
    expect(c.zonas).toHaveLength(0);
    const v = c.jugador.vida;
    correr(c, 1500);
    expect(c.jugador.vida).toBe(v);
  });

  it('en la fase 3 nunca se aturde', () => {
    const c = nuevo(3);
    for (let i = 0; i < 100; i++) danarJefe(c, cfg, 0.1, true);
    expect(c.jefe.estado).not.toBe('ATURDIDO');
    expect(c.jefe.postura).toBe(0);
  });

  it('la postura baja 10 por segundo tras 1,5 s sin daño', () => {
    const c = nuevo(1);
    danarJefe(c, cfgLibre, 30, false);
    expect(c.jefe.postura).toBe(30);
    correr(c, 1400);
    expect(c.jefe.postura).toBe(30);
    correr(c, 1100);
    expect(c.jefe.postura).toBeLessThan(30);
    expect(c.jefe.postura).toBeGreaterThan(10);
  });
});

describe('rebrota', () => {
  it('tras 6 s sin daño sube solo hasta el inicio de la raya actual y nunca recupera una borrada', () => {
    const c = nuevo(1);
    const raya = cfg.jefe.vida_por_raya;
    const recibe = raya * 0.75; // nunca múltiplo de la raya
    const baja = cfg.jefe.vida - recibe;
    c.jefe.vida = cfg.jefe.vida;
    danarJefe(c, cfg, recibe, false); // la raya actual empieza en el siguiente múltiplo de la raya por encima
    correr(c, 5900);
    expect(c.jefe.vida).toBe(baja);
    correr(c, 1100);
    expect(c.jefe.vida).toBeGreaterThan(baja);
    correr(c, 20000);
    expect(c.jefe.vida).toBeCloseTo(Math.ceil(baja / raya) * raya, 6);
  });

  it('en la fase 2 no rebrota', () => {
    const c = nuevo(2);
    c.jefe.vida = 140;
    correr(c, 10000);
    expect(c.jefe.vida).toBe(140);
  });
});

describe('contraataque de la fase 3', () => {
  function fase3(): EstadoCombate {
    const c = nuevo(3);
    c.jugador.x = 40 + 40;
    return c;
  }
  it('disparar con el jefe en NEUTRAL a 56 px o menos lo dispara', () => {
    const c = fase3();
    paso(c, true);
    expect(c.jefe.estado).toBe('TELEGRAPH');
    expect(c.jefe.ataque).toBe('contra_espejo');
    expect(c.jefe.enfriamientoContra).toBeGreaterThan(2900);
  });

  it('a más de 56 px no se dispara', () => {
    const c = fase3();
    c.jugador.x = 40 + 70;
    paso(c, true);
    expect(c.jefe.estado).toBe('NEUTRAL');
  });

  it('disparar en RECUPERACION no lo dispara', () => {
    const c = fase3();
    lanzar(c, 'hachazo');
    while (c.jefe.estado !== 'RECUPERACION') paso(c);
    paso(c, true);
    expect(c.jefe.estado).toBe('RECUPERACION');
    expect(c.jefe.ataque).toBe('hachazo');
  });

  it('respeta el enfriamiento de 3 s', () => {
    const c = fase3();
    paso(c, true);
    while (c.jefe.estado !== 'NEUTRAL') paso(c);
    expect(c.jefe.enfriamientoContra).toBeGreaterThan(0);
    paso(c, true);
    expect(c.jefe.ataque).not.toBe('contra_espejo');
  });

  it('el contraataque no entra en el historial del antispam', () => {
    const c = fase3();
    paso(c, true);
    expect(c.jefe.hist).toEqual([]);
  });
});

describe('conteo', () => {
  function tiempos(semilla: number, aleja: boolean): number[] {
    const c = nuevo(3, semilla);
    c.jefe.forzado = 'conteo';
    c.jefe.tEstado = 1e6;
    let t0 = -1;
    let t = 0;
    const activos: number[] = [];
    while (activos.length < 3 && t < 5000) {
      paso(c);
      t += DT;
      if (aleja) c.jugador.x += 1.4;
      if (t0 < 0 && c.eventos.some((e) => e.t === 'aviso')) t0 = t;
      if (c.eventos.some((e) => e.t === 'activo')) activos.push(t - t0 + DT);
    }
    return activos;
  }

  it('los tres golpes caen a los 550, 1 200 y 1 850 ms, siempre igual', () => {
    for (const s of [1, 2, 3]) {
      const a = tiempos(s, false);
      expect(a).toHaveLength(3);
      [550, 1200, 1850].forEach((esp, i) => expect(Math.abs(a[i] - esp)).toBeLessThanOrEqual(DT * 1.5));
    }
  });

  it('mantiene el compás aunque el jugador se aleje', () => {
    const a = tiempos(4, true);
    [550, 1200, 1850].forEach((esp, i) => expect(Math.abs(a[i] - esp)).toBeLessThanOrEqual(DT * 1.5));
  });
});

describe('viento', () => {
  for (const id of ['venados', 'zarpazo_oso']) {
    for (const fase of ['espera', 'aviso'] as const) {
      it(`desde ${fase}, el aviso de ${id} cancela la racha y reinicia la espera`, () => {
        const c = nuevo(2, 6);
        extJefe(c.jefe).vientoFase = fase;
        c.jefe.vientoMs = 1;
        lanzar(c, id);
        expect(c.jefe.estado).toBe('TELEGRAPH');
        while (c.jefe.estado === 'TELEGRAPH') {
          expect(extJefe(c.jefe).vientoFase).toBe('espera');
          paso(c);
        }
        correr(c, 100);
        expect(extJefe(c.jefe).vientoFase).toBe('espera');
        expect(c.jefe.vientoMs).toBeGreaterThan(cfg.jefe.viento.cada_ms - 200);
      });
    }
  }

  it('en 8 minutos simulados el viento nunca cambia durante el aviso de venados u oso', () => {
    for (const semilla of [1, 2, 3, 4]) {
      const c = nuevo(2, semilla);
      let prev = extJefe(c.jefe).vientoFase;
      for (let t = 0; t < 120000; t += DT) {
        paso(c);
        const f = extJefe(c.jefe).vientoFase;
        if (f !== prev && f !== 'espera') {
          const bloqueo = c.jefe.estado === 'TELEGRAPH' && (c.jefe.ataque === 'venados' || c.jefe.ataque === 'zarpazo_oso');
          expect(bloqueo).toBe(false);
        }
        prev = f;
      }
    }
  });

  it('la racha empuja al jugador y desvía su rodada', () => {
    const c = nuevo(2, 3);
    const e = extJefe(c.jefe);
    e.vientoFase = 'racha';
    e.vientoDir = { x: 0, y: 1 };
    c.jefe.vientoMs = 1500;
    const y0 = c.jugador.y;
    paso(c);
    expect(c.jugador.y).toBeGreaterThan(y0);
    expect(c.jugador.desvioRodadaMs).toBeGreaterThan(0);
    expect(c.jugador.desvioRodadaGrados).toBe(15);
  });
});

describe('RENDIDO y victoria', () => {
  function rendido(): EstadoCombate {
    const c = nuevo(3);
    c.jefe.vida = 16;
    danarJefe(c, cfg, 5, false);
    expect(c.jefe.estado).toBe('RENDIDO');
    return c;
  }

  const CONFESION = cfg.jefe.rendicion.lineas * cfg.jefe.rendicion.linea_cada_ms;

  it('camina al centro (la lumbre) y no ataca', () => {
    const c = rendido();
    c.jefe.x = 60; // la prueba parte lejos del centro para ver que camina
    c.jefe.y = 30;
    const d0 = Math.hypot(c.jefe.x, c.jefe.y);
    correr(c, 1000);
    const d1 = Math.hypot(c.jefe.x, c.jefe.y);
    expect(Math.abs(d0 - d1 - cfg.jefe.fases[2].velocidad * cfg.jefe.rendicion.vel_mult)).toBeLessThan(1); // px en 1 s
    correr(c, 5000);
    expect(Math.hypot(c.jefe.x, c.jefe.y)).toBeLessThan(1e-6);
    expect(c.zonas).toHaveLength(0);
  });

  it('un disparo da la victoria cuando el jefe ya llegó a la lumbre', () => {
    const c = rendido();
    correr(c, CONFESION + 500);
    expect(c.resultado).toBe('en_curso');
    paso(c, true);
    expect(c.resultado).toBe('victoria');
  });

  it('tocarlo da la victoria cuando el jefe ya llegó a la lumbre', () => {
    const c = rendido();
    correr(c, CONFESION + 500);
    c.jugador.x = c.jefe.x + 6;
    c.jugador.y = c.jefe.y;
    paso(c);
    expect(c.resultado).toBe('victoria');
  });

  it('el jugador no puede caer en RENDIDO: el golpe se rechaza', () => {
    const c = rendido();
    const v = c.jugador.vida;
    expect(golpearJugador(c, cfg, 50000, 'hachazo')).toBe(false);
    expect(c.jugador.vida).toBe(v);
    expect(c.resultado).toBe('en_curso');
  });

  it('una zona que seguía activa no daña al jugador', () => {
    const c = nuevo(3);
    lanzar(c, 'hachazo');
    while (c.jefe.estado !== 'ACTIVO') paso(c);
    c.jefe.vida = 16;
    danarJefe(c, cfg, 5, false);
    expect(c.zonas).toHaveLength(0);
    const v = c.jugador.vida;
    correr(c, 1000);
    expect(c.jugador.vida).toBe(v);
  });
});

describe('determinismo', () => {
  it('dos corridas con la misma semilla dan el mismo estado', () => {
    const a = nuevo(1, 99);
    const b = nuevo(1, 99);
    correr(a, 30000);
    correr(b, 30000);
    expect(a).toEqual(b);
  });
});
