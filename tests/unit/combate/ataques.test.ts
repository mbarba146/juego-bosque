import { describe, expect, it } from 'vitest';
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate, resolverFin } from '../../../src/game/combate/combate';
import { pasoJefe } from '../../../src/game/combate/jefe';
import { DEFS, matarInvocacion } from '../../../src/game/combate/ataques';
import type { EstadoCombate, EventoCombate, Vec } from '../../../src/game/combate/tipos';

const cfg = cargarConfig(datos);
const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
const DT = 1000 / 60;
const BOSS = { x: 40, y: 40 };

type Aviso = Extract<EventoCombate, { t: 'aviso' }>;
type Colocar = (c: EstadoCombate, ev: Aviso) => void;

interface Espec {
  id: string;
  fase: 1 | 2 | 3;
  inicio: Vec;
  dentro?: Vec;
  fuera?: Vec;
  esquiva: Colocar;
  dirRodada?: Vec;
  /** El área del aviso es idéntica a la que golpea (zonas fijas). */
  mismaForma?: boolean;
}

const en = (p: Vec): Colocar => (c) => {
  c.jugador.x = p.x;
  c.jugador.y = p.y;
};

const ESPEC: Espec[] = [
  { id: 'abrazo', fase: 1, inicio: { x: 70, y: 40 }, fuera: { x: 110, y: 40 }, esquiva: en({ x: 20, y: 40 }), mismaForma: true },
  { id: 'silla', fase: 1, inicio: { x: 70, y: 40 }, fuera: { x: 100, y: 40 }, esquiva: en({ x: 40, y: 70 }), mismaForma: true },
  { id: 'raices', fase: 1, inicio: { x: 80, y: 40 }, dentro: { x: 104, y: 40 }, fuera: { x: 80, y: 40 }, esquiva: en({ x: 60, y: 40 }) },
  { id: 'cobija', fase: 1, inicio: { x: 80, y: 40 }, fuera: { x: 200, y: 40 }, esquiva: en({ x: 200, y: 40 }) },
  { id: 'pinos', fase: 2, inicio: { x: 110, y: 40 }, fuera: { x: 110, y: 95 }, esquiva: en({ x: 110, y: 70 }) },
  { id: 'conejos', fase: 2, inicio: { x: 70, y: 40 }, esquiva: () => undefined },
  { id: 'venados', fase: 2, inicio: { x: 80, y: 40 }, fuera: { x: 80, y: 64 }, esquiva: en({ x: 80, y: 16 }) },
  { id: 'jabali', fase: 2, inicio: { x: 100, y: 40 }, esquiva: (c, ev) => en(ev.golpe === 0 ? { x: 100, y: 80 } : { x: 100, y: 40 })(c, ev) },
  { id: 'zarpazo_oso', fase: 2, inicio: { x: 90, y: 40 }, fuera: { x: 120, y: 40 }, esquiva: en({ x: 40, y: 90 }), mismaForma: true },
  { id: 'hachazo', fase: 3, inicio: { x: 60, y: 40 }, fuera: { x: 90, y: 40 }, esquiva: en({ x: 40, y: 70 }), mismaForma: true },
  {
    id: 'conteo', fase: 3, inicio: { x: 60, y: 40 }, fuera: { x: 140, y: 40 },
    esquiva: (c, ev) => {
      c.jugador.x = c.jefe.x - ev.dir.y * 40;
      c.jugador.y = c.jefe.y + ev.dir.x * 40;
    },
  },
  { id: 'espejo_rodada', fase: 3, inicio: { x: 100, y: 40 }, fuera: { x: 140, y: 40 }, esquiva: en({ x: 80, y: 70 }), dirRodada: { x: 1, y: 0 }, mismaForma: true },
  { id: 'contra_espejo', fase: 3, inicio: { x: 60, y: 40 }, fuera: { x: 90, y: 40 }, esquiva: en({ x: 40, y: 70 }), mismaForma: true },
];

const esp = (id: string): Espec => ESPEC.find((x) => x.id === id)!;
const atq = (id: string) => cfg.jefe.fases.flatMap((f) => f.ataques).find((x) => x.id === id)!;

