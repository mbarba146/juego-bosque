// Relojes, lágrimas, huellas y ventisca (plan-v3 §1d criterio 2, osos-v3 §9, §10.2 y §15 V2). Sin Phaser: escena de mentira.
import { describe, expect, it } from 'vitest';
import { Anillo, Huellas, HUELLAS_RESERVA, Pisadas, alfaHuella } from '../../../src/render/nieve/huellas';
import { Lagrimas } from '../../../src/render/nieve/lagrimas';
import { NieveRamas } from '../../../src/render/nieve/ramas';
import {
  CICLO_GOTA_MS, MANCHA_PIE_MS, PAUSA_MAX_MS, PAUSA_MIN_MS, cicloArbol, manchaVisible, marcoLagrima, pausaArbol,
  posicionCopo, tonoVentisca, type CfgVentisca,
} from '../../../src/render/nieve/reloj';
import { Ventisca, mascaraVelo } from '../../../src/render/nieve/ventisca';

// ---- Escena de mentira: cada imagen guarda lo que se le pide ----------------------------------------
interface Img { visible: boolean; x: number; y: number; frame: number; alpha: number; w: number; h: number; destruida: boolean; key: string; [k: string]: unknown }
function escena(ancho = 414, alto = 896) {
  const imgs: Img[] = [];
  const texturas = new Set<string>();
  let lienzos = 0;
  const add = {
    image(x: number, y: number, key: string, frame = 0) {
      const i: Img = { visible: true, x, y, frame, alpha: 1, w: 1, h: 1, destruida: false, key };
      const p: Record<string, unknown> = {
        setVisible(v: boolean) { i.visible = v; return p; },
        setPosition(px: number, py: number) { i.x = px; i.y = py; return p; },
        setFrame(f: number) { i.frame = f; return p; },
        setAlpha(a: number) { i.alpha = a; return p; },
        setDisplaySize(w: number, h: number) { i.w = w; i.h = h; return p; },
        setTexture(k: string) { i.key = k; return p; },
        setCrop(_x: number, _y: number, _w: number, h: number) { i.corte = h; return p; },
        setRotation() { return p; },
        destroy() { i.destruida = true; },
      };
      for (const m of ['setOrigin', 'setDepth', 'setFlipX', 'setTint', 'setScrollFactor']) p[m] = () => p;
      Object.defineProperty(p, 'visible', { get: () => i.visible });
      imgs.push(i);
      (p as { _i?: Img })._i = i;
      return p;
    },
  };
  const scene = {
    add,
    scale: { width: ancho, height: alto },
    textures: {
      exists: (k: string) => texturas.has(k),
      remove: (k: string) => { texturas.delete(k); },
      createCanvas: (k: string) => {
        texturas.add(k); lienzos++;
        return { getContext: () => ({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }), refresh() {} };
      },
    },
  };
  return { scene: scene as never, imgs, lienzos: () => lienzos };
}

const CFG: CfgVentisca = { velo_alfa: 0.6, claro_px: 56, copos_calma: 24, copos_racha: 120, vel_copos_calma: 20, vel_copos_racha: 220 };

describe('reloj de la lágrima', () => {
  it('la pausa de cada árbol sale de su id, está entre 1,5 y 4 s y no cambia entre llamadas', () => {
    const pausas = Array.from({ length: 40 }, (_, id) => pausaArbol(id));
    expect(pausas.every(p => p >= PAUSA_MIN_MS && p <= PAUSA_MAX_MS)).toBe(true);
    expect(pausaArbol(7)).toBe(pausaArbol(7));
    expect(new Set(pausas).size).toBeGreaterThan(20); // distinta por árbol
  });

  it('el frame es estable dentro del mismo instante y recorre 0 a 7 cada 280 ms', () => {
    const vistos = [0, 280, 560, 840, 1120, 1400, 1680, 1960].map(t => marcoLagrima(3, 0, t).frame);
    expect(vistos).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(marcoLagrima(3, 0, 1234)).toEqual(marcoLagrima(3, 0, 1234));
    expect(marcoLagrima(3, 0, CICLO_GOTA_MS).frame).toBeNull();
  });

  it('el ojo derecho va desfasado medio ciclo', () => {
    const c = cicloArbol(5);
    expect(marcoLagrima(5, 1, c / 2).frame).toBe(marcoLagrima(5, 0, 0).frame);
    expect(marcoLagrima(5, 1, 0)).not.toEqual(marcoLagrima(5, 0, 0));
  });

  it('el píxel del pie dura 2 s tras la caída y luego se apaga', () => {
    expect(manchaVisible(marcoLagrima(2, 0, CICLO_GOTA_MS + 10))).toBe(true);
    expect(manchaVisible({ frame: null, desdeCaida: MANCHA_PIE_MS + 1 })).toBe(false);
    expect(manchaVisible({ frame: null, desdeCaida: MANCHA_PIE_MS - 1 })).toBe(true);
    expect(manchaVisible(marcoLagrima(2, 0, 100))).toBe(false);
  });
});

