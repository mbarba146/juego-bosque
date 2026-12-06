// El purgatorio de la cinemática (encargo V09): anclajes, lo pintado (periódico) frente a lo real, la niebla
// en sus dos modos y los estados de cada escenario.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { emi, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ALTO, ANCHO, EMISIVO, SEGURA_Y0, SEGURA_Y1, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import {
  afuera, bosqueAdentro, CAM_LINDE, CAM_PUESTO, claro, CONEJO, ESCOPETA, FICHAS, FILA, FILA_L, flores, fondoPuesto,
  GRUA, HOGAR_PUESTO, HORIZONTE, linde, LISTON, MANCHA, MANCHA_M, MOSTRADOR, MOSTRADOR_L, NIEBLA_X, PERIODO, PISO,
  POSTE, POSTE_L, puesto, puestoLejos, RADIO_CLARO, SENDA_SUR_Y, TRAVELLING, TUMBA, VIAJE, type EstadoLinde,
} from '../../../src/cinematica/escenarios/purgatorio';

const pinta = (f: (l: Lienzo) => void, camX = 0, camY = 0): Lienzo => {
  const l = crearLienzo(); limpiar(l); l.cam.x = camX; l.cam.y = camY; f(l); l.cam.x = 0; l.cam.y = 0; return l;
};
const cubierto = (l: Lienzo): number => l.pix.reduce((n, v) => n + (v ? 1 : 0), 0) / l.pix.length;
function cuenta(l: Lienzo, x: number, y: number, w: number, h: number, si: (v: number) => boolean): number {
  let n = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (si(l.pix[j * ANCHO + i])) n++;
  return n;
}
const distintos = (a: Lienzo, b: Lienzo): number => a.pix.reduce((n, v, i) => n + (v !== b.pix[i] ? 1 : 0), 0);
/** Píxeles que no coinciden con los que están `paso` px a su derecha, en las filas y0..y1. */
function desfase(l: Lienzo, paso: number, y0: number, y1: number, x1 = ANCHO): number {
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = 0; x + paso < x1; x++) if (l.pix[y * ANCHO + x] !== l.pix[y * ANCHO + x + paso]) n++;
  return n;
}
const K = idx('k'), J = idx('j'), A = idx('a');
const esNiebla = (v: number): boolean => v === J || v === A;

describe('purgatorio: anclajes', () => {
  it('caen en la zona segura y lejos de los lados (cada uno con la cámara de su plano)', () => {
    const puntos: Record<string, { x: number; y: number }> = {
      POSTE: { x: POSTE.x - CAM_PUESTO, y: POSTE.y }, CONEJO: { x: CONEJO.x - CAM_PUESTO, y: CONEJO.y },
      MOSTRADOR: { x: MOSTRADOR.x - CAM_PUESTO, y: MOSTRADOR.y }, HOGAR: { x: HOGAR_PUESTO.x - 190, y: HOGAR_PUESTO.y },
      NIEBLA: { x: NIEBLA_X - CAM_LINDE, y: PISO }, MANCHA, MANCHA_M, TUMBA, POSTE_L, MOSTRADOR_L,
      SENDA_SUR: { x: 103, y: SENDA_SUR_Y }, LISTON: { x: LISTON.x, y: LISTON.y - 251 }, ESCOPETA,
    };
    FILA.forEach((f, i) => { puntos[`FILA${i}`] = { x: f.x - 190, y: f.y }; });
    FILA_L.forEach((f, i) => { puntos[`FILA_L${i}`] = f; });
    for (const [nombre, p] of Object.entries(puntos)) {
      expect(p.y, nombre).toBeGreaterThanOrEqual(SEGURA_Y0);
      expect(p.y, nombre).toBeLessThanOrEqual(SEGURA_Y1);
      expect(p.x, nombre).toBeGreaterThanOrEqual(6);
      expect(p.x, nombre).toBeLessThanOrEqual(ANCHO - 6);
    }
  });
  it('la fila son seis, en orden hacia la niebla y sin entrar en ella; el travelling mide 160 px', () => {
    expect(FILA).toHaveLength(6);
    for (let i = 1; i < 6; i++) expect(FILA[i].x - FILA[i - 1].x).toBe(FILA[1].x - FILA[0].x);
    expect(FILA[5].x + 18).toBeLessThanOrEqual(NIEBLA_X + 4);
    expect(FILA[0].x).toBeGreaterThan(MOSTRADOR.x + 42);
    expect(TRAVELLING.a - TRAVELLING.de).toBe(160);
  });
});

