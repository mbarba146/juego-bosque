// Acto V (encargo V12e): P5.1–P5.6, las cartas, la subida y la pelea.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { ESCOPETA, MANCHA_M, PAPELES, VIAJE } from '../../../src/cinematica/escenarios/purgatorio';
import { ACTO_6 } from '../../../src/cinematica/planos/acto6';
import { G61 } from '../../../src/cinematica/planos/acto6_a';
import { ACTO_5, CLARO_5, CLAVES_5, G51, G52, G53, G54, G55, G56, PARADAS, PIES_56 } from '../../../src/cinematica/planos/acto5';
import { TIEMPOS } from '../../../src/cinematica/planos/tiempos';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_5.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const Y = idx('y'), PIEL = idx('s'), K = idx('k'), J = idx('j'), Z = idx('z'), X = idx('x') | EMISIVO;
const cambia = (id: string, ta: number, tb: number, x0: number, y0: number, x1: number, y1: number): number => {
  const a = pinta(plano(id), ta), b = pinta(plano(id), tb);
  return cuenta(a, (v, j) => en(j, x0, y0, x1, y1) && v !== b.pix[j]);
};
const de = (id: string, t: number, clave: number, x0 = 0, y0 = 0, x1 = ANCHO, y1 = 448): number =>
  cuenta(pinta(plano(id), t), (v, j) => v === clave && en(j, x0, y0, x1, y1));
const ORO = new Set([Y | EMISIVO, idx('t') | EMISIVO, idx('o') | EMISIVO]);
const oro = (id: string, t: number): number => cuenta(pinta(plano(id), t), v => ORO.has(v));

describe('acto V: la tabla', () => {
  it('son los 6 planos de tiempos.ts, en orden, con su duración y su salida sin tocar (29 s tras V15: P5.5 dura 5)', () => {
    const tabla = TIEMPOS.filter(t => t.acto === 5);
    expect(ACTO_5.map(p => p.id)).toEqual(tabla.map(t => t.id));
    ACTO_5.forEach((p, i) => { expect(p.ms, p.id).toBe(tabla[i].ms); expect(p.salida, p.id).toEqual(tabla[i].salida); });
    expect(ACTO_5.map(p => p.ambiente)).toEqual(['gris', 'gris', 'gris', 'claro', 'claro', 'claro']);
    expect(ACTO_5.reduce((n, p) => n + p.ms, 0)).toBe(29000);
  });
  it('cada plano declara 2 o 3 instantes clave; un disparo suena en P5.5 y dos en P5.6', () => {
    for (const p of ACTO_5) { expect(CLAVES_5[p.id].length, p.id).toBeGreaterThanOrEqual(2); expect(CLAVES_5[p.id].length, p.id).toBeLessThanOrEqual(3); }
    expect(plano('P5.5').sonidos).toEqual([{ en: G55.disparo, id: 'disparo' }]);
    expect(plano('P5.6').sonidos).toEqual(G56.disparos.map(e => ({ en: e, id: 'disparo' })));
    expect(ACTO_5.slice(0, 4).every(p => !p.sonidos)).toBe(true);
  });
});

describe('acto V: cada plano', () => {
  for (const p of ACTO_5) {
    it(`${p.id}: humo en p = 0, 0,5 y 1 (pinta más del 60 %) y es determinista`, () => {
      const otro = crearLienzo();
      for (const q of [0, 0.5, 1]) {
        const a = pinta(p, q * p.ms);
        expect(cuenta(a, v => v !== 0) / a.pix.length, `${p.id} p=${q}`).toBeGreaterThan(0.6);
        pinta(p, 0.37 * p.ms, otro);
        const b = pinta(p, q * p.ms, otro);
        expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j]), `${p.id} p=${q}`).toBe(0);
      }
    });
    it(`${p.id}: en los instantes clave, la piel, el amarillo y lo dorado quedan en la zona segura`, () => {
      for (const q of CLAVES_5[p.id]) {
        const l = pinta(p, q * p.ms);
        // en P5.3 el amarillo del decorado (el listón, que ya quedó atrás y sale por abajo) no cuenta: solo él
        const fuera = cuenta(l, (v, j) => ((v & ~EMISIVO) === PIEL || ((v & ~EMISIVO) === Y && p.id !== 'P5.3')) && (fil(j) < SEGURA_Y0 || fil(j) > SEGURA_Y1));
        expect(fuera, `${p.id} p=${q}`).toBe(0);
      }
    });
  }
});

