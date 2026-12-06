// Línea de tiempo de la cinemática (encargo V03a): tabla, bordes, determinismo, recortables y humo.
import { describe, expect, it } from 'vitest';
import { crearLienzo } from '../../../src/cinematica/nucleo/bufer';
import { AMBIENTE_IDS, N_CLAVES, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { PLANOS } from '../../../src/cinematica/planos/indice';
import { DURACION_MS, TIEMPOS, plano } from '../../../src/cinematica/planos/tiempos';
import {
  cuadro, duracionTotal, inicioDe, pintar, planoEn, sonidosEntre, crearLinea,
} from '../../../src/cinematica/tiempo/linea_tiempo';

/** Resumen (FNV-1a) de todo el lienzo: píxeles y luz. */
function resumen(l: Lienzo): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < l.pix.length; i++) h = Math.imul(h ^ l.pix[i], 0x01000193);
  for (let i = 0; i < l.luz.length; i++) h = Math.imul(h ^ l.luz[i], 0x01000193);
  return h >>> 0;
}
const POR_ACTO = [2, 5, 7, 10, 8, 6, 11, 6];
/** Los ids del guion: P6.5 se retiró en V15 y su fila se borró en V15 corta A (los demás conservan su número). */
const IDS = POR_ACTO.flatMap((n, acto) => Array.from({ length: n }, (_, i) => `P${acto}.${i + 1}`)).filter(id => id !== 'P6.5');
/** Lienzo válido: índices de paleta existentes, luz 0..4 y al menos el 30 % pintado. */
function revisar(l: Lienzo, donde: string): void {
  let pintados = 0;
  for (let i = 0; i < l.pix.length; i++) {
    const c = l.pix[i] & 63;
    if (c > N_CLAVES || (l.pix[i] & 64) !== 0 || l.luz[i] > 4) throw new Error(`${donde}: píxel ${i} inválido (${l.pix[i]}, luz ${l.luz[i]})`);
    if (c !== 0) pintados++;
  }
  expect(pintados / l.pix.length, donde).toBeGreaterThanOrEqual(0.3);
}

describe('tabla de tiempos', () => {
  it('son 54 filas (sin P6.5, ni siquiera a 0 ms), con ids únicos y en el orden del guion', () => {
    expect(TIEMPOS.map(t => t.id)).toEqual(IDS);
    expect(new Set(IDS).size).toBe(54);
    expect(TIEMPOS.every(t => t.acto === Number(t.id[1]) && t.nombre.length > 0)).toBe(true);
    expect(TIEMPOS.filter(t => t.ms === 0).map(t => t.id)).toEqual([]);
    const de = (id: string): [string, number] => { const t = TIEMPOS.find(x => x.id === id)!; return [t.nombre, t.ms]; };
    expect([de('P2.6'), de('P5.5'), de('P6.7'), de('P6.8'), de('P6.9')]).toEqual([['La pierna', 7000], ['Dice que no', 5000], ['Los hilos grises', 6000], ['El hilo', 8000], ['Otro trato', 7000]]);
  });

  it('suma 280 000 ms y cada acto dura lo que dice el guion', () => {
    expect(DURACION_MS).toBe(280000);
    expect(duracionTotal()).toBe(280000);
    const actos = POR_ACTO.map((_, a) => TIEMPOS.filter(t => t.acto === a).reduce((n, t) => n + t.ms, 0));
    expect(actos).toEqual([8000, 24000, 33000, 47000, 43000, 29000, 60000, 36000]);
  });

  it('los inicios coinciden con la tabla del guion (sin huecos)', () => {
    const casos: [string, number][] = [
      ['P0.1', 0], ['P1.1', 8], ['P2.1', 32], ['P2.7', 61], ['P3.1', 65], ['P3.8', 97], ['P4.1', 112], ['P4.6', 137],
      ['P5.1', 155], ['P5.6', 180], ['P6.1', 184], ['P6.6', 204], ['P6.11', 239], ['P7.1', 244], ['P7.6', 272],
    ];
    for (const [id, s] of casos) expect(inicioDe(id), id).toBe(s * 1000);
  });

  it('los planos armados llevan el id, el acto, la duración y la salida de la tabla', () => {
    expect(PLANOS.map(p => p.id)).toEqual(IDS);
    PLANOS.forEach((p, i) => {
      expect([p.acto, p.ms, p.salida], p.id).toEqual([TIEMPOS[i].acto, TIEMPOS[i].ms, TIEMPOS[i].salida]);
      expect(AMBIENTE_IDS, p.id).toContain(p.ambiente);
    });
    expect(TIEMPOS.filter(t => t.recortable).map(t => t.id)).toEqual(['P3.2']);
    expect(() => plano('P9.9', 'claro', () => {})).toThrow(/P9\.9/);
  });
});

