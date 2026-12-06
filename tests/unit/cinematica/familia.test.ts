// La familia a escala M (encargo V05): cajas, claves de color (el amarillo es solo de Lucía), dúos y fichas.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { CLAVES, idx } from '../../../src/cinematica/nucleo/paleta_cine';
import type { Lienzo } from '../../../src/cinematica/nucleo/tipos';
import { PUNTAS } from '../../../src/cinematica/personajes/bufanda';
import { CHAL } from '../../../src/cinematica/personajes/chal';
import {
  anclasFamilia, chal, esposa, FICHAS, luciaAdulta, luciaNina, POSES_ADULTA, POSES_ESPOSA, POSES_NINA,
  type OpcionesAdulta, type OpcionesFamilia, type Quien,
} from '../../../src/cinematica/personajes/familia';
import { anudar, reencuentro } from '../../../src/cinematica/personajes/familia_duos';
import type { Cuadro } from '../../../src/cinematica/personajes/familia_trazo';

const X = 100, Y = 200;
const TABLAS: Record<Quien, Record<string, Cuadro[]>> = { nina: POSES_NINA, adulta: POSES_ADULTA, esposa: POSES_ESPOSA };
const PINTA = { nina: luciaNina, adulta: luciaAdulta, esposa } as Record<Quien, (l: Lienzo, x: number, y: number, o: OpcionesFamilia) => { x: number; y: number; w: number; h: number }>;
// Acostadas: la madre ocupa la cama entera, de la almohada a los pies (V15 A4: 60 px).
const ACOSTADAS = new Set(['en_cama', 'toser', 'brazo_cae']);
// La niña sentada en el banco de los mayores no llega al suelo: los pies le cuelgan.
const CUELGA = new Set(['nina comer', 'nina sentada']);
const cuenta = (l: Lienzo, clave: string): number => { const i = idx(clave); return l.pix.reduce((n, v) => n + ((v & 127) === i ? 1 : 0), 0); };
function cada(quien: Quien, f: (pose: string, cuadro: number, nombre: string) => void): void {
  for (const [pose, lista] of Object.entries(TABLAS[quien])) lista.forEach((_, i) => f(pose, i, `${quien} ${pose}[${i}]`));
}

describe('familia: poses y cajas', () => {
  it('trae las poses del encargo con sus cuadros', () => {
    const n = (t: Record<string, Cuadro[]>, p: string): number => t[p]?.length ?? 0;
    expect([n(POSES_NINA, 'correr'), n(POSES_NINA, 'caminar'), n(POSES_NINA, 'comer'), n(POSES_NINA, 'en_cama')]).toEqual([6, 6, 3, 2]);
    for (const p of ['de_pie', 'abrazo_pierna', 'recibir_conejo', 'jalar_manga', 'sostener_mano']) expect(n(POSES_NINA, p), p).toBeGreaterThan(0);
    expect([n(POSES_ADULTA, 'caminar'), n(POSES_ADULTA, 'esconder_papel'), n(POSES_ADULTA, 'cerrar_dedos'), n(POSES_ADULTA, 'abrazo'), n(POSES_ADULTA, 'tocar_cruz')]).toEqual([8, 4, 4, 6, 3]);
    expect([n(POSES_ESPOSA, 'mover_olla'), n(POSES_ESPOSA, 'anudar'), n(POSES_ESPOSA, 'toser'), n(POSES_ESPOSA, 'brazo_cae')]).toEqual([4, 6, 2, 3]);
    expect([CHAL.cae.length, CHAL.viento.length, PUNTAS.length >= 3]).toEqual([5, 4, true]);
  });

  it('de pie miden lo del encargo: 26 × 38 la niña y 36 × 58 las adultas', () => {
    const l = crearLienzo();
    const a = { ...luciaNina(l, X, Y) }, b = { ...luciaAdulta(l, X, Y) }, c = { ...esposa(l, X, Y) };
    expect([a.h, b.h, c.h]).toEqual([38, 58, 58]);
    expect(a.w).toBeLessThanOrEqual(26);
    expect(Math.max(b.w, c.w)).toBeLessThanOrEqual(36);
  });

  it('ningún cuadro se sale de su caja holgada ni flota: pisa el suelo en y', () => {
    const l = crearLienzo(), fuera: string[] = [];
    for (const quien of ['nina', 'adulta', 'esposa'] as Quien[]) {
      const [w, h] = quien === 'nina' ? [36, 42] : [48, 62];
      cada(quien, (pose, cuadro, nombre) => {
        const c = PINTA[quien](l, X, Y, { pose, cuadro });
        const acostada = ACOSTADAS.has(pose);
        const cabe = acostada ? c.w <= 62 && c.h <= 40 : c.w <= w && c.h <= h && (c.y + c.h === Y || (CUELGA.has(`${quien} ${pose}`) && c.y + c.h === Y - 3)) && c.x >= X - 26 && c.x + c.w <= X + 26;
        if (!cabe) fuera.push(`${nombre}: ${c.w} × ${c.h}, x ${c.x - X}..${c.x + c.w - X}, y ${c.y - Y}..${c.y + c.h - Y}`);
      });
    }
    expect(fuera).toEqual([]);
  });

  it('todas las matrices son rectangulares y solo usan claves de la paleta', () => {
    const malas: string[] = [];
    const piezas = [...Object.values(TABLAS).flatMap((t) => Object.values(t).flat()), ...PUNTAS, ...CHAL.cae, ...CHAL.viento];
    for (const p of piezas) for (const fila of p.m) {
      if (fila.length !== p.m[0].length || [...fila].some((ch) => ch !== '.' && !CLAVES.includes(ch))) malas.push(fila);
    }
    expect(malas).toEqual([]);
  });
});

