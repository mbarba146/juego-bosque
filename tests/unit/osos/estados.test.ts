// Por cada estado de osos-v3 §5.3: la transición de entrada y la de salida.
import { describe, expect, it } from 'vitest';
import { crearCtx } from '../../../src/game/osos/campo';
import { empezarAviso } from '../../../src/game/osos/ataques_oso';
import { recibirDisparo } from '../../../src/game/osos/oso_dano';
import { acechar, avanzar, avanzarHasta, colocar, data, inmortal, monteListo, oso, paso, ponerArbolesAntiguos, soloOso } from './ayuda_osos';

const T = data.osos.tipos;
const A = data.osos.ataques;

/** Un disparo entero sumado, como lo entrega el núcleo. */
function disparo(dano: number, recorridoMin = 40) {
  return { blanco: 'x', bloquea: false, perdigones: 8, dano, recorridoMin, punto: { x: 0, y: 0 } };
}

describe('DEAMBULAR', () => {
  it('entrada: al volver a su guarida desde VOLVER', () => {
    const s = monteListo(172, 950);
    const o = soloOso(s, 'pardo_a');
    o.estado = 'VOLVER';
    o.x = 100; o.y = 860;
    expect(avanzarHasta(s, () => o.estado === 'DEAMBULAR', 600)).toBe(true);
  });
  it('salida: el jugador entra en su detección y pasa a ALERTA', () => {
    const s = monteListo(84 + T.pardo.deteccion_px - 5, 842);
    const o = soloOso(s, 'pardo_a');
    avanzar(s, 2);
    expect(o.estado).toBe('ALERTA');
  });
  it('no detecta de más lejos', () => {
    const s = monteListo(84 + T.pardo.deteccion_px + 10, 842);
    const o = soloOso(s, 'pardo_a');
    avanzar(s, 30);
    expect(o.estado).toBe('DEAMBULAR');
  });
});

describe('jugador fuera de la franja de los osos', () => {
  it('quieto 10 s en (100, 918) hay como máximo un oso_alerta (sin bucle de rugidos)', () => {
    const s = monteListo(100, 918);
    soloOso(s, 'pardo_a');
    const log = avanzar(s, 600);
    expect(log.filter(r => r.e.t === 'oso_alerta').length).toBeLessThanOrEqual(1);
  });
  it('en el refugio no alerta ni una vez aunque el oso esté a su alcance', () => {
    const s = monteListo(100, 918);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 100, 880, 100, 918);
    const log = avanzar(s, 600);
    expect(log.filter(r => r.e.t === 'oso_alerta')).toHaveLength(0);
    expect(o.estado).toBe('DEAMBULAR');
  });
});

describe('ALERTA', () => {
  it('entrada: un disparo a un oso que deambula lo alerta 400 ms (no 900)', () => {
    const s = monteListo(172, 950);
    const o = soloOso(s, 'pardo_a');
    recibirDisparo(crearCtx(s, data, 16), o, disparo(5));
    expect(o.estado).toBe('ALERTA');
    expect(o.durMs).toBe(T.pardo.alerta_por_disparo_ms);
  });
  it('salida: tras alerta_ms (900) pasa a ACECHO', () => {
    const s = monteListo(130, 842);
    const o = soloOso(s, 'pardo_a');
    avanzarHasta(s, () => o.estado === 'ALERTA', 30);
    const t0 = o.tEstado;
    expect(o.durMs).toBe(T.pardo.alerta_ms);
    avanzarHasta(s, () => o.estado !== 'ALERTA', 90);
    expect(o.estado).toBe('ACECHO');
    expect(t0).toBeLessThan(100);
  });
});

describe('ACECHO', () => {
  it('entrada: sale de ALERTA con un tiempo de acecho dentro del rango de su carácter', () => {
    const s = monteListo(130, 842);
    const o = soloOso(s, 'pardo_a');
    avanzarHasta(s, () => o.estado === 'ACECHO', 120);
    const [a, b] = data.osos.individuos[0].acecho_ms;
    expect(o.acechoMs).toBeGreaterThanOrEqual(a);
    expect(o.acechoMs).toBeLessThanOrEqual(b);
  });
  it('salida: con la ficha libre y el jugador a tiro, pasa a AVISO', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 84, 842, 120, 842);
    acechar(o, 'zarpazo', 100);
    avanzarHasta(s, () => o.estado === 'AVISO', 240);
    expect(o.estado).toBe('AVISO');
    expect(s.monte.ficha).toBe('pardo_a');
  });
  it('salida: si otro oso tiene la ficha, sigue acechando', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 84, 842, 120, 842);
    acechar(o, 'zarpazo', 100);
    s.monte.ficha = 'cano';
    avanzar(s, 120);
    expect(o.estado).toBe('ACECHO');
  });
});

