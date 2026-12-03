// Ningún árbol tapa lo construido (B6b): TODA pieza reserva su sitio, calcomanías de suelo incluidas y se haya contratado o no.
import { describe, expect, it } from 'vitest';
import { newState } from '../../src/game/estado';
import { piesDe, reservas } from '../../src/game/estructuras';
import { MATRICES } from '../../src/render/estructuras/matrices';
import { LENERA } from '../../src/render/matrices_v2';
import { data } from './ayuda';

const L = data.layout.structures;
const P = data.layout.placement;
const SEMILLAS = [1, 2, 3, 7, 12, 42, 99, 2026, 31337];

describe('reservas de las piezas', () => {
  it('cada pieza declara el tamaño real de su dibujo', () => {
    for (const [id, p] of Object.entries(L.piezas)) {
      const m = p.matriz ? MATRICES[p.matriz] : p.sprite === 'lenera_z1' ? LENERA[p.frame ?? 0] : null;
      if (m) expect(p.tam, id).toEqual([m[0].length, m.length]);
      else expect(p.tam, id).toEqual([10, 5]); // el tronco suelto
    }
  });

  it('hay una reserva por cada copia de cada pieza, las de suelo también', () => {
    const copias = Object.values(L.piezas).reduce((n, p) => n + piesDe(p).length, 0);
    expect(reservas(data)).toHaveLength(copias);
    expect(Object.values(L.piezas).some(p => p.capa === 'suelo')).toBe(true);
  });

  it('la reserva de un árbol cubre el ancho del dibujo más el margen y la copa que sube', () => {
    const p = L.piezas['lenador_3/pila_troncos'];
    const [x, y] = piesDe(p)[0];
    const antes = Object.keys(L.piezas).slice(0, Object.keys(L.piezas).indexOf('lenador_3/pila_troncos')).reduce((n, k) => n + piesDe(L.piezas[k]).length, 0);
    const r = reservas(data)[antes];
    expect(r.y1).toBe(y + P.copa_alto);
    expect(r.y0).toBe(y - p.tam[1] - P.reserva_px);
    expect(r.x0).toBeLessThanOrEqual(x - p.tam[0] / 2 - P.reserva_px - P.copa_ancho / 2 + 1);
    expect(reservas(data, false)[0].y1 - reservas(data, false)[0].y0).toBeLessThan(r.y1 - r.y0);
  });
});

describe('los árboles no nacen sobre lo construido ni donde su copa lo taparía', () => {
  it('con 9 semillas, ningún árbol tiene los pies dentro de una reserva', () => {
    const v = reservas(data);
    for (const semilla of SEMILLAS) {
      const arboles = newState(data, semilla).trees;
      expect(arboles.length).toBeGreaterThan(30);
      for (const t of arboles) {
        const r = v.find(q => t.x > q.x0 && t.x < q.x1 && t.y > q.y0 && t.y < q.y1);
        expect(r, `semilla ${semilla}: ${t.kind} en ${t.x},${t.y}`).toBeUndefined();
      }
    }
  });
});