describe('Lagrimas', () => {
  it('usa dos imágenes por ojo más una del pie por árbol y solo muestra la gota cuando toca', () => {
    const { scene, imgs } = escena();
    const l = new Lagrimas(scene);
    l.sync([{ id: 1, x: 100, y: 200 }], 0);
    expect(imgs.filter(i => i.key === 'lagrima')).toHaveLength(2);
    expect(imgs.filter(i => i.key === 'lagrima')[0].visible).toBe(true);
    // Posición del ojo izquierdo: x 100 − 32 + 26, y 200 − 78 + 51.
    const ojo = imgs.filter(i => i.key === 'lagrima')[0], pie = imgs.find(i => i.key === 'pixel')!;
    expect(ojo.x).toBe(94); expect(ojo.y).toBe(173);
    l.sync([{ id: 1, x: 100, y: 200 }], CICLO_GOTA_MS + 5);
    expect(ojo.visible).toBe(false);
    expect(pie.visible).toBe(true);
    expect([pie.x, pie.y]).toEqual([100, 198]); // dentro de la mancha de 5×2 del pie
  });

  it('con movimiento reducido no hay gota ni píxel', () => {
    const { scene, imgs } = escena();
    new Lagrimas(scene, true).sync([{ id: 1, x: 0, y: 0 }], 100);
    expect(imgs.every(i => !i.visible)).toBe(true);
  });

  it('oculta el árbol que ya no viene en la lista (talado)', () => {
    const { scene, imgs } = escena();
    const l = new Lagrimas(scene);
    l.sync([{ id: 1, x: 0, y: 0 }], 0);
    l.sync([], 0);
    expect(imgs.every(i => !i.visible)).toBe(true);
  });
});

describe('huellas', () => {
  it('el jugador deja una huella cada 8 px y un pie a cada lado', () => {
    const p = new Pisadas();
    p.mover('j', 0, 0);
    const marcas = [];
    for (let x = 1; x <= 40; x++) marcas.push(...p.mover('j', x, 0));
    expect(marcas).toHaveLength(5);
    expect(new Set(marcas.map(m => m.y)).size).toBe(2);
  });

  it('un salto de teletransporte no deja huellas por el camino', () => {
    const p = new Pisadas();
    p.mover('j', 0, 0);
    expect(p.mover('j', 500, 0)).toEqual([]);
  });

  it('la reserva es fija: 24 + 24, y la más vieja se reutiliza', () => {
    const a = new Anillo(HUELLAS_RESERVA);
    for (let i = 0; i < 100; i++) a.poner(i, 0, i);
    expect(a.huellas).toHaveLength(24);
    expect(a.caducar(100)).toBe(24);
    expect(Math.min(...a.huellas.map(h => h.x))).toBe(76);
  });

  it('caducan a los 4 s y se desvanecen en el último tramo', () => {
    const a = new Anillo(4);
    a.poner(0, 0, 0);
    expect(a.caducar(3999)).toBe(1);
    expect(a.caducar(4000)).toBe(0);
    expect(alfaHuella(0)).toBe(1);
    expect(alfaHuella(3600)).toBeGreaterThan(0);
    expect(alfaHuella(3600)).toBeLessThan(1);
    expect(alfaHuella(4000)).toBe(0);
  });

  it('Huellas crea exactamente 48 imágenes al arrancar y ninguna después', () => {
    const { scene, imgs } = escena();
    const h = new Huellas(scene);
    expect(imgs).toHaveLength(48);
    for (let x = 0; x < 400; x += 2) { h.pisar('jugador', 1, x, 0, x * 10); h.pisar('oso', 9, x, 50, x * 10); h.sync(x * 10); }
    expect(imgs).toHaveLength(48);
    expect(h.vivas('jugador')).toBeLessThanOrEqual(24);
    expect(h.vivas('jugador')).toBeGreaterThan(0);
  });
});

describe('tono de la ventisca', () => {
  it('en calma: 24 copos rectos y lentos, sin velo', () => {
    expect(tonoVentisca('calma', 0.5, CFG, false)).toEqual({ copos: 24, vel: 20, inclina: 0, velo: 0 });
  });
  it('en el aviso los copos se inclinan y aceleran sin velo, y llegan a la racha sin saltos', () => {
    const a = tonoVentisca('aviso', 0.5, CFG, false);
    expect(a.inclina).toBeGreaterThan(0);
    expect(a.vel).toBeGreaterThan(20);
    expect(a.velo).toBe(0);
    const finAviso = tonoVentisca('aviso', 1, CFG, false);
    const iniRacha = tonoVentisca('racha', 0, CFG, false);
    expect(iniRacha.copos).toBe(finAviso.copos);
    expect(iniRacha.vel).toBeCloseTo(finAviso.vel);
    expect(iniRacha.inclina).toBeCloseTo(finAviso.inclina);
  });
  it('en la racha son 120 copos a 220 px/s con el velo a su alfa, y el velo entra y sale con fundido', () => {
    const r = tonoVentisca('racha', 0.5, CFG, false);
    expect(r).toMatchObject({ copos: 120, vel: 220, velo: 0.6 });
    expect(tonoVentisca('racha', 0.02, CFG, false).velo).toBeLessThan(0.6);
    expect(tonoVentisca('racha', 0.98, CFG, false).velo).toBeLessThan(0.6);
  });
  it('con movimiento reducido no aceleran ni se inclinan y el velo aparece de golpe', () => {
    for (const f of ['calma', 'aviso', 'racha'] as const) {
      const t = tonoVentisca(f, 0.5, CFG, true);
      expect(t.vel).toBe(20); expect(t.inclina).toBe(0);
    }
    expect(tonoVentisca('racha', 0.01, CFG, true).velo).toBe(0.6);
    expect(tonoVentisca('aviso', 0.5, CFG, true).velo).toBe(0);
  });
  it('un copo está siempre dentro de la pantalla y se mueve con el recorrido', () => {
    for (let i = 0; i < 48; i++) for (const r of [0, 33.3, 1e4]) {
      const p = posicionCopo(i, r, 0.7, 414, 896);
      expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThan(414);
      expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThan(896);
    }
    expect(posicionCopo(3, 0, 0, 414, 896)).not.toEqual(posicionCopo(3, 50, 0, 414, 896));
  });
});