describe('AVISO y ACTIVO', () => {
  it('AVISO: entra con el evento y dura aviso_ms; después ACTIVO', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_b');
    colocar(s, o, 100, 842, 125, 842);
    empezarAviso(crearCtx(s, data, 16), o, 'zarpazo', 0);
    expect(o.estado).toBe('AVISO');
    expect(o.durMs).toBe(A.zarpazo.aviso_ms);
    inmortal(s);
    const ms = Math.round(A.zarpazo.aviso_ms / (1000 / 60));
    avanzar(s, ms - 3);
    expect(o.estado).toBe('AVISO');
    avanzar(s, 6);
    expect(o.estado).toBe('ACTIVO');
  });
  it('ACTIVO: el zarpazo sencillo termina en RECUPERACION y libera la ficha', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 100, 842, 125, 842);
    inmortal(s);
    empezarAviso(crearCtx(s, data, 16), o, 'zarpazo', 0);
    avanzarHasta(s, () => o.estado === 'RECUPERACION', 100);
    expect(o.estado).toBe('RECUPERACION');
    expect(o.durMs).toBe(A.zarpazo.recuperacion_ms);
    expect(s.monte.ficha).toBeNull();
  });
});

describe('RECUPERACION y ATURDIDO', () => {
  it('RECUPERACION: tras su duración vuelve a ACECHO', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 100, 842, 125, 842);
    o.estado = 'RECUPERACION'; o.tEstado = 0; o.durMs = 300; o.ataque = 'zarpazo';
    avanzar(s, 30);
    expect(o.estado).toBe('ACECHO');
  });
  it('ATURDIDO: entra al chocar con un tronco y dura 1 600 ms', () => {
    const s = monteListo(150, 676);
    ponerArbolesAntiguos(s);
    const o = soloOso(s, 'cano');
    colocar(s, o, 150, 780, 150, 676);
    inmortal(s);
    empezarAviso(crearCtx(s, data, 16), o, 'embestida', 0);
    expect(avanzarHasta(s, () => o.estado === 'ATURDIDO', 200)).toBe(true);
    expect(o.durMs).toBe(A.embestida.aturdido_por_choque_ms);
    expect(avanzarHasta(s, () => o.estado !== 'ATURDIDO', 120)).toBe(true);
    expect(o.estado).toBe('ACECHO');
  });
});

describe('FURIA y RETIRADA', () => {
  it('FURIA: a la mitad de la vida, una sola vez, y después acecha', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 84, 842, 150, 842);
    acechar(o, 'zarpazo', 5000);
    o.vida = o.vidaMax * 0.5;
    avanzar(s, 2);
    expect(o.estado).toBe('FURIA');
    expect(o.furiaUsada).toBe(true);
    expect(avanzarHasta(s, () => o.estado === 'ACECHO', 80)).toBe(true);
    o.vida = o.vidaMax * 0.4;
    avanzar(s, 3);
    expect(o.estado).not.toBe('FURIA');
  });
  it('RETIRADA: el pardo se retira con el 25 % y luego busca la embestida', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_b');
    colocar(s, o, 200, 800, 250, 800);
    o.furiaUsada = true;
    acechar(o, 'zarpazo', 5000);
    o.vida = o.vidaMax * 0.25;
    avanzar(s, 2);
    expect(o.estado).toBe('RETIRADA');
    expect(avanzarHasta(s, () => o.estado === 'ACECHO', 200)).toBe(true);
    expect(o.proximo).toBe('embestida');
  });
  it('RETIRADA: el cano nunca se retira', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'cano');
    colocar(s, o, 96, 716, 150, 716);
    o.furiaUsada = true;
    acechar(o, 'zarpazo', 5000);
    o.vida = 5;
    avanzar(s, 5);
    expect(o.estado).toBe('ACECHO');
  });
});

describe('VOLVER y MUERTO', () => {
  it('VOLVER: entra si el jugador se aleja más que soltar_px; recupera vida tras 2 s', () => {
    const s = monteListo(84, 900);
    const o = soloOso(s, 'pardo_a');
    colocar(s, o, 84, 700, 84, 700 + T.pardo.soltar_px + 20);
    acechar(o, 'zarpazo', 5000);
    o.vida = 40;
    avanzar(s, 1);
    expect(o.estado).toBe('VOLVER');
    avanzar(s, 60);
    expect(o.vida).toBe(40);
    avanzar(s, 90);
    expect(o.vida).toBeGreaterThan(40);
  });
  it('MUERTO: la vida a 0 deja botín y a los respawn_s reaparece completo en su guarida', () => {
    const s = monteListo(120, 842);
    const o = soloOso(s, 'pardo_a');
    o.furiaUsada = true;
    colocar(s, o, 84, 842, 120, 842);
    recibirDisparo(crearCtx(s, data, 16), o, disparo(1000));
    expect(o.estado).toBe('MUERTO');
    expect(s.monte.botin[0].n).toBe(T.pardo.carne);
    expect(s.stats.kills.bear).toBe(1);
    o.respawnT = 0.05;
    paso(s); paso(s); paso(s); paso(s);
    expect(o.estado).toBe('DEAMBULAR');
    expect(o.vida).toBe(o.vidaMax);
    expect([o.x, o.y]).toEqual(data.osos.individuos[0].guarida);
  });
});
