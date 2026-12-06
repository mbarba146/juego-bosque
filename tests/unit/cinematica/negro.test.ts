// Encargo V06: el hombre de negro. Reglas de design/v3b/arte/guia.md y de V06-hombre-de-negro.md, medidas.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { trazaCaballero } from '../../../src/cinematica/personajes/negro_caballero';
import { EMISIVO } from '../../../src/cinematica/nucleo/tipos';
import {
  ancla, ASTAS, BRASA, brasa, caballero, disolver, ESTIRON, hambriento, POSES_CABALLERO, POSES_HAMBRIENTO,
  sombraAstas, sombraSube, type Pose,
} from '../../../src/cinematica/personajes/negro';

function cuenta(p: Pose): Record<string, number> {
  const n: Record<string, number> = { total: 0 };
  for (const fila of p.m) for (const c of fila) { if (c === '.') continue; n[c] = (n[c] ?? 0) + 1; n.total++; }
  return n;
}
const alto = (p: Pose): number => p.m.filter((f) => /[^.]/.test(f)).length;
const ancho = (p: Pose): number => p.m[0].length;
const pintados = (pix: Uint8Array): number => pix.reduce((a, v) => a + (v ? 1 : 0), 0);
const GESTOS = ['senala_abajo', 'senala_fondo', 'palma_pecho', 'ofrece'];

describe('el caballero (poderoso)', () => {
  it('cada pose es k ≥ 80 %, p ≤ 10 %, y solo usa k, p, a y x', () => {
    for (const [nombre, p] of Object.entries(POSES_CABALLERO)) {
      const n = cuenta(p);
      expect((n.k ?? 0) / n.total, `${nombre}: k`).toBeGreaterThanOrEqual(0.8);
      expect((n.p ?? 0) / n.total, `${nombre}: p`).toBeLessThanOrEqual(0.1);
      expect(Object.keys(n).filter((c) => !['total', 'k', 'p', 'a', 'x'].includes(c)), nombre).toEqual([]);
    }
  });
  it('de pie mide 96 de alto, cabe en 44 de ancho y pasa de vez y media al leñador (60)', () => {
    const p = POSES_CABALLERO.de_pie;
    expect(alto(p)).toBe(96);
    expect(ancho(p)).toBeLessThanOrEqual(44);
    expect(alto(p)).toBeGreaterThan(60 * 1.5);
    expect(p.ay).toBe(p.m.length - 1);
  });
  it('sentado queda más bajo que el leñador de pie (P3.4)', () => {
    for (const n of ['sentado', 'sentado_vaso', ...GESTOS]) expect(alto(POSES_CABALLERO[n]), n).toBeLessThan(60);
  });
  it('lleva cara, cuello y puños claros; la sonrisa solo en `ofrece`', () => {
    expect(cuenta(POSES_CABALLERO.de_pie).a).toBeGreaterThan(60);
    expect(cuenta(POSES_CABALLERO.de_pie).x).toBeGreaterThan(8);
    const cara = (sonrisa: boolean): number => cuenta(trazaCaballero({ sent: 1, inc: 16, cab: 4, mira: 1, sonrisa })).a;
    expect(cara(false) - cara(true)).toBe(5);                       // la sonrisa son 5 px `k` sobre la cara
  });
  it('los cuatro gestos del trato se distinguen solo por el contorno', () => {
    const l = crearLienzo(), siluetas = GESTOS.map((g) => { limpiar(l, 0, 4); caballero(l, g, 60, 200); return l.pix.map((v) => (v ? 1 : 0)); });
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
      let distintos = 0;
      for (let i = 0; i < siluetas[a].length; i++) if (siluetas[a][i] !== siluetas[b][i]) distintos++;
      expect(distintos, `${GESTOS[a]} vs ${GESTOS[b]}`).toBeGreaterThan(70);
    }
  });
  it('P6.4: tiritar, beber y compuesto comparten pies y asiento', () => {
    const base = POSES_CABALLERO.sentado_vaso, suela = (p: Pose): string => p.m[p.ay].slice(p.ax - 4, p.ax + 10);
    for (const n of ['tirita_a', 'tirita_b', 'bebe']) {
      const p = POSES_CABALLERO[n];
      expect(suela(p), n).toBe(suela(base));
      expect(ancla(p, 'asiento', 0, 0).slice(), n).toEqual(ancla(base, 'asiento', 0, 0).slice());
    }
    expect(alto(POSES_CABALLERO.tirita_a)).toBeLessThan(alto(base));
  });
  it('el estirón sube paso a paso hasta la altura completa', () => {
    const h = ESTIRON.map(alto);
    for (let i = 1; i < h.length; i++) expect(h[i]).toBeGreaterThan(h[i - 1]);
    expect(h[4]).toBe(96);
  });
});

