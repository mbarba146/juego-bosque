// Criterios de osos-v3 §15 medidos con el bot sobre la lógica real del monte.
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Bot, OSOS, PERFILES, jugarPeleaOso, medirCruce, medirPerfil, medirRutina, type Resumen } from './bot';

const MEDIR = process.env.OSOS_MEDIR;
const N = 30;
const PARDOS = ['pardo_a', 'pardo_b'] as const;

// Criterios que se cumplen con los números de data/osos.json, con 30 semillas (la medición completa usa 200 y 50).
// Los umbrales son los de osos-v3 §15 llevados a 30 peleas; donde el criterio es un tope, se redondea hacia abajo.
describe('osos-v3 §15 con el bot (30 semillas)', { timeout: 120_000 }, () => {
  const m = new Map<string, Resumen>();
  const de = (k: string, f: () => Resumen): Resumen => { if (!m.has(k)) m.set(k, f()); return m.get(k) as Resumen; };
  const perfil = (p: 'perfecto' | 'bueno' | 'novato', id: string, nv = 0) => de(`${p}${nv}${id}`, () => medirPerfil(p, id as never, nv, N));
  const rutina = (r: 'quieto' | 'tanque', id: string, nv = 0) => de(`${r}${nv}${id}`, () => medirRutina(r, id as never, nv, N));

  it('P1 el perfecto gana al menos 29 de 30 contra cada oso', () => {
    for (const id of OSOS) expect(perfil('perfecto', id).gana * N, id).toBeGreaterThanOrEqual(29);
  });
  it('P2 el perfecto gana sin recibir daño al menos el 90 % (pardos) y el 85 % (cano)', () => {
    for (const id of PARDOS) expect(perfil('perfecto', id).sinDano, id).toBeGreaterThanOrEqual(0.9);
    expect(perfil('perfecto', 'cano').sinDano).toBeGreaterThanOrEqual(0.85);
  });
  it('P3 el bueno gana al menos 28 de 30 contra los pardos y 25 de 30 contra el cano', () => {
    for (const id of PARDOS) expect(perfil('bueno', id).gana * N, id).toBeGreaterThanOrEqual(28);
    expect(perfil('bueno', 'cano').gana * N).toBeGreaterThanOrEqual(25);
  });
  it('P4 la pelea ganada del bueno dura 14–26 s (pardos) y 28–50 s (cano) de mediana', () => {
    for (const id of PARDOS) {
      expect(perfil('bueno', id).medGanaS, id).toBeGreaterThanOrEqual(14);
      expect(perfil('bueno', id).medGanaS, id).toBeLessThanOrEqual(26);
    }
    expect(perfil('bueno', 'cano').medGanaS).toBeGreaterThanOrEqual(28);
    expect(perfil('bueno', 'cano').medGanaS).toBeLessThanOrEqual(50);
  });
  it('P6 el novato gasta de media entre 0,8 y 2 frascos contra los pardos', () => {
    for (const id of PARDOS) {
      expect(perfil('novato', id).frascos, id).toBeGreaterThanOrEqual(0.8);
      expect(perfil('novato', id).frascos, id).toBeLessThanOrEqual(2);
    }
  });
  it('P7 y P8 el que se queda quieto casi nunca gana y cae en 8–20 s (pardos) y 6–16 s (cano)', () => {
    for (const id of PARDOS) {
      const q = rutina('quieto', id);
      expect(q.gana * N, id).toBeLessThanOrEqual(1);
      expect(q.medCaeS, id).toBeGreaterThanOrEqual(8);
      expect(q.medCaeS, id).toBeLessThanOrEqual(20);
    }
    const c = rutina('quieto', 'cano');
    expect(c.gana).toBe(0);
    expect(c.medCaeS).toBeGreaterThanOrEqual(6);
    expect(c.medCaeS).toBeLessThanOrEqual(16);
  });
  it('P9 el tanque sin mejoras gana como mucho 4 de 30 contra los pardos y nunca contra el cano', () => {
    for (const id of PARDOS) expect(rutina('tanque', id).gana * N, id).toBeLessThanOrEqual(4);
    expect(rutina('tanque', 'cano').gana).toBe(0);
  });
  it('P10 el tanque con 2 mejoras gana como mucho 9 de 30 contra los pardos y 3 de 30 contra el cano', () => {
    for (const id of PARDOS) expect(rutina('tanque', id, 2).gana * N, id).toBeLessThanOrEqual(9);
    expect(rutina('tanque', 'cano', 2).gana * N).toBeLessThanOrEqual(3);
  });
  it('J10 cruzando por el camino llega vivo el que solo camina (>= 60 %) y el bueno que rueda (>= 90 %)', () => {
    expect(medirCruce('caminante', N)).toBeGreaterThanOrEqual(0.6);
    expect(medirCruce('bueno', N)).toBeGreaterThanOrEqual(0.9);
  });
});