describe('purgatorio: pintado frente a real', () => {
  it('el fondo del puesto se repite cada PERIODO px exactos, y no con otros pasos', () => {
    const l = pinta(lz => fondoPuesto(lz));
    expect(desfase(l, PERIODO, 0, HORIZONTE)).toBe(0);
    expect(desfase(l, PERIODO * 2, 0, HORIZONTE)).toBe(0);
    for (const paso of [PERIODO - 1, PERIODO + 1, 40]) expect(desfase(l, paso, 0, HORIZONTE), `paso ${paso}`).toBeGreaterThan(2000);
    const nieve = pinta(lz => fondoPuesto(lz, 'nieve'));
    expect(desfase(nieve, PERIODO, 0, HORIZONTE)).toBe(0);
  });
  it('el afuera no se repite con ningún paso, ni en M ni en L', () => {
    for (const escala of ['M', 'L'] as const) {
      const l = pinta(lz => afuera(lz, { t: 0, escala }));
      for (let paso = 8; paso <= 104; paso += 4) expect(desfase(l, paso, 200, 400), `${escala} ${paso}`).toBeGreaterThan(1500);
    }
  });
  it('el puesto no lleva ningún píxel emisivo (el ambiente lo elige el ensamblador por franja)', () => {
    for (const m of [0, 1, 2, 3]) {
      const l = pinta(lz => puesto(lz, { t: 0, mostrador: m, rayas: 20, troncos: m === 3 }), CAM_PUESTO);
      expect(cuenta(l, 0, 0, ANCHO, ALTO, v => (v & EMISIVO) !== 0), `estado ${m}`).toBe(0);
    }
  });
});

describe('purgatorio: el puesto', () => {
  it('cada estado del mostrador añade dibujo, y pinta más del 70 %', () => {
    const e = [0, 1, 2, 3].map(m => pinta(lz => puesto(lz, { t: 0, mostrador: m }), CAM_PUESTO));
    for (let m = 0; m < 4; m++) expect(cubierto(e[m]), `estado ${m}`).toBeGreaterThan(0.7);
    for (let m = 1; m < 4; m++) expect(distintos(e[m], e[m - 1]), `estado ${m}`).toBeGreaterThan(60);
    // el toldo es rojo y crema: solo existe desde el estado 2
    const rojo = (l: Lienzo): number => cuenta(l, 100, 250, 100, 20, v => v === idx('e'));
    expect(rojo(e[1])).toBe(0);
    expect(rojo(e[2])).toBeGreaterThan(300);
  });
  it('las rayas del poste se tallan de una en una hasta veinticinco (V15 B5: la quinta, en `p`)', () => {
    const P_ = idx('p');
    const negro = (n: number): number => cuenta(pinta(lz => puesto(lz, { t: 0, rayas: n }), CAM_PUESTO), POSTE.x - CAM_PUESTO - 6, POSTE.y - 50, 13, 46, v => v === K || v === P_);
    let antes = negro(0);
    expect(antes).toBe(0);
    for (let n = 1; n <= 25; n++) { const ahora = negro(n); expect(ahora, `raya ${n}`).toBeGreaterThan(antes); antes = ahora; }
    expect(negro(30)).toBe(antes);
  });
  it('el travelling mueve las tres capas a distinta velocidad', () => {
    const a = pinta(lz => puesto(lz, { t: 0 }), TRAVELLING.de), b = pinta(lz => puesto(lz, { t: 0 }), TRAVELLING.de + PERIODO);
    // tras avanzar un periodo, la capa cercana coincide consigo misma pero las de atrás no: el cuadro cambia
    expect(distintos(a, b)).toBeGreaterThan(3000);
    expect(cubierto(pinta(lz => puesto(lz, { t: 0, mostrador: 3 }), TRAVELLING.a))).toBeGreaterThan(0.7);
  });
  it('de lejos: tres tamaños, bosque clonado y más del 70 %', () => {
    const e = [1, 2, 3].map(m => pinta(lz => puestoLejos(lz, { t: 0, mostrador: m, rayas: 20 })));
    for (const l of e) { expect(cubierto(l)).toBeGreaterThan(0.7); expect(desfase(l, 48, 0, 250, 188)).toBe(0); }
    expect(distintos(e[0], e[1])).toBeGreaterThan(300);
    expect(distintos(e[1], e[2])).toBeGreaterThan(100);
  });
});

