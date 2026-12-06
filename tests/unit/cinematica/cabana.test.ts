// La cabaña de la cinemática (encargo V08): anclajes, estados, el espejo de `copiado` y el parallax.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import {
  ALMOHADA, BANCO_1, BANCO_2, CAMA, FICHAS, HOGAR, HUECO_PUERTA, HUECO_VENTANA, MESA, PANEO, PUERTA, PUERTA_EXT,
  SENDA_Y, SUELO_Y, TUMBA, VENTANA_EXT, arboles, exterior, interior, type EstadoExterior, type EstadoInterior,
  type Tiempo,
} from '../../../src/cinematica/escenarios/cabana';

const TIEMPOS: Tiempo[] = ['otono', 'ventisca', 'noche', 'copiado'];
const pinta = (f: (l: Lienzo) => void): Lienzo => { const l = crearLienzo(); limpiar(l); f(l); return l; };
const dentro = (e: EstadoInterior): Lienzo => pinta(l => interior(l, e));
const fuera = (e: EstadoExterior): Lienzo => pinta(l => exterior(l, e));
const cubierto = (l: Lienzo): number => l.pix.reduce((n, v) => n + (v ? 1 : 0), 0) / l.pix.length;
/** Cuántos píxeles de la caja cumplen la condición. */
function cuenta(l: Lienzo, x: number, y: number, w: number, h: number, si: (v: number) => boolean): number {
  let n = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (si(l.pix[j * ANCHO + i])) n++;
  return n;
}
const distintos = (a: Lienzo, b: Lienzo): number => a.pix.reduce((n, v, i) => n + (v !== b.pix[i] ? 1 : 0), 0);
const esEmisivo = (v: number): boolean => (v & EMISIVO) !== 0;

describe('cabaña: anclajes', () => {
  it('todos caen dentro de la zona segura y lejos de los lados', () => {
    const puntos = {
      HOGAR, CAMA, ALMOHADA, MESA, BANCO_1, BANCO_2, PUERTA, PUERTA_EXT, VENTANA_EXT, TUMBA,
      SUELO: { x: 103, y: SUELO_Y }, SENDA: { x: 103, y: SENDA_Y },
    };
    for (const [nombre, p] of Object.entries(puntos)) {
      expect(p.y, nombre).toBeGreaterThanOrEqual(SEGURA_Y0);
      expect(p.y, nombre).toBeLessThanOrEqual(SEGURA_Y1);
      expect(p.x, nombre).toBeGreaterThanOrEqual(6);
      expect(p.x, nombre).toBeLessThanOrEqual(ANCHO - 6);
    }
  });
  it('la puerta mide más que el leñador de 60, cabe el caballero de 96 y los huecos son los del guion', () => {
    expect(HUECO_PUERTA.h).toBeGreaterThan(96);
    expect(SUELO_Y - 60).toBeGreaterThan(HUECO_PUERTA.y);
    expect(HUECO_VENTANA.x).toBeGreaterThanOrEqual(110);
    expect(HUECO_VENTANA.x + HUECO_VENTANA.w).toBeLessThanOrEqual(150);
    expect(HUECO_PUERTA.x).toBeGreaterThanOrEqual(162);
    expect(HUECO_PUERTA.x + HUECO_PUERTA.w).toBeLessThanOrEqual(200);
  });
});

