// Lote 06 de V15 (escenarios y vaho): tumba grande y cabaña lejana (A7), el poste (B5; V15 corta B: mordidas), bosque adentro
// (B7) y vaho como nube (A9/B8). Los árboles (A6) y las ramas del claro (B20), en escenarios_v15.test.ts.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar, rect } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, ALTO, EMISIVO, type Lienzo } from '../../../src/cinematica/nucleo/tipos';
import { cabanaLejos, tumbaGrande, TUMBA_GRANDE } from '../../../src/cinematica/escenarios/afuera_lejos';
import { hondoMuesca, muesca, MUESCAS, poste, RAYAS_MAX, type Muesca } from '../../../src/cinematica/escenarios/puesto_piezas';
import { bosqueAdentro, ESCOPETA, hojaDoblada, LISTON, PAPELES, TALAS, VIAJE } from '../../../src/cinematica/escenarios/bosque_adentro';
import { emi } from '../../../src/cinematica/nucleo/paleta_cine';
import { luzBase } from '../../../src/cinematica/nucleo/luz';
import { vahoUno, VIDA_VAHO } from '../../../src/cinematica/efectos/vaho_humo';

const pinta = (f: (l: Lienzo) => void): Lienzo => { const l = crearLienzo(); limpiar(l); f(l); return l; };
function caja(l: Lienzo, si: (v: number) => boolean = v => v !== 0): { x0: number; x1: number; y0: number; y1: number; n: number } {
  const c = { x0: ANCHO, x1: -1, y0: ALTO, y1: -1, n: 0 };
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) if (si(l.pix[y * ANCHO + x])) {
    c.n++; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
  }
  return c;
}
const es = (clave: string) => (v: number): boolean => v === idx(clave);
const distintos = (a: Lienzo, b: Lienzo): number => a.pix.reduce((n, v, i) => n + (v !== b.pix[i] ? 1 : 0), 0);

describe('V15 A7: la tumba grande y la cabaña lejana', () => {
  const X = 100, Y = 380;
  it('montículo de piedras de ~60 px y cruz de ~48 px de alto, con el chal verde anudado en el travesaño', () => {
    const l = pinta(lz => tumbaGrande(lz, X, Y, { nieve: 0 }));
    const piedras = caja(l, v => v === idx('G') || v === idx('i') || v === idx('a'));
    expect(piedras.x1 - piedras.x0 + 1).toBeGreaterThanOrEqual(56); expect(piedras.x1 - piedras.x0 + 1).toBeLessThanOrEqual(66);
    const palo = caja(l, v => v === idx('c') || v === idx('m') || v === idx('p'));
    expect(Y - palo.y0).toBeGreaterThanOrEqual(46); expect(Y - palo.y0).toBeLessThanOrEqual(56);
    const chal = caja(l, es('M'));
    expect(chal.n).toBeGreaterThan(80);
    expect(chal.y0).toBeLessThanOrEqual(Y + TUMBA_GRANDE.travesano);                  // nace en el travesaño…
    expect(chal.y1 - (Y + TUMBA_GRANDE.travesano)).toBeGreaterThanOrEqual(18);        // …y una punta cuelga
  });
  it('con viento (P2.4) el chal vuela hacia la derecha y cambia en 4 cuadros; sin viento, cuelga y se mece', () => {
    const vuela = (t: number): Lienzo => pinta(lz => tumbaGrande(lz, X, Y, { viento: true, nieve: 1, t }));
    expect(caja(vuela(0), es('M')).x1 - X).toBeGreaterThanOrEqual(24);
    const cuadros = [0, 140, 280, 420].map(vuela);
    for (let i = 1; i < 4; i++) expect(distintos(cuadros[i], cuadros[i - 1]), `cuadro ${i}`).toBeGreaterThan(8);
    expect(distintos(vuela(0), vuela(560))).toBe(0);
    const cuelga = (t: number): Lienzo => pinta(lz => tumbaGrande(lz, X, Y, { t }));
    expect(caja(cuelga(0), es('M')).x1 - X).toBeLessThan(18);
    expect(distintos(cuelga(520), cuelga(1560))).toBeGreaterThan(0);
  });
  it('las flores abren en 4 pasos (ninguna amarilla), y en la helada no hay ninguna pero sí nieve fresca', () => {
    const f = [0, 1, 2, 3, 4].map(n => pinta(lz => tumbaGrande(lz, X, Y, { flores: n })));
    expect(caja(f[0], es('l')).n).toBe(0);
    for (let n = 1; n <= 4; n++) expect(distintos(f[n], f[0]), `paso ${n}`).toBeGreaterThan(distintos(f[n - 1], f[0]));
    expect(caja(f[4], es('t')).n).toBeGreaterThanOrEqual(14);                          // catorce corolas abiertas, con su centro
    expect(caja(f[4], es('y')).n).toBe(0);
    const blanco = (n: number): number => caja(pinta(lz => tumbaGrande(lz, X, Y, { nieve: n })), v => v === idx('j') || v === idx('x')).n;
    expect(blanco(1)).toBeGreaterThan(blanco(0) + 100);
  });
  it('la cabaña lejana mide 40 px o menos, con chimenea, techo nevado y la ventana encendida si se pide', () => {
    const apagada = pinta(lz => cabanaLejos(lz, X, 330)), encendida = pinta(lz => cabanaLejos(lz, X, 330, true));
    const c = caja(apagada);
    expect(c.x1 - c.x0 + 1).toBeLessThanOrEqual(40);
    expect(caja(apagada, es('j')).y0).toBeLessThan(330 - 20);                          // nieve arriba
    expect(caja(apagada, v => (v & EMISIVO) !== 0).n).toBe(0);
    expect(caja(encendida, v => (v & EMISIVO) !== 0).n).toBeGreaterThanOrEqual(12);   // cuatro vidrios encendidos
  });
});

