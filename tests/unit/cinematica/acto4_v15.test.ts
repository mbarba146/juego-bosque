// Acto IV, V15 lote 09: las pruebas nuevas de B6 (P4.7), A14 (P4.8), A16 (P4.1) y B23 (P4.3); y las de la pasada corta B
// (P4.5, P4.1, P4.4). Archivo hermano de `acto4.test.ts`, que pasaba de 200 líneas; mismas ayudas.
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { ANCHO, EMISIVO, type Lienzo, type Plano } from '../../../src/cinematica/nucleo/tipos';
import { NIEBLA_X } from '../../../src/cinematica/escenarios/purgatorio';
import { alma, ALMAS, POSES_ALMA, QUIENES } from '../../../src/cinematica/personajes/almas';
import { anclasLenador } from '../../../src/cinematica/personajes/lenador';
import { ACTO_4, G43 } from '../../../src/cinematica/planos/acto4';
import { GRIS_46, J46 } from '../../../src/cinematica/planos/acto4_d';
import { CAM_41, CERRADO_41, G41, G44, PADRE_SENDA, PASOS_44, VIGIA } from '../../../src/cinematica/planos/acto4_a';
import { ALTO_48, CERRADO_48, G45, G48 } from '../../../src/cinematica/planos/acto4_c';

const pinta = (p: Plano, t: number, l = crearLienzo()): Lienzo => { limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0; p.dibujar(l, t, t / p.ms); return l; };
const cuenta = (l: Lienzo, si: (v: number, i: number) => boolean): number => l.pix.reduce((n, v, i) => n + (si(v, i) ? 1 : 0), 0);
const plano = (id: string): Plano => ACTO_4.find(p => p.id === id)!;
const col = (j: number): number => j % ANCHO, fil = (j: number): number => Math.floor(j / ANCHO);
const en = (j: number, x0: number, y0: number, x1: number, y1: number): boolean => col(j) >= x0 && col(j) < x1 && fil(j) >= y0 && fil(j) < y1;
const D = idx('d');
const cambia = (id: string, ta: number, tb: number, x0: number, y0: number, x1: number, y1: number): number => {
  const a = pinta(plano(id), ta), b = pinta(plano(id), tb);
  return cuenta(a, (v, j) => en(j, x0, y0, x1, y1) && v !== b.pix[j]);
};