describe('planoEn', () => {
  it('en los bordes: el instante exacto de un corte ya es del plano que empieza', () => {
    const en = (t: number): [string, number] => { const e = planoEn(t); return [e.plano.id, e.t]; };
    expect(en(0)).toEqual(['P0.1', 0]);
    expect(en(3999)).toEqual(['P0.1', 3999]);
    expect(en(4000)).toEqual(['P0.2', 0]);
    expect(en(7999.5)).toEqual(['P0.2', 3999.5]);
    expect(en(8000)).toEqual(['P1.1', 0]);
    expect(en(279999)).toEqual(['P7.6', 7999]);
  });

  it('fuera de rango se recorta: antes de 0 es el primer cuadro y después del final, el último', () => {
    for (const t of [-1, -1e9, Number.NaN]) expect([planoEn(t).plano.id, planoEn(t).t]).toEqual(['P0.1', 0]);
    for (const t of [280000, 280001, 1e12]) {
      const e = planoEn(t);
      expect([e.plano.id, e.t, e.p]).toEqual(['P7.6', 8000, 1]);
    }
  });

  it('se recorren los 54 planos; de P6.4 se corta a P6.6, también en el borde exacto; y un plano de 0 ms no saldría nunca', () => {
    const vistos = new Set<string>();
    for (let t = 0; t <= 280000; t += 100) vistos.add(planoEn(t).plano.id);
    expect([...vistos]).toEqual(IDS);
    const en = (t: number): [string, number] => { const e = planoEn(t); return [e.plano.id, e.t]; };
    expect(en(203999.5)).toEqual(['P6.4', 4999.5]);
    expect(en(204000)).toEqual(['P6.6', 0]);
    expect(en(204000.5)).toEqual(['P6.6', 0.5]);
    const l = crearLienzo();
    expect([203999, 204000, 204001].map(t => cuadro(t, l).plano.id)).toEqual(['P6.4', 'P6.6', 'P6.6']);
    // Y con una salida que necesita el plano siguiente, el siguiente es el primero que dura algo.
    const liso = (id: string, ms: number, c: string, salida?: Plano['salida']): Plano => ({ id, acto: 0, ms, ambiente: 'claro', salida, dibujar: q => { q.pix.fill(idx(c)); } });
    const linea = crearLinea([liso('A', 1000, 'e', { tipo: 'fundido', ms: 400 }), liso('B', 0, 'y'), liso('C', 1000, 'b')]);
    expect(linea.duracionTotal()).toBe(2000);
    linea.cuadro(900, l);
    expect(l.pix.includes(idx('b'))).toBe(true);
    expect(l.pix.includes(idx('y'))).toBe(false);
    expect([linea.planoEn(1000).plano.id, linea.planoEn(2000).plano.id]).toEqual(['C', 'C']);
  });

  it('sinRecortables: 276 000 ms, sin P3.2, y lo demás se recorre', () => {
    const o = { sinRecortables: true };
    expect(duracionTotal(o)).toBe(276000);
    const vistos = new Set<string>();
    for (let t = 0; t <= 276000; t += 250) vistos.add(planoEn(t, o).plano.id);
    expect([...vistos]).toEqual(IDS.filter(id => id !== 'P3.2'));
    expect(planoEn(70000, o).plano.id).toBe('P3.3');
    expect(planoEn(70000).plano.id).toBe('P3.2');
    expect(inicioDe('P7.6', o)).toBe(268000);
    expect(planoEn(276000, o).p).toBe(1);
  });
});