function preparar(e: Espec, semilla = 1): EstadoCombate {
  const c = crearCombate(cfg, sin, semilla);
  const j = c.jefe;
  j.fase = e.fase;
  j.vida = [cfg.jefe.vida, cfg.jefe.fases[0].hasta_vida, cfg.jefe.fases[1].hasta_vida][e.fase - 1];
  j.estado = 'NEUTRAL';
  j.vientoMs = cfg.jefe.viento.cada_ms;
  j.x = BOSS.x;
  j.y = BOSS.y;
  c.jugador.x = e.inicio.x;
  c.jugador.y = e.inicio.y;
  c.jugador.vida = c.jugador.vidaMax = 100000;
  if (e.dirRodada) c.jugador.dirRodada = e.dirRodada;
  return c;
}

function paso(c: EstadoCombate, disparo = false): void {
  c.eventos = [];
  c.tMs += DT;
  if (disparo) c.eventos.push({ t: 'disparo', x: c.jugador.x, y: c.jugador.y, dir: { x: 1, y: 0 }, cartuchos: 1 });
  pasoJefe(c, cfg, DT);
  resolverFin(c);
}

function iniciar(c: EstadoCombate, e: Espec): void {
  if (e.id === 'contra_espejo') {
    paso(c, true);
  } else {
    c.jefe.forzado = e.id;
    c.jefe.tEstado = 1e6;
    paso(c);
  }
}

interface Resultado {
  perdida: number;
  drenaje: boolean;
  tAviso: number;
  tActivo: number;
  avisoForma: string;
  activoForma: string;
}

/** Corre un ataque completo; `colocar` mueve al jugador cuando empieza cada aviso. */
function simular(e: Espec, colocar?: Colocar, cada?: (c: EstadoCombate) => void): Resultado {
  const c = preparar(e);
  const v0 = c.jugador.vida;
  const r: Resultado = { perdida: 0, drenaje: false, tAviso: -1, tActivo: -1, avisoForma: '', activoForma: '' };
  let t = 0;
  let salio = false;
  const forma = (z: { x: number; y: number; forma: unknown }) => [z.x, z.y, z.forma];
  const revisar = (): void => {
    for (const ev of c.eventos) {
      if (ev.t === 'aviso') {
        if (r.tAviso < 0) {
          r.tAviso = t;
          r.avisoForma = JSON.stringify(c.zonas.filter((z) => z.tipo === 'aviso').map(forma));
        }
        colocar?.(c, ev);
      }
      if (ev.t === 'activo' && r.tActivo < 0) {
        r.tActivo = t;
        r.activoForma = JSON.stringify(c.zonas.filter((z) => z.tipo === 'dano' || z.tipo === 'frena').map(forma));
      }
    }
    if ((c.jugador as { drenajeMs?: number }).drenajeMs) r.drenaje = true;
    cada?.(c);
  };
  iniciar(c, e);
  revisar();
  while (t < 12000) {
    t += DT;
    paso(c);
    revisar();
    if (c.jefe.estado !== 'NEUTRAL') salio = true;
    if (salio && c.jefe.estado === 'NEUTRAL' && c.invocaciones.length === 0) break;
  }
  r.perdida = v0 - c.jugador.vida;
  return r;
}

