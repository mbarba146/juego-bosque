// V15 lote 03: el hombre de negro tras las dos puertas (cara, tirón del hilo, mano tendida, tamaños, gateo, puerta).
import { describe, expect, it } from 'vitest';
import { ancla, POSES_CABALLERO, POSES_HAMBRIENTO, type Pose } from '../../../src/cinematica/personajes/negro';

const alto = (p: Pose): number => p.m.filter((f) => /[^.]/.test(f)).length;

describe('V15 lote 03: cara, tirón del hilo, mano tendida y tamaños', () => {
  const H = (n: string): Pose => POSES_HAMBRIENTO[n][2];
  /** Caja de la cara: ancho y alto de lo pintado en `a` cerca de la cabeza (sin la palma). */
  const cara = (p: Pose): [number, number] => {
    const c = p.anclas.cabeza; let x0 = 99, x1 = -1, y0 = 99, y1 = -1;
    p.m.forEach((f, y) => { for (let x = 0; x < f.length; x++) if ((f[x] === 'a' || (f[x] === 'k' && f[x - 1] === 'a' && f[x + 1] === 'a')) && Math.hypot(x - c[0], y - c[1]) < 9) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
    return [x1 - x0 + 1, y1 - y0 + 1];
  };
  const REMATE = ['rodillas_a', 'rodillas_b', 'mira_abajo', 'cabeza_baja', 'tirar_hilo_1', 'tirar_hilo_2', 'cae_bruces_1', 'cae_bruces_3',
    'tiende_suelo', 'cabeza_caida', 'suplica_3', 'tira_1'];
  it('R10: en las poses de P6.8–P6.9 la cara mide al menos 7 × 8 y lleva dos puntos', () => {
    for (const n of REMATE) for (const traje of [0, 2]) {
      const p = POSES_HAMBRIENTO[n][traje], [w, h] = cara(p), c = p.anclas.cabeza;
      expect(w, `${n}: ancho`).toBeGreaterThanOrEqual(7);
      expect(h, `${n}: alto`).toBeGreaterThanOrEqual(8);
      let ojos = 0;
      p.m.forEach((f, y) => { for (let x = 1; x < f.length - 1; x++) if (f[x] === 'k' && f[x - 1] === 'a' && f[x + 1] === 'a' && Math.hypot(x - c[0], y - c[1]) < 9) ojos++; });
      expect(ojos, `${n}: ojos`).toBeGreaterThanOrEqual(2);
    }
  });
  it('R10: `cabeza_baja` baja la cabeza 3 px y `mira_abajo` 2, sin mover las rodillas', () => {
    const y = (n: string): number => ancla(H(n), 'cabeza', 0, 0)[1];
    expect(y('cabeza_baja') - y('rodillas_a')).toBe(3);
    expect(y('mira_abajo') - y('rodillas_a')).toBe(2);
  });
  it('R10: al tirar del hilo los brazos se estiran y el pecho cede hacia adelante', () => {
    const a = H('tirar_hilo_1'), b = H('tirar_hilo_2');
    for (const p of [a, b]) { expect(p.anclas.manos).toBeDefined(); expect(p.anclas.pecho).toBeDefined(); }
    const dx = (p: Pose, n: string): number => ancla(p, n, 0, 0)[0];
    expect(dx(b, 'manos') - dx(a, 'manos')).toBeGreaterThanOrEqual(10);       // los puños se van hacia el hombre
    expect(dx(b, 'pecho') - dx(a, 'pecho')).toBeGreaterThanOrEqual(5);        // y el pecho detrás de ellos
    expect(dx(a, 'manos')).toBeGreaterThan(dx(a, 'pecho'));                   // agarra el hilo delante del pecho
    for (const n of ['cae_bruces_1', 'cae_bruces_2', 'cae_bruces_3']) expect(POSES_HAMBRIENTO[n], n).toBeDefined();
    expect(alto(H('cae_bruces_2'))).toBeLessThan(alto(H('tirar_hilo_2')));    // cae de verdad
  });
  it('B12: `tiende_suelo` tiende el brazo largo hacia arriba y a la derecha, con la repisa de `ofrece` y su filo claro', () => {
    const p = H('tiende_suelo'), m = ancla(p, 'mano', 0, 0).slice(), c = ancla(p, 'pecho', 0, 0).slice();
    expect(m[0] - c[0]).toBeGreaterThanOrEqual(18);                           // brazo largo
    expect(m[1]).toBeLessThan(c[1]);                                          // hacia arriba
    const palma = (q: Pose): number => q.m.reduce((n, f) => n + (f.slice(q.anclas.mano[0] - 2).match(/a/g)?.length ?? 0), 0);
    expect(palma(p)).toBeGreaterThanOrEqual(4);
    for (const n of ['ofrece', 'ofrece_pie']) expect(palma(POSES_CABALLERO[n]), n).toBeGreaterThanOrEqual(4);
    expect(p.m[0].length - 1 - p.anclas.mano[0]).toBeGreaterThanOrEqual(7);   // la palma sigue más allá de la mano
  });
  it('P5.6: tres tamaños: astas ≈ 150, caballero 96, hambriento de rodillas', () => {
    const a = alto(POSES_CABALLERO.astado);
    expect(a).toBeGreaterThanOrEqual(145);
    expect(a).toBeLessThanOrEqual(160);
    expect(a).toBeGreaterThan(alto(POSES_CABALLERO.de_pie) * 1.5);
    expect(alto(POSES_CABALLERO.de_pie)).toBeGreaterThan(alto(H('rodillas_a')) * 2);
    expect(POSES_CABALLERO.astado.m[POSES_CABALLERO.astado.ay - 1]).toMatch(/[kp]{38,}/);   // el saco llega al suelo, sin piernas
  });
  it('B13 y B14: gateo con luz bajo la panza, ancla `pecho` tendido, y las poses de la puerta', () => {
    for (let i = 1; i <= 6; i++) {
      const p = POSES_HAMBRIENTO[`gatear_${i}`][0];
      expect(p.m.slice(p.ay - 9, p.ay - 2).some((f) => /k\.{4,}k/.test(f)), `gatear_${i}`).toBe(true);   // se ve aire entre brazos y rodillas
      expect(ancla(p, 'cabeza', 0, 0)[0], `gatear_${i}`).toBeGreaterThan(ancla(p, 'mano', 0, 0)[0] - 2);   // la cabeza, por delante
    }
    for (const n of ['cae_3', 'cae_mira']) expect(H(n).anclas.pecho, n).toBeDefined();
    for (const n of ['toca_1', 'toca_2', 'envuelve_1', 'envuelve_2', 'envuelve_3']) expect(POSES_CABALLERO[n], n).toBeDefined();
    const ancho0 = (n: string): number => (POSES_CABALLERO[n].m[POSES_CABALLERO[n].ay - 6].match(/k/g) ?? []).length;
    expect(ancho0('envuelve_1')).toBeGreaterThan(ancho0('envuelve_3'));        // la sombra se gasta al subir
    expect(alto(POSES_CABALLERO.envuelve_3)).toBeGreaterThan(alto(POSES_CABALLERO.envuelve_1));
  });
});
