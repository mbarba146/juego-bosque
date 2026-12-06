// Efectos de la cinemática (encargo V10), segunda parte: estampa, destellos con movimiento reducido,
// niebla, pintura verde y filo de contraluz.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar, rect } from '../../../src/cinematica/nucleo/bufer';
import { emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import { AJUSTES } from '../../../src/cinematica/tiempo/camara';
import { destelloDisparo, lagrima, niebla } from '../../../src/cinematica/efectos/ceniza_niebla';
import { filoAntes, filoDorado, latido, lazada, resplandorPecho } from '../../../src/cinematica/efectos/dorado';
import { destelloDorado, estampa, fuenteFija, TONOS_ORO } from '../../../src/cinematica/efectos/estampa';
import { fuentePrueba } from '../../../src/cinematica/efectos/fichas_e';
import { apagarVerde, brocha, cerda, pintarVerde } from '../../../src/cinematica/efectos/pintura';

const pinta = (f: (l: Lienzo) => void, fondo = 'k'): Lienzo => { const l = crearLienzo(); limpiar(l, fondo); f(l); return l; };
const cuenta = (l: Lienzo, si: (v: number) => boolean): number => l.pix.reduce((n, v) => n + (si(v) ? 1 : 0), 0);
const K = idx('k'), ORO = TONOS_ORO.map((c) => emi(c));

describe('efectos: estampa', () => {
  const fuente = fuenteFija('prueba-test', fuentePrueba);
  it('la fuente se pinta una sola vez y se reutiliza', () => {
    let veces = 0;
    const a = fuenteFija('una-vez', (l) => { veces++; limpiar(l, 'j'); });
    expect(fuenteFija('una-vez', () => { veces++; })).toBe(a);
    expect(veces).toBe(1);
  });
  it('dentro del círculo solo hay las 4 claves doradas (emisivas) y se usan las 4', () => {
    for (const radio of [48, 24, 8]) {
      const l = pinta((q) => estampa(q, 100, 200, radio, fuente, 0, { x: 58, y: 262, w: 92, h: 92 }));
      const usadas = new Set<number>(), aro = [...ORO, emi('y')];
      let ajenas = 0, fuera = 0;
      for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
        const v = l.pix[y * ANCHO + x], d2 = (x - 100) ** 2 + (y - 200) ** 2;
        if (d2 <= radio * radio) { if (!ORO.includes(v)) ajenas++; usadas.add(v); }
        else if (v !== K && !aro.includes(v)) ajenas++;                     // el aro `y` y el halo `o`
        if (d2 > (radio + 4) ** 2 && v !== K) fuera++;
      }
      expect(ajenas, `claves ajenas con radio ${radio}`).toBe(0);
      expect(fuera, `píxeles fuera del halo con radio ${radio}`).toBe(0);
      expect(usadas.size, `tonos con radio ${radio}`).toBe(radio >= 24 ? 4 : usadas.size);
      expect(usadas.size).toBeGreaterThanOrEqual(3);
    }
  });
  it('el destello entero pinta toda la pantalla con las 4 claves; a media fuerza, la mitad', () => {
    const lleno = pinta((l) => { expect(destelloDorado(l, fuente, 1, false)).toBe(true); });
    expect(cuenta(lleno, (v) => !ORO.includes(v))).toBe(0);
    expect(new Set(lleno.pix).size).toBe(4);
    const medio = pinta((l) => destelloDorado(l, fuente, 0.5, false));
    expect(cuenta(medio, (v) => v === K)).toBe((ANCHO * ALTO) / 2 | 0);
  });
  it('con movimiento reducido los destellos no se pintan', () => {
    const quieto = pinta((l) => { expect(destelloDorado(l, fuente, 1, true)).toBe(false); });
    expect(cuenta(quieto, (v) => v !== K)).toBe(0);
    AJUSTES.reducido = true;
    try {
      expect(cuenta(pinta((l) => destelloDorado(l, fuente, 1)), (v) => v !== K)).toBe(0);
      const tiro = pinta((l) => destelloDisparo(l, 100, 200, 40));
      expect(cuenta(tiro, (v) => (v & EMISIVO) !== 0)).toBe(0);
      expect(Math.min(...tiro.luz)).toBe(4);                              // tampoco toca la luz
    } finally { AJUSTES.reducido = false; }
    const normal = pinta((l) => destelloDisparo(l, 100, 200, 40));
    expect(cuenta(normal, (v) => (v & EMISIVO) !== 0)).toBeGreaterThan(20);
    expect(cuenta(pinta((l) => destelloDisparo(l, 100, 200, 300)), (v) => v !== K)).toBeGreaterThan(0);   // el humo
    expect(cuenta(pinta((l) => destelloDisparo(l, 100, 200, 600)), (v) => v !== K)).toBe(0);
  });
});

