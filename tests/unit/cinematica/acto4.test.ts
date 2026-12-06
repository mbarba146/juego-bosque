// Acto IV (encargo V12d): P4.1–P4.8, el purgatorio.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { NIEBLA_X } from '../../../src/cinematica/escenarios/purgatorio';
import { anclasLenador } from '../../../src/cinematica/personajes/lenador';
import { ACTO_4, CLAVES_4, estado46, G42, G43, RADIO_ESTAMPA, T_RAYA, VISITAS, type Estado46 } from '../../../src/cinematica/planos/acto4';
import { GESTO_46, J46 } from '../../../src/cinematica/planos/acto4_d';
import { CAM_41, G44 } from '../../../src/cinematica/planos/acto4_a';
import { ALTO_48, G45, G48 } from '../../../src/cinematica/planos/acto4_c';
import { G47 } from '../../../src/cinematica/planos/acto4_e';
import { TIEMPOS } from '../../../src/cinematica/planos/tiempos';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_4.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const Y = idx('y'), PIEL = idx('s'), D = idx('d');
const cambia = (id: string, ta: number, tb: number, x0: number, y0: number, x1: number, y1: number, luz = false): number => {
  const a = pinta(plano(id), ta), b = pinta(plano(id), tb);
  return cuenta(a, (v, j) => en(j, x0, y0, x1, y1) && (luz ? a.luz[j] !== b.luz[j] : v !== b.pix[j]));
};
/** Píxeles emisivos (lo dorado: estampas y luces) de un instante. */
const oro = (id: string, t: number): number => cuenta(pinta(plano(id), t), v => v >= EMISIVO);

describe('acto IV: la tabla', () => {
  it('son los 8 planos de tiempos.ts, en orden, con su duración y su salida sin tocar (43 s)', () => {
    const tabla = TIEMPOS.filter(t => t.acto === 4);
    expect(ACTO_4.map(p => p.id)).toEqual(tabla.map(t => t.id));
    ACTO_4.forEach((p, i) => { expect(p.ms, p.id).toBe(tabla[i].ms); expect(p.salida, p.id).toEqual(tabla[i].salida); });
    expect(ACTO_4.map(p => p.ambiente)).toEqual(['pintado', 'pintado', 'pintado', 'pintado', 'pintado', 'pintado', 'gris', 'gris']);
    expect(ACTO_4.reduce((n, p) => n + p.ms, 0)).toBe(43000);
  });
  it('cada plano declara 2 o 3 instantes clave', () => {
    for (const p of ACTO_4) { expect(CLAVES_4[p.id].length, p.id).toBeGreaterThanOrEqual(2); expect(CLAVES_4[p.id].length, p.id).toBeLessThanOrEqual(3); }
  });
});

describe('acto IV: cada plano', () => {
  for (const p of ACTO_4) {
    it(`${p.id}: humo en p = 0, 0,5 y 1 (pinta más del 60 %) y es determinista`, () => {
      const otro = crearLienzo();
      for (const q of [0, 0.5, 1]) {
        const a = pinta(p, q * p.ms);
        expect(cuenta(a, v => v !== 0) / a.pix.length, `${p.id} p=${q}`).toBeGreaterThan(0.6);
        pinta(p, 0.37 * p.ms, otro);                                  // otro instante en medio: no debe quedar estado
        const b = pinta(p, q * p.ms, otro);
        expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j]), `${p.id} p=${q}`).toBe(0);
      }
    });
    it(`${p.id}: en los instantes clave, la piel, el amarillo y lo dorado quedan en la zona segura`, () => {
      for (const q of CLAVES_4[p.id]) {
        const l = pinta(p, q * p.ms);
        const fuera = cuenta(l, (v, j) => ((v & ~EMISIVO) === PIEL || (v & ~EMISIVO) === Y) && (fil(j) < SEGURA_Y0 || fil(j) > SEGURA_Y1));
        expect(fuera, `${p.id} p=${q}`).toBe(0);
      }
    });
  }
});

