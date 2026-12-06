// Efectos de la cinemática (encargo V10): determinismo, copos que se detienen, pulso del vaho, hilo,
// lumbre, topes de partículas y presupuesto. La estampa, la pintura y los destellos van en efectos_2.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { luzBase } from '../../../src/cinematica/nucleo/luz';
import { aRGBA, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import { frenar, reanudar } from '../../../src/cinematica/efectos/base';
import { ceniza } from '../../../src/cinematica/efectos/ceniza_niebla';
import { chispas, hilo, luzVuela, PT } from '../../../src/cinematica/efectos/dorado';
import { FICHAS } from '../../../src/cinematica/efectos/fichas';
import { llama, lumbre, luzLumbre, prender, radioPrender } from '../../../src/cinematica/efectos/lumbre';
import { copos, hojas, MAX_COPOS, ventisca } from '../../../src/cinematica/efectos/nieve';
import { ultimoAliento, vahoPulso, vahoUno, VIDA_VAHO } from '../../../src/cinematica/efectos/vaho_humo';

const pinta = (f: (l: Lienzo) => void, fondo = 'k'): Lienzo => { const l = crearLienzo(); limpiar(l, fondo); f(l); return l; };
const distintos = (a: Lienzo, b: Lienzo): number => a.pix.reduce((n, v, i) => n + (v !== b.pix[i] ? 1 : 0), 0);
const K = idx('k');
const iguales = (a: Uint8Array, b: Uint8Array): boolean => a.length === b.length && a.every((v, i) => v === b[i]);
/** Píxeles que ya no son el fondo `k`. */
const pintados = (l: Lienzo): number => l.pix.reduce((n, v) => n + (v !== K ? 1 : 0), 0);
const emisivos = (l: Lienzo): number => l.pix.reduce((n, v) => n + (v & EMISIVO ? 1 : 0), 0);
const claves = (l: Lienzo): Set<number> => { const s = new Set<number>(); for (const v of l.pix) if (v !== K) s.add(v & 63); return s; };

describe('efectos: determinismo', () => {
  it('cada ficha da el mismo cuadro en 5 instantes, sea cual sea el orden en que se pidan', () => {
    const instantes = [0, 333, 1250, 2600, 7777];
    const a = crearLienzo(), b = crearLienzo();
    for (const [nombre, ficha] of Object.entries(FICHAS)) {
      const guardado = instantes.map((t) => { limpiar(a); ficha(a, t); return { pix: a.pix.slice(), luz: a.luz.slice() }; });
      for (let k = instantes.length - 1; k >= 0; k--) {                  // al revés y en otro lienzo
        limpiar(b); FICHAS[nombre](b, instantes[k]);
        expect(iguales(b.pix, guardado[k].pix), `${nombre} t=${instantes[k]} (color)`).toBe(true);
        expect(iguales(b.luz, guardado[k].luz), `${nombre} t=${instantes[k]} (luz)`).toBe(true);
      }
    }
  });
  it('en src/cinematica/efectos no hay azar del sistema, reloj ni texto', () => {
    const dir = join(__dirname, '../../../src/cinematica/efectos');
    for (const archivo of readdirSync(dir)) {
      const texto = readFileSync(join(dir, archivo), 'utf8');
      expect(texto, archivo).not.toMatch(/Math\.random|Date\.|performance\.now|fillText/);
      expect(texto.split('\n').length, `${archivo}: líneas`).toBeLessThanOrEqual(201);
    }
  });
});

describe('efectos: nieve', () => {
  const cenital = { cantidad: 60, sombra: true };
  it('P0.1: los copos frenan y a los 2 s tienen velocidad 0 exacta', () => {
    expect(frenar(2000)).toBe(frenar(2600));
    expect(frenar(2000) - frenar(1999)).toBeLessThan(0.001);
    expect(frenar(1000) - frenar(999)).toBeGreaterThan(0.4);            // a media frenada aún se mueven
    const en = (t: number): Lienzo => pinta((l) => copos(l, frenar(t), cenital), 'j');
    expect(distintos(en(300), en(500))).toBeGreaterThan(0);
    expect(distintos(en(2000), en(2001))).toBe(0);
    expect(distintos(en(2000), en(3900))).toBe(0);
  });
  it('P6.11: vuelven a caer desde donde quedaron, sin salto', () => {
    expect(reanudar(0)).toBe(frenar(2000));
    expect(reanudar(1) - reanudar(0)).toBeLessThan(0.001);
    expect(reanudar(4000) - reanudar(3000)).toBeCloseTo(500, 5);         // a la mitad de la velocidad normal
    const quieto = pinta((l) => copos(l, frenar(2000), cenital), 'j');
    expect(distintos(quieto, pinta((l) => copos(l, reanudar(0), cenital), 'j'))).toBe(0);
    expect(distintos(quieto, pinta((l) => copos(l, reanudar(1500), cenital), 'j'))).toBeGreaterThan(0);
  });
  it('nunca pasa de 140 copos y la nieve no es emisiva', () => {
    const tope = pinta((l) => copos(l, 900, { cantidad: MAX_COPOS }));
    expect(distintos(tope, pinta((l) => copos(l, 900, { cantidad: 5000 })))).toBe(0);
    expect(pintados(pinta((l) => copos(l, 900, { cantidad: 20 })))).toBeLessThan(pintados(tope));
    expect(emisivos(tope)).toBe(0);
    expect(emisivos(pinta((l) => { ventisca(l, 900); hojas(l, 900); }))).toBe(0);
  });
  it('la ventisca tapa más que la nevada y amaina con la fuerza', () => {
    const nevada = pintados(pinta((l) => copos(l, 500, { cantidad: 140 })));
    const fuerte = pintados(pinta((l) => ventisca(l, 500))), floja = pintados(pinta((l) => ventisca(l, 500, 0.5)));
    expect(fuerte).toBeGreaterThan(nevada * 3);
    expect(floja).toBeLessThan(fuerte);
    expect(pintados(pinta((l) => ventisca(l, 500, 0)))).toBe(0);
  });
});

describe('efectos: vaho', () => {
  it('el pulso se alarga: cada espera es mayor o igual que la anterior, hasta el intervalo final', () => {
    const inicios: number[] = [];
    for (let t = 0; t <= 16000; t += 50) {
      const t0 = ultimoAliento(t, 1600, 4000, 9000);
      if (inicios[inicios.length - 1] !== t0) inicios.push(t0);
    }
    const esperas = inicios.slice(1).map((v, i) => v - inicios[i]);
    expect(esperas.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < esperas.length; i++) expect(esperas[i]).toBeGreaterThanOrEqual(esperas[i - 1]);
    expect(esperas[0]).toBeCloseTo(1600, 0);
    expect(esperas[esperas.length - 1]).toBe(4000);
    expect(ultimoAliento(900, 2000, 2000, 1)).toBe(0);                    // intervalo fijo: 0, 2000, 4000…
    expect(ultimoAliento(4100, 2000, 2000, 1)).toBe(4000);
  });
  it('el vaho se achica con la fuerza, dura 900 ms y sube su luz sin ser emisivo', () => {
    const de = (f: number, edad = 300): Lienzo => pinta((l) => { luzBase(l, 1); vahoUno(l, 100, 200, edad, f); });
    expect(pintados(de(3))).toBeGreaterThan(pintados(de(2)));
    expect(pintados(de(2))).toBeGreaterThan(pintados(de(1)));
    expect(pintados(de(1))).toBeGreaterThan(pintados(de(0.4)));
    expect(pintados(de(0.4))).toBe(2);                                    // V15 A9: el más chico pinta 2 px, no 1
    expect(pintados(de(3, VIDA_VAHO))).toBe(0);
    expect(emisivos(de(3))).toBe(0);
    expect(Math.max(...de(3).luz)).toBe(3);
    // Al final del pulso el vaho es una bolita de 2 × 2 o 2 × 1; al principio, una nube.
    const pulso = (t: number): number => pintados(pinta((l) => vahoPulso(l, 100, 200, t, 1600, 4000, 9000, 2, 0.4)));
    expect(pulso(300)).toBeGreaterThan(3);
    expect(pulso(ultimoAliento(15000, 1600, 4000, 9000) + 100)).toBeGreaterThanOrEqual(2);   // V15 A9: nunca menos de 2 px
    expect(pulso(ultimoAliento(15000, 1600, 4000, 9000) + 100)).toBeLessThanOrEqual(4);
  });
});

describe('efectos: lumbre y dorado', () => {
  it('la llama es emisiva, crece con el tamaño y tiene 6 cuadros', () => {
    const area = [0, 1, 2, 3].map((tam) => emisivos(pinta((l) => llama(l, 100, 200, 0, tam))));
    for (let i = 1; i < 4; i++) expect(area[i]).toBeGreaterThan(area[i - 1]);
    const cuadro = (t: number): Lienzo => pinta((l) => llama(l, 100, 200, t, 3));
    expect(distintos(cuadro(0), cuadro(125))).toBeGreaterThan(0);
    expect(distintos(cuadro(0), cuadro(750))).toBe(0);
    expect(claves(pinta((l) => llama(l, 100, 200, 0, 3, true))).has(idx('x'))).toBe(false);   // la roja no llega a blanco
  });
  it('prender va en 3 pasos y la luz parpadea entre tres radios', () => {
    const pasos = [0, 0.2, 0.5, 0.8, 1].map((p) => emisivos(pinta((l) => prender(l, 100, 200, 0, p))));
    expect(pasos[0]).toBe(0);
    for (let i = 1; i < 5; i++) expect(pasos[i]).toBeGreaterThan(pasos[i - 1]);
    expect([0, 0.2, 0.5, 0.8, 1].map(radioPrender)).toEqual([0, 0.12, 0.35, 0.65, 1]);
    const radios = new Set<number>(), l = crearLienzo();
    for (let t = 0; t < 8000; t += 125) radios.add(luzLumbre(l, 100, 200, 90, t));
    expect([...radios].sort((a, b) => a - b)).toEqual([86, 90, 93]);
    const calma = new Set<number>();
    for (let t = 0; t < 8000; t += 125) calma.add(luzLumbre(l, 100, 200, 90, t, true));
    expect([...calma].sort((a, b) => a - b)).toEqual([90, 91]);
  });
  it('el hilo: con avance 0 no pinta; con 1 llega al último punto; el gris no brilla', () => {
    const puntos = [20, 100, 60, 130, 120, 124, 180, 90], ultimo = 90 * ANCHO + 180;
    expect(pintados(pinta((l) => { expect(hilo(l, puntos, 0, 0)).toBe(0); }))).toBe(0);
    const entero = pinta((l) => hilo(l, puntos, 1, 0)), medio = pinta((l) => hilo(l, puntos, 0.5, 0));
    expect(entero.pix[ultimo] & EMISIVO).toBe(EMISIVO);
    expect(entero.pix[100 * ANCHO + 20] & EMISIVO).toBe(EMISIVO);
    expect(medio.pix[ultimo]).toBe(K);
    expect(pintados(medio)).toBeLessThan(pintados(entero));
    expect(pintados(entero)).toBe(emisivos(entero));                       // sobre negro no lleva sombra
    const gris = pinta((l) => hilo(l, puntos, 1, 0, { gris: true }));
    expect(emisivos(gris)).toBe(0);
    expect([...claves(gris)].sort()).toEqual([idx('i'), idx('G')].sort());
    const nieve = pinta((l) => hilo(l, puntos, 1, 0), 'j');                 // sobre nieve, 1 px de sombra debajo
    expect(nieve.pix.includes(idx('r'))).toBe(true);
  });
  it('la luz que vuela deja su posición en PT y las chispas y la ceniza respetan su tope', () => {
    const curva = [150, 250, 100, 200, 10, 170];
    pinta((l) => luzVuela(l, curva, 1, 0));
    expect([Math.round(PT.x), Math.round(PT.y)]).toEqual([10, 170]);
    expect(pintados(pinta((l) => luzVuela(l, curva, 1.2, 0)))).toBe(0);
    const ch = (n: number): Lienzo => pinta((l) => chispas(l, 20, 100, 180, 300, 0.5, 0, n));
    expect(distintos(ch(40), ch(400))).toBe(0);
    const ce = (n: number): Lienzo => pinta((l) => ceniza(l, 100, 300, 0.5, 0, n), 'j');
    expect(distintos(ce(30), ce(300))).toBe(0);
  });
});

describe('efectos: presupuesto', () => {
  it('ventisca de 140 copos + lumbre + luz + paso a RGBA: menos de 2 ms de media en 300 cuadros', () => {
    const l = crearLienzo(), salida = new Uint8ClampedArray(ANCHO * ALTO * 4);
    const cuadro = (t: number): void => {
      limpiar(l, 'b'); lumbre(l, 34, 327, t); luzBase(l, 1); luzLumbre(l, 34, 320, 90, t); ventisca(l, t); aRGBA(l, 'helada', salida);
    };
    for (let i = 0; i < 30; i++) cuadro(i * 33);                          // calentamiento
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) cuadro(i * 33);
    const media = (performance.now() - t0) / 300;
    console.log(`V10 presupuesto: ${media.toFixed(3)} ms por cuadro`);
    expect(media).toBeLessThan(2);
  });
});