describe('cuadro', () => {
  const INSTANTES = [
    0, 1, 3999, 4000, 7400, 7700, 7999, 12600, 31500, 31999, 96000, 110700, 137500, 185700, 186000,
    203999.5, 240500, 262300, 276000, 280000,
  ];

  it('determinismo: 20 instantes, dos lienzos y dos órdenes dan el mismo búfer', () => {
    const a = crearLienzo(), b = crearLienzo();
    const ida = INSTANTES.map(t => { cuadro(t, a); return resumen(a); });
    const vuelta = [...INSTANTES].reverse().map(t => { b.cam.x = 37; b.pix.fill(9); cuadro(t, b); return resumen(b); }).reverse();
    expect(vuelta).toEqual(ida);
    expect(new Set(ida).size).toBeGreaterThan(15); // y no es siempre el mismo cuadro
  });

  it('fuera de 0..280 000 se recorta al primer y al último cuadro', () => {
    const l = crearLienzo();
    const en = (t: number): number => { cuadro(t, l); return resumen(l); };
    expect(en(-500)).toBe(en(0));
    expect(en(999999)).toBe(en(280000));
    const fin = en(280000);
    cuadro(276000, l, { sinRecortables: true });
    expect(resumen(l)).toBe(fin);
  });

  it('humo: cada plano en p = 0, 0,5 y 1 no lanza, deja índices válidos y pinta al menos el 30 %', () => {
    const l = crearLienzo();
    for (const pl of PLANOS) {
      for (const p of [0, 0.5, 1]) {
        l.pix.fill(0); l.luz.fill(4); l.cam.x = 0; l.cam.y = 0; l.par = 1;
        pl.dibujar(l, p * pl.ms, p);
        revisar(l, `${pl.id} p=${p}`);
      }
      const ini = inicioDe(pl.id);
      if (pl.ms === 0) continue; // retirado: se puede dibujar, pero la película no pasa por él
      for (const t of [ini, ini + pl.ms / 2, ini + pl.ms - 1]) {
        expect(cuadro(t, l).plano.id).toBe(pl.id);
        revisar(l, `${pl.id} t=${t}`);
        expect([l.cam.x, l.cam.y, l.par], `${pl.id}: la cámara vuelve a 0`).toEqual([0, 0, 1]);
      }
    }
  });

  it('pintar deja todos los píxeles opacos, también a media transición entre dos ambientes', () => {
    const l = crearLienzo(), s = new Uint8ClampedArray(ANCHO * ALTO * 4);
    for (const t of [2000, 7700, 12600, 279000]) {
      pintar(l, cuadro(t, l), s);
      for (let i = 3; i < s.length; i += 4) if (s[i] !== 255) throw new Error(`t=${t}: alfa ${s[i]} en ${i >> 2}`);
    }
    expect(cuadro(7700, l).otro).toBe('lumbre'); // iris que abre de P0.2 (claro) a P1.1 (lumbre)
    expect(cuadro(7000, l).otro).toBeNull();
  });

  it('presupuesto: 300 cuadros repartidos por la película a menos de 4 ms de media', () => {
    const l = crearLienzo(), s = new Uint8ClampedArray(ANCHO * ALTO * 4);
    for (let i = 0; i < 20; i++) pintar(l, cuadro(i * 9000, l), s);
    // Diez tandas de 30 cuadros y se toma la tanda más rápida: bajo Vitest y con otros procesos, la máquina
    // se frena sin que el código cambie (de 1,4 ms a más de 6 ms). Una regresión real sube también la
    // mejor tanda; el ruido de la máquina, no.
    let mejor = Infinity;
    for (let tanda = 0; tanda < 10; tanda++) {
      const t0 = performance.now();
      for (let i = 0; i < 30; i++) pintar(l, cuadro(((tanda * 30 + i) * DURACION_MS) / 300, l), s);
      mejor = Math.min(mejor, (performance.now() - t0) / 30);
    }
    console.log(`[presupuesto] cuadro + pintar: ${mejor.toFixed(3)} ms de media en la mejor tanda de 30`);
    expect(mejor).toBeLessThan(4);
  });
});

describe('marcas de sonido', () => {
  it('sonidosEntre avisa una vez de cada marca, con su instante en la película', () => {
    const nada = (): void => {};
    const linea = crearLinea([
      plano('P0.1', 'claro', nada, { sonidos: [{ en: 0, id: 'viento' }, { en: 3500, id: 'paso' }] }),
      plano('P0.2', 'claro', nada, { sonidos: [{ en: 100, id: 'brasa' }] }),
    ]);
    const oidos: [string, number][] = [];
    const oir = (id: string, ms: number): void => { oidos.push([id, ms]); };
    for (let t = 0; t < 8000; t += 33) linea.sonidosEntre(t, t + 33, oir);
    expect(oidos).toEqual([['viento', 0], ['paso', 3500], ['brasa', 4100]]);
    expect(() => sonidosEntre(0, 280000, oir)).not.toThrow();
  });
});