describe('familia: el amarillo es de Lucía', () => {
  it('hay `y` en todas las poses de Lucía, niña y adulta', () => {
    const l = crearLienzo(), sin: string[] = [];
    for (const quien of ['nina', 'adulta'] as Quien[]) cada(quien, (pose, cuadro, nombre) => {
      limpiar(l);
      PINTA[quien](l, X, Y, { pose, cuadro });
      if (cuenta(l, 'y') < 3) sin.push(nombre);
    });
    expect(sin).toEqual([]);
  });

  it('la esposa no lleva `y` en ninguna pose, y lleva el verde `M` mientras tiene el chal', () => {
    const l = crearLienzo(), mal: string[] = [];
    cada('esposa', (pose, cuadro, nombre) => {
      limpiar(l);
      esposa(l, X, Y, { pose, cuadro });
      const sinChal = pose === 'brazo_cae' && cuadro > 0;
      if (cuenta(l, 'y') > 0 || (cuenta(l, 'M') > 0) === sinChal) mal.push(nombre);
    });
    expect(mal).toEqual([]);
  });

  it('el chal usa `M` en sus 9 cuadros y nunca `y`', () => {
    const l = crearLienzo();
    for (const modo of ['cae', 'viento'] as const) for (let i = 0; i < CHAL[modo].length; i++) {
      limpiar(l);
      chal(l, X, Y, modo, i);
      expect(cuenta(l, 'M'), `${modo}[${i}]`).toBeGreaterThan(20);
      expect(cuenta(l, 'y')).toBe(0);
    }
  });

  it('la punta es la misma pieza a las dos edades y `punta: -1` la quita', () => {
    const l = crearLienzo();
    luciaAdulta(l, X, Y, { punta: -1 });
    const sin = cuenta(l, 'y');
    limpiar(l);
    luciaAdulta(l, X, Y);
    const adulta = cuenta(l, 'y') - sin;
    limpiar(l);
    luciaNina(l, X, Y, { punta: -1 });
    const sinN = cuenta(l, 'y');
    limpiar(l);
    luciaNina(l, X, Y);
    expect(adulta).toBeGreaterThan(15);
    expect(cuenta(l, 'y') - sinN).toBe(adulta);
  });
});

describe('familia: opciones, anclas y dúos', () => {
  it('el espejo refleja la caja alrededor de x y las anclas con ella', () => {
    const l = crearLienzo(), o: OpcionesAdulta = { pose: 'cerrar_dedos', cuadro: 2 };
    const a = { ...luciaAdulta(l, X, Y, o) }, b = { ...luciaAdulta(l, X, Y, { ...o, espejo: true }) };
    expect(b.x + b.w - 1 - X).toBe(X - a.x);
    const p = { ...anclasFamilia('adulta', X, Y, o) }, q = anclasFamilia('adulta', X, Y, { ...o, espejo: true });
    expect([q.manoX - X, q.manoY, q.nudoX - X]).toEqual([X - p.manoX, p.manoY, X - p.nudoX]);
    expect(p.manoX).toBeGreaterThan(X + 8);
  });

  it('emisivo marca todos sus píxeles y las mejillas pálidas quitan el rosa', () => {
    const l = crearLienzo();
    luciaAdulta(l, X, Y, { emisivo: true });
    expect(l.pix.some((v) => v > 0 && v < 128)).toBe(false);
    limpiar(l);
    luciaNina(l, X, Y);
    expect(cuenta(l, 'N')).toBeGreaterThan(0);
    limpiar(l);
    luciaNina(l, X, Y, { mejillas: 'palida' });
    expect(cuenta(l, 'N')).toBe(0);
  });

  it('en el abrazo los dos se tocan y la bufanda queda del lado de él', () => {
    const l = crearLienzo();
    reencuentro(l, X, Y, 'abrazo', 5);
    let x0 = 999, x1 = -1, amarillo = 999;
    const y = idx('y');
    for (let j = 0; j < l.alto; j++) for (let i = 0; i < l.ancho; i++) {
      const v = l.pix[j * l.ancho + i] & 127;
      if (!v) continue;
      x0 = Math.min(x0, i); x1 = Math.max(x1, i);
      if (v === y) amarillo = Math.min(amarillo, i);
    }
    expect(x1 - x0).toBeLessThan(56);
    expect(amarillo).toBeLessThan(X + 8);
    expect(cuenta(l, 'e')).toBeGreaterThan(20);
  });

  it('al anudar, la niña empieza sin amarillo y acaba con la bufanda entera', () => {
    // V15: la bufanda suelta ahora es larga, así que se mide el amarillo que la niña lleva PUESTO (x ≥ X − 6).
    const l = crearLienzo(), y = idx('y');
    const puesto = (k: number): number => {
      limpiar(l);
      anudar(l, X, Y, k);
      let n = 0;
      for (let j = Y - 30; j < Y - 8; j++) for (let i = X - 6; i < X + 8; i++) if ((l.pix[j * l.ancho + i] & 127) === y) n++;
      return n;
    };
    expect(puesto(0)).toBe(0);
    expect(puesto(3)).toBeGreaterThan(0);
    expect(puesto(5)).toBeGreaterThan(puesto(3));
  });

  it('todas las fichas pintan algo y son deterministas', () => {
    const l = crearLienzo();
    for (const [nombre, ficha] of Object.entries(FICHAS)) {
      ficha(l, 0);
      const a = l.pix.slice();
      ficha(l, 0);
      let distintos = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== l.pix[i]) distintos++;
      expect(distintos, nombre).toBe(0);
      expect(a.some((v) => v > 0), nombre).toBe(true);
    }
  });
});