describe('acto V: lo que cuenta cada plano', () => {
  it('P5.1: ella trae su color entre los grises; deja un papel en el leño y otro en el hueco, y ahí se quedan; luego, el detalle', () => {
    for (const t of [200, 900, 1300, 2000, 2800]) expect(de('P5.1', t, Y | EMISIVO), `t=${t}`).toBeGreaterThan(20);   // la bufanda, sin teñir
    expect(cambia('P5.1', G51.corte - 20, G51.corte + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(15000);                  // corte de la niebla a la pila
    const papeles = (t: number): number => cuenta(pinta(plano('P5.1'), t), (v, j) => v === X && (en(j, 50, 334, 66, 346) || en(j, 78, 280, 94, 294)));
    expect(papeles(G51.mete - 30)).toBe(0);
    expect(papeles(G51.hueco[1] + 50)).toBeGreaterThan(papeles(G51.endereza + 50));                                     // primero uno, luego dos
    expect(papeles(G51.endereza + 50)).toBeGreaterThan(0);
    expect(papeles(G51.detalle - 20)).toBe(papeles(G51.hueco[1] + 50));
    const negro = (t: number): number => de('P5.1', t, K, 40, 250, 130, 340);                                         // el carbón del conejo, trazo a trazo
    expect(negro(G51.detalle + 300)).toBeLessThan(negro(G51.detalle + 1000)); expect(negro(G51.detalle + 1000)).toBeLessThan(negro(4900));
  });
  it('P5.2: cae un papel del leño; cortes a la hoja y al ojo; el conejo y la chispa se encienden; al volver, oro en su pecho', () => {
    const blanco = (t: number): number => cuenta(pinta(plano('P5.2'), t), (v, j) => v === X && en(j, 86, 338, 102, 354));
    expect(blanco(G52.cae[0] - 50)).toBe(0); expect(blanco(G52.cae[1] + 100)).toBeGreaterThan(10);
    expect(cambia('P5.2', G52.hoja - 20, G52.hoja + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(30000);
    expect(cambia('P5.2', G52.ojo - 20, G52.ojo + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(30000);
    expect(oro('P5.2', G52.ojo - 60)).toBeGreaterThan(oro('P5.2', G52.hoja + 100) + 100);                              // el conejo se enciende
    expect(oro('P5.2', G52.vuelve - 60)).toBeGreaterThan(oro('P5.2', G52.ojo + 100));                                  // la chispa del ojo
    expect(oro('P5.2', G52.pecho + 60)).toBeGreaterThan(oro('P5.2', 200) + 8);                                         // y pasa al pecho
  });
  it('P5.3: la cámara sube 500 px; cada hoja doblada cae al pie de su tronco; con cada una le vuelve más color al viejo; arriba descuelga la escopeta', () => {
    expect(VIAJE.de - VIAJE.a).toBe(500);
    expect(PARADAS[0].y - PARADAS[3].y).toBeGreaterThan(500);
    PAPELES.forEach((p, k) => {                                                                                          // V15 lote 09: las hojas de B7, no la carta suelta
      const cam = PARADAS[k].y - 262, hoja = (t: number, c: number): number => de('P5.3', t, c, p.x - 3, p.y - 5 - cam, p.x + 3, p.y - 1 - cam);
      const cayo = G53.tala[k] + G53.carta + G53.cae + 50;
      expect(hoja(G53.tala[k] + 100, X), `hoja ${k} antes`).toBe(0);
      expect(hoja(cayo, X), `hoja ${k}`).toBeGreaterThanOrEqual(8); expect(hoja(cayo, idx('C') | EMISIVO), `doblez ${k}`).toBeGreaterThanOrEqual(4);
    });
    const suyo = (t: number): number => de('P5.3', t, Z | EMISIVO, 0, 236, ANCHO, 266);                                // el overol desteñido del viejo L, sin teñir
    const fin = (k: number): number => G53.tala[k] + G53.chispa[1] + 30;                                               // la chispa ya entró
    expect(suyo(100)).toBe(0); expect(suyo(fin(0))).toBeGreaterThan(0);
    expect(suyo(fin(1))).toBeGreaterThan(suyo(fin(0))); expect(suyo(fin(2))).toBeGreaterThan(suyo(fin(1)));
    const sx = ESCOPETA.x, sy = ESCOPETA.y - VIAJE.a, madera = (t: number): number => de('P5.3', t, idx('m') | EMISIVO, sx - 8, sy - 6, sx + 14, sy + 14);
    expect(madera(G53.descuelga - 30)).toBeGreaterThan(5); expect(madera(G53.descuelga + 30)).toBe(0);
    expect(G53.descuelga - G53.llega).toBeGreaterThanOrEqual(300);                                                     // alza los brazos y hay pausa
  });
  it('P5.4: 1,5 s desde arriba (la lumbre prende antes de que nadie llegue) y corte al claro de lado; la figura tarda 1,5 s en salir de la ventisca', () => {
    expect(G54.corte).toBeLessThanOrEqual(1500); expect(G54.prende[1]).toBeLessThan(G54.corte);
    expect(G54.entra[1] - G54.entra[0]).toBe(1500); expect(G54.entra[0]).toBeGreaterThan(G54.corte);
    const luz = (t: number): number => { const l = pinta(plano('P5.4'), t); return cuenta(l, (_, j) => l.luz[j] >= 3); };
    expect(luz(100)).toBe(0); expect(luz(1200)).toBeGreaterThan(1500);
    expect(cambia('P5.4', G54.corte - 20, G54.corte + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(30000);   // corte a M
    const negro = (t: number): number => de('P5.4', t, K, 0, 240, CLARO_5.fuegoX - 8, 352);           // a la izquierda del fuego
    expect(negro(G54.entra[1] + 100) - negro(G54.entra[0] - 50)).toBeGreaterThan(900);                   // de pie, al otro lado (antes, solo los troncos)
  });
  it('P5.5 (cerrado): la mano tendida se sostiene 2 s antes de que él se mueva y no baja; se mira la muñeca; alza la escopeta horizontal; dispara; corta en un destello', () => {
    expect(G55.muneca[0] - G55.mano).toBeGreaterThanOrEqual(2000);
    expect(cambia('P5.5', G55.mano - 30, G55.mano + 30, 0, 140, 103, 260)).toBeGreaterThan(40);          // tiende la mano
    const nieve = new Set(['x', 'j', 'q'].map(idx)), quieto = (ta: number, tb: number, x0: number, y0: number, x1: number, y1: number): number => {
      const a = pinta(plano('P5.5'), ta), b = pinta(plano('P5.5'), tb);
      return cuenta(a, (v, j) => en(j, x0, y0, x1, y1) && v !== b.pix[j] && !nieve.has(v & ~EMISIVO) && !nieve.has(b.pix[j] & ~EMISIVO));
    };
    expect(quieto(G55.mano + 30, G55.disparo - 30, 0, 120, 70, 230)).toBeLessThan(12);                   // y no la baja (los copos no cuentan)
    expect(quieto(G55.mano + 100, G55.muneca[0] - 50, 150, 180, ANCHO, 330)).toBeLessThan(12);           // él, quieto, mirándola
    const lazada = (t: number): number => cuenta(pinta(plano('P5.5'), t), (v, j) => v === (Y | EMISIVO) && en(j, 120, 180, ANCHO, 268));
    expect(lazada(G55.muneca[2] + 300)).toBeGreaterThan(lazada(G55.mano + 300));                         // la muñeca, alzada a la cara
    const canon = (t: number): number => { const l = pinta(plano('P5.5'), t); let mejor = 0;               // la fila más larga de cañón (`F`)
      for (let y = 150; y < 300; y++) { let n = 0; for (let x = 0; x < ANCHO; x++) if ((l.pix[y * ANCHO + x] & ~EMISIVO) === idx('F')) n++; mejor = Math.max(mejor, n); } return mejor; };
    expect(canon(G55.arma[2] + 300)).toBeGreaterThan(30); expect(canon(G55.mano + 300)).toBeLessThan(20);
    const blanco = (t: number): number => cuenta(pinta(plano('P5.5'), t), v => (v & ~EMISIVO) === J) / (ANCHO * 448);
    expect(blanco(G55.disparo - 100)).toBeLessThan(0.7); expect(blanco(G55.blanco + 60)).toBeGreaterThan(0.95);
    expect(5000 - G55.blanco).toBeLessThanOrEqual(130);
    // V15 corta B: el tiro se ve. Un relámpago de 30 ms (no tapa el fogonazo), y pausa antes del destello del corte
    expect(blanco(G55.disparo + 10)).toBeGreaterThan(blanco(G55.disparo - 30) + 0.15); expect(blanco(G55.disparo + 40)).toBeLessThan(0.7);
    expect(G55.blanco - G55.disparo).toBeGreaterThanOrEqual(600);
  });
  it('P5.5 (V15 corta B): se ve que dispara y que le da: fogonazo en la boca del cañón, humo que se queda, chispas en el pecho y la figura va atrás', () => {
    const d = G55.disparo, oro = (t: number, x0: number, x1: number): number => cuenta(pinta(plano('P5.5'), t), (v, j) => v >= EMISIVO && en(j, x0, 150, x1, 330));
    expect(oro(d + 40, 90, 207) - oro(d - 30, 90, 207)).toBeGreaterThan(60);                                     // el fogonazo, junto a él
    expect(oro(d + 40, 0, 70) - oro(d - 30, 0, 70)).toBeGreaterThan(15);                                         // las chispas, en el pecho de la figura
    const humo = (t: number): number => cuenta(pinta(plano('P5.5'), t), (v, j) => v === idx('i') && en(j, 40, 120, 170, 260));
    expect(humo(d + 600)).toBeGreaterThan(humo(d - 30) + 30);                                                    // el humo, aún en el aire
    expect(cambia('P5.5', d - 30, d + 400, 0, 140, 70, 330)).toBeGreaterThan(150);                               // y la figura acusa el tiro
  });
  it('P5.6: dos destellos; con cada disparo la figura se encoge (astas, caballero, harapos con brasa); cae en la ceniza; el último cuadro es el primero de P6.1 en el claro de lado', () => {
    const negro = (t: number): number => cuenta(pinta(plano('P5.6'), t), (v, j) => (v & ~EMISIVO) === K && en(j, 0, 150, 100, 360));
    const [d1, d2] = G56.disparos, [c1, c2] = G56.cambio;
    expect(negro(300)).toBeGreaterThan(negro(c1[1] + 100) * 1.5); expect(negro(c1[1] + 100)).toBeGreaterThan(negro(c2[1] + 100) * 1.5);
    const blanco = (t: number): number => cuenta(pinta(plano('P5.6'), t), v => (v & ~EMISIVO) === J) / (ANCHO * 448);
    for (const d of G56.disparos) { expect(blanco(d + 10), `d=${d}`).toBeGreaterThan(blanco(d - 30) + 0.15); expect(blanco(d + 130), `d=${d}`).toBeLessThan(blanco(d + 10)); }
    const a = pinta(plano('P5.6'), 3999), b = pinta(ACTO_6[0], G61.corte);
    expect(cuenta(a, (v, j) => en(j, 40, 280, 180, 360) && v !== b.pix[j])).toBeLessThan(25);            // los dos, en el mismo sitio (salvo brasa y lazada)
    expect(cuenta(a, (v, j) => v !== b.pix[j])).toBeLessThan(60);                                        // y la nieve, quieta donde P6.1 la tiene
    expect(PIES_56.ceniza).toBe(MANCHA_M.x);
  });
  it('P5.6 (V15 corta B): cada tiro le da (chispas en el pecho) y lo que hace se ve después, con pausa: las astas saltan, se dobla, cae', () => {
    const [d1, d2] = G56.disparos, [c1, c2] = G56.cambio;
    expect(c1[0] - d1).toBeGreaterThanOrEqual(250); expect(c2[0] - d2).toBeGreaterThanOrEqual(250);             // la pausa antes de cada cambio
    for (const d of G56.disparos) expect(cuenta(pinta(plano('P5.6'), d + 40), (v, j) => v >= EMISIVO && en(j, 10, 200, 62, 330)), `d=${d}`).toBeGreaterThan(15);
    expect(cambia('P5.6', d1 - 30, d1 + 40, 0, 165, 90, 235)).toBeGreaterThan(80);                              // las astas se despegan de la cabeza…
    const astas = (t: number): number => cuenta(pinta(plano('P5.6'), t), (v, j) => v === K && en(j, 0, 165, 90, 228));
    expect(astas(300) - astas(c1[0] - 10)).toBeGreaterThan(200); expect(astas(c1[0] - 10)).toBeLessThanOrEqual(astas(3500) + 10);   // …y ya no están (solo ramas)
    expect(cambia('P5.6', d2 - 30, d2 + 400, 0, 220, 70, 360)).toBeGreaterThan(100);                            // el segundo lo dobla
  });
});

describe('acto V: reglas', () => {
  const dir = join(__dirname, '../../../src/cinematica/planos');
  const mios = readdirSync(dir).filter(f => /^acto5(_\w+)?\.ts$/.test(f));
  it('archivos de 200 líneas como máximo (6 como mucho), sin azar del sistema, fechas ni texto; P5.4–P5.6 en el claro de lado (V15 R19: a escala M)', () => {
    expect(mios.length).toBeLessThanOrEqual(6);
    for (const f of mios) {
      const txt = readFileSync(join(dir, f), 'utf8');
      expect(txt.split('\n').length, f).toBeLessThanOrEqual(200);
      expect(/Math\.random|Date\.|fillText|performance\.now|cartones/.test(txt), f).toBe(false);
    }
    for (const f of ['acto5_d.ts', 'acto5_e.ts']) expect(/claroM\(/.test(readFileSync(join(dir, f), 'utf8')), f).toBe(true);
    expect(/personajes\/lejos/.test(readFileSync(join(dir, 'acto5_e.ts'), 'utf8'))).toBe(false);                    // P5.6, ya nada cenital
  });
  it('los FALTA están contados (cada uno lleva su pedido en docs/informes-v4/V12e.md o V15-lote-09.md)', () => {
    const n = mios.reduce((s, f) => s + (readFileSync(join(dir, f), 'utf8').match(/\/\/ FALTA:/g) ?? []).length, 0);
    expect(n).toBe(2);
  });
  it('presupuesto: 300 cuadros repartidos por el acto, media de menos de 4 ms (la prueba deja holgura ×2)', () => {
    const l = crearLienzo();
    for (const p of ACTO_5) pinta(p, 100, l);
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) { const p = ACTO_5[i % ACTO_5.length]; pinta(p, (((i * 37) % 100) / 100) * p.ms, l); }
    const media = (performance.now() - t0) / 300;
    console.log(`V12e presupuesto: ${media.toFixed(2)} ms por cuadro`);
    expect(media).toBeLessThan(8);
  });
});