describe('cada ataque: su área golpea dentro, no golpea fuera y se esquiva como indica el diseño', () => {
  for (const e of ESPEC) {
    if (e.id === 'cobija') continue;
    const danoBase = atq(e.id).dano ?? 0;

    it(`${e.id}: golpea a un jugador quieto dentro`, () => {
      const r = simular(e, e.dentro ? en(e.dentro) : undefined);
      expect(r.perdida).toBeGreaterThanOrEqual(danoBase);
    });

    if (e.fuera) {
      it(`${e.id}: no golpea a un jugador fuera del área`, () => {
        expect(simular(e, en(e.fuera!)).perdida).toBe(0);
      });
    }

    it(`${e.id}: la respuesta de la columna "cómo se esquiva" evita el daño`, () => {
      const matar = e.id === 'conejos' ? (c: EstadoCombate) => c.invocaciones.slice().forEach((i) => matarInvocacion(c, i.id)) : undefined;
      expect(simular(e, e.esquiva, matar).perdida).toBe(0);
    });
  }

  it('cobija: dentro frena y drena stamina; fuera no hace nada; no hace daño', () => {
    const e = esp('cobija');
    const dentro = simular(e);
    expect(dentro.drenaje).toBe(true);
    expect(dentro.perdida).toBe(0);
    expect(simular(e, e.esquiva).drenaje).toBe(false);
  });

  it('cobija: tras 1,5 s seguidos dentro, el jugador queda dormido 500 ms', () => {
    const c = hastaActivo(esp('cobija'));
    let max = 0;
    for (let t = 0; t < 1400; t += DT) {
      paso(c);
      max = Math.max(max, c.jugador.dormidoMs);
    }
    expect(max).toBe(0);
    for (let t = 0; t < 300; t += DT) {
      paso(c);
      max = Math.max(max, c.jugador.dormidoMs);
    }
    expect(max).toBe(500);
});
});

describe('aviso: forma exacta y duración', () => {
  for (const e of ESPEC) {
    it(`${e.id}: el aviso dura telegraph_ms (más menos un paso) y nunca menos de 500 ms`, () => {
      const r = simular(e); // el jugador queda a su alcance: un ataque forzado fuera de `distancia_max_px` se descarta (tiene 100000 de vida)
      expect(r.tAviso).toBeGreaterThanOrEqual(0);
      expect(Math.abs(r.tActivo - r.tAviso - atq(e.id).telegraph_ms)).toBeLessThanOrEqual(DT * 1.5);
      expect(r.tActivo - r.tAviso).toBeGreaterThanOrEqual(500 - DT);
    });

    if (e.mismaForma) {
      it(`${e.id}: el área mostrada en el aviso es la que golpea`, () => {
        const r = simular(e);
        expect(r.avisoForma.length).toBeGreaterThan(2);
        expect(r.activoForma).toBe(r.avisoForma);
      });
    }
  }

  it('el evento de aviso fija la dirección al inicio y no cambia aunque el jugador se mueva', () => {
    const e = esp('abrazo');
    const c = preparar(e);
    iniciar(c, e);
    const ev = c.eventos.find((x) => x.t === 'aviso') as Aviso;
    expect(ev.dir).toEqual({ x: 1, y: 0 });
    c.jugador.x = 40;
    c.jugador.y = 100;
    while (c.jefe.estado === 'TELEGRAPH') paso(c);
    const act = c.eventos.find((x) => x.t === 'activo') as Extract<EventoCombate, { t: 'activo' }>;
    expect(act.dir).toEqual({ x: 1, y: 0 });
  });
});

function hastaActivo(e: Espec, semilla = 1): EstadoCombate {
  const c = preparar(e, semilla);
  iniciar(c, e);
  while (c.jefe.estado !== 'ACTIVO') paso(c);
  return c;
}