describe('efectos: niebla y pintura', () => {
  it('la niebla se abre alrededor de abreX y se disuelve al bajar la densidad', () => {
    const cerrada = pinta((l) => niebla(l, 100, 300, 0));
    const abierta = pinta((l) => niebla(l, 100, 300, 0, { abreX: 100, abre: 20 }));
    const enFranja = (l: Lienzo): number => {
      let n = 0;
      for (let y = 100; y < 300; y++) for (let x = 84; x <= 116; x++) if (l.pix[y * ANCHO + x] !== K) n++;
      return n;
    };
    expect(enFranja(cerrada)).toBeGreaterThan(500);
    expect(enFranja(abierta)).toBe(0);
    const densidades = [1, 5 / 6, 4 / 6, 3 / 6, 2 / 6, 1 / 6, 0].map((d) => cuenta(pinta((l) => niebla(l, 100, 300, 0, { densidad: d })), (v) => v !== K));
    for (let i = 1; i < densidades.length; i++) expect(densidades[i]).toBeLessThan(densidades[i - 1]);
    expect(densidades[6]).toBe(0);
    expect(cuenta(cerrada, (v) => (v & EMISIVO) !== 0)).toBe(0);
    for (let i = 0; i < 100 * ANCHO; i++) expect(cerrada.pix[i]).toBe(K);  // nada fuera de y0..y1
  });
  it('el verde avanza de lado a lado, no toca lo emisivo y luego se apaga', () => {
    const escena = (l: Lienzo): void => { rect(l, 0, 0, ANCHO, ALTO, 'j'); rect(l, 50, 50, 20, 20, emi('y')); rect(l, 100, 100, 30, 30, 'k'); };
    const J = idx('j'), H = idx('h');
    expect(pintarVerde(pinta(escena), 0)).toBe(0);
    const mitad = pinta((l) => { escena(l); pintarVerde(l, 0.5); });
    const nieveIzq = cuenta(mitad, () => false) + [...Array(ALTO).keys()].filter((y) => mitad.pix[y * ANCHO + 5] === J).length;
    expect(nieveIzq).toBe(0);                                               // la orilla izquierda ya es verde
    expect([...Array(ALTO).keys()].filter((y) => mitad.pix[y * ANCHO + 200] !== J).length).toBe(0);
    const todo = pinta((l) => { escena(l); pintarVerde(l, 1); });
    expect(cuenta(todo, (v) => v === J)).toBe(0);
    expect(cuenta(todo, (v) => v === H)).toBe(ANCHO * ALTO - 400 - 900);    // todo menos lo emisivo y lo negro
    expect(cuenta(todo, (v) => v === emi('y'))).toBe(400);
    const apagado = pinta((l) => { escena(l); pintarVerde(l, 1); apagarVerde(l, 260); });
    expect(cuenta(apagado, (v) => v === H)).toBe(0);
    // El borde es una brocha: no es una recta vertical.
    const bordes = new Set<number>();
    for (let y = 0; y < ALTO; y++) bordes.add(cerda(y));
    expect(bordes.size).toBeGreaterThan(8);
    expect(brocha(pinta(escena), -60)).toBe(0);
  });
});

describe('efectos: detalles dorados', () => {
  it('el filo de contraluz solo pinta el borde de lo dibujado después de filoAntes', () => {
    const l = pinta((q) => { rect(q, 0, 300, ANCHO, 100, 'j'); filoAntes(q); rect(q, 80, 200, 20, 40, 'e'); filoDorado(q, 1); });
    expect(cuenta(l, (v) => v === emi('y'))).toBe(40);                     // la columna derecha del rectángulo
    for (let y = 200; y < 240; y++) expect(l.pix[y * ANCHO + 99]).toBe(emi('y'));
    expect(l.pix[220 * ANCHO + 80]).toBe(idx('e'));
    const izq = pinta((q) => { filoAntes(q); rect(q, 80, 200, 20, 40, 'e'); filoDorado(q, -1, true); });
    expect(izq.pix[220 * ANCHO + 80]).toBe(emi('y'));
    expect(izq.pix[200 * ANCHO + 90]).toBe(emi('t'));
  });
  it('el resplandor late dos veces y la lazada gris no brilla', () => {
    expect(latido(0, 200)).toBe(0);
    expect(latido(200 + 126, 200)).toBeCloseTo(1, 1);
    expect(latido(200 + 700 + 126, 200)).toBeCloseTo(1, 1);
    expect(latido(200 + 1400, 200)).toBe(0);
    const brillo = (f: number): number => cuenta(pinta((l) => resplandorPecho(l, 100, 200, f)), (v) => (v & EMISIVO) !== 0);
    expect(brillo(0)).toBe(0);
    expect(brillo(1)).toBeGreaterThan(brillo(0.3));
    const dorada = pinta((l) => lazada(l, 100, 200, 0)), gris = pinta((l) => lazada(l, 100, 200, 0, { gris: true }));
    expect(cuenta(dorada, (v) => (v & EMISIVO) !== 0)).toBeGreaterThan(10);
    expect(cuenta(gris, (v) => (v & EMISIVO) !== 0)).toBe(0);
    expect(cuenta(gris, (v) => v !== K)).toBeGreaterThan(10);
    expect(cuenta(pinta((l) => lagrima(l, 100, 200, 0.5)), (v) => v !== K)).toBeGreaterThan(0);
    expect(cuenta(pinta((l) => lagrima(l, 100, 200, 1)), (v) => v !== K)).toBe(0);
  });
});