describe('cabaña: interior', () => {
  const base = dentro({ t: 0 });
  it('cada estado pinta más del 70 % y es determinista', () => {
    const estados: EstadoInterior[] = [
      { t: 0 }, { t: 900, afuera: 'ventisca', escarcha: 0.6, mantas: 5, lena: 0, estante: false },
      { t: 0, afuera: 'noche', puerta: 3, escopeta: false, espeton: true, olla: false, primerTermino: false },
      { t: 0, afuera: 'deshielo', pintado: 1 },
    ];
    for (const e of estados) {
      expect(cubierto(dentro(e))).toBeGreaterThan(0.7);
      expect(distintos(dentro(e), dentro(e))).toBe(0);
    }
  });
  it('la pared del teatro de sombras queda despejada: solo madera clara entre y 124 y 250', () => {
    const madera = [idx('r'), idx('t'), idx('m')];
    expect(cuenta(base, 64, 124, 42, 126, v => !madera.includes(v))).toBe(0);     // entre la chimenea y la ventana
    expect(cuenta(base, 154, 124, 53, 56, v => !madera.includes(v))).toBe(0);     // sobre la escopeta
  });
  it('el hogar va vacío (sin llama: ningún emisivo) y el vidrio de la ventana sí es emisivo', () => {
    expect(cuenta(base, 8, 252, 52, 80, esEmisivo)).toBe(0);
    expect(cuenta(base, HUECO_VENTANA.x, HUECO_VENTANA.y, 16, 23, esEmisivo)).toBe(16 * 23);
  });
  it('la escopeta cuelga sobre el dintel por defecto y se puede quitar', () => {
    const acero = (v: number): boolean => v === idx('F') || v === idx('i');
    expect(cuenta(base, 163, 184, 37, 9, acero)).toBeGreaterThan(30);
    expect(cuenta(dentro({ t: 0, escopeta: false }), 163, 184, 37, 9, acero)).toBe(0);
  });
  it('mantas, leña y estante cambian el cuadro; la puerta deja ver más exterior en cada cuadro', () => {
    for (let n = 1; n < 5; n++) {
      expect(distintos(dentro({ t: 0, mantas: n }), dentro({ t: 0, mantas: n + 1 })), `mantas ${n}`).toBeGreaterThan(20);
    }
    for (let n = 0; n < 3; n++) {
      expect(distintos(dentro({ t: 0, lena: n }), dentro({ t: 0, lena: n + 1 })), `leña ${n}`).toBeGreaterThan(20);
    }
    expect(distintos(base, dentro({ t: 0, estante: false }))).toBeGreaterThan(40);
    const h = HUECO_PUERTA;
    let antes = 0;
    for (let k = 0; k <= 3; k++) {
      const visto = cuenta(dentro({ t: 0, puerta: k, afuera: 'ventisca' }), h.x, h.y, h.w, h.h, esEmisivo);
      if (k === 0) expect(visto).toBe(0); else expect(visto, `cuadro ${k}`).toBeGreaterThan(antes);
      antes = visto;
    }
  });
  it('la cama mide unos 70 px y con la mesa en `lumbre` o `no` nada la tapa; por defecto la mesa va al centro', () => {
    const sinMesa = dentro({ t: 0, mesa: 'no' }), lumbre = dentro({ t: 0, mesa: 'lumbre' });
    const largo = cuenta(dentro({ t: 0, mesa: 'no', lena: 0, mantas: 0 }), 66, 320, 96, 1, v => v === idx('c'));   // el larguero
    expect(largo).toBeGreaterThanOrEqual(66);
    expect(largo).toBeLessThanOrEqual(74);
    expect(distintos(base, dentro({ t: 0, mesa: 'centro' }))).toBe(0);
    for (let j = 296; j < 330; j++) {                      // la caja de la cama, igual con la mesa lejos que sin mesa
      for (let i = 93; i < 161; i++) expect(lumbre.pix[j * ANCHO + i], `${i},${j}`).toBe(sinMesa.pix[j * ANCHO + i]);
    }
    expect(cuenta(base, 93, 296, 68, 34, v => v === idx('D'))).toBeGreaterThan(cuenta(sinMesa, 93, 296, 68, 34, v => v === idx('D')));
    expect(ALMOHADA).toEqual({ x: 149, y: 306 });
    expect(sinMesa.pix[ALMOHADA.y * ANCHO + ALMOHADA.x]).toBe(idx('x'));
  });
  it('la escarcha crece hasta tapar el vidrio y el verde avanza de izquierda a derecha', () => {
    const v = HUECO_VENTANA, verde = (p: number): boolean => p === emi('h') || p === emi('l');
    const helado = (p: number): boolean => p === emi('j') || p === emi('x') || p === emi('q');
    const mitad = dentro({ t: 0, afuera: 'noche', copos: 0, escarcha: 0.5 });
    const todo = dentro({ t: 0, afuera: 'noche', copos: 0, escarcha: 1 });
    expect(cuenta(todo, v.x, v.y, 16, 23, helado)).toBe(16 * 23);
    expect(cuenta(mitad, v.x, v.y, 16, 23, helado)).toBeLessThan(16 * 23);
    expect(cuenta(mitad, v.x, v.y, 16, 23, helado)).toBeGreaterThan(40);
    const medio = dentro({ t: 0, afuera: 'deshielo', pintado: 0.5 });
    expect(cuenta(medio, v.x, v.y, 14, v.h, verde)).toBeGreaterThan(60);                  // la izquierda ya es verde
    expect(cuenta(medio, v.x + 22, v.y, 12, v.h, verde)).toBe(0);                         // la derecha sigue nevada
    expect(cuenta(dentro({ t: 0, afuera: 'deshielo', pintado: 0 }), v.x, v.y, v.w, v.h, verde)).toBe(0);
    expect(cuenta(dentro({ t: 0, afuera: 'deshielo', pintado: 1 }), v.x, v.y, v.w, v.h, p => p === emi('j'))).toBe(0);
  });
});