describe('el hambriento (débil)', () => {
  it('cada pose, en sus tres trajes, es k y p más la cara pálida (V15 R10): k ≥ 80 %, p ≤ 10 %, claro ≤ 10 %', () => {
    for (const [nombre, tres] of Object.entries(POSES_HAMBRIENTO)) for (const p of tres) {
      const n = cuenta(p);
      expect(Object.keys(n).filter((c) => !['total', 'k', 'p', 'a'].includes(c)), nombre).toEqual([]);
      expect((n.a ?? 0) / n.total, `${nombre}: a`).toBeLessThanOrEqual(0.1);
      expect(n.k / n.total, `${nombre}: k`).toBeGreaterThanOrEqual(0.8);
      expect((n.p ?? 0) / n.total, `${nombre}: p`).toBeLessThanOrEqual(0.1);
    }
  });
  it('cabe en 52 de alto y siempre queda por debajo del leñador', () => {
    for (const [nombre, tres] of Object.entries(POSES_HAMBRIENTO)) expect(alto(tres[0]), nombre).toBeLessThanOrEqual(52);
    expect(alto(POSES_HAMBRIENTO.encorvado[2])).toBeLessThan(60);
    expect(alto(POSES_HAMBRIENTO.rodillas_a[2])).toBeLessThan(alto(POSES_CABALLERO.de_pie) / 2);
  });
  it('el traje se gasta: impecable > gastado > harapos en píxeles, y el contorno se rompe', () => {
    const [a, b, c] = POSES_HAMBRIENTO.rodillas_a.map((p) => cuenta(p).total);
    expect(a).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(c);
    expect(c).toBeLessThan(a * 0.9);
  });
  it('están las poses que pide el guion', () => {
    const pide = ['rodillas_a', 'rodillas_b', 'gatas_6', 'cae_3', 'plato', 'come_5', 'lame_3', 'sopla_3', 'jala_3', 'aprieta_b',
      'retuerce_b', 'desploma_3', 'tira_4', 'cabeza_caida', 'suplica_3', 'pecho_abierto'];
    for (const n of pide) expect(POSES_HAMBRIENTO[n], n).toBeDefined();
    for (const n of ['bebe', 'tirita_a', 'tirita_b', 'reverencia_3', 'dedo', 'beber', 'sentarse_2', 'sale_2']) expect(POSES_CABALLERO[n], n).toBeDefined();
    expect(() => hambriento(crearLienzo(), 'no_existe', 0, 0)).toThrow();
  });
  it('la mano que suplica repite la mano tendida: antebrazo horizontal y palma más allá del cuerpo', () => {
    const s = POSES_HAMBRIENTO.suplica_3[2], fila = s.m[ancla(s, 'mano', s.ax, s.ay)[1]];
    expect(fila.lastIndexOf('k') - ancla(s, 'mano', s.ax, s.ay)[0]).toBeGreaterThanOrEqual(6);
  });
});