describe('velo', () => {
  it('deja un claro casi transparente de 56 px (alfa mínimo, no 0), con 5 escalones de 6 px fuera y viñeta hacia el borde', () => {
    const w = 400, h = 400;
    const m = mascaraVelo(w, h, 56, 1);
    const alfa = (x: number, y: number) => m[(y * w + x) * 4 + 3];
    const claro = alfa(200, 200);
    expect(claro).toBeGreaterThan(0);
    expect(claro).toBeLessThan(0.2 * 255);
    for (const ang of [0, 0.7, 1.9, 3, 4.4]) {
      expect(alfa(Math.round(200 + Math.cos(ang) * 55), Math.round(200 + Math.sin(ang) * 55)), `ángulo ${ang}`).toBe(claro);
    }
    const niveles = new Set<number>();
    for (let x = 200 + 57; x < 200 + 57 + 5 * 6; x += 6) niveles.add(alfa(x, 200));
    expect(niveles.size).toBe(5);
    expect(alfa(399, 200)).toBeGreaterThan(alfa(200 + 90, 200)); // la viñeta cierra el borde
    expect(alfa(399, 399)).toBe(255);
  });

  it('el velo se recorta en la frontera: nada por debajo y los copos de abajo se esconden', () => {
    const { scene, imgs } = escena();
    const v = new Ventisca(scene, CFG);
    v.sync('racha', 0.5, { x: 138, y: 300 }, 0, 400);
    expect((imgs[0] as { corte?: number }).corte).toBe(400 - (300 - 896));
    expect(v.coposVisibles()).toBeLessThan(120);
    v.sync('racha', 0.5, { x: 138, y: 300 }, 16, -700);
    expect(imgs[0].visible).toBe(false);
  });

  it('Ventisca genera la imagen del velo una vez por tamaño de pantalla y nunca más de 120 copos', () => {
    const { scene, imgs, lienzos } = escena();
    const v = new Ventisca(scene, CFG);
    const antes = imgs.length;
    for (let t = 0; t < 200; t++) v.sync('racha', 0.5, { x: 200 + t, y: 400 }, t * 16);
    expect(lienzos()).toBe(1);
    expect(v.generados).toBe(1);
    expect(imgs).toHaveLength(antes);
    expect(v.coposVisibles()).toBe(120);
    expect(antes).toBe(121);
    expect(v.coposVisibles()).toBeLessThan(150);
    (scene as unknown as { scale: { width: number } }).scale.width = 375;
    v.sync('racha', 0.5, { x: 100, y: 400 }, 4000);
    expect(lienzos()).toBe(2);
  });

  it('en calma solo se ven 24 copos y el velo está oculto', () => {
    const { scene, imgs } = escena();
    const v = new Ventisca(scene, CFG);
    v.sync('calma', 0, { x: 0, y: 0 }, 0);
    expect(v.coposVisibles()).toBe(24);
    expect(imgs[0].visible).toBe(false);
  });

  it('el velo sigue la posición del jugador en pantalla', () => {
    const { scene, imgs } = escena();
    new Ventisca(scene, CFG).sync('racha', 0.5, { x: 123, y: 456 }, 0);
    expect([imgs[0].x, imgs[0].y]).toEqual([123, 456]);
    expect(imgs[0].alpha).toBeCloseTo(0.6);
  });
});

describe('nieve de las ramas', () => {
  it('cae de a 6 copos, nunca crea imágenes nuevas y se apaga sola', () => {
    const { scene, imgs } = escena();
    const n = new NieveRamas(scene);
    const total = imgs.length;
    n.soltar(100, 200, 0);
    n.sync(10);
    expect(n.activos()).toBe(6);
    n.soltar(100, 200, 20); n.soltar(100, 200, 30);
    expect(imgs).toHaveLength(total);
    n.sync(5000);
    expect(n.activos()).toBe(0);
  });
  it('con movimiento reducido no cae nada', () => {
    const { scene } = escena();
    const n = new NieveRamas(scene, true);
    n.soltar(0, 0, 0);
    expect(n.activos()).toBe(0);
  });
});