// Medición larga del validador: solo con OSOS_MEDIR=<archivo.json> (N semillas por perfil en OSOS_N, por rutina en OSOS_NR).
describe.skipIf(!MEDIR)('medición de los osos (larga)', () => {
  it('mide P1–P12 y J10', { timeout: 3_600_000 }, () => {
    const n = Number(process.env.OSOS_N ?? 200);
    const nr = Number(process.env.OSOS_NR ?? 50);
    const solo = (process.env.OSOS_SOLO ?? 'perfiles,rutinas,cruce').split(',');
    const out: Record<string, unknown> = {};
    for (const id of OSOS) {
      if (solo.includes('perfiles')) {
        for (const p of ['perfecto', 'bueno', 'novato'] as const) out[`${id}.${p}`] = medirPerfil(p, id, 0, n);
        out[`${id}.novato8`] = medirPerfil('novato', id, 8, n);
      }
      if (solo.includes('rutinas')) {
        for (const r of ['quieto', 'tanque', 'orbitador'] as const) out[`${id}.${r}`] = medirRutina(r, id, 0, nr);
        out[`${id}.tanque2`] = medirRutina('tanque', id, 2, nr);
        out[`${id}.tanque8`] = medirRutina('tanque', id, 8, nr);
      }
    }
    if (solo.includes('cruce')) {
      out['J10.caminante'] = medirCruce('caminante', 100);
      out['J10.bueno'] = medirCruce('bueno', 100);
    }
    writeFileSync(MEDIR as string, JSON.stringify(out, null, 1));
    expect(Object.keys(out).length).toBeGreaterThan(0);
  });
});

// Vuelca 30 peleas a texto para la revisión del director: solo con OSOS_PELEAS=<carpeta>.
const PELEAS = process.env.OSOS_PELEAS;
describe.skipIf(!PELEAS)('peleas en texto', () => {
  it('escribe 30 peleas (por oso: 2 del perfecto, 4 del bueno y 4 del novato)', { timeout: 600_000 }, () => {
    const plan = [['perfecto', 2], ['bueno', 4], ['novato', 4]] as const;
    let k = 0;
    for (const id of OSOS) {
      for (const [p, n] of plan) {
        for (let i = 1; i <= n; i++) {
          const sd = 100 + i;
          const log: string[] = [];
          const r = jugarPeleaOso(new Bot(PERFILES[p], sd), id, 0, sd, 180000, log);
          const cab = [`Pelea ${String(++k).padStart(2, '0')}: ${id} contra el bot ${p}, semilla ${sd}, sin mejoras.`,
            `Resultado: ${r.resultado} a los ${(r.tMs / 1000).toFixed(1)} s; golpes recibidos ${JSON.stringify(r.golpes)}; daño recibido ${r.danoRecibido}; frascos ${r.frascos}; rodadas ${r.rodadas}.`, ''];
          writeFileSync(`${PELEAS}/${String(k).padStart(2, '0')}-${id}-${p}-${sd}.txt`, cab.concat(log).join('\n') + '\n');
        }
      }
    }
    expect(k).toBe(30);
  });
});
