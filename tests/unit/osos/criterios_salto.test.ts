// El salto corto (R8e) es justo: J1 rodando de lado a tiempo, lo que se dibuja es lo que pega, no saca al oso de su franja
// ni de su correa, y su círculo cubre lo que se camina hasta la caída (caminar en círculo no lo esquiva).
import { describe, expect, it } from 'vitest';
import { crearCtx } from '../../../src/game/osos/campo';
import { empezarAviso } from '../../../src/game/osos/ataques_oso';
import type { FormaAviso, IdOso } from '../../../src/game/osos/tipos';
import { colocar, data, inmortal, monteListo, paso, soloOso } from './ayuda_osos';

const MS = 1000 / 60;
const S = data.osos.ataques.salto;
const J = data.combate.jugador;
const OSOS: IdOso[] = ['pardo_a', 'pardo_b', 'cano'];
/** Ms del aviso a la caída: el aviso más el vuelo. */
const CAIDA_MS = S.aviso_ms + S.vuelo_ms;
const CENTRO = { x: 180, y: 790 };

/** 100 posiciones válidas para el salto: en el anillo entre usar_desde_px y usar_hasta_px, repartidas por ángulo. */
function posiciones() {
  return Array.from({ length: 100 }, (_, i) => {
    const ang = (i * 2.399963) % (Math.PI * 2);
    const r = S.usar_desde_px + ((S.usar_hasta_px - S.usar_desde_px) * ((i * 37) % 100)) / 99;
    return { x: CENTRO.x + Math.cos(ang) * r, y: CENTRO.y + Math.sin(ang) * r };
  });
}

/** Arma un salto contra el jugador en `p` y devuelve el estado, el oso y la forma del evento `oso_aviso`. */
function saltoContra(id: IdOso, p: { x: number; y: number }) {
  const s = monteListo(p.x, p.y);
  const o = soloOso(s, id);
  colocar(s, o, CENTRO.x, CENTRO.y, p.x, p.y);
  inmortal(s);
  s.events = [];
  empezarAviso(crearCtx(s, data, MS), o, 'salto', 0);
  const ev = s.events.find(e => e.t === 'oso_aviso') as { forma: FormaAviso; ms: number } | undefined;
  return { s, o, forma: ev?.forma as Extract<FormaAviso, { tipo: 'circulo' }>, ms: ev?.ms ?? 0 };
}

/** Juega el salto: rueda de lado (perpendicular al salto) a los `rodarMs` del aviso, o camina si `caminar`. ¿Recibió daño? */
function recibeDano(id: IdOso, p: { x: number; y: number }, rodarMs: number | null, caminar?: { x: number; y: number }): boolean {
  const { s, o } = saltoContra(id, p);
  const vida0 = s.monte.jugador.vida;
  const lado = { x: -o.dirAtaque.y, y: o.dirAtaque.x };
  for (let i = 0; i < 120 && s.mode === 'play'; i++) {
    const t = i * MS;
    const rueda = rodarMs !== null && t >= rodarMs && t < rodarMs + MS;
    paso(s, rueda ? { dx: lado.x, dy: lado.y, rodar: true } : caminar && t >= 250 ? { dx: caminar.x, dy: caminar.y } : { dx: 0, dy: 0 });
    if (o.estado === 'RECUPERACION') break;
  }
  return s.monte.jugador.vida < vida0;
}

describe('J1 del salto: con 250 ms de reacción, rodar de lado a tiempo nunca recibe daño (100 posiciones por oso)', () => {
  // La caída llega a CAIDA_MS del aviso; la rodada protege entre sus 40 y 360 ms. Rodar en cualquier momento de esa ventana
  // (con un paso de margen en cada borde) esquiva. La ventana empieza después de los 250 ms de reacción.
  const desde = CAIDA_MS - J.rodada_iframes_hasta_ms + MS;
  const hasta = CAIDA_MS - J.rodada_iframes_desde_ms - MS;
  const momentos = Array.from({ length: 5 }, (_, k) => desde + ((hasta - desde) * k) / 4);

  it('la ventana para rodar empieza después de la reacción de 250 ms y dura más de 250 ms', () => {
    expect(desde).toBeGreaterThanOrEqual(250);
    expect(hasta - desde).toBeGreaterThan(250);
  });
  for (const id of OSOS) {
    it(`${id}: rodando de lado entre los ${Math.round(desde)} y los ${Math.round(hasta)} ms del aviso no hay daño`, () => {
      let danos = 0;
      for (const p of posiciones()) for (const t of momentos) if (recibeDano(id, p, t)) danos++;
      expect(danos).toBe(0);
    });
  }
  it('sin rodar, el salto pega en las 100 posiciones (el aviso no es decorativo)', () => {
    for (const id of OSOS) expect(posiciones().filter(p => recibeDano(id, p, null)).length, id).toBe(100);
  });
});