describe('acto IV, V15 lote 09', () => {
  it('P4.1 (V15 A16): la cabaña abajo, como al abrir P1.1; sin arroyo; el árbol con cara asoma tras el tejado, lejos de la carbonera', () => {
    expect(CAM_41).toBeLessThanOrEqual(-60);
    for (const t of [300, 2800, 4000]) expect(cuenta(pinta(plano('P4.1'), t), v => v === idx('A')), `t=${t}`).toBe(0);   // el agua del arroyo
    expect(VIGIA.arbol.x - 16).toBeGreaterThan(52 + 4);                               // la carbonera llega a x 52
    expect(VIGIA.arbol.y).toBeLessThan(266);                                          // el pie, tras la pared: solo asoma por encima
  });
  it('P4.3 (V15 B23): corte a cerrado ×2 de las dos cabezas al voltear y vuelta al encuadre; la palmada es seca: alza, toca y la mano se va', () => {
    expect(cambia('P4.3', G43.voltea - 20, G43.voltea + 20, 0, 0, ANCHO, 448)).toBeGreaterThan(30000);
    expect(cambia('P4.3', G43.vuelve - 20, G43.vuelve + 20, 0, 0, ANCHO, 448)).toBeGreaterThan(30000);
    expect(G43.palmada[2] - G43.palmada[0]).toBeLessThan(300);                                     // antes, 450 ms y la mano se quedaba
    expect(cambia('P4.3', G43.palmada[1] + 50, G43.palmada[2] + 50, 0, 150, ANCHO, 300)).toBeGreaterThan(40);
  });
  it('P4.7 (V15 B6): la lazada de las almas es un aro abierto de 3 × 2 en la manga, nunca encima de la mano ni con cabo', () => {
    const con = crearLienzo(), sin = crearLienzo(), A = idx('a');
    for (const quien of QUIENES) for (const pose of POSES_ALMA) ALMAS[quien][pose].forEach((_, cuadro) => {
      limpiar(con, 0, 4); limpiar(sin, 0, 4);
      alma(con, quien, 100, 300, { pose, cuadro, pies: 'enteros' });
      alma(sin, quien, 100, 300, { pose, cuadro, pies: 'enteros', lazada: false });
      let n = 0, x0 = ANCHO, x1 = 0, y0 = 999, y1 = 0, sobreMano = 0;
      for (let j = 0; j < con.pix.length; j++) if (con.pix[j] !== sin.pix[j]) {
        const x = j % ANCHO, y = Math.floor(j / ANCHO);
        n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        if (sin.pix[j] === A) sobreMano++;
      }
      const id = `${quien} ${pose} ${cuadro}`;
      expect(sobreMano, id).toBe(0);                                                 // la mano es del gris del aro: se fundían en un "8"
      expect(n, id).toBe(5);
      expect((x1 - x0 + 1) * (y1 - y0 + 1), id).toBe(6);                             // 3 × 2 (o 2 × 3): abierto por un lado
    });
  });
  it('P4.8 (V15 A14): 1,3 s de general, corte a cerrado ×2 mientras alza la mano y espera, y corte al general (1,5 s) con la lumbre', () => {
    expect(G48.llega).toBeLessThanOrEqual(1500); expect(plano('P4.8').ms - G48.vuelve).toBeLessThanOrEqual(1500);
    expect(G48.vuelve).toBeGreaterThan(G48.voltea); expect(G48.lumbre[0]).toBeGreaterThan(G48.llega);   // la luz le llega en el cerrado
    expect(cambia('P4.8', G48.llega - 20, G48.llega + 20, 0, 0, ANCHO, 448)).toBeGreaterThan(30000);
    expect(cambia('P4.8', G48.vuelve - 20, G48.vuelve + 20, 0, 0, ANCHO, 448)).toBeGreaterThan(30000);
  });
  it('P4.8 (V15 A14): en el cerrado la pared es lisa desde su canto, la palma queda a un palmo y el viejo conserva la camisa', () => {
    const l = pinta(plano('P4.8'), 2000), xe = 103 + 2 * (NIEBLA_X - CERRADO_48.x), pared = new Set([idx('j'), idx('a')]);
    expect(cuenta(l, (v, j) => en(j, xe, 150, xe + 40, 300) && !pared.has(v))).toBe(0);              // sin tramado: no se ve blanda
    const a = anclasLenador(ALTO_48.x, ALTO_48.y, { edad: 'viejo', pose: 'mano_niebla', cuadro: 2 }), palma = 103 + 2 * (a.palmaX + 1 - CERRADO_48.x);
    expect(xe - palma).toBeGreaterThanOrEqual(4); expect(xe - palma).toBeLessThanOrEqual(16);
    expect(cuenta(l, v => v === (D | EMISIVO))).toBeGreaterThan(60);                                    // `color`: la camisa, en el gris
  });
});

