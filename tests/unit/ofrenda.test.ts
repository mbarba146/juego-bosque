// R8d: cada recurso de la ofrenda tiene ícono propio (por silueta) y su pista de dónde sale.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ICONO_OFRENDA, OFR_CARNE_OSO, OFR_LENA, OFR_MADERA } from '../../src/render/matrices_ofrenda';
import { filasOfrenda } from '../../src/render/ofrenda_filas';
import { allSprites } from '../../src/render/sprites';
import { PAL2 } from '../../src/render/paleta';
import { textos } from '../../src/game/narrativa/textos';

const balance = JSON.parse(readFileSync('data/balance.json', 'utf8'));
const ENTRY: Record<string, number> = balance.arena.entry.items;
const FILAS: Record<string, string[]> = { ofr_lena: OFR_LENA, ofr_madera: OFR_MADERA, ofr_carne_oso: OFR_CARNE_OSO };

/** Conjunto de píxeles opacos, con la matriz centrada en un lienzo común (así cuenta la silueta, no el desplazamiento). */
function silueta(rows: string[], W = 20, H = 14): Set<string> {
  const ox = Math.floor((W - rows[0].length) / 2), oy = Math.floor((H - rows.length) / 2);
  const s = new Set<string>();
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') s.add(`${x + ox},${y + oy}`); }));
  return s;
}

describe('ofrenda: íconos y pistas', () => {
  it('cada clave de arena.entry.items tiene ícono propio, registrado como sprite, y pista en textos.json', () => {
    const claves = Object.keys(ENTRY);
    const sprites = new Set(allSprites().map(s => s.key));
    const pistas = textos().ofrenda.pistas;
    for (const k of claves) {
      expect(ICONO_OFRENDA[k], `ícono de ${k}`).toBeTruthy();
      expect(sprites.has(ICONO_OFRENDA[k]), `sprite ${ICONO_OFRENDA[k]}`).toBe(true);
      expect(pistas[k]?.trim().length ?? 0, `pista de ${k}`).toBeGreaterThan(0);
      expect(pistas[k].trim().split(/\s+/).length, `pista de ${k} ≤ 7 palabras`).toBeLessThanOrEqual(7);
    }
    expect(new Set(claves.map(k => ICONO_OFRENDA[k])).size).toBe(claves.length);
  });

  it('las siluetas difieren entre sí en más del 30 % de sus píxeles opacos', () => {
    const claves = Object.keys(ENTRY).map(k => ICONO_OFRENDA[k]);
    for (let i = 0; i < claves.length; i++) for (let j = i + 1; j < claves.length; j++) {
      const a = silueta(FILAS[claves[i]]), b = silueta(FILAS[claves[j]]);
      let dif = 0;
      for (const p of a) if (!b.has(p)) dif++;
      for (const p of b) if (!a.has(p)) dif++;
      expect(dif / Math.max(a.size, b.size), `${claves[i]} vs ${claves[j]}`).toBeGreaterThan(0.3);
    }
  });

  it('las matrices son rectangulares y solo usan claves de la paleta', () => {
    for (const rows of Object.values(FILAS)) {
      for (const r of rows) {
        expect(r.length).toBe(rows[0].length);
        for (const c of r) if (c !== '.') expect(PAL2[c], `clave ${c}`).toBeDefined();
      }
    }
  });

  it('filasOfrenda: una fila por costo, con lo pagado acotado y la marca de completo', () => {
    const pistas = textos().ofrenda.pistas;
    const [a, b, c] = Object.keys(ENTRY);
    const filas = filasOfrenda(ENTRY, { [a]: ENTRY[a], [b]: 3, [c]: ENTRY[c] + 5 }, pistas);
    expect(filas.map(f => f.clave)).toEqual([a, b, c]);
    expect(filas.map(f => f.completo)).toEqual([true, ENTRY[b] <= 3, true]);
    expect(filas[2].paid).toBe(ENTRY[c]);
    expect(filas[1].need).toBe(ENTRY[b]);
    expect(filas[1].pista).toBe(pistas[b]);
  });
});
