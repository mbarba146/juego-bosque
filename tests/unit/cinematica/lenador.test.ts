// El leñador a escala M (encargo V04): cajas, claves, edades, capas, anclas y máscara.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar, mascara, sprite } from '../../../src/cinematica/nucleo/bufer';
import { emi, idx, siluetaDe } from '../../../src/cinematica/nucleo/paleta_cine';
import type { Lienzo } from '../../../src/cinematica/nucleo/tipos';
import {
  anclasLenador, FICHAS, lenador, matrizLenador, POSES, type Edad, type OpcionesLenador, type Pose,
} from '../../../src/cinematica/personajes/lenador';
import { OJOS } from '../../../src/cinematica/personajes/lenador_cabeza';

const POSES_TODAS = Object.keys(POSES) as Pose[];
const EDADES: Edad[] = ['joven', 'viejo', 'erguido'];
const X = 100, Y = 200;
// V15: la pierna tendida al banquito y el hacha de mango largo se salen de la caja de 44 × 64 a propósito.
const ANCHAS = new Set<Pose>(['pierna_banquito', 'cinturon', 'hacha_alzada', 'tomar_hacha', 'hacha_baja']);
const opacos = (l: Lienzo): number => l.pix.reduce((n, v) => n + (v ? 1 : 0), 0);
function cada(f: (o: OpcionesLenador, nombre: string) => void): void {
  for (const pose of POSES_TODAS) for (const edad of EDADES) for (let cuadro = 0; cuadro < POSES[pose].length; cuadro++) {
    f({ pose, edad, cuadro }, `${pose}[${cuadro}] ${edad}`);
  }
}

