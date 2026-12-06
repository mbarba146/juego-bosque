// Encargo V07: el elenco menor (venado, gente gris, árbol con cara, objetos y escala L), medido.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar, sprite } from '../../../src/cinematica/nucleo/bufer';
import { CLAVES, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { EMISIVO, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import { poste } from '../../../src/cinematica/escenarios/puesto_piezas';
import { alma, ALMAS, anclasAlma, hiloGris, lazadaCae, POSES_ALMA, QUIENES } from '../../../src/cinematica/personajes/almas';
import { ESTILOS } from '../../../src/cinematica/personajes/almas_cuerpos';
import { almaRaiz, PERSONA_A_ARBOL, RAICES } from '../../../src/cinematica/personajes/almas_raiz';
import { ARBOL_CARA, ARBOL_FONDO, ARBOL_SOMBRERO, arbolCara } from '../../../src/cinematica/personajes/arbol_cara';
import { FICHAS } from '../../../src/cinematica/personajes/elenco_fichas';
import { GRIS_L, lejos, LEJOS, NOMBRES_LEJOS } from '../../../src/cinematica/personajes/lejos';
import { CONEJO_DIBUJO, CONEJO_MADERA, PAJARO } from '../../../src/cinematica/personajes/objetos';
import { OBJETOS, objeto, posteRayas, rayas } from '../../../src/cinematica/personajes/objetos_2';
import { ASTAS_VENADO, ESPETON, VENADO, venado } from '../../../src/cinematica/personajes/venado';
import { CONEJO_A } from '../../../src/render/sprites';

const claves = (m: string[]): Set<string> => new Set(m.join('').replace(/\./g, ''));
const cuenta = (m: string[], cs: string): number => [...m.join('')].filter((c) => cs.includes(c)).length;
const pintados = (l: Lienzo): number => l.pix.reduce((a, v) => a + (v ? 1 : 0), 0);
const deClave = (l: Lienzo, c: string): number => l.pix.reduce((a, v) => a + ((v & 127) === idx(c) ? 1 : 0), 0);
const lienzo = (): Lienzo => { const l = crearLienzo(); limpiar(l, 0, 4); return l; };
const GRISES = 'iaGzFDq';

describe('la gente gris', () => {
  it('solo usa i a G z F D y q en los ojos: ningún color vivo, ni contorno negro', () => {
    for (const q of QUIENES) for (const p of POSES_ALMA) ALMAS[q][p].forEach((c, i) => {
      expect([...claves(c.m)].filter((k) => !GRISES.includes(k)), `${q} ${p}[${i}]`).toEqual([]);
      expect(cuenta(c.m, 'q'), `${q} ${p}[${i}]: ojos`).toBe(2);
    });
  });
  it('los tres cuerpos caben en 36 × 58 de pie (el ala del sombrero sale 2 px) y el muchacho es el más bajo', () => {
    for (const q of QUIENES) {
      const c = ALMAS[q].de_pie[0];
      expect(c.m[0].length, q).toBeLessThanOrEqual(38);
      expect(c.m.length, q).toBeLessThanOrEqual(60);
    }
    expect(ALMAS.muchacho.de_pie[0].m.length).toBeLessThan(ALMAS.panoleta.de_pie[0].m.length);
  });
  it('el gesto común es el mismo en los tres, cuadro por cuadro: la muñeca cae igual respecto al hombro', () => {
    expect(ALMAS.sombrero.gesto).toHaveLength(4);
    for (let i = 0; i < 4; i++) {
      const pos = QUIENES.map((q) => { const c = ALMAS[q].gesto[i], e = ESTILOS[q]; return [c.muneca[0], c.muneca[1] + e.cad + e.torso]; });
      expect(pos[1], `cuadro ${i}`).toEqual(pos[0]);
      expect(pos[2], `cuadro ${i}`).toEqual(pos[0]);
    }
    const alarga = ALMAS.sombrero.gesto[2].muneca[0], descansa = ALMAS.sombrero.gesto[0].muneca[0];
    expect(alarga - descansa).toBeGreaterThanOrEqual(8);
  });
  it('poses: caminar 8, moneda 4, volver 2 (la cabeza se voltea), jalada 2 (la muñeca va por delante)', () => {
    for (const q of QUIENES) {
      const t = ALMAS[q];
      expect([t.caminar.length, t.moneda.length, t.volver.length, t.jalada.length, t.de_pie.length]).toEqual([8, 4, 2, 2, 2]);
      expect(t.volver[1].m.slice(0, 12)).not.toEqual(t.volver[0].m.slice(0, 12));
      expect(t.jalada[1].muneca[0]).toBeGreaterThan(t.de_pie[0].muneca[0] + 8);
    }
  });
  it('los pies se deshacen (menos píxeles que entera), lleva lazada gris y nada es emisivo', () => {
    const a = lienzo(), b = lienzo(), c = lienzo();
    alma(a, 'sombrero', 100, 300, { pies: 'enteros', lazada: false });
    alma(b, 'sombrero', 100, 300, { lazada: false });
    alma(c, 'sombrero', 100, 300);
    expect(pintados(b)).toBeLessThan(pintados(a) - 40);
    for (let y = 0; y < 289; y++) for (let x = 0; x < 207; x++) expect(b.pix[y * 207 + x]).toBe(a.pix[y * 207 + x]);
    const m = anclasAlma('sombrero', 100, 300), aro = (m.munecaY - 3) * 207 + m.munecaX - 1;   // V15 B6: el aro, en la manga sobre la muñeca
    expect(c.pix[aro] & 127).toBe(idx('a'));
    expect(b.pix[aro]).not.toBe(c.pix[aro]);
    hiloGris(c, m.munecaX, m.munecaY, m.munecaX - 80, m.munecaY + 6); lazadaCae(c, 150, 260, 2, 300);
    expect(c.pix.some((v) => (v & EMISIVO) !== 0)).toBe(false);
    expect(c.pix.every((v) => v === 0 || GRISES.includes(CLAVES[(v & 127) - 1]))).toBe(true);
  });
  it('el hilo se pierde: el tramo lejano tiene menos puntos que el cercano', () => {
    const l = lienzo();
    hiloGris(l, 180, 200, 20, 200, 0);
    const tramo = (x0: number, x1: number): number => { let n = 0; for (let x = x0; x < x1; x++) if (l.pix[200 * 207 + x]) n++; return n; };
    expect(tramo(140, 180)).toBe(40);
    expect(tramo(20, 60)).toBeLessThan(25);
  });
});

describe('el alma que echa raíces y el árbol con cara', () => {
  it('7 pasos de 64 × 140; la madera crece paso a paso y al final no queda nada de la persona', () => {
    expect(PERSONA_A_ARBOL).toHaveLength(7);
    const madera = PERSONA_A_ARBOL.map((p) => cuenta(p.m, 'CxD'));
    PERSONA_A_ARBOL.forEach((p) => expect([p.m[0].length, p.m.length]).toEqual([64, 140]));
    for (let i = 1; i <= 5; i++) expect(madera[i], `paso ${i}`).toBeGreaterThan(madera[i - 1]);
    expect(cuenta(PERSONA_A_ARBOL[0].m, 'zFq')).toBeGreaterThan(100);
    for (const n of [4, 5, 6]) expect(cuenta(PERSONA_A_ARBOL[n].m, 'zFqia'), `paso ${n}`).toBe(0);
    expect(cuenta(PERSONA_A_ARBOL[6].m, 'p')).toBeGreaterThan(cuenta(PERSONA_A_ARBOL[5].m, 'p') + 30);   // abre los ojos
    expect(PERSONA_A_ARBOL[6].m).toEqual(ARBOL_SOMBRERO.m);
    expect(RAICES.map((r) => cuenta(r.m, 'CxD'))).toEqual([...RAICES.map((r) => cuenta(r.m, 'CxD'))].sort((a, b) => a - b));
  });
  it('el encadenado con decimales no salta: 2,5 pinta algo entre el 2 y el 3', () => {
    const a = lienzo(), b = lienzo(), c = lienzo();
    almaRaiz(a, 100, 300, 2); almaRaiz(b, 100, 300, 2.5); almaRaiz(c, 100, 300, 3);
    let igualA = 0, igualC = 0;
    for (let i = 0; i < b.pix.length; i++) { if (b.pix[i] !== a.pix[i]) igualA++; if (b.pix[i] !== c.pix[i]) igualC++; }
    expect(igualA).toBeGreaterThan(20); expect(igualC).toBeGreaterThan(20);
  });
  it('tronco de 64 × 140 con tres caras distintas; el del sombrero sobresale del tronco; tres del fondo de 32 × 72', () => {
    for (const a of [...ARBOL_CARA, ARBOL_SOMBRERO]) expect([a.m[0].length, a.m.length]).toEqual([64, 140]);
    for (const a of ARBOL_FONDO) expect([a.m[0].length, a.m.length]).toEqual([32, 72]);
    for (const lista of [ARBOL_CARA, ARBOL_FONDO]) for (let i = 0; i < 3; i++) expect(lista[i].m).not.toEqual(lista[(i + 1) % 3].m);
    const ancho = (m: string[], y: number): number => m[y].replace(/^\.+|\.+$/g, '').length;
    expect(ancho(ARBOL_SOMBRERO.m, 73)).toBeGreaterThan(ancho(ARBOL_CARA[1].m, 73) + 8);
    const cara = ARBOL_CARA[1].m.slice(76, 108).map((f) => f.slice(20, 44));          // 24 × 30, a la altura de una persona
    expect(cuenta(cara, 'p')).toBe(cuenta(ARBOL_CARA[1].m, 'p'));
  });
  it('la lágrima: sin ella no hay savia; avanza con el cuadro y deja el rastro; ya seca son dos rastros de 16', () => {
    const d = (n?: number): number => { const l = lienzo(); arbolCara(l, 100, 300, { cara: 1, lagrima: n }); return deClave(l, 'd') + deClave(l, 'e'); };
    expect(d()).toBe(0);
    expect(d(1)).toBeGreaterThan(0);
    expect(d(5)).toBeGreaterThan(d(2));
    expect(d(8)).toBe(32);
  });
});

describe('venado y objetos', () => {
  it('el venado mide lo pedido, de sombra es todo k y las astas tienen 6 puntas', () => {
    expect([VENADO.hombro.m[0].length, VENADO.hombro.m.length]).toEqual([40, 24]);
    expect([VENADO.tendido.m[0].length, VENADO.tendido.m.length]).toEqual([56, 24]);
    const l = lienzo(), r = lienzo();
    venado(l, 'tendido', 100, 300, { sombra: 0 }); venado(r, 'tendido', 100, 300);
    expect(pintados(l)).toBe(pintados(r));
    expect(deClave(l, 'k')).toBe(pintados(l));
    expect(deClave(r, 'w')).toBeGreaterThan(10);
    const a = ASTAS_VENADO.m, asta = 'CDt';
    let puntas = 0;
    for (let y = 0; y < a.length - 2; y++) for (let x = 0; x < a[0].length; x++) {   // sin contar la base
      if (asta.includes(a[y][x]) && ![-1, 0, 1].some((dx) => y > 0 && asta.includes(a[y - 1][x + dx] ?? '.'))) puntas++;
    }
    expect(puntas).toBe(6);
  });
  it('nada de este encargo lleva `y` (ni la moneda)', () => {
    const mias: string[][] = [VENADO.hombro.m, VENADO.tendido.m, ASTAS_VENADO.m, ESPETON.m, ...Object.values(OBJETOS), ...PAJARO,
      ...ARBOL_CARA.map((a) => a.m), ...ARBOL_FONDO.map((a) => a.m), ...PERSONA_A_ARBOL.map((a) => a.m)];
    for (const m of mias) { expect(claves(m).has('y')).toBe(false); expect(() => sprite(m)).not.toThrow(); }
  });
  it('el conejo de madera es de 12 × 14, con dos orejas largas y la cola clara; el dibujado es el trazo del conejito del juego', () => {
    expect([CONEJO_MADERA[0].length, CONEJO_MADERA.length]).toEqual([12, 14]);
    for (let y = 1; y <= 4; y++) expect(CONEJO_MADERA[y].match(/[cmp]+/g), `fila ${y}`).toHaveLength(2);   // dos orejas separadas, 4 filas
    expect(cuenta(CONEJO_MADERA.slice(7, 11).map((f) => f.slice(0, 3)), 'm')).toBe(4);                      // cola redonda de 2 × 2, más clara que el lomo
    expect(CONEJO_MADERA.join('')).not.toMatch(/[rtswxyCj]/);   // V15-manos: nogal oscuro; ni tono de piel, ni blanco, ni amarillo
    expect(CONEJO_DIBUJO.map((f) => f.replace(/p/g, 'k'))).toEqual(CONEJO_A.map((f) => f.replace(/[^.k]/g, '.')));
  });
  it('rayas(20) son 4 grupos de 5 (cuatro palotes y uno que cruza) y el poste es el mismo de V09', () => {
    const r = rayas(20);
    for (let g = 0; g < 4; g++) {
      const grupo = r.filter((x) => x.grupo === g);
      expect(grupo).toHaveLength(5);
      expect(grupo.filter((x) => x.cruza)).toHaveLength(1);
      expect(grupo[4].cruza).toBe(true);
    }
    expect([rayas(0).length, rayas(7).length, rayas(99).length, rayas(-3).length]).toEqual([0, 7, 20, 0]);
    for (const n of [0]) {                       // V15 B5: las rayas contables viven en poste(); posteRayas aún pinta las viejas (pedido)
      const a = lienzo(), b = lienzo();
      posteRayas(a, 100, 300, n); poste(b, 100, 300, n);
      expect(Array.from(a.pix), `${n} rayas`).toEqual(Array.from(b.pix));
    }
    const l = lienzo(); objeto(l, 'conejo', 100, 300);
    expect(pintados(l)).toBe(cuenta(CONEJO_MADERA, CLAVES.join('')));
  });
});

describe('escala L y fichas', () => {
  it('lejos.ts no deja ninguna matriz vacía ni torcida, y todas se pintan', () => {
    for (const n of NOMBRES_LEJOS) LEJOS[n].f.forEach((m, i) => {
      expect(cuenta(m, CLAVES.join('')), `${n}[${i}]`).toBeGreaterThan(10);
      expect(() => sprite(m), `${n}[${i}]`).not.toThrow();
      const l = lienzo(); lejos(l, n, 100, 200, { cuadro: i });
      expect(pintados(l), `${n}[${i}]`).toBe(cuenta(m, CLAVES.join('')));
    });
  });
  it('los clientes en gris no llevan color; la `y` solo queda en la bufanda de la clienta', () => {
    for (const n of ['cliente_0', 'cliente_1', 'cliente_2'] as const) {
      const l = lienzo(); lejos(l, n, 100, 200, { gris: true });
      expect(l.pix.every((v) => v === 0 || 'FGia'.includes(CLAVES[v - 1])), n).toBe(true);
    }
    for (const c of CLAVES) expect('FGia'.includes(CLAVES[GRIS_L[idx(c)] - 1]), c).toBe(true);
    for (const n of ['clienta_0', 'clienta_1', 'clienta_2'] as const) expect(cuenta(LEJOS[n].f[0], 'y'), n).toBeGreaterThan(5);
    const conY = NOMBRES_LEJOS.filter((n) => !n.startsWith('clienta') && LEJOS[n].f.some((m) => claves(m).has('y')));
    expect(conY.filter((n) => !/^(lenador|cliente|negro_f3)/.test(n))).toEqual([]);   // la hebilla y la brasa: son del juego
  });
  it('todas las fichas pintan y son función pura de t', () => {
    for (const [nombre, ficha] of Object.entries(FICHAS)) {
      const a = lienzo(), b = lienzo();
      ficha(a, 500); ficha(b, 500);
      expect(pintados(a), nombre).toBeGreaterThan(2000);
      expect(Array.from(a.pix) , nombre).toEqual(Array.from(b.pix));
    }
  });
});