describe('purgatorio: la niebla', () => {
  const con = (e: Partial<EstadoLinde>): Lienzo => pinta(lz => linde(lz, { t: 0, ...e }), CAM_LINDE);
  const borde = NIEBLA_X - CAM_LINDE;
  it('`pared` es opaca y recta: tras el borde no asoma nada del bosque, y no cambia con el tiempo', () => {
    const l = con({ niebla: 'pared' });
    expect(cuenta(l, borde + 30, 0, ANCHO - borde - 30, ALTO, v => !esNiebla(v))).toBe(0);
    expect(cuenta(l, 0, 0, borde, ALTO, esNiebla)).toBeLessThan(200);
    expect(distintos(l, pinta(lz => linde(lz, { t: 5000, niebla: 'pared' }), CAM_LINDE))).toBe(0);
  });
  it('`vaho` deja ver el bosque detrás, se mueve y se aparta más cuanto más se le pide', () => {
    const cerrada = con({ niebla: 'vaho' });
    const w = ANCHO - borde - 30, total = w * ALTO;
    const velo = cuenta(cerrada, borde + 30, 0, w, ALTO, esNiebla) / total;
    expect(velo).toBeGreaterThan(0.25);
    expect(velo).toBeLessThan(0.7);
    expect(distintos(cerrada, pinta(lz => linde(lz, { t: 900, niebla: 'vaho' }), CAM_LINDE))).toBeGreaterThan(200);
    const q = { x: NIEBLA_X + 24, y: PISO, w: 26 };
    const enHueco = (abre: number): number => cuenta(con({ niebla: 'vaho', abre, quien: q }), q.x - CAM_LINDE - 13, PISO - 60, 26, 60, esNiebla);
    expect(enHueco(0)).toBeGreaterThan(300);
    expect(enHueco(12)).toBe(0);
    const total12 = cuenta(con({ niebla: 'vaho', abre: 12, quien: q }), borde, 0, ANCHO - borde, ALTO, esNiebla);
    const total20 = cuenta(con({ niebla: 'vaho', abre: 20, quien: q }), borde, 0, ANCHO - borde, ALTO, esNiebla);
    expect(total20).toBeLessThan(total12);
    expect(cuenta(con({ niebla: 'vaho', disuelve: 1 }), 0, 0, ANCHO, ALTO, esNiebla)).toBeLessThan(cuenta(cerrada, 0, 0, ANCHO, ALTO, esNiebla) / 3);
  });
});