describe('lenador: poses', () => {
  it('trae todas las poses del encargo, con sus cuadros', () => {
    const cuadros: Partial<Record<Pose, number>> = {
      de_pie: 2, caminar: 8, cargar: 8, dejar_carga: 4, hachazo: 5, hacha_alzada: 4, tender_mano: 3, palmada: 3,
      mano_niebla: 3, escopeta_baja: 1, quitar_lazada: 5, ofrecer_conejo: 3, manta: 6, cinturon: 6, mano_pecho: 3,
      poner_tabla: 3, mirar_muneca: 3, inclinarse: 4, abrazo: 6, espalda: 3, sentado: 1, pierna_banquito: 5, tomar_hacha: 3, hacha_baja: 2, quitar_gorro: 3,
    };
    for (const [pose, n] of Object.entries(cuadros)) expect(POSES[pose as Pose].length, pose).toBe(n);
  });

  it('cada cuadro mide 44 × 64 como mucho (las poses del banquito y del hacha larga, 68 × 84) y no se aleja de los pies', () => {
    const l = crearLienzo(), fuera: string[] = [];
    cada((o, nombre) => {
      const c = lenador(l, X, Y, o), g = ANCHAS.has(o.pose as Pose);
      const cabe = c.w <= (g ? 68 : 44) && c.h <= (g ? 84 : 64) && c.h > 40 && c.x >= X - (g ? 30 : 22)
        && c.x + c.w <= X + (g ? 40 : 28) && c.y + c.h === Y;
      if (!cabe) fuera.push(`${nombre}: x ${c.x - X}..${c.x + c.w - X}, y ${c.y - Y}..${c.y + c.h - Y}`);
    });
    expect(fuera).toEqual([]);
  });

  it('la caja devuelta es exactamente lo pintado, también con espejo', () => {
    const l = crearLienzo();
    for (const espejo of [false, true]) {
      limpiar(l);
      const c = { ...lenador(l, X, Y, { pose: 'hachazo', cuadro: 3, espejo }) };
      let x0 = 999, x1 = -1, y0 = 999, y1 = -1;
      for (let y = 0; y < l.alto; y++) for (let x = 0; x < l.ancho; x++) {
        if (!l.pix[y * l.ancho + x]) continue;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      expect([c.x, c.y, c.x + c.w - 1, c.y + c.h - 1]).toEqual([x0, y0, x1, y1]);
    }
  });

  it('ninguna pieza usa la clave y; la lazada es un aro abierto de 3 × 2 emisivo en la muñeca (V15 B6)', () => {
    const l = crearLienzo(), y = idx('y');
    cada((o, nombre) => { expect(matrizLenador(o).m.join('').includes('y'), nombre).toBe(false); });
    for (const ojos of OJOS) expect(matrizLenador({ ojos, mira: 'tres' }).m.join('').includes('y')).toBe(false);
    limpiar(l);
    lenador(l, X, Y, { lazada: true });
    expect(l.pix.filter((v) => v === emi('y')).length).toBe(4);
    expect(l.pix.filter((v) => v === emi('t')).length).toBe(1);
    const a = anclasLenador(X, Y, { lazada: true }), en = (dx: number, dy: number): number => l.pix[(a.munecaY + dy) * l.ancho + a.munecaX + dx];
    expect([en(-1, 1), en(0, 1), en(1, 1), en(-1, 2), en(1, 2)].every((v) => v > 127)).toBe(true);
    expect(en(0, 2) > 127).toBe(false);                                   // abierto: el centro de abajo es la muñeca
    expect(l.pix.filter((v) => v === y).length).toBe(0);
    limpiar(l);
    lenador(l, X, Y, { lazada: true, pose: 'quitar_lazada', cuadro: 4 }); // ya se la quitó
    expect(l.pix.filter((v) => v === emi('y')).length).toBe(0);
  });

  it('la hebilla es t y el contorno es k', () => {
    const m = matrizLenador({ pose: 'de_pie', mira: 'tres' }).m.join('');
    expect(m.includes('t')).toBe(true);
    expect(m.split('k').length).toBeGreaterThan(150);
  });
});

describe('lenador: edades', () => {
  it('joven y viejo tienen los mismos píxeles opacos ±5 % de pie', () => {
    const l = crearLienzo();
    limpiar(l); lenador(l, X, Y, { edad: 'joven' }); const joven = opacos(l);
    limpiar(l); lenador(l, X, Y, { edad: 'viejo' }); const viejo = opacos(l);
    expect(Math.abs(viejo - joven) / joven).toBeLessThan(0.05);
  });

  it('el viejo queda 2 px más bajo y cambia barba, camisa y overol; el erguido recupera altura y camisa', () => {
    const l = crearLienzo();
    const alto = (edad: Edad): number => lenador(l, X, Y, { edad }).h;
    expect(alto('joven') - alto('viejo')).toBe(2);
    expect(alto('erguido')).toBe(alto('joven'));
    const claves = (edad: Edad): string => matrizLenador({ edad }).m.join('');
    expect(claves('joven')).toMatch(/c/); expect(claves('joven')).not.toMatch(/[ai]/);
    expect(claves('viejo')).toMatch(/a/); expect(claves('viejo')).toMatch(/z/); expect(claves('viejo')).not.toMatch(/[eb]/);
    expect(claves('erguido')).toMatch(/a/); expect(claves('erguido')).toMatch(/e/); expect(claves('erguido')).toMatch(/b/);
  });
});

describe('lenador: el viejo en gris (V15 A3)', () => {
  it('con color: true la camisa y la barba salen emisivas (d, a, i) y lo demás no; sin la opción, nada es emisivo', () => {
    const l = crearLienzo();
    const cuenta = (v: number): number => l.pix.reduce((n, p) => n + (p === v ? 1 : 0), 0);
    for (const edad of ['viejo', 'erguido'] as Edad[]) {
      limpiar(l); lenador(l, X, Y, { edad });
      expect(l.pix.some((p) => p > 127), edad).toBe(false);
      limpiar(l); lenador(l, X, Y, { edad, color: true });
      expect(cuenta(emi('d')), edad).toBeGreaterThan(60);                    // la camisa
      expect(cuenta(emi('a')) + cuenta(emi('i')), edad).toBeGreaterThan(30); // la barba
      expect(cuenta(idx('e')) + cuenta(idx('d')) + cuenta(idx('a')), edad).toBe(0);
      expect(cuenta(idx('k')), edad).toBeGreaterThan(150);                   // el contorno sigue a merced de la luz
    }
  });

  it('la barba del viejo se lee por silueta: baja 2 px más que la del joven y avanza sobre el pecho', () => {
    const borde = (edad: Edad): number => {              // el píxel más adelantado entre el mentón y el pecho
      const { m, ax, ay } = matrizLenador({ edad: edad === 'viejo' ? 'erguido' : edad });
      let x1 = 0;
      for (let y = ay - 46; y < ay - 40; y++) x1 = Math.max(x1, m[y].search(/\.*$/) - 1 - ax);
      return x1;
    };
    expect(borde('erguido') - borde('joven')).toBeGreaterThanOrEqual(2);
  });
});

describe('lenador: gestos de V15', () => {
  it('quitar_gorro (A8): en el cuadro 1 la cabeza va descubierta (sin la vuelta r arriba) y el gorro está en el pecho', () => {
    const l = crearLienzo(), r = idx('r');
    const vuelta = (cuadro: number, y0: number, y1: number): number => {
      limpiar(l); lenador(l, X, Y, { pose: 'quitar_gorro', cuadro, edad: 'erguido' });
      let n = 0;
      for (let y = Y + y0; y < Y + y1; y++) for (let x = X - 10; x < X + 14; x++) if (l.pix[y * l.ancho + x] === r) n++;
      return n;
    };
    expect(vuelta(0, -62, -50)).toBeGreaterThan(15);   // con gorro
    expect(vuelta(1, -62, -46)).toBe(0);               // sin gorro
    expect(vuelta(1, -40, -28)).toBeGreaterThan(8);    // el gorro, en el pecho
    expect(vuelta(2, -62, -50)).toBeGreaterThan(15);   // vuelve
  });
});

describe('lenador: mano a la niebla (V15 A14)', () => {
  it('el brazo queda tendido al frente a la altura del hombro y la palma es una columna vertical de 9 px', () => {
    const l = crearLienzo(), a = { ...anclasLenador(X, Y, { pose: 'mano_niebla', cuadro: 2 }) };
    expect(a.munecaX - X).toBeGreaterThanOrEqual(13);                    // antes: 11, con el puño hacia el pecho
    expect(Math.abs(a.munecaY - (Y - 42))).toBeLessThanOrEqual(1);       // la altura del hombro
    limpiar(l); lenador(l, X, Y, { pose: 'mano_niebla', cuadro: 2 });
    let alto = 0;
    for (let y = Y - 52; y < Y - 34; y++) if (l.pix[y * l.ancho + a.palmaX] === idx('s')) alto++;
    expect(alto).toBeGreaterThanOrEqual(8);
  });
});

describe('lenador: capas, anclas y máscara', () => {
  it("'fondo' + 'brazo' cubren los mismos píxeles que 'todo' (el brazo queda encima de la cabeza)", () => {
    const a = crearLienzo(), b = crearLienzo();
    for (let cuadro = 0; cuadro < 6; cuadro++) {
      limpiar(a); limpiar(b);
      lenador(a, X, Y, { pose: 'abrazo', cuadro });
      lenador(b, X, Y, { pose: 'abrazo', cuadro, capa: 'fondo' });
      lenador(b, X, Y, { pose: 'abrazo', cuadro, capa: 'brazo' });
      expect(Array.from(b.pix, (v) => (v ? 1 : 0))).toEqual(Array.from(a.pix, (v) => (v ? 1 : 0)));
    }
  });

  it('la muñeca y la palma caen dentro de la figura, y el espejo las refleja', () => {
    const l = crearLienzo();
    cada((o, nombre) => {
      const c = { ...lenador(l, X, Y, o) }, a = { ...anclasLenador(X, Y, o) };
      expect(a.munecaX >= c.x && a.munecaX < c.x + c.w && a.munecaY >= c.y && a.munecaY < c.y + c.h, nombre).toBe(true);
      expect(a.palmaX >= c.x && a.palmaX < c.x + c.w, nombre).toBe(true);
      const e = anclasLenador(X, Y, { ...o, espejo: true });
      expect(e.munecaX - X, nombre).toBe(X - a.munecaX);
      expect(e.pechoY, nombre).toBe(a.pechoY);
    });
  });

  it('la matriz entera coincide con lo que se dibuja y sirve de máscara', () => {
    const l = crearLienzo();
    limpiar(l);
    lenador(l, X, Y, { pose: 'hacha_alzada', cuadro: 3 });
    const { m, ax, ay } = matrizLenador({ pose: 'hacha_alzada', cuadro: 3 });
    const s = sprite(m), n = mascara(s).pix.reduce((t, v) => t + v, 0);
    expect(n).toBe(opacos(l));
    expect(l.pix[(Y - ay) * l.ancho + X - ax + m[0].search(/[^.]/)]).not.toBe(0);
    expect(matrizLenador({ pose: 'hacha_alzada', cuadro: 3 })).toBe(matrizLenador({ pose: 'hacha_alzada', cuadro: 3 }));
  });

  it('las poses cíclicas dan la vuelta y las demás se quedan en el último cuadro', () => {
    const a = crearLienzo(), b = crearLienzo();
    limpiar(a); limpiar(b);
    lenador(a, X, Y, { pose: 'caminar', cuadro: 9 }); lenador(b, X, Y, { pose: 'caminar', cuadro: 1 });
    expect(Array.from(a.pix)).toEqual(Array.from(b.pix));
    limpiar(a); limpiar(b);
    lenador(a, X, Y, { pose: 'abrazo', cuadro: 99 }); lenador(b, X, Y, { pose: 'abrazo', cuadro: 5 });
    expect(Array.from(a.pix)).toEqual(Array.from(b.pix));
  });

  it('en silueta todo es k y no queda la lazada', () => {
    const l = crearLienzo();
    limpiar(l);
    lenador(l, X, Y, { remapa: siluetaDe('k'), lazada: true });
    expect(l.pix.every((v) => v === 0 || v === idx('k'))).toBe(true);
  });

  it('cinturón (V15): la tira mide 3 px y el cuadro 4 aprieta con el codo arriba, por detrás de la espalda', () => {
    const l = crearLienzo(), t = idx('t');
    const pinta = (pose: Pose, cuadro: number): Lienzo => { limpiar(l); lenador(l, X, Y, { pose, cuadro }); return l; };
    const dorados = (pose: Pose, cuadro: number): number => pinta(pose, cuadro).pix.reduce((n, v) => n + (v === t ? 1 : 0), 0);
    expect(dorados('cinturon', 2) - dorados('sentado', 0)).toBeGreaterThanOrEqual(6);        // el lomo de la tira colgando (antes: −3)
    pinta('hacha_alzada', 3);                                                                // la tira en el muslo
    let ancho = 0;
    for (let y = Y - 15; y < Y - 9; y++) {
      let n = 0;
      for (let x = X + 2; x < X + 14; x++) if (l.pix[y * l.ancho + x] === t || l.pix[y * l.ancho + x] === idx('m')) n++;
      ancho = Math.max(ancho, n);
    }
    expect(ancho).toBe(3);
    const atras = (cuadro: number): number => {                                              // el borde de atrás, de hombros a nuca
      pinta('cinturon', cuadro);
      for (let x = X - 30; x < X; x++) for (let y = Y - 40; y < Y - 30; y++) if (l.pix[y * l.ancho + x]) return X - x;
      return 0;
    };
    expect(atras(4) - atras(3)).toBeGreaterThanOrEqual(3);
    expect(atras(4) - atras(5)).toBeGreaterThanOrEqual(3);
    expect(POSES.cinturon.length).toBe(6);
  });

  it('pierna al banquito (V15 R4): la pantorrilla queda en piel, tendida y con 6 px de aire debajo', () => {
    const l = crearLienzo(), s = idx('s');
    limpiar(l); lenador(l, X, Y, { pose: 'pierna_banquito', cuadro: 4 });
    let piel = 0, x0 = 999, x1 = 0;
    for (let y = Y - 20; y < Y - 6; y++) for (let x = X + 14; x < X + 34; x++) {
      if (l.pix[y * l.ancho + x] !== s) continue;
      piel++; x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    }
    expect(piel).toBeGreaterThanOrEqual(30);          // antes: un bulto azul entre las manos
    expect(x1 - x0).toBeGreaterThanOrEqual(10);       // estirada: más larga que alta
    for (let x = X + 19; x < X + 25; x++) for (let y = Y - 7; y < Y; y++) expect(l.pix[y * l.ancho + x], `${x - X},${y - Y}`).toBe(0);
    limpiar(l); lenador(l, X, Y, { pose: 'pierna_banquito', cuadro: 2 });   // aún con el pantalón: nada de piel en la caña
    for (let x = X + 17; x < X + 29; x++) expect(l.pix[(Y - 12) * l.ancho + x]).not.toBe(s);
  });

  it('hacha larga (V15 R3): hoja en cuña de unos 9 × 10, mango visible y bien por encima de la cabeza', () => {
    const l = crearLienzo(), gris = new Set([idx('i'), idx('a')]);
    const alto = lenador(l, X, Y, { pose: 'hacha_alzada', cuadro: 3 }).h - lenador(l, X, Y, { pose: 'cinturon', cuadro: 5 }).h;
    expect(alto).toBeGreaterThanOrEqual(14);
    limpiar(l); lenador(l, X, Y, { pose: 'hacha_alzada', cuadro: 3 });
    let hoja = 0, mango = 0, x0 = 999, x1 = 0, y0 = 999, y1 = 0;
    for (let y = Y - 84; y < Y - 50; y++) for (let x = X - 30; x < X + 20; x++) {
      const v = l.pix[y * l.ancho + x];
      if (v === idx('m')) mango++;
      if (!gris.has(v)) continue;
      hoja++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    expect(hoja).toBeGreaterThanOrEqual(55);                      // antes: una cabeza de 6 × 8
    expect(Math.min(x1 - x0, y1 - y0)).toBeGreaterThanOrEqual(8);
    expect(mango).toBeGreaterThanOrEqual(8);                      // se ve mango entre el puño y la hoja
  });

  it('las fichas dibujan sin lanzar', () => {
    const l = crearLienzo();
    for (const [nombre, ficha] of Object.entries(FICHAS)) expect(() => ficha(l, 0), nombre).not.toThrow();
  });
});