describe('antiorbitador: el círculo cubre lo que el jugador camina hasta la caída', () => {
  it('el radio de caída es al menos velocidad × (aviso + vuelo) para cada tipo', () => {
    for (const t of ['pardo', 'cano'] as const) expect(S.radio_px[t], t).toBeGreaterThanOrEqual((J.velocidad * CAIDA_MS) / 1000 - 0.5);
  });
  it('caminar en línea recta desde los 250 ms, en cualquier dirección, no sale del círculo', () => {
    const p = posiciones()[0];
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      expect(recibeDano('pardo_a', p, null, { x: Math.cos(a), y: Math.sin(a) }), `dirección ${k}`).toBe(true);
    }
  });
  it('rodar demasiado pronto (justo a los 250 ms) no basta: hay que rodar a tiempo', () => {
    expect(posiciones().filter(p => recibeDano('cano', p, 250)).length).toBeGreaterThan(90);
  });
});

describe('daño = dibujo: la forma del aviso del salto es la que usa el daño', () => {
  it('el aviso es un círculo centrado en el jugador al empezar el aviso, del radio de su tipo, y dura aviso_ms', () => {
    for (const id of OSOS) {
      const p = posiciones()[7];
      const { forma, ms, o } = saltoContra(id, p);
      expect(forma, id).toEqual({ tipo: 'circulo', x: p.x, y: p.y, radio: S.radio_px[o.tipo] });
      expect(ms).toBe(S.aviso_ms);
    }
  });
  it('al caer, pega a 1 px por dentro del borde dibujado y no a 1 px por fuera (24 puntos por oso)', () => {
    for (const id of OSOS) {
      for (let k = 0; k < 12; k++) {
        for (const delta of [-1, 1]) {
          const { s, o, forma } = saltoContra(id, posiciones()[k]);
          const a = (k * Math.PI) / 6;
          const q = { x: forma.x + Math.cos(a) * (forma.radio + delta), y: forma.y + Math.sin(a) * (forma.radio + delta) };
          const vida0 = s.monte.jugador.vida;
          for (let i = 0; i < 120 && o.estado !== 'RECUPERACION'; i++) {
            // El jugador se pone en el punto de prueba justo antes de la caída (la zona ya está fijada).
            if (o.estado === 'ACTIVO') { s.player.x = q.x; s.player.y = q.y; s.monte.jugador.x = q.x; s.monte.jugador.y = q.y; }
            paso(s);
          }
          expect(s.monte.jugador.vida < vida0, `${id} ángulo ${k} borde ${delta > 0 ? '+1' : '-1'}`).toBe(delta < 0);
        }
      }
    }
  });
  it('el oso cae en el centro del círculo dibujado', () => {
    for (const id of OSOS) {
      const { s, o, forma } = saltoContra(id, posiciones()[3]);
      for (let i = 0; i < 120 && o.estado !== 'RECUPERACION'; i++) paso(s);
      expect(Math.hypot(o.x - forma.x, o.y - forma.y), id).toBeLessThan(0.5);
    }
  });
});

describe('J8 y regla 7: el salto no saca al oso de su franja ni de su correa', () => {
  it('con el jugador fuera de la franja, el círculo y la caída quedan en el borde de la franja', () => {
    const f = data.osos.monte.franja_osos;
    const { s, o, forma } = saltoContra('pardo_a', { x: 150, y: f.y_max + 20 });
    expect(forma.y).toBe(f.y_max);
    for (let i = 0; i < 120 && o.estado !== 'RECUPERACION'; i++) { paso(s); expect(o.y).toBeLessThanOrEqual(f.y_max); }
  });
  it('con el jugador más allá de la correa, cae dentro de ella', () => {
    const g = data.osos.individuos.find(i => i.id === 'cano')!.guarida;
    const correa = data.osos.tipos.cano.correa_px;
    const s = monteListo(g[0] + correa + 30, g[1]);
    const o = soloOso(s, 'cano');
    colocar(s, o, g[0] + correa - 10, g[1], g[0] + correa + 30, g[1]);
    inmortal(s);
    empezarAviso(crearCtx(s, data, MS), o, 'salto', 0);
    for (let i = 0; i < 120 && o.estado !== 'RECUPERACION'; i++) paso(s);
    expect(Math.hypot(o.x - g[0], o.y - g[1])).toBeLessThanOrEqual(correa + 1e-6);
  });
});