describe('brasa, astas y deshacerse', () => {
  const y = idx('y'), l = crearLienzo();
  it('la brasa es emisiva, y el amarillo solo existe en la brasa viva', () => {
    for (const estado of [BRASA.apagada, BRASA.baja, BRASA.media, BRASA.viva]) {
      limpiar(l, 0, 4);
      const p = hambriento(l, 'rodillas_a', 100, 300, { brasa: estado, t: 0 });
      const c = ancla(p, 'pecho', 100, 300);
      let emisivos = 0, amarillos = 0, fuera = 0;
      l.pix.forEach((v, i) => {
        if (v & EMISIVO) { emisivos++; if (Math.abs((i % 207) - c[0]) > 4 || Math.abs(Math.floor(i / 207) - c[1]) > 4) fuera++; }
        if ((v & 127) === y) amarillos++;
      });
      expect(emisivos > 0, `estado ${estado}`).toBe(estado > 0);
      expect(amarillos > 0, `estado ${estado}`).toBe(estado === BRASA.viva);
      expect(fuera).toBe(0);
    }
    limpiar(l, 0, 4); hambriento(l, 'rodillas_a', 100, 300);
    expect(l.pix.some((v) => (v & EMISIVO) !== 0 || (v & 127) === y)).toBe(false);   // sin pedirla, traje cerrado
  });
  it('la brasa baja late: encendida al principio del periodo, rescoldo después', () => {
    const emis = (t: number): number => { limpiar(l, 0, 4); brasa(l, 50, 50, BRASA.baja, t, 700); return l.pix.filter((v) => v & EMISIVO).length; };
    expect(emis(100)).toBeGreaterThan(emis(500));
    expect(emis(500)).toBeGreaterThan(0);
  });
  it('disolver: el paso 0 es la pose entera y el paso 8 no deja ni un píxel', () => {
    for (const modo of ['humo', 'ceniza'] as const) {
      const cuantos = [0, 2, 4, 6, 8].map((n) => { limpiar(l, 0, 4); disolver(l, POSES_CABALLERO.sale_2, 100, 300, n, modo); return pintados(l.pix); });
      expect(cuantos[0]).toBe(cuenta(POSES_CABALLERO.sale_2).total);
      expect(cuantos[4]).toBe(0);
      for (let i = 1; i < 5; i++) expect(cuantos[i], `${modo} paso ${i * 2}`).toBeLessThan(cuantos[i - 1]);
    }
  });
  it('es determinista: el mismo paso pinta lo mismo', () => {
    const a = crearLienzo(), b = crearLienzo();
    for (const lz of [a, b]) { limpiar(lz, 0, 4); disolver(lz, POSES_HAMBRIENTO.pecho_abierto[2], 90, 200, 5, 'ceniza', -1); sombraSube(lz, 40, 400, 4); brasa(lz, 150, 100, 3, 1234); }
    expect(Array.from(a.pix)).toEqual(Array.from(b.pix));
  });
  it('las astas crecen en 5 pasos y solo bajan la luz', () => {
    const tam = ASTAS.map((p) => cuenta(p).total);
    for (let i = 2; i <= 5; i++) expect(tam[i]).toBeGreaterThan(tam[i - 1]);
    limpiar(l, 'm', 4); sombraAstas(l, 0, 100, 200);
    expect(l.luz.every((v) => v === 4)).toBe(true);
    sombraAstas(l, 5, 100, 200, 2);
    expect(l.luz.some((v) => v < 4)).toBe(true);
    expect(l.luz.every((v) => v <= 4)).toBe(true);
    expect(pintados(l.pix)).toBe(207 * 448);
  });
  it('el filo de luz pinta 1 px solo del lado pedido', () => {
    limpiar(l, 0, 4); caballero(l, 'de_pie', 100, 300, { filo: 1, filoClave: 'd' });
    const d = idx('d'), xs: number[] = [];
    l.pix.forEach((v, i) => { if (v === d) xs.push(i % 207); });
    expect(xs.length).toBeGreaterThan(60);
    l.pix.forEach((v, i) => { if (v === d) expect(l.pix[i + 1]).toBe(0); });
  });
});
