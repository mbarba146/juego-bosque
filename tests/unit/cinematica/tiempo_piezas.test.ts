// Piezas del tiempo (encargo V03a): transiciones, cámara, saltar y escala del reproductor.
import { afterEach, describe, expect, it } from 'vitest';
import { crearLienzo, rect } from '../../../src/cinematica/nucleo/bufer';
import { TABLAS, emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import type { SalidaCine } from '../../../src/cinematica/planos/tiempos';
import { AJUSTES, encuadrar, golpe, pan, sacudida, seguir } from '../../../src/cinematica/tiempo/camara';
import { crearLinea, pintar } from '../../../src/cinematica/tiempo/linea_tiempo';
import { ajuste } from '../../../src/cinematica/tiempo/reproductor';
import { ANILLO, anillo, crearSaltar } from '../../../src/cinematica/tiempo/saltar';
import { MARCA, destello, radioTotal, vinetaRecuerdo } from '../../../src/cinematica/tiempo/transiciones';

const N = ANCHO * ALTO;
const cuenta = (l: Lienzo, v: number): number => l.pix.reduce((n, p) => n + (p === v ? 1 : 0), 0);
/** Dos planos lisos de 2 s: A todo `e` en `lumbre` y B todo `b` en `helada`, con la salida dada en A. */
function par(salida: SalidaCine) {
  const liso = (id: string, clave: string, ambiente: Plano['ambiente'], s?: SalidaCine): Plano => ({
    id, acto: 0, ms: 2000, ambiente, salida: s, dibujar: l => { encuadrar(l, 50, 9); rect(l, 0, 0, 400, 500, clave); },
  });
  return crearLinea([liso('A', 'e', 'lumbre', salida), liso('B', 'b', 'helada')]);
}
afterEach(() => { AJUSTES.reducido = false; });

describe('transiciones de salida', () => {
  it('fundido: a la mitad, 8 de cada 16 píxeles son del plano siguiente y cada uno usa su ambiente', () => {
    const linea = par({ tipo: 'fundido', ms: 1000 }), l = crearLienzo(), s = new Uint8ClampedArray(N * 4);
    expect(linea.cuadro(999, l).otro).toBeNull();
    expect(cuenta(l, idx('e'))).toBe(N);
    const e = linea.cuadro(1500, l);
    expect(e.otro).toBe('helada');
    for (let y = 0; y < 8; y++) expect(cuenta({ ...l, pix: l.pix.subarray(y * ANCHO, y * ANCHO + 204) }, idx('b'))).toBe(102);
    pintar(l, e, s);
    const d = new Uint32Array(s.buffer);
    for (let i = 0; i < N; i++) {
      const esB = l.pix[i] === idx('b');
      expect(MARCA[i]).toBe(esB ? 1 : 0);
      if (d[i] !== (esB ? TABLAS.helada : TABLAS.lumbre)[4 * 64 + l.pix[i]]) throw new Error(`píxel ${i} con la tabla equivocada`);
    }
    linea.cuadro(1999.9, l);
    expect(cuenta(l, idx('b'))).toBe(N); // el último instante ya es el primer cuadro de B: el corte no se nota
  });

  it('el fundido crece sin retroceder: cada paso tapa lo mismo o más que el anterior', () => {
    const linea = par({ tipo: 'fundido', ms: 1000 }), l = crearLienzo();
    let antes = -1;
    for (let t = 1000; t < 2000; t += 50) {
      linea.cuadro(t, l);
      const n = cuenta(l, idx('b'));
      expect(n).toBeGreaterThanOrEqual(antes);
      antes = n;
    }
  });

  it('iris que abre: el siguiente se ve dentro del círculo, con aro, y al final llena la pantalla', () => {
    const linea = par({ tipo: 'iris', ms: 1000, cx: 60, cy: 200, clave: 'y', abre: true }), l = crearLienzo();
    linea.cuadro(1200, l);
    const r = 0.2 * radioTotal(60, 200);
    expect(l.pix[200 * ANCHO + 60]).toBe(idx('b'));
    expect(l.pix[200 * ANCHO + 60 + Math.floor(r) + 1]).toBe(emi('y'));
    expect(l.pix[200 * ANCHO + 60 + Math.floor(r) + 4]).toBe(idx('e'));
    linea.cuadro(1999.99, l);
    expect(cuenta(l, idx('b'))).toBe(N);
  });

  it('iris que cierra, escarcha, blanco y crema terminan con la pantalla tapada del todo', () => {
    const l = crearLienzo();
    const casos: [SalidaCine, number[]][] = [
      [{ tipo: 'iris', ms: 600, cx: 70, cy: 232 }, [emi('k')]],
      [{ tipo: 'escarcha', ms: 800 }, [emi('j'), emi('q'), emi('x')]],
      [{ tipo: 'blanco', ms: 400 }, [emi('w')]],
      [{ tipo: 'blanco', ms: 600, cx: 130, cy: 185 }, [emi('w')]],
      [{ tipo: 'crema', ms: 2000 }, [emi('x')]],
    ];
    for (const [salida, claves] of casos) {
      const linea = par(salida), nombre = JSON.stringify(salida);
      linea.cuadro(2000 - salida.ms, l);
      expect(cuenta(l, idx('e')), `${nombre} empieza limpio`).toBe(N);
      linea.cuadro(2000 - salida.ms / 2, l);
      const medio = N - cuenta(l, idx('e'));
      expect(medio, `${nombre} a la mitad`).toBeGreaterThan(N * 0.1);
      expect(medio, `${nombre} a la mitad`).toBeLessThan(N * 0.95);
      linea.cuadro(1999.999, l);
      expect(l.pix.every(p => claves.includes(p)), `${nombre} al final`).toBe(true);
    }
  });

  it('crema en el último plano: el cuadro final de la película es todo crema', () => {
    const l = crearLienzo();
    const linea = crearLinea([{ id: 'Z', acto: 7, ms: 3000, ambiente: 'amanecer', salida: { tipo: 'crema', ms: 2000 }, dibujar: q => rect(q, 0, 0, 207, 448, 'e') }]);
    linea.cuadro(3000, l);
    expect(cuenta(l, emi('x'))).toBe(N);
  });

  it('movimiento reducido: el blanco se vuelve fundido, el destello no pinta y la sacudida vale 0', () => {
    const linea = par({ tipo: 'blanco', ms: 400 }), l = crearLienzo();
    AJUSTES.reducido = true;
    expect(linea.cuadro(1800, l).otro).toBe('helada');
    expect(cuenta(l, emi('w'))).toBe(0);
    destello(l, 'w', 1);
    expect(cuenta(l, emi('w'))).toBe(0);
    expect([0, 40, 80, 120].map(t => sacudida(t, 3) + golpe(t, 0, 200, 4))).toEqual([0, 0, 0, 0]);
    AJUSTES.reducido = false;
    destello(l, 'w', 1);
    expect(cuenta(l, emi('w'))).toBe(N);
  });

  it('viñeta de recuerdo: centro intacto, negro fuera del radio y luz que cae en el borde', () => {
    const l = crearLienzo();
    rect(l, 0, 0, 207, 448, 'e');
    l.luz.fill(4);
    vinetaRecuerdo(l, 103, 224, 80);
    expect([l.pix[224 * ANCHO + 103], l.luz[224 * ANCHO + 103]]).toEqual([idx('e'), 4]);
    expect(l.pix[224 * ANCHO + 103 + 90]).toBe(idx('k') | EMISIVO);
    expect(l.luz[224 * ANCHO + 103 + 74]).toBeLessThan(3);
  });
});

describe('cámara', () => {
  it('pan da enteros, empieza y termina exacto y nunca retrocede', () => {
    const xs = Array.from({ length: 61 }, (_, i) => pan(i * 100, 1000, 5000, 0, 160));
    expect(xs.every(Number.isInteger)).toBe(true);
    expect([xs[0], xs[10], xs[50], xs[60]]).toEqual([0, 0, 160, 160]);
    expect(xs.every((x, i) => i === 0 || x >= xs[i - 1])).toBe(true);
    expect(pan(3000, 1000, 5000, 0, 160)).toBe(80);
    expect(pan(2000, 1000, 5000, 0, 160)).toBeLessThan(pan(2000, 1000, 5000, 0, 160, true)); // suave arranca lento
  });

  it('sacudida y golpe son enteros acotados, estables para el mismo t, y el golpe se apaga', () => {
    const xs = Array.from({ length: 200 }, (_, i) => sacudida(i * 50, 3, 5));
    expect(xs.every(x => Number.isInteger(x) && Math.abs(x) <= 3)).toBe(true);
    expect(new Set(xs).size).toBeGreaterThan(3);
    expect(sacudida(1234, 3, 5)).toBe(sacudida(1234, 3, 5));
    expect([golpe(99, 100, 300, 4), golpe(400, 100, 300, 4), golpe(5000, 100, 300, 4)]).toEqual([0, 0, 0]);
    expect(Array.from({ length: 30 }, (_, i) => golpe(100 + i * 10, 100, 300, 4)).some(x => x !== 0)).toBe(true);
  });

  it('seguir centra un punto quieto, va con retraso tras uno que avanza y respeta los topes', () => {
    expect(seguir(() => 300, 1000)).toBe(197);
    const anda = (t: number): number => 100 + t * 0.05;
    expect(seguir(anda, 4000)).toBeLessThan(anda(4000) - 103);
    expect(seguir(anda, 4000)).toBeGreaterThan(anda(3600) - 103 - 1);
    expect([seguir(anda, 0, 400, 0, 120), seguir(anda, 90000, 400, 0, 120)]).toEqual([0, 120]);
  });
});

describe('saltar', () => {
  it('un toque corto no hace nada; mantener 1,2 s salta una sola vez', () => {
    const s = crearSaltar();
    s.pulsar(1000);
    expect([s.activo(), s.avance(1600), s.listo(2199)]).toEqual([true, 0.5, false]);
    s.soltar();
    expect([s.activo(), s.avance(5000), s.listo(5000)]).toEqual([false, 0, false]);
    s.pulsar(6000); s.pulsar(6500); // la repetición de tecla no reinicia la cuenta
    expect([s.listo(7200), s.listo(7300), s.avance(7300)]).toEqual([true, false, 1]);
  });

  it('el anillo mide 11 px, cae dentro de la zona segura, es emisivo y se llena con el avance', () => {
    const l = crearLienzo(), blancos: number[] = [];
    for (const a of [0, 0.25, 0.5, 0.75, 1]) { l.pix.fill(0); anillo(l, a); blancos.push(cuenta(l, emi('w'))); }
    expect(blancos.every((n, i) => i === 0 || n > blancos[i - 1])).toBe(true);
    expect(blancos[0]).toBe(18); // los dos triángulos de 9 px
    const xs: number[] = [], ys: number[] = [];
    l.pix.forEach((p, i) => { if (p) { expect(p & EMISIVO).toBe(EMISIVO); xs.push(i % ANCHO); ys.push(Math.floor(i / ANCHO)); } });
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([ANILLO.cx - 5, ANILLO.cx + 5]);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([ANILLO.cy - 5, ANILLO.cy + 5]);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(SEGURA_Y0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(SEGURA_Y1);
    expect(Math.max(...xs)).toBeLessThan(ANCHO - 8);
  });
});

describe('escala del reproductor', () => {
  it('escala entera por ancho y recorte vertical centrado', () => {
    expect(ajuste(414, 896)).toEqual({ escala: 2, filas: 448, recorte: 0 });  // iPhone 11
    expect(ajuste(414, 736)).toEqual({ escala: 2, filas: 368, recorte: 40 }); // más bajo: recorta arriba y abajo
    expect(ajuste(375, 667)).toEqual({ escala: 1, filas: 448, recorte: 0 });
    expect(ajuste(1280, 950)).toEqual({ escala: 2, filas: 448, recorte: 0 }); // ancha: cabe la zona segura
    expect(ajuste(100, 50)).toEqual({ escala: 1, filas: 50, recorte: 199 });
  });
});