describe('acto IV, V15 pasada corta B', () => {
  it('P4.5: general corto y corte a cerrado ×2; el gris sale mucho más grande y el atado pasa de la tabla a sus manos', () => {
    expect(cambia('P4.5', G45.corte - 20, G45.corte + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(15000);
    const GRIS = new Set(['F', 'i', 'G', 'a', 'z'].map(idx)), gris = (t: number): number => cuenta(pinta(plano('P4.5'), t), v => GRIS.has(v));
    expect(gris(G45.alarga + 500)).toBeGreaterThan(gris(G45.llega - 50) * 3);
    const cuerda = (t: number, x0: number, x1: number): number => cuenta(pinta(plano('P4.5'), t), (v, j) => v === idx('u') && en(j, x0, 200, x1, 280));
    expect(cuerda(G45.atado + 100, 95, 135) - cuerda(G45.toma + 100, 95, 135)).toBeGreaterThan(10);                // deja la tabla…
    expect(cuerda(G45.toma + 100, 20, 95) - cuerda(G45.atado + 100, 20, 95)).toBeGreaterThan(10);                  // …y está en sus manos
    const hilo = (y0: number, y1: number): number => cuenta(pinta(plano('P4.5'), G45.atado), (v, j) => v === idx('F') && en(j, 0, y0, 14, y1));
    expect(hilo(296, 316)).toBeGreaterThan(3); expect(hilo(200, 290)).toBe(0);              // el hilo se arrastra por el suelo; a la altura de la tabla, nada
  });
  it('P4.1: corte a cerrado ×2 sobre él; la silueta dura casi 2 s (dos cuadros de la hoja), en gris pizarra: el negro puro es solo el de él', () => {
    expect(G41.silueta[1] - G41.silueta[0]).toBeGreaterThanOrEqual(1500);
    for (const p of [0.6, 0.8]) { expect(p * 5000).toBeGreaterThanOrEqual(G41.silueta[0]); expect(p * 5000).toBeLessThan(G41.silueta[1] - 300); }
    expect(cambia('P4.1', G41.corte - 20, G41.corte + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(20000);
    const sx = 103 + 2 * (VIGIA.negro.x - CERRADO_41.x), sy = 224 + 2 * (VIGIA.negro.y - CAM_41 - CERRADO_41.y), l = pinta(plano('P4.1'), 3500);
    expect(cuenta(l, (v, j) => en(j, sx - 20, sy - 70, sx + 20, sy + 2) && v === idx('F'))).toBeGreaterThan(400);    // ahí está, de pizarra
    expect(cuenta(l, (v, j) => en(j, sx - 20, sy - 70, sx + 20, sy + 2) && v === idx('k'))).toBe(0);                 // sin negro puro
    expect(cuenta(l, (v, j) => en(j, 0, 260, 70, 360) && v === idx('k'))).toBeGreaterThan(40);                        // él sí: su contorno
  });
  it('P4.4 (O7): se va andando y viva: se aleja a la espalda de él, se vuelve a mirarlo, sale de cuadro y entra entera en la niebla', () => {
    expect(cambia('P4.4', G44.linde - 20, G44.linde + 20, 0, 56, ANCHO, 392)).toBeGreaterThan(15000);                // tres encuadres
    const bufanda = (t: number): number => cuenta(pinta(plano('P4.4'), t), v => v === idx('y'));                       // su amarillo, sin el oro de él
    expect(bufanda(G44.mira[0] + 300)).toBeGreaterThan(20); expect(bufanda(G44.linde - 30)).toBe(0);                  // se vuelve en cuadro y sale de él andando
    expect(bufanda(4000)).toBeGreaterThanOrEqual(Math.floor(bufanda(G44.corte + 200) * 0.8));                         // en la niebla, tan entera como en el sendero
    expect(PADRE_SENDA.x).toBeLessThan(PASOS_44.de); expect(PASOS_44.entra).toBeGreaterThan(392);                      // él queda a su espalda; ella ya dentro de la niebla
    expect(cambia('P4.4', G44.mira[0] - 50, G44.mira[0] + 50, 125, 220, 180, 340)).toBeGreaterThan(30);              // se vuelve…
    expect(cambia('P4.4', G44.mira[0] + 50, G44.mira[1] - 50, 125, 220, 180, 340)).toBe(0);                          // …y lo mira, quieta
  });
  it('P4.6: el gris no llega con la muchacha: ya baja en el salto de la niña (las copas) y sigue a pasos (bosque, toldo, todo)', () => {
    const grises = new Set(['F', 'G', 'i', 'a', 'j'].map(idx)), color = (t: number, y0: number, y1: number): number =>
      cuenta(pinta(plano('P4.6'), t), (v, j) => en(j, 0, y0, ANCHO, y1) && v !== 0 && v < EMISIVO && !grises.has(v));
    const [s0, s1] = J46.saltos, b = GRIS_46.baja;
    expect(color(s0 + b - 100, 0, 90)).toBeGreaterThan(3000); expect(color(s0 + b + 100, 0, 90)).toBeLessThan(200);   // las copas, con la niña
    expect(color(s0 + b + 100, 300, 448)).toBeGreaterThan(10000);                                                       // el suelo, aún verde
    expect(color(s1 + b - 100, 110, 140)).toBeGreaterThan(1500); expect(color(s1 + b + 100, 110, 140)).toBeLessThan(300); // el toldo, a media visita
  });
});