describe('detalles de la fase 1', () => {
  it('abrazo: golpea medio círculo de frente durante 250 ms', () => {
    const z = hastaActivo(esp('abrazo')).zonas.find((x) => x.tipo === 'dano')!;
    expect(z.forma).toMatchObject({ tipo: 'cono', r: 56, anguloGrados: 180 });
    expect(z.activaMs).toBe(250);
  });

  it('cobija: tres círculos de 24 px que duran 6 s y el jefe no espera a que terminen', () => {
    const c = hastaActivo(esp('cobija'));
    const f = c.zonas.filter((z) => z.tipo === 'frena');
    expect(f).toHaveLength(3);
    expect(f.every((z) => z.forma.tipo === 'circulo' && z.forma.r === 24 && z.activaMs === 6000)).toBe(true);
    while (c.jefe.estado === 'ACTIVO') paso(c);
    expect(c.jefe.estado).toBe('RECUPERACION');
    expect(c.zonas.filter((z) => z.tipo === 'frena')).toHaveLength(3);
  });

  it('raíces: dejan un resto que no es sólido ni corta perdigones y dura lo que dicen los datos', () => {
    const m = hastaActivo(esp('raices')).zonas.find((z) => z.tipo === 'muro')!;
    expect(m.solida).toBe(false);
    expect(m.bloqueaPerdigones).toBe(false);
    expect(m.activaMs).toBe(atq('raices').muro_ms);
  });

  it('raíces: la franja queda 24 px detrás del jugador, perpendicular al eje', () => {
    const z = hastaActivo(esp('raices')).zonas.find((x) => x.tipo === 'dano')!;
    expect(z.x).toBeCloseTo(104, 6);
    expect(z.y).toBeCloseTo(40, 6);
    expect(z.forma).toMatchObject({ tipo: 'franja', ancho: 12 });
  });

  it('raíces: fuerzan el abrazo con probabilidad cercana a 0,6', () => {
    let n = 0;
    for (let s = 1; s <= 200; s++) {
      const c = preparar(esp('raices'), s);
      iniciar(c, esp('raices'));
      while (c.jefe.estado !== 'RECUPERACION') paso(c);
      if (c.jefe.forzado === 'abrazo') n++;
    }
    expect(n / 200).toBeGreaterThan(0.5);
    expect(n / 200).toBeLessThan(0.7);
  });

  it('silla: empuja empuje_px del centro hacia el cerco', () => {
    const c = preparar(esp('silla'));
    c.jugador.x = 60;
    c.jugador.y = 0;
    const v = DEFS.silla.empuje!(c, cfg, atq('silla'))!;
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(atq('silla').empuje_px!, 6);
    expect(v.x).toBeGreaterThan(0);
    expect(v.y).toBeCloseTo(0, 6);
  });

  it('silla: si te deja a menos de silla_a_abrazo_si_cerca_cerco_px del cerco, fuerza combos.silla_fuerza con su aviso completo', () => {
    const c = preparar(esp('silla'));
    const J = cfg.jefe.combos;
    expect(J.silla_fuerza).toBe('raices');
    c.jefe.x = 0;
    c.jefe.y = 0;
    c.jugador.x = cfg.arena.radio_px - J.silla_a_abrazo_si_cerca_cerco_px - atq('silla').empuje_px! + 2;
    c.jugador.y = 0;
    c.jefe.forzado = 'silla';
    c.jefe.tEstado = 1e6;
    paso(c);
    while (c.jefe.estado !== 'RECUPERACION') paso(c);
    expect(c.jefe.forzado).toBe(J.silla_fuerza);
    // El ataque forzado no se salta el aviso: al elegirlo empieza en TELEGRAPH y dura su telegraph_ms completo.
    c.jefe.tEstado = 1e6;
    c.jefe.estado = 'NEUTRAL';
    paso(c);
    expect(c.jefe.estado).toBe('TELEGRAPH');
    expect(c.jefe.ataque).toBe('raices');
    let ms = DT;
    while (c.jefe.estado === 'TELEGRAPH') {
      paso(c);
      ms += DT;
    }
    expect(c.jefe.estado).toBe('ACTIVO');
    expect(ms).toBeGreaterThanOrEqual(atq('raices').telegraph_ms - DT);
  });

  it('silla: si el empujón te deja lejos del cerco no fuerza nada', () => {
    const c = preparar(esp('silla'));
    c.jefe.x = 0;
    c.jefe.y = 0;
    c.jugador.x = 20; // al alcance de la silla; el empujón lo lleva a 68 px del centro, a 52 del cerco
    c.jugador.y = 0;
    iniciar(c, esp('silla'));
    while (c.jefe.estado !== 'RECUPERACION') paso(c);
    expect(c.jefe.forzado).toBeNull();
  });
});

