import { describe, it, expect } from 'vitest';
import { lineaPuerta, rayasPuerta } from '../../../src/game/narrativa/puerta';
import { textoObjeto, textoEmpleado, tramoClientes, fraseCliente, etapaClienta } from '../../../src/game/narrativa/reacciones';
import { pasosFinal } from '../../../src/game/narrativa/final';
import { textos, validarTextos, type Textos } from '../../../src/game/narrativa/textos';
import type { RngHolder } from '../../../src/game/rules';

const t = textos();
const PALABRAS_PROHIBIDAS = ['muerte', 'morir', 'moriste', 'muerto', 'caíste'];
const l = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('puerta', () => {
  it('línea correcta para cada caída de 0 a 7', () => {
    for (let i = 0; i < 8; i++) expect(lineaPuerta(i, false, null).texto).toBe(t.puerta.lineas[i]);
  });
  it('vacía desde la caída 8 y la de 20 exactas', () => {
    expect(lineaPuerta(8, false, null).texto).toBe('');
    expect(lineaPuerta(9, false, null).texto).toBe('');
    expect(lineaPuerta(19, false, null).texto).toBe('');
    expect(lineaPuerta(20, false, null).texto).toBe(t.puerta.veinte.linea);
    expect(lineaPuerta(21, false, null).texto).toBe('');
  });
  it('la variante de la cabaña solo vale en la caída siguiente a comprarla', () => {
    const v = t.puerta.cabana.linea_siguiente_caida;
    expect(lineaPuerta(3, true, 3).texto).toBe(t.puerta.lineas[3]);
    expect(lineaPuerta(4, true, 3).texto).toBe(v);
    expect(lineaPuerta(5, true, 3).texto).toBe(t.puerta.lineas[5]);
    expect(lineaPuerta(4, false, null).texto).toBe(t.puerta.lineas[4]);
    expect(lineaPuerta(4, false, 3).texto).toBe(t.puerta.lineas[4]);
  });
  it('nivel de letra torcida: 0 hasta la caída 4, 1 en 5 y 6, 2 desde la 7', () => {
    const n = (c: number) => lineaPuerta(c, false, null).torcido;
    expect([0, 1, 2, 3, 4].map(n)).toEqual([0, 0, 0, 0, 0]);
    expect([5, 6].map(n)).toEqual([1, 1]);
    expect([7, 8, 20].map(n)).toEqual([2, 2, 2]);
  });
  it('rayas en manojos de cinco', () => {
    expect(rayasPuerta(0)).toEqual({ total: 0, manojos: 0, sueltas: 0 });
    expect(rayasPuerta(4)).toEqual({ total: 4, manojos: 0, sueltas: 4 });
    expect(rayasPuerta(5)).toEqual({ total: 5, manojos: 1, sueltas: 0 });
    expect(rayasPuerta(13)).toEqual({ total: 13, manojos: 2, sueltas: 3 });
    expect(rayasPuerta(20)).toEqual({ total: 20, manojos: 4, sueltas: 0 });
  });
});

describe('palabras prohibidas', () => {
  const todo = (o: unknown): string[] =>
    typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(todo) : [];
  it('ningún texto de caída ni de puerta las contiene', () => {
    for (const s of [...todo(t.caida), ...todo(t.puerta)]) {
      for (const p of PALABRAS_PROHIBIDAS) expect(s.toLowerCase()).not.toContain(p);
    }
  });
  it('ningún texto del archivo las contiene', () => {
    for (const s of todo(t)) for (const p of PALABRAS_PROHIBIDAS) expect(s.toLowerCase()).not.toContain(p);
  });
});