describe('cabaña: exterior', () => {
  it('cada tiempo llena el cuadro, también en lo alto del paneo, y es determinista', () => {
    for (const tiempo of TIEMPOS) {
      for (const camY of [0, PANEO / 2, PANEO]) {
        const f = (l: Lienzo): void => { l.cam.y = camY; exterior(l, { tiempo, t: 1234 }); };
        expect(cubierto(pinta(f)), `${tiempo} ${camY}`).toBeGreaterThan(0.99);
        expect(distintos(pinta(f), pinta(f))).toBe(0);
      }
    }
  });
  it('`copiado` es simétrico respecto al eje x = 103 en la capa de árboles, y el bosque de verdad no', () => {
    const asimetria = (tiempo: Tiempo): number => {
      const l = pinta(x => arboles(x, tiempo));
      let n = 0;
      for (let y = 0; y < ALTO; y++) {
        for (let x = 0; x < 103; x++) if (l.pix[y * ANCHO + x] !== l.pix[y * ANCHO + 206 - x]) n++;
      }
      return n;
    };
    expect(asimetria('copiado')).toBe(0);
    expect(asimetria('otono')).toBeGreaterThan(2000);
  });
  it('en `copiado` nunca hay tumba, aunque se pida; en la ventisca sí, y la nieve la va tapando', () => {
    expect(distintos(fuera({ tiempo: 'copiado', t: 0, tumba: 0 }), fuera({ tiempo: 'copiado', t: 0 }))).toBe(0);
    const piedra = (v: number): boolean => v === idx('i') || v === idx('G') || v === idx('a');
    const piedras = (n: number): number =>
      cuenta(fuera({ tiempo: 'ventisca', t: 0, tumba: n }), TUMBA.x - 20, TUMBA.y - 12, 40, 13, piedra);
    expect(piedras(0)).toBeGreaterThan(80);
    expect(piedras(3)).toBeLessThan(piedras(0));
    expect(piedras(6)).toBeLessThan(piedras(3));
    expect(piedras(-1)).toBe(0);
  });
  it('el hielo cierra el arroyo en 5 pasos y la rama cambia de sitio al caer', () => {
    const agua = (h: number): number =>
      cuenta(fuera({ tiempo: 'ventisca', t: 0, hielo: h }), 0, 340, ANCHO, 44, v => v === idx('A'));
    for (let h = 0; h < 5; h++) expect(agua(h + 1), `paso ${h + 1}`).toBeLessThan(agua(h));
    expect(agua(5)).toBe(0);
    const enSuSitio = fuera({ tiempo: 'ventisca', t: 0, rama: 0 });
    expect(distintos(fuera({ tiempo: 'ventisca', t: 0, rama: 0.5 }), enSuSitio)).toBeGreaterThan(100);
    expect(distintos(fuera({ tiempo: 'ventisca', t: 0, rama: 1 }), enSuSitio)).toBeGreaterThan(100);
  });
  it('de noche, la ventana es la única luz: nada emisivo por encima de la cabaña', () => {
    const l = fuera({ tiempo: 'noche', t: 0 });
    expect(cuenta(l, 85, 275, 13, 13, esEmisivo)).toBeGreaterThan(100);
    expect(cuenta(l, 0, 0, ANCHO, 270, esEmisivo)).toBe(0);
    expect(cuenta(l, 0, 310, ANCHO, 138, esEmisivo)).toBe(0);
  });
});

describe('cabaña: fichas', () => {
  it('todas pintan sin lanzar, llenan el cuadro y dejan la cámara en su sitio', () => {
    for (const [nombre, ficha] of Object.entries(FICHAS)) {
      const l = crearLienzo();
      for (const t of [0, 1, 2, 5, 14]) { limpiar(l); expect(() => ficha(l, t), nombre).not.toThrow(); }
      expect(l.cam.y, nombre).toBe(0);
      expect(cubierto(l), nombre).toBeGreaterThan(0.7);
    }
  });
});