describe('acto IV: lo que cuenta cada plano', () => {
  it('P4.1: la puerta se abre, la silueta se queda quieta casi 2 s (V15 corta B) y se va, y los pájaros repiten el vuelo cada 1,5 s', () => {
    const b = -CAM_41;                                                                // V15 A16: todo 64 px más abajo
    expect(cambia('P4.1', 100, 600, 105, 270 + b, 135, 302 + b)).toBeGreaterThan(40);
    expect(cambia('P4.1', 2900, 4700, 138, 205, 174, 292)).toBeGreaterThan(300);          // en el cerrado ×2: está, y luego no
    expect(cambia('P4.1', 2900, 4250, 138, 205, 174, 292)).toBe(0);                       // quieta todo ese rato
    expect(cambia('P4.1', 300, 1800, 0, 90, ANCHO, 150)).toBe(0);                    // el cielo, idéntico un ciclo después
  });
  it('P4.2 y P4.3 comparten encuadre y en cada uno la estampa se sostiene ≥ 1 s a radio ≥ 24 antes de irse', () => {
    const a = pinta(plano('P4.2'), 100), b = pinta(plano('P4.3'), 100);
    expect(cuenta(a, (v, j) => en(j, 0, 0, ANCHO, 230) && v !== b.pix[j])).toBe(0);  // el mismo bosque, píxel a píxel
    expect(cuenta(a, (v, j) => en(j, 0, 300, 40, 352) && v !== b.pix[j])).toBeGreaterThan(40);   // la pila creció
    expect(RADIO_ESTAMPA).toBeGreaterThanOrEqual(24);
    for (const [id, g] of [['P4.2', G42], ['P4.3', G43]] as const) {
      expect(g.luz.vuela - g.luz.quieta, id).toBeGreaterThanOrEqual(1000);
      expect(oro(id, g.luz.brilla - 100), id).toBeLessThan(40);                      // antes: solo la lazada de la muñeca
      for (const t of [g.luz.quieta, g.luz.quieta + 500, g.luz.vuela - 20]) expect(oro(id, t), `${id} t=${t}`).toBeGreaterThan(1500);
      expect(oro(id, g.luz.fuera + 50), id).toBeLessThan(40);                        // se fue (antes del cerrado de P4.3, que agranda la lazada)
    }
    const d = pinta(plano('P4.2'), G42.luz.quieta + 500), e = pinta(plano('P4.3'), G43.luz.quieta + 500);
    expect(cuenta(d, (v, j) => v >= EMISIVO && v !== e.pix[j])).toBeGreaterThan(400);   // dentro, escenas distintas
  });
  it('P4.4: encuadres con corte; el conejo queda en el poste; la niebla se aparta ante la niña', () => {
    expect(cambia('P4.4', G44.corte - 20, G44.corte + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(15000);
    expect(cambia('P4.4', 100, G44.deja + 100, 45, 285, 60, 302)).toBeGreaterThan(30);   // el conejo, encima del poste
    expect(cambia('P4.4', G44.deja + 100, G44.corte - 50, 45, 285, 60, 300)).toBe(0);    // y ahí se queda
    const blanco = (t: number): number => { const l = pinta(plano('P4.4'), t); return cuenta(l, (v, j) => en(j, 108, 230, 140, 330) && (v === idx('j') || v === idx('a'))); };
    expect(blanco(4000) * 3).toBeLessThan(blanco(4950));                                 // V15 corta B: el hueco va con ella; detrás, la niebla
  });
  it('P4.5: el gris llega dos veces de forma idéntica', () => {
    for (const v of [1250, 1550, 1800]) {                    // en el cerrado (V15 corta B): el gris, igual (a su derecha, la moneda de la 1.ª visita)
      const a = pinta(plano('P4.5'), v), b = pinta(plano('P4.5'), v + G45.otra);
      expect(cuenta(a, (x, j) => en(j, 0, 150, 46, 340) && x !== b.pix[j]), `v=${v}`).toBe(0);
    }
    expect(cambia('P4.5', 100, 400, 0, 280, 82, 352)).toBeGreaterThan(100);              // (y sí se mueve)
    expect(G45.otra + G45.alarga).toBeLessThan(4000);                                    // repite el gesto antes del fundido
  });
  it('P4.6: la función de estado manda: 1,5 s de lejos y tres saltos (niña, muchacha, mujer) con 5, 12 y 20 rayas', () => {
    const ts = [1000, 2000, 3300, 3650, 4500, 5900, 6500, 7900], e: Estado46[] = ts.map(t => ({ ...estado46(t) }));
    expect(e.map(x => x.salto)).toEqual([-1, 0, 0, 0, 1, 1, 2, 2]);
    expect(e.map(x => x.parpadeo)).toEqual([false, false, false, true, false, true, false, false]);
    expect(e.map(x => x.rayas)).toEqual([...e.map(x => x.rayas)].sort((a, b) => a - b));
    expect(e[0].rayas).toBe(0);
    for (const [k, n] of [[0, 5], [1, 12], [2, 20]]) expect(estado46(J46.saltos[k] + J46.dura - 1).rayas, `salto ${k}`).toBe(n);
    for (const [k, n] of [[0, 0], [1, 5], [2, 12]]) expect(estado46(J46.saltos[k] + 100).rayas, `salto ${k}`).toBe(n);   // se tallan DURANTE el salto
    expect(e.map(x => x.hombre)).toEqual([0, 0, 0, 0, 1, 1, 2, 2]);
    expect(e.map(x => x.gris)).toEqual([0, 0, 0.25, 0.25, 0.5, 0.75, 1, 1]);            // a pasos (V15 corta B: ya en el salto 1), sin tramado
    expect([e[0], e[1], e[4], e[6]].map(x => x.bufanda)).toEqual([-1, 0, 1, 2]);
    expect(VISITAS.map(v => v[2])).toEqual([0, 1, 2]);
    expect(T_RAYA.length).toBe(20);
    for (let i = 2; i < 20; i++) if (estado46(T_RAYA[i]).salto === estado46(T_RAYA[i - 2]).salto) expect(T_RAYA[i] - T_RAYA[i - 1]).toBeLessThanOrEqual(T_RAYA[i - 1] - T_RAYA[i - 2]);
    expect(T_RAYA[19]).toBeLessThan(8000 - 600);                                          // la vigésima, antes del fundido
    expect(J46.saltos[0]).toBeLessThanOrEqual(1500);                                      // general ≤ 1,5 s (F1)
  });
  it('P4.6: corte a cerrado, parpadeo claro entre saltos, y en cada salto ella deja una moneda que se queda en el tablero', () => {
    expect(cambia('P4.6', J46.saltos[0] - 20, J46.saltos[0] + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(30000);
    for (const k of [1, 2]) expect(cuenta(pinta(plano('P4.6'), J46.saltos[k] - 60), v => v === (idx('x') | EMISIVO)), `k=${k}`).toBe(ANCHO * 448);
    const monedas = (t: number): number => cuenta(pinta(plano('P4.6'), t), (v, j) => en(j, 70, 222, 112, 240) && v === (idx('o') | EMISIVO));   // el tablero
    for (const k of [0, 1, 2]) {
      const s = J46.saltos[k];
      expect(cuenta(pinta(plano('P4.6'), s + 600), v => v === (Y | EMISIVO)), `bufanda k=${k}`).toBeGreaterThan(60);   // la bufanda, a ×2
      expect(monedas(s + GESTO_46[2] + 100), `k=${k}`).toBeGreaterThan(monedas(s + 100));
    }
  });
  it('P4.6: al final todo es gris menos ella y lo que él conserva (camisa y barba); en el salto 2 el bosque ya es gris y el puesto no', () => {
    const grises = new Set(['F', 'G', 'i', 'a', 'j'].map(idx)), l = pinta(plano('P4.6'), 6500);
    expect(cuenta(l, v => v !== 0 && v < EMISIVO && !grises.has(v))).toBeLessThan(600);  // quedan los que el juego no agrisa (blancos)
    expect(cuenta(l, v => v === (Y | EMISIVO))).toBeGreaterThan(20);
    expect(cuenta(l, v => v === (D | EMISIVO))).toBeGreaterThan(40);                      // la camisa desteñida del viejo (`color`)
    expect(cuenta(pinta(plano('P4.6'), 100), v => v !== 0 && v < EMISIVO && !grises.has(v))).toBeGreaterThan(50000);
    const m = pinta(plano('P4.6'), 4500), color = (y0: number, y1: number): number => cuenta(m, (v, j) => en(j, 0, y0, ANCHO, y1) && v !== 0 && v < EMISIVO && !grises.has(v));
    expect(color(0, 90)).toBeLessThan(200); expect(color(200, 300)).toBeGreaterThan(3000);
  });
  it('P4.7: la savia roja solo baja cuando ya es árbol; después, corte a la mano', () => {
    const rojo = (t: number): number => cuenta(pinta(plano('P4.7'), t), v => v === (D | EMISIVO));
    expect(rojo(500)).toBe(0); expect(rojo(G47.savia + 8 * G47.cada)).toBeGreaterThan(rojo(G47.savia + 3 * G47.cada));
    expect(rojo(G47.corte - 50)).toBeGreaterThan(10);
    expect(cambia('P4.7', G47.corte - 20, G47.corte + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(30000);
  });
  it('P4.8: la mano se detiene a un palmo de la pared, 1,2 s, y la lumbre prende a su espalda', () => {
    const a = anclasLenador(ALTO_48.x, ALTO_48.y, { edad: 'viejo', pose: 'mano_niebla', cuadro: 2 });
    expect(a.palmaX).toBeLessThan(NIEBLA_X - 2); expect(a.palmaX).toBeGreaterThan(NIEBLA_X - 14);
    expect(G48.lumbre[1] - G48.mano[2]).toBeGreaterThanOrEqual(1200);
    const luz = (t: number): number => { const l = pinta(plano('P4.8'), t); return cuenta(l, (_, j) => l.luz[j] >= 3); };
    expect(luz(2000)).toBe(0); expect(luz(3200)).toBeGreaterThan(4000);
  });
});

describe('acto IV: reglas', () => {
  const dir = join(__dirname, '../../../src/cinematica/planos');
  const mios = readdirSync(dir).filter(f => /^acto4(_\w+)?\.ts$/.test(f));
  it('archivos de 200 líneas como máximo (6 como mucho), sin azar del sistema, fechas ni texto; un solo poste', () => {
    expect(mios.length).toBeLessThanOrEqual(6);
    for (const f of mios) {
      const txt = readFileSync(join(dir, f), 'utf8');
      expect(txt.split('\n').length, f).toBeLessThanOrEqual(200);
      expect(/Math\.random|Date\.|fillText|performance\.now/.test(txt), f).toBe(false);
      expect(/mojon|MOJON/.test(txt), f).toBe(false);
    }
  });
  it('los FALTA están contados (cada uno lleva su pedido en docs/informes-v4/V12d.md; V15 R18 quitó el del viejo L)', () => {
    const n = mios.reduce((s, f) => s + (readFileSync(join(dir, f), 'utf8').match(/\/\/ FALTA:/g) ?? []).length, 0);
    expect(n).toBe(2);
  });
  it('presupuesto: 300 cuadros repartidos por el acto, media de menos de 4 ms (la prueba deja holgura ×2)', () => {
    const l = crearLienzo();
    for (const p of ACTO_4) pinta(p, 100, l);
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) { const p = ACTO_4[i % ACTO_4.length]; pinta(p, (((i * 37) % 100) / 100) * p.ms, l); }
    const media = (performance.now() - t0) / 300;
    console.log(`V12d presupuesto: ${media.toFixed(2)} ms por cuadro`);
    expect(media).toBeLessThan(8);
  });
});