describe('reacciones por cartas leídas', () => {
  const casos: [string, number][] = [['poste', 4], ['conejo_madera', 5], ['conejo_madera', 11], ['liston', 9], ['encino', 12], ['carbonera', 6]];
  it('cada objeto cambia exactamente al leer su carta', () => {
    for (const [id, carta] of casos) {
      const disparadoras = t.objetos[id].etapas.map(e => e.carta);
      const otras = l(15).filter(c => !disparadoras.includes(c));
      const antes = textoObjeto(id, otras);
      const despues = textoObjeto(id, [...otras, carta]);
      expect(antes).toBe(t.objetos[id].etapas[0].texto);
      expect(despues).toBe(t.objetos[id].etapas.find(e => e.carta === carta)!.texto);
      expect(despues).not.toBe(antes);
    }
  });
  it('las cartas no leídas no cambian nada', () => {
    expect(textoObjeto('poste', [])).toBe(t.objetos.poste.etapas[0].texto);
    expect(textoObjeto('poste', [1, 2, 3, 5, 6])).toBe(t.objetos.poste.etapas[0].texto);
    expect(textoObjeto('poste', [4])).toBe(t.objetos.poste.etapas[1].texto);
  });
  it('el conejo pasa por tres etapas', () => {
    const e = t.objetos.conejo_madera.etapas;
    expect(textoObjeto('conejo_madera', [])).toBe(e[0].texto);
    expect(textoObjeto('conejo_madera', [5])).toBe(e[1].texto);
    expect(textoObjeto('conejo_madera', [5, 11])).toBe(e[2].texto);
  });
  it('objeto desconocido devuelve null', () => {
    expect(textoObjeto('no_existe', [])).toBeNull();
  });
  it('empleados cambian al leer su carta', () => {
    expect(textoEmpleado([])).toBe(t.empleados.antes);
    expect(textoEmpleado([t.empleados.carta - 1])).toBe(t.empleados.antes);
    expect(textoEmpleado([t.empleados.carta])).toBe(t.empleados.despues);
  });
  it('tramos de clientes por cartas leídas y bolsa del bucle', () => {
    expect([0, 5].map(n => tramoClientes(l(n), 0))).toEqual(['I', 'I']);
    expect([6, 10].map(n => tramoClientes(l(n), 0))).toEqual(['II', 'II']);
    expect([11, 14].map(n => tramoClientes(l(n), 0))).toEqual(['III', 'III']);
    expect(tramoClientes(l(0), 1)).toBe('bucle');
    expect(tramoClientes(l(14), 3)).toBe('bucle');
  });
  it('etapa de la clienta por cartas leídas y al terminar', () => {
    expect([0, 5].map(n => etapaClienta(l(n), false))).toEqual([0, 0]);
    expect([6, 10].map(n => etapaClienta(l(n), false))).toEqual([1, 1]);
    expect([11, 14].map(n => etapaClienta(l(n), false))).toEqual([2, 2]);
    expect(etapaClienta(l(14), true)).toBe(3);
  });
});

describe('fraseCliente', () => {
  it('es determinista con la misma semilla y siempre sale de la bolsa', () => {
    const secuencia = (seed: number) => {
      const h: RngHolder = { rng: seed };
      return Array.from({ length: 30 }, () => fraseCliente('bucle', h));
    };
    expect(secuencia(7)).toEqual(secuencia(7));
    for (const f of secuencia(7)) expect(t.clientes.bucle.frases).toContain(f);
    expect(new Set(secuencia(7)).size).toBeGreaterThan(1);
  });
  it('avanza el generador guardado', () => {
    const h: RngHolder = { rng: 1 };
    fraseCliente('I', h);
    expect(h.rng).not.toBe(1);
  });
});

describe('final', () => {
  it('banderas acumulativas en el orden de la escena', () => {
    const p = pasosFinal();
    expect(p.length).toBe(t.final.pasos.length);
    const claves = ['sinSaludo', 'nieve', 'sinRebrote', 'sinNiebla'] as const;
    const prim = (k: (typeof claves)[number]) => p.findIndex(x => x[k]);
    expect(prim('sinSaludo')).toBeLessThan(prim('nieve'));
    expect(prim('nieve')).toBeLessThan(prim('sinRebrote'));
    expect(prim('sinRebrote')).toBeLessThan(prim('sinNiebla'));
    for (const k of claves) {
      const i = prim(k);
      expect(i).toBeGreaterThan(0);
      expect(p.slice(i).every(x => x[k])).toBe(true);
    }
    expect(p[0].sinSaludo || p[0].nieve).toBe(false);
  });
  it('termina con todas las banderas activas y tiene línea final', () => {
    const p = pasosFinal();
    const u = p[p.length - 1];
    expect([u.sinSaludo, u.nieve, u.sinRebrote, u.sinNiebla]).toEqual([true, true, true, true]);
    expect(t.final.ultima_linea.length).toBeGreaterThan(0);
  });
});

describe('validación de textos.json', () => {
  it('el archivo real es válido', () => {
    expect(validarTextos(t)).toEqual([]);
  });
  it('detecta una línea de puerta vacía y un conteo erróneo', () => {
    const roto = structuredClone(t) as Textos;
    roto.puerta.lineas[2] = '  ';
    expect(validarTextos(roto).length).toBeGreaterThan(0);
    const corto = structuredClone(t) as Textos;
    corto.puerta.lineas.pop();
    expect(validarTextos(corto).join()).toContain('8');
  });
});
