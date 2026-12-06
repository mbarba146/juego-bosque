// Planos detalle, lote V11a: talla, olla, vaso, apretón y mano con corteza.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import * as apreton from '../../../src/cinematica/detalles/d_apreton';
import { CONEJO } from '../../../src/cinematica/detalles/d_conejo';
import { mano } from '../../../src/cinematica/detalles/d_mano';
import * as corteza from '../../../src/cinematica/detalles/d_mano_corteza';
import * as olla from '../../../src/cinematica/detalles/d_olla';
import * as talla from '../../../src/cinematica/detalles/d_talla';
import { ABIERTA } from '../../../src/cinematica/detalles/d_tipos';
import { tela } from '../../../src/cinematica/detalles/d_trazo';
import * as vaso from '../../../src/cinematica/detalles/d_vaso';

type Dibujo = (l: Lienzo, t: number) => void;
/** `reposo`: instantes en que nada está entrando o saliendo del cuadro (las manitas de P1.3 suben desde abajo). */
const DETALLES: Record<string, { dibujar: Dibujo; ms: number; reposo?: number[] }> = {
  talla: { dibujar: (l, t) => talla.dibujar(l, t), ms: 5000, reposo: [0, 300, 1250, 2300, 2800, 4300, 4700, 5000] },
  olla: { dibujar: (l, t) => olla.dibujar(l, t), ms: 3000 },
  vaso: { dibujar: (l, t) => vaso.dibujar(l, t), ms: 4000 },
  apreton: { dibujar: (l, t) => apreton.dibujar(l, t), ms: 6000 },
  corteza: { dibujar: (l, t) => corteza.dibujar(l, t), ms: 5000 },
};
const pinta = (f: (l: Lienzo) => void): Lienzo => { const l = crearLienzo(); limpiar(l); f(l); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const fila = (i: number): number => Math.floor(i / ANCHO);
const PIEL = ['s', 'r', 'm', 'w'].map(idx);

describe('detalles V11a: comunes', () => {
  for (const [nombre, d] of Object.entries(DETALLES)) {
    it(`${nombre}: pinta más del 60 %, es determinista y no usa amarillo que no sea emisivo`, () => {
      for (let i = 0; i <= 6; i++) {
        const t = (d.ms * i) / 6, a = pinta(l => d.dibujar(l, t)), b = pinta(l => d.dibujar(l, t));
        expect(cuenta(a, v => v !== 0) / a.pix.length, `${nombre} t=${t}`).toBeGreaterThan(0.6);
        expect(cuenta(a, (v, j) => v !== b.pix[j] || a.luz[j] !== b.luz[j])).toBe(0);
        expect(cuenta(a, v => v === idx('y')), `${nombre} t=${t}: y sin emisivo`).toBe(0);
      }
    });
    it(`${nombre}: lo esencial (piel, guante blanco, oro, agua) queda en la zona segura`, () => {
      const claves = [...PIEL, idx('x'), emi('y'), emi('x'), emi('Q')];
      for (const t of d.reposo ?? [0, 1, 2, 3, 4, 5, 6].map(i => (d.ms * i) / 6)) {
        const l = pinta(q => d.dibujar(q, t));
        expect(cuenta(l, (v, j) => claves.includes(v) && (fila(j) < SEGURA_Y0 || fila(j) > SEGURA_Y1))).toBe(0);
      }
    });
  }
  it('ningún archivo pasa de 200 líneas ni usa azar del sistema, fechas o texto', () => {
    const dir = join(__dirname, '../../../src/cinematica/detalles');
    for (const f of readdirSync(dir)) {
      const txt = readFileSync(join(dir, f), 'utf8');
      expect(txt.split('\n').length, f).toBeLessThanOrEqual(200);
      expect(/Math\.random|Date\.|fillText|performance\.now/.test(txt), f).toBe(false);
    }
  });
});

describe('MANO_LENADOR', () => {
  const { joven, vieja } = talla.MANO_LENADOR;
  it('joven y vieja son la misma mano: mismas medidas y la misma cicatriz; la vieja añade arrugas', () => {
    expect([vieja.ancho, vieja.palma, vieja.dedo, vieja.grosor]).toEqual([joven.ancho, joven.palma, joven.dedo, joven.grosor]);
    expect(vieja.cicatriz).toEqual(joven.cicatriz);
    expect(joven.cicatriz).not.toBeNull();
    expect([joven.arrugas, vieja.arrugas]).toEqual([false, true]);
  });
  it('es ancha, tiene cuatro dedos y pulgar separados, uñas, y la cicatriz cambia el dorso', () => {
    const con = tela(160, 130), sin = tela(160, 130);
    const a = mano(con, joven, ABIERTA, 30, 65, 0);
    mano(sin, { ...joven, cicatriz: null }, ABIERTA, 30, 65, 0);
    expect(joven.ancho).toBeGreaterThanOrEqual(44);
    // Una columna que cruza los cuatro dedos por la segunda falange encuentra cuatro tramos de piel separados.
    const x = Math.round(a.nudillos[1][0] + joven.ancho * 0.45);
    let tramos = 0, dentro = false;
    for (let y = 0; y < con.h; y++) {
      const piel = PIEL.includes(con.pix[y * con.w + x]);
      if (piel && !dentro) tramos++;
      dentro = piel;
    }
    expect(tramos).toBe(4);
    expect(a.pulgar[1]).toBeLessThan(a.nudillos[0][1] - 8);            // el pulgar se abre hacia un lado
    expect(con.pix.reduce((n, v) => n + (v === idx('w') ? 1 : 0), 0)).toBeGreaterThan(40);   // uñas y luz de nudillos
    const distintos = con.pix.reduce((n, v, i) => n + (v !== sin.pix[i] ? 1 : 0), 0);
    expect(distintos).toBeGreaterThan(30);
    expect(distintos).toBeLessThan(400);
  });
});

describe('detalles V11a: lo propio de cada uno', () => {
  it('talla: el conejo tiene dos orejas de frente; las virutas nacen en la punta solo mientras corta', () => {
    const c = CONEJO[3], y = 20;                             // una fila que cruza las orejas
    let tramos = 0, dentro = false;
    for (let x = 0; x < c.w; x++) { const hay = c.pix[y * c.w + x] !== 0; if (hay && !dentro) tramos++; dentro = hay; }
    expect(tramos).toBe(2);
    expect(talla.anclas(200).cae).toBe(true);
    expect(talla.anclas(3000).cae).toBe(false);
    const a0 = { ...talla.anclas(0).virutas }, a1 = { ...talla.anclas(400).virutas };
    expect(a1.y).toBeGreaterThan(a0.y + 10);                 // la navaja baja en su pasada
    expect(talla.anclas(4900).conejo.y).toBeGreaterThan(talla.anclas(0).conejo.y + 20);   // la entrega baja el conejo
  });
  it('olla: son dos vistas distintas y el cucharón se mueve', () => {
    const a = pinta(l => olla.dibujar(l, 0)), b = pinta(l => olla.dibujar(l, 380)), e = pinta(l => olla.dibujar(l, 2000));
    expect(cuenta(a, (v, i) => v !== b.pix[i])).toBeGreaterThan(300);
    expect(cuenta(a, (v, i) => v !== e.pix[i])).toBeGreaterThan(20000);
    expect(cuenta(pinta(l => olla.dibujar(l, 0, { vista: 'estante' })), (v, i) => v !== e.pix[i])).toBeLessThan(50);
  });
  it('vaso: el agua sube con el nivel y es el único azul claro', () => {
    const agua = (n: number): number => cuenta(pinta(l => vaso.dibujar(l, 1900, { nivel: n })), v => v === emi('Q') || v === emi('A'));
    expect(agua(0)).toBe(0);
    expect(agua(0.5)).toBeGreaterThan(300);
    expect(agua(1)).toBeGreaterThan(agua(0.5) * 1.7);
    expect(cuenta(pinta(l => vaso.dibujar(l, 3900)), v => v === idx('x'))).toBeGreaterThan(20);   // el puño blanco entra
  });
  it('apretón: el hilo es un solo trazo de la manga roja a la negra, con una vuelta a la muñeca; el brillo cambia de dueño al pasar la tercera luz', () => {
    const h = apreton.HILO_APRETON;
    expect(h[0][0]).toBeLessThan(40);
    for (let i = 1; i < h.length; i++) expect(Math.hypot(h[i][0] - h[i - 1][0], h[i][1] - h[i - 1][1]), `hilo ${i}`).toBeLessThan(4);   // continuo
    expect(h[h.length - 1][0]).toBeGreaterThan(195);
    let vueltas = 0;
    for (let i = 1; i < h.length; i++) if (h[i][2] && !h[i - 1][2]) vueltas++;
    expect(vueltas).toBe(2);                                  // la vuelta floja por detrás de la muñeca y la entrada en la manga
    const oro = (t: number, x0: number, x1: number): number =>
      cuenta(pinta(l => apreton.dibujar(l, t, { hilo: 0, luces: [] })), (v, i) => (v & EMISIVO) !== 0 && i % ANCHO >= x0 && i % ANCHO < x1);
    const T = apreton.TIEMPOS_APRETON;
    expect(oro(T.cambio - 100, 0, 40)).toBeGreaterThan(100);  // antes: brilla la manga del hombre…
    expect(oro(T.cambio - 100, 150, 207)).toBe(0);            // …y el puño blanco no
    expect(oro(T.cambio + 100, 0, 40)).toBe(0);               // después: al revés
    expect(oro(T.cambio + 100, 150, 207)).toBeGreaterThan(300);
    expect(cuenta(pinta(l => apreton.dibujar(l, 5500)), v => v === idx('d') || v === idx('e')) > 0).toBe(true);
    const a = apreton.ANCLAS;
    expect(a.lazada.y).toBeGreaterThan(a.muneca.y);           // el ojal cuelga bajo la muñeca
  });
  it('mano con corteza: la lazada es parte oro y parte gris, y las yemas son blancas', () => {
    const l = pinta(q => corteza.dibujar(q, 0, { gris: 0.5, corteza: 2 }));
    const esOro = (v: number): boolean => v === emi('y') || v === emi('t');
    const oro = cuenta(l, esOro), gris = cuenta(l, v => v === idx('i'));
    expect(oro).toBeGreaterThan(60);
    expect(gris).toBeGreaterThan(oro);                        // el ojal y la punta ya son grises
    expect(cuenta(pinta(q => corteza.dibujar(q, 0, { gris: 1 })), esOro)).toBe(0);
    // La corteza va emisiva (no se tiñe con el gris del ambiente); con `gris: 1` no queda oro que confunda la cuenta.
    const blancas = (c: number): number => cuenta(pinta(q => corteza.dibujar(q, 0, { corteza: c, gris: 1 })), v => v === emi('x'));
    expect(blancas(2)).toBeGreaterThan(blancas(0) * 1.5);
  });
});