describe('V15 corta B: los inviernos del poste, mordidas en el canto (antes "HH")', () => {
  const X = 100, Y = 300, x0 = X - 6, y0 = Y - 50, K = idx('k'), P = idx('p'), T = idx('t'), FONDO = idx('h');
  const en = (l: Lienzo, x: number, y: number): number => l.pix[y * ANCHO + x];
  const sobreFondo = (n: number): Lienzo => pinta(lz => { rect(lz, 0, 0, ANCHO, ALTO, 'h'); poste(lz, X, Y, n); }), PELICULA = MUESCAS.slice(0, 20);
  it('cada mordida quita madera del canto (se ve el fondo), su fondo es un píxel k, la cara de abajo clara y la de arriba en sombra', () => {
    for (let i = 0; i < 20; i++) {
      const q = MUESCAS[i], l = sobreFondo(i + 1), y = y0 + q.a, borde = q.lado > 0 ? x0 + 12 : x0;
      const hondo = (c: number): number => (q.lado > 0 ? x0 + 12 - c : x0 + c);
      expect(en(l, borde, y), `muesca ${i}: falta madera en el canto`).toBe(FONDO);
      expect(en(l, hondo(q.d - 1), y), `muesca ${i}: fondo`).toBe(K);
      if (q.u > 0) expect(en(l, hondo(hondoMuesca(q, -1)), y - 1), `muesca ${i}: cara de arriba`).toBe(P);
      if (q.b > 0) expect(en(l, hondo(hondoMuesca(q, 1)), y + 1), `muesca ${i}: cara de abajo`).toBe(T);
    }
  });
  it('nada cruza la cara del poste: con las veinte, el centro (columnas 4 a 8) es madera lisa y no hay barras de k', () => {
    const l = sobreFondo(20), madera = new Set(['m', 'c', 'r'].map(idx));
    for (let y = y0 + 1; y < y0 + 44; y++) for (let x = x0 + 4; x <= x0 + 8; x++) expect(madera.has(en(l, x, y)), `(${x - x0}, ${y - y0})`).toBe(true);
    for (let y = y0; y < Y; y++) for (let x = x0; x < x0 + 12; x++) expect(en(l, x, y) === K && en(l, x + 1, y) === K, `barra en (${x - x0}, ${y - y0})`).toBe(false);
  });
  it('sin pares ni ritmo: nunca dos mordidas a la misma altura (±1) en los dos cantos ni dos del mismo canto que se toquen; honduras, formas y saltos variados', () => {
    const filas = (q: Muesca): [number, number] => [q.a - q.u, q.a + q.b];
    PELICULA.forEach((q, i) => PELICULA.slice(i + 1).forEach((o, k) => {
      if (q.lado !== o.lado) expect(Math.abs(q.a - o.a), `${i} y ${i + 1 + k}: simétricas`).toBeGreaterThanOrEqual(2);
      else { const [a0, a1] = filas(q), [b0, b1] = filas(o); expect(a1 < b0 - 1 || b1 < a0 - 1, `${i} y ${i + 1 + k}: se tocan`).toBe(true); }
    }));
    expect(new Set(PELICULA.map(q => q.d)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(PELICULA.map(q => `${q.u}${q.b}`)).size).toBeGreaterThanOrEqual(3);
    const der = PELICULA.filter(q => q.lado > 0).map(q => q.a).sort((a, b) => a - b), izq = PELICULA.filter(q => q.lado < 0).map(q => q.a).sort((a, b) => a - b);
    for (const lado of [der, izq]) { expect(lado.length).toBe(10); expect(new Set(lado.slice(1).map((a, i) => a - lado[i])).size, 'separación fija').toBeGreaterThanOrEqual(2); }
  });
  it('una por invierno: cada una cambia el poste y cae de arriba abajo; la recién tallada se puede pintar sola de otro color', () => {
    for (let n = 1; n <= RAYAS_MAX; n++) expect(distintos(sobreFondo(n), sobreFondo(n - 1)), `muesca ${n}`).toBeGreaterThan(0);
    expect(Math.min(...PELICULA.slice(0, 5).map(q => q.a))).toBeLessThan(10);
    expect(Math.max(...PELICULA.slice(15).map(q => q.a))).toBeGreaterThan(40);
    const l = pinta(lz => { poste(lz, X, Y, 12); muesca(lz, X, Y, 11, 'x'); });
    expect(caja(l, v => v === idx('x')).n).toBe(MUESCAS[11].u + MUESCAS[11].b + 1);
  });
  it('llena el poste hasta 25 sin salirse de la madera, y de ahí no pasa', () => {
    const lleno = pinta(lz => poste(lz, X, Y, RAYAS_MAX)), r = caja(lleno, v => v === K);
    expect(RAYAS_MAX).toBe(25); expect(r.n).toBeGreaterThanOrEqual(25);
    expect(r.x0).toBeGreaterThanOrEqual(x0); expect(r.x1).toBeLessThanOrEqual(x0 + 12);
    expect(r.y0).toBeGreaterThan(y0); expect(r.y1).toBeLessThan(Y - 3);
    expect(distintos(lleno, pinta(lz => poste(lz, X, Y, 99)))).toBe(0);
  });
});

describe('V15 B7: bosque adentro', () => {
  const con = (camY: number, o: Parameters<typeof bosqueAdentro>[1] = {}): Lienzo => pinta(lz => { lz.cam.y = camY; bosqueAdentro(lz, o); lz.cam.y = 0; });
  const Y = emi('y'), O = emi('o');
  it('el listón cuelga de una rama: nudo sobre la madera, cinta más larga que ancha, que se mece con t', () => {
    const cam = 250, a = con(cam), b = con(cam, { t: 600 });
    const cinta = caja(a, v => v === Y || v === O);
    expect(cinta.n).toBeGreaterThan(20);
    expect(cinta.y1 - cinta.y0).toBeGreaterThanOrEqual(10);
    expect(cinta.y1 - cinta.y0).toBeGreaterThan(cinta.x1 - cinta.x0);
    const ky = LISTON.y - cam, rama = (v: number): boolean => v === idx('c') || v === idx('m');
    let madera = 0;
    for (let x = LISTON.x - 12; x < LISTON.x + 18; x++) for (let y = ky - 6; y < ky + 6; y++) if (rama(a.pix[y * ANCHO + x])) madera++;
    expect(madera).toBeGreaterThan(20);
    // nunca dos barras paralelas (el "11" de antes): las columnas con 4 o más filas amarillas seguidas están pegadas
    const columnas: number[] = [];
    for (let x = cinta.x0; x <= cinta.x1; x++) {
      let seguidas = 0, mejor = 0;
      for (let y = cinta.y0; y <= cinta.y1; y++) { const s = a.pix[y * ANCHO + x] === Y || a.pix[y * ANCHO + x] === O; seguidas = s ? seguidas + 1 : 0; mejor = Math.max(mejor, seguidas); }
      if (mejor >= 4) columnas.push(x);
    }
    expect(columnas.length).toBeGreaterThan(0);
    expect(columnas[columnas.length - 1] - columnas[0] + 1).toBe(columnas.length);   // todas pegadas: una sola cinta
    expect(distintos(a, b)).toBeGreaterThan(3);
  });
  it('la escopeta se puede quitar y la rama se queda', () => {
    const negro = (l: Lienzo): number => caja(l, v => v === idx('k')).n;
    const con_ = con(VIAJE.a), sin = con(VIAJE.a, { escopeta: false });
    const enCaja = (l: Lienzo): number => { let n = 0; for (let y = ESCOPETA.y - VIAJE.a; y < ESCOPETA.y - VIAJE.a + 28; y++) for (let x = ESCOPETA.x - 6; x < ESCOPETA.x + 10; x++) if (l.pix[y * ANCHO + x] === idx('k')) n++; return n; };
    expect(enCaja(con_)).toBeGreaterThan(40); expect(enCaja(sin)).toBeLessThan(5);
    expect(negro(sin)).toBeGreaterThan(0);
  });
  it('los papeles son hojas dobladas al pie de los troncos que él tala, no sobres', () => {
    for (let k = 0; k < 3; k++) { expect(Math.abs(PAPELES[k].x - TALAS[k].x)).toBeLessThanOrEqual(8); expect(PAPELES[k].y - TALAS[k].y).toBeGreaterThanOrEqual(0); }
    const hoja = pinta(lz => hojaDoblada(lz, 100, 200));
    expect(caja(hoja, v => v === emi('C')).n).toBeGreaterThanOrEqual(6);                 // el doblez, a lo ancho
    expect(caja(hoja, v => v === emi('d') || v === emi('e') || v === idx('d') || v === idx('e')).n).toBe(0);   // sin sello
    const c = caja(hoja, v => v !== 0); expect(c.x1 - c.x0 + 1).toBeLessThanOrEqual(9);
    const cam = 250, sin = con(cam), tres = con(cam, { papeles: 3 });
    expect(caja(tres, v => v === emi('x')).n).toBeGreaterThan(caja(sin, v => v === emi('x')).n + 15);   // las dos que caen en este tramo
    for (const k of [1, 2]) {                                                            // y hay un tronco de verdad detrás
      const t = TALAS[k], cy = t.y - cam - 6;
      expect(caja(sin, v => v === idx('r') || v === idx('m')).n).toBeGreaterThan(0);
      expect([idx('r'), idx('m'), idx('c'), idx('k')]).toContain(sin.pix[cy * ANCHO + t.x]);
    }
  });
});

describe('V15 A9/B8: el vaho es una nube', () => {
  const uno = (edad: number, f: number, fondo = false): Lienzo => pinta(lz => { luzBase(lz, 2); vahoUno(lz, 100, 200, edad, f, 1, fondo ? { fondo: true } : {}); });
  const pintados = (l: Lienzo): number => l.pix.reduce((n, v) => n + (v ? 1 : 0), 0);
  /** Píxeles con sus cuatro vecinos pintados y las cuatro diagonales vacías: el centro de una cruz. */
  function cruces(l: Lienzo): number {
    let n = 0;
    const p = (x: number, y: number): boolean => l.pix[y * ANCHO + x] !== 0;
    for (let y = 1; y < ALTO - 1; y++) for (let x = 1; x < ANCHO - 1; x++) {
      if (p(x, y) && p(x - 1, y) && p(x + 1, y) && p(x, y - 1) && p(x, y + 1) && !p(x - 1, y - 1) && !p(x + 1, y - 1) && !p(x - 1, y + 1) && !p(x + 1, y + 1)) n++;
    }
    return n;
  }
  it('con fuerza menor que 1 pinta siempre 2 px o más mientras vive', () => {
    for (const f of [0.2, 0.4, 0.7]) for (let e = 0; e < VIDA_VAHO * 0.55; e += 15) expect(pintados(uno(e, f)), `fuerza ${f}, ${e} ms`).toBeGreaterThanOrEqual(2);
  });
  it('nunca forma una cruz, y la nube sube y se abre', () => {
    for (const f of [0.4, 1, 1.5, 2, 3]) for (let e = 0; e < VIDA_VAHO; e += 30) expect(cruces(uno(e, f)), `fuerza ${f}, ${e} ms`).toBe(0);
    const a = caja(uno(150, 2)), b = caja(uno(600, 2));
    expect((b.y0 + b.y1) / 2).toBeLessThan((a.y0 + a.y1) / 2);       // sube
    expect(b.x1 - b.x0).toBeGreaterThan(a.x1 - a.x0 + 2);             // se abre
    expect(b.x0).toBeGreaterThanOrEqual(100);                         // hacia `dir`
  });
  it('no pasa del alcance del vaho de V10 (12 px con fuerza 2) y a media vida ya dejó libre la boca', () => {
    for (let e = 0; e < VIDA_VAHO; e += 30) expect(caja(uno(e, 2)).x1 - 100, `${e} ms`).toBeLessThanOrEqual(12);
    const m = uno(450, 2);                                            // nada a 3 px o menos de la boca, a su altura o debajo
    let cerca = 0;
    for (let y = 197; y < 210; y++) for (let x = 100; x <= 103; x++) if (m.pix[y * ANCHO + x]) cerca++;
    expect(cerca).toBe(0);
  });
  it('`fondo` oscurece un nivel de luz detrás y deja el vaho a luz 4; sin él, el vaho sube a 3 y el fondo no cambia', () => {
    const sin = uno(450, 2), con = uno(450, 2, true);
    let bajan = 0, otros = 0;
    for (let i = 0; i < sin.luz.length; i++) {
      if (con.pix[i] === 0 && con.luz[i] === 1) bajan++;
      else if (con.pix[i] === 0 && con.luz[i] !== 2) otros++;
    }
    expect(bajan).toBeGreaterThan(30); expect(otros).toBe(0);
    expect(Math.max(...con.luz)).toBe(4); expect(Math.max(...sin.luz)).toBe(3);
    expect(Array.from(sin.luz).filter(v => v < 2)).toHaveLength(0);
  });
});
