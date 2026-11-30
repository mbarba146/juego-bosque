import { describe, expect, it } from 'vitest';
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate, pasoCombate, resolverFin } from '../../../src/game/combate/combate';
import { danarJefe, pasoJefe } from '../../../src/game/combate/jefe';
import type { EntradaCombate, EstadoCombate, EventoCombate } from '../../../src/game/combate/tipos';

const cfg = cargarConfig(datos);
const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
const DT = 1000 / 60;
const H1 = cfg.jefe.fases[0].hasta_vida;
const H2 = cfg.jefe.fases[1].hasta_vida;
const FIN = cfg.jefe.vida_fin_pelea;
const RAYA = cfg.jefe.vida_por_raya;
const M3 = cfg.jefe.fases[2].mult_dano_recibido;
const quieto: EntradaCombate = { dx: 0, dy: 0, rodar: false, disparar: false, frasco: false };

function nuevo(fase: 1 | 2 | 3 = 1, semilla = 1): EstadoCombate {
  const c = crearCombate(cfg, sin, semilla);
  const j = c.jefe;
  j.fase = fase;
  j.vida = [cfg.jefe.vida, H1, H2][fase - 1];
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

/** Un paso del jefe con un disparo opcional del jugador (sin simular al jugador). */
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

/** Fuerza el siguiente ataque y avanza un paso (el jefe lo inicia). */
function lanzar(c: EstadoCombate, id: string): void {
  c.jefe.forzado = id;
  c.jefe.tEstado = 1e6;
  paso(c);
}

describe('no ataca primero', () => {
  it('en SENTADO, con el jugador caminando 10 s pegado a él, no hay ningún aviso', () => {
    const c = crearCombate(cfg, sin, 3);
    c.jugador.vida = c.jugador.vidaMax = 100000;
    const avisos: EventoCombate[] = [];
    for (let t = 0; t < 10000; t += DT) {
      const haciaJefe = { dx: c.jefe.x - c.jugador.x, dy: c.jefe.y - c.jugador.y, rodar: false, disparar: false, frasco: false };
      pasoCombate(c, t % 3000 < 1500 ? haciaJefe : { ...haciaJefe, dx: -haciaJefe.dx, dy: -haciaJefe.dy }, cfg, DT);
      avisos.push(...c.eventos.filter((e) => e.t === 'aviso'));
    }
    expect(avisos).toHaveLength(0);
    expect(c.jefe.estado).toBe('SENTADO');
  });

  it('el primer disparo pasa a NEUTRAL y el daño de ese tiro cuenta', () => {
    const c = crearCombate(cfg, sin, 3);
    danarJefe(c, cfg, 10, true);
    expect(c.jefe.vida).toBe(cfg.jefe.vida - 10);
    paso(c, true);
    expect(c.jefe.estado).toBe('NEUTRAL');
  });
});

describe('ventana de castigo', () => {
  it('durante la recuperación no hay hitboxes y el siguiente aviso no empieza antes del hueco neutral', () => {
    const c = nuevo(1, 4);
    lanzar(c, 'abrazo');
    let vidaAntes = 0;
    let tRecup = -1;
    let tAviso = -1;
    let t = 0;
    for (; t < 6000 && tAviso < 0; t += DT) {
      paso(c);
      if (tAviso < 0 && c.jefe.estado === 'RECUPERACION') {
        if (tRecup < 0) {
          tRecup = t;
          vidaAntes = c.jugador.vida;
        }
        expect(c.zonas.filter((z) => z.tipo === 'dano')).toHaveLength(0);
        expect(c.jugador.vida).toBe(vidaAntes);
      }
      if (tRecup >= 0 && c.eventos.some((e) => e.t === 'aviso')) tAviso = t;
    }
    expect(tRecup).toBeGreaterThan(0);
    // recuperación 1400 + hueco 700 como mínimo, con un paso de margen
    expect(tAviso - tRecup).toBeGreaterThanOrEqual(1400 + 700 - 2 * DT);
  });
});

describe('cambio de fase y piso de daño', () => {
  it('un disparo de 10 con el jefe 5 por encima del piso de la fase 1 lo deja en el piso y entra en TRANSICION; nada pasa durante ella', () => {
    const c = nuevo(1);
    c.jefe.vida = H1 + 5;
    danarJefe(c, cfg, 10, true);
    expect(c.jefe.vida).toBe(H1);
    expect(c.jefe.estado).toBe('TRANSICION');
    expect(c.jefe.fase).toBe(2);
    danarJefe(c, cfg, 50, true);
    expect(c.jefe.vida).toBe(H1);
  });

  it('lo mismo en el piso de la fase 2', () => {
    const c = nuevo(2);
    c.jefe.vida = H2 + 5;
    danarJefe(c, cfg, 10, false);
    expect(c.jefe.vida).toBe(H2);
    expect(c.jefe.estado).toBe('TRANSICION');
    expect(c.jefe.fase).toBe(3);
    danarJefe(c, cfg, 50, false);
    expect(c.jefe.vida).toBe(H2);
  });

  it('al llegar a vida_fin_pelea entra en RENDIDO y deja de atacar', () => {
    const c = nuevo(3);
    c.jefe.vida = FIN + 5;
    danarJefe(c, cfg, 10, true); // 10 x mult de la fase 3 > 5
    expect(c.jefe.vida).toBe(FIN);
    expect(c.jefe.estado).toBe('RENDIDO');
    expect(c.resultado).toBe('en_curso');
    const avisos: EventoCombate[] = [];
    correr(c, 8000, (ev) => avisos.push(...ev.filter((e) => e.t === 'aviso')));
    expect(avisos).toHaveLength(0);
    danarJefe(c, cfg, 10, true);
    expect(c.jefe.vida).toBe(FIN);
  });

  it('un disparo enorme nunca cruza dos umbrales', () => {
    const c = nuevo(1);
    danarJefe(c, cfg, 1000, true);
    expect(c.jefe.vida).toBe(H1);
    expect(c.jefe.fase).toBe(2);
  });

  it('la fase 3 multiplica el daño por su mult_dano_recibido', () => {
    const c = nuevo(3);
    danarJefe(c, cfg, 10, false);
    expect(c.jefe.vida).toBeCloseTo(H2 - 10 * M3, 6);
  });

  it('emite una raya borrada cada vida_por_raya puntos', () => {
    const c = nuevo(1);
    c.jefe.vida = cfg.jefe.vida;
    const rayas: number[] = [];
    danarJefe(c, cfg, RAYA - 1, false);
    rayas.push(...c.eventos.flatMap((e) => (e.t === 'raya_borrada' ? [e.raya] : [])));
    expect(rayas).toEqual([]);
    c.eventos = [];
    danarJefe(c, cfg, RAYA + 2, false); // 2 * RAYA + 1 puntos: 2 rayas
    rayas.push(...c.eventos.flatMap((e) => (e.t === 'raya_borrada' ? [e.raya] : [])));
    expect(rayas).toEqual([1, 2]);
  });
});