describe('purgatorio: afuera, bosque adentro y claro', () => {
  it('el afuera pinta más del 70 % en M, en L y a lo largo de la grúa; las flores abren en 4 pasos', () => {
    expect(cubierto(pinta(lz => afuera(lz, { t: 0 })))).toBeGreaterThan(0.7);
    for (const y of [0, GRUA / 2, GRUA]) expect(cubierto(pinta(lz => afuera(lz, { t: 0, escala: 'L' }), 0, y)), `grúa ${y}`).toBeGreaterThan(0.7);
    const base = pinta(lz => afuera(lz, { t: 0, escala: 'L', flores: 0 }));
    let antes = 0;
    for (let n = 1; n <= 4; n++) {
      const ahora = distintos(base, pinta(lz => afuera(lz, { t: 0, escala: 'L', flores: n })));
      expect(ahora, `paso ${n}`).toBeGreaterThan(antes); antes = ahora;
    }
    const sola = pinta(lz => flores(lz, 100, 300, 4));
    expect(cuenta(sola, 60, 280, 80, 40, v => v !== 0)).toBeGreaterThan(60);
  });
  it('bosque adentro: tres tramos distintos, con el listón emisivo y la escopeta, y más del 70 %', () => {
    const tramos = [VIAJE.de, 251, VIAJE.a].map(y => pinta(lz => bosqueAdentro(lz), 0, y));
    for (const l of tramos) expect(cubierto(l)).toBeGreaterThan(0.7);
    const de = (l: Lienzo, c: string): number => cuenta(l, 0, 0, ANCHO, ALTO, v => v === idx(c)) / l.pix.length;
    expect(de(tramos[0], 'h')).toBeGreaterThan(0.3);            // verde
    expect(de(tramos[2], 'j')).toBeGreaterThan(0.3);            // nieve
    expect(de(tramos[1], 'l')).toBeGreaterThan(0.25);           // viejo
    expect(cuenta(tramos[1], 0, 0, ANCHO, ALTO, v => v === emi('y'))).toBeGreaterThan(20);
    expect(cuenta(tramos[0], 0, 0, ANCHO, ALTO, v => v === emi('y'))).toBe(0);
    expect(cuenta(tramos[2], ESCOPETA.x - 6, ESCOPETA.y - VIAJE.a, 16, 28, v => v === K)).toBeGreaterThan(40);
    // el verde es una rejilla: cada fila de árboles es igual a la siguiente, 50 px más abajo
    const verde = pinta(lz => bosqueAdentro(lz), 0, VIAJE.de + 40);
    let iguales = 0;
    for (let y = 200; y < 300; y++) for (let x = 0; x < 70; x++) if (verde.pix[y * ANCHO + x] === verde.pix[(y + 50) * ANCHO + x]) iguales++;
    expect(iguales / 7000).toBeGreaterThan(0.93);
  });
  it('el claro: ningún árbol entra en el círculo, la mancha está en su centro, y las dos vistas pintan más del 70 %', () => {
    const vacio = pinta(lz => claro(lz, { centro: 'nada' })), mancha = pinta(lz => claro(lz));
    let dentro = 0;
    for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
      if (Math.hypot(x - MANCHA.x + 0.5, y - MANCHA.y + 0.5) < RADIO_CLARO - 1 && vacio.pix[y * ANCHO + x] === K) dentro++;
    }
    expect(dentro).toBe(0);
    expect(cuenta(vacio, 0, 0, ANCHO, ALTO, v => v === K)).toBeGreaterThan(500);
    expect(cuenta(mancha, MANCHA.x - 10, MANCHA.y - 10, 20, 20, v => v === idx('i'))).toBeGreaterThan(40);
    expect(cuenta(vacio, MANCHA.x - 10, MANCHA.y - 10, 20, 20, v => v === idx('i'))).toBe(0);
    expect(distintos(mancha, pinta(lz => claro(lz, { centro: 'lena' })))).toBeGreaterThan(40);
    for (const centro of ['nada', 'lena', 'mancha'] as const) {
      expect(cubierto(pinta(lz => claro(lz, { vista: 'M', centro })))).toBeGreaterThan(0.7);
      expect(cubierto(pinta(lz => claro(lz, { centro })))).toBeGreaterThan(0.7);
    }
    const m = pinta(lz => claro(lz, { vista: 'M' }));
    expect(cuenta(m, MANCHA_M.x - 30, MANCHA_M.y - 6, 60, 12, v => v === idx('q') || v === idx('i'))).toBeGreaterThan(350);
  });
  it('todas las fichas se pintan sin fallar y son deterministas', () => {
    for (const [nombre, ficha] of Object.entries(FICHAS)) {
      for (const t of [0, 1, 2, 3]) {
        const a = pinta(lz => ficha(lz, t)), b = pinta(lz => ficha(lz, t));
        expect(distintos(a, b), `${nombre} ${t}`).toBe(0);
        expect(cubierto(a), `${nombre} ${t}`).toBeGreaterThan(0.7);
      }
    }
  });
});