describe('detalles de las fases 2 y 3', () => {
  it('pinos: cuatro círculos de 10 px, restos no sólidos que duran lo que dicen los datos, el último sobre el jugador', () => {
    const m = hastaActivo(esp('pinos')).zonas.filter((z) => z.tipo === 'muro');
    expect(m).toHaveLength(4);
    expect(m.every((z) => !z.solida && !z.bloqueaPerdigones && z.activaMs === atq('pinos').obstaculo_ms)).toBe(true);
    expect(m[3].x).toBeCloseTo(110, 6);
  });

  it('pinos: nunca hay más de 8 en la arena', () => {
    const c = preparar(esp('pinos'), 5);
    let max = 0;
    c.jefe.vida = 140;
    for (let t = 0; t < 90000; t += DT) {
      paso(c);
      max = Math.max(max, c.zonas.filter((z) => z.dueno === 'pinos' && z.tipo === 'muro').length);
    }
    expect(max).toBeLessThanOrEqual(8);
    expect(max).toBeGreaterThanOrEqual(4);
  });

  it('conejos: salen cinco de uno en uno cada 300 ms y un perdigón mata a cada uno', () => {
    const c = preparar(esp('conejos'));
    c.jugador.x = 200;
    iniciar(c, esp('conejos'));
    const nacidos: number[] = [];
    let t = 0;
    let previo = 0;
    while (c.jefe.estado !== 'RECUPERACION' && t < 5000) {
      paso(c);
      t += DT;
      if (c.invocaciones.length > previo) nacidos.push(t);
      previo = c.invocaciones.length;
    }
    expect(nacidos).toHaveLength(5);
    expect(nacidos[1] - nacidos[0]).toBeGreaterThan(250);
    expect(nacidos[1] - nacidos[0]).toBeLessThan(350);
    expect(matarInvocacion(c, c.invocaciones[0].id)).toBe(true);
    expect(c.invocaciones).toHaveLength(4);
  });

  it('venados: tres franjas de 20 px con huecos de 28 px, la central sobre el jugador', () => {
    const z = hastaActivo(esp('venados')).zonas.filter((x) => x.tipo === 'dano');
    expect(z).toHaveLength(3);
    const ys = z.map((x) => (x.forma.tipo === 'franja' ? x.forma.ay : 0)).sort((a, b) => a - b);
    expect(ys[1]).toBeCloseTo(40, 6);
    expect(ys[1] - ys[0]).toBeCloseTo(48, 6);
    expect(ys[2] - ys[1]).toBeCloseTo(48, 6);
  });

  it('jabalí: embiste dos veces y la segunda dirección se fija al inicio de su aviso de giro', () => {
    const c = preparar(esp('jabali'));
    iniciar(c, esp('jabali'));
    const avisos: Aviso[] = c.eventos.filter((x): x is Aviso => x.t === 'aviso');
    c.jugador.x = 100;
    c.jugador.y = 80;
    let t = 0;
    while (c.jefe.estado !== 'RECUPERACION' && t < 6000) {
      paso(c);
      t += DT;
      for (const ev of c.eventos) {
        if (ev.t !== 'aviso') continue;
        avisos.push(ev);
        if (ev.golpe === 0) {
          c.jugador.x = 100;
          c.jugador.y = 80;
        }
      }
    }
    expect(avisos.map((a) => a.golpe)).toEqual([0, 1]);
    expect(avisos[1].ms).toBe(500);
    expect(avisos[1].dir.y).toBeGreaterThan(0.3);
  });

  it('conteo: avanza 16 px con cada golpe', () => {
    const c = preparar(esp('conteo'));
    c.jugador.x = 200;
    iniciar(c, esp('conteo'));
    while (c.jefe.estado !== 'RECUPERACION') paso(c);
    expect(c.jefe.x - BOSS.x).toBeCloseTo(48, 1);
  });

  it('espejo de rodada: rueda 40 px en la dirección de la última rodada del jugador', () => {
    const e = esp('espejo_rodada');
    const c = preparar(e);
    iniciar(c, e);
    const ev = c.eventos.find((x) => x.t === 'aviso') as Aviso;
    expect(ev.x).toBeCloseTo(80, 6);
    expect(ev.y).toBeCloseTo(40, 6);
    while (c.jefe.estado !== 'ACTIVO') paso(c);
    expect(c.jefe.x).toBeCloseTo(80, 3);
  });
});
