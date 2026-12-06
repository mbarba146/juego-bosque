// V15, lote 05 (familia y elenco lejano): las razones de cada corrección, comprobadas en las matrices.
//   A4 la madre en cama · R7 el ojo de la niña · B1 ojos `k` sobre piel · A5 el elenco L · A13 anudar · V12d dejar el conejo
import { describe, expect, it } from 'vitest';
import { crearLienzo, limpiar } from '../../../src/cinematica/nucleo/bufer';
import { idx } from '../../../src/cinematica/nucleo/paleta_cine';
import { anudar } from '../../../src/cinematica/personajes/familia_duos';
import { POSES_ESPOSA, POSES_NINA } from '../../../src/cinematica/personajes/familia';
import { lejos, LEJOS, VIEJO_L } from '../../../src/cinematica/personajes/lejos';
import { allSprites } from '../../../src/render/sprites';

const filas = (m: string[], y0: number, y1: number, x0 = 0, x1 = 999): string => m.slice(Math.max(0, y0), y1).map((f) => f.slice(x0, x1)).join('');
const cuenta = (s: string, c: string): number => [...s].filter((ch) => c.includes(ch)).length;

describe('A4 · la madre en cama: hundida en la almohada, horizontal, antebrazo corto', () => {
  const [quieta, tose] = POSES_ESPOSA.toser, cae = POSES_ESPOSA.brazo_cae;
  it('ocupa la cama a lo largo (de la almohada a los pies) y el bulto no sube más de 10 px sobre el colchón', () => {
    for (const c of [quieta, ...cae]) {
      expect(c.m[0].length).toBeGreaterThanOrEqual(56);
      const manta = filas(c.m, 0, c.ay - 10, c.ax + 23);                // de la cintura a los pies, por encima de 10 px
      expect(cuenta(manta, 'DCux'), 'la manta es baja').toBe(0);
    }
  });
  it('la almohada abraza la cabeza: bollos a los dos lados y el borde de delante tapa la nuca', () => {
    const nuca = filas(quieta.m, quieta.ay - 3, quieta.ay, quieta.ax + 2, quieta.ax + 12);
    expect(cuenta(nuca, 'xC')).toBeGreaterThanOrEqual(20);
    expect(cuenta(filas(quieta.m, quieta.ay - 8, quieta.ay - 5, 0, quieta.ax), 'x'), 'bollo de la coronilla').toBeGreaterThan(0);
  });
  it('el brazo que cae cuelga del borde como antebrazo corto (≤ 12 px) y estrecho, con la mano abierta abajo', () => {
    const c = cae[2], abajo = c.m.slice(c.ay + 6).filter((f) => /[^.]/.test(f));   // bajo la caída de la manta (5 px)
    expect(c.mano[1], 'del codo, en el borde, a la punta de los dedos').toBeLessThanOrEqual(12);
    expect(c.m.findLastIndex((f) => /[^.]/.test(f)) - c.ay, 'largo bajo el colchón').toBeLessThanOrEqual(12);
    for (const f of abajo) expect(f.replace(/^\.+|\.+$/g, '').length, f).toBeLessThanOrEqual(6);   // nada de una pierna gorda
    const dedos = abajo[abajo.length - 2].replace(/\.+$/, '');
    expect(dedos.match(/s+/g)?.length ?? 0, 'dedos separados').toBeGreaterThanOrEqual(2);
    expect(c.mano[1], 'la mano, bajo el borde').toBeGreaterThan(8);
  });
  it('la tos sube los hombros 2 px y lleva una mano a la boca; sin chal cuando ya resbaló', () => {
    const alto = (c: typeof quieta, x: number): number => c.m.findIndex((f) => f[x] !== '.');
    expect(alto(quieta, quieta.ax + 20) - alto(tose, tose.ax + 20)).toBe(2);
    expect(cuenta(filas(tose.m, 0, tose.ay - 12, tose.ax + 6, tose.ax + 12), 's'), 'mano sobre la cara').toBeGreaterThan(4);
    expect(cuenta(cae[2].m.join(''), 'M')).toBe(0);
  });
});

describe('R7 y B1 · ojos `k` sobre piel, sin blanco que en el frío se vuelva placa gris', () => {
  it('en cama, la madre no lleva `w` en la cara y la niña abre un ojo de 2 × 2 con brillo', () => {
    for (const c of [...POSES_ESPOSA.toser, ...POSES_ESPOSA.brazo_cae]) expect(cuenta(filas(c.m, 0, c.ay, 0, c.ax + 15), 'w')).toBe(0);   // la cabeza (la blusa, a partir de ax + 15, sí)
    const [cerrada, abierta] = POSES_NINA.en_cama;
    expect(cuenta(filas(abierta.m, 6, 8, 7, 9), 'k')).toBe(3);
    expect(cuenta(filas(abierta.m, 6, 8, 7, 9), 'x')).toBe(1);
    expect(cuenta(abierta.m.join(''), 'w')).toBe(0);
    expect(cuenta(filas(cerrada.m, 6, 8, 7, 9), 'x')).toBe(0);
  });
});

describe('A5 · el elenco L es el de M', () => {
  const juego = new Map(allSprites().map((d) => [d.key, d.frames]));
  const lenadores = Object.keys(VIEJO_L) as (keyof typeof VIEJO_L)[];
  it('el leñador lleva gorro (la vuelta `r`) en todas sus poses, y barba de frente y de perfil', () => {
    for (const n of lenadores) LEJOS[n].f.forEach((m, i) => {
      expect(m.some((f) => (f.match(/r/g)?.length ?? 0) >= 6), `${n}[${i}] gorro`).toBe(true);   // de espaldas con la escopeta, la cabeza es más angosta
    });
    const frente = LEJOS.lenador_caminar.f[0], perfil = LEJOS.lenador_vistas.f[2];
    expect(frente.slice(6, 9).join('')).toMatch(/c{4}/);                                     // barba bajo los ojos
    expect(cuenta(filas(perfil, 6, 9), 'm')).toBeGreaterThan(2);
  });
  it('el viejo es canoso (ni un pelo castaño bajo el gorro), con overol desteñido y la cabeza 1 px más abajo', () => {
    for (const n of lenadores) VIEJO_L[n].f.forEach((m, i) => {
      const joven = LEJOS[n].f[i], top = (x: string[]): number => x.findIndex((f) => /k{5}/.test(f));
      const banda = (x: string[]): number => x.findIndex((f) => (f.match(/r/g)?.length ?? 0) >= 6);
      expect(cuenta(m.join(''), 'b'), `${n}[${i}] overol`).toBe(0);
      expect(top(m) - top(joven), `${n}[${i}] encorvado`).toBe(1);
      expect(cuenta(filas(m, banda(m) + 1, banda(m) + 4), 'c'), `${n}[${i}] sin castaño`).toBe(0);
      // lo que el joven enseña de pelo bajo el gorro, el viejo lo enseña cano (hecho bola al rodar, el gorro lo tapa todo)
      const pelo = cuenta(filas(joven, banda(joven) + 1, banda(joven) + 4), 'c');
      expect(cuenta(filas(m, banda(m) + 1, banda(m) + 5), 'ia'), `${n}[${i}] canas`).toBeGreaterThanOrEqual(Math.min(pelo, 3));
    });
  });
  it('`viejo: true` pinta el viejo; en lo que no es el leñador no cambia nada', () => {
    const a = crearLienzo(), b = crearLienzo();
    lejos(a, 'lenador_vistas', 100, 200); lejos(b, 'lenador_vistas', 100, 200, { viejo: true });
    expect(Array.from(a.pix)).not.toEqual(Array.from(b.pix));
    limpiar(a); limpiar(b);
    lejos(a, 'carne', 100, 200); lejos(b, 'carne', 100, 200, { viejo: true });
    expect(Array.from(a.pix)).toEqual(Array.from(b.pix));
  });
  it('Lucía L es castaña con trenzas (nunca rubia) y conserva la bufanda', () => {
    for (const n of ['clienta_0', 'clienta_1', 'clienta_2'] as const) LEJOS[n].f.forEach((m, i) => {
      const crudo = juego.get(n)![i], cara = m.findIndex((f) => /kss/.test(f));
      expect(cuenta(filas(m, 0, cara + 1), 't'), `${n}[${i}] rubio`).toBe(0);
      expect(cuenta(filas(m, 0, cara), 'c')).toBeGreaterThan(cuenta(filas(crudo, 0, cara), 'c') + 15);
      expect(cuenta(filas(m, cara + 3, cara + 7), 'r'), `${n}[${i}] lazo`).toBeGreaterThan(0);
      expect(cuenta(m.join(''), 'y')).toBeGreaterThan(5);
    });
  });
  it('trae las poses nuevas: de espaldas con la escopeta al hombro (3), agachado, carne y carta', () => {
    expect(LEJOS.lenador_espaldas.f).toHaveLength(3);
    for (const m of LEJOS.lenador_espaldas.f) expect(cuenta(m.join(''), 'F')).toBeGreaterThan(4);   // el cañón
    expect(LEJOS.lenador_agachado.f[0].length).toBeLessThan(LEJOS.lenador_vistas.f[2].length);
    expect(LEJOS.carne.f[0]).toEqual(juego.get('carne')![0]);
    expect(LEJOS.carta.f[0]).toEqual(juego.get('carta')![0]);
  });
});

describe('A13 · anudar: conejo oscuro, bufanda larga y punta que se mece', () => {
  it('el conejo es de nogal oscuro (`c`/`p`, un solo brillo `m`), orejas y cabeza incluidas', () => {
    const l = crearLienzo();
    anudar(l, 100, 200, 0);                                      // sin bufanda: el conejo entero, de las orejas a la base
    let oscuro = 0, claro = 0;
    for (let j = 200 - 22; j < 200 - 9; j++) for (let i = 100 - 6; i < 100 + 1; i++) {
      const v = l.pix[j * l.ancho + i] & 127;
      if (v === idx('c') || v === idx('p')) oscuro++;
      if (v === idx('m') || v === idx('r') || v === idx('t')) claro++;
    }
    expect(oscuro).toBeGreaterThanOrEqual(30);
    expect(claro).toBeLessThanOrEqual(1);
  });
  it('la punta de la bufanda se mece con `vaiven`', () => {
    const a = crearLienzo(), b = crearLienzo();
    anudar(a, 100, 200, 5, { vaiven: 0 }); anudar(b, 100, 200, 5, { vaiven: 1 });
    expect(Array.from(a.pix)).not.toEqual(Array.from(b.pix));
  });
});

describe('V12d · dejar el conejo', () => {
  it('se agacha con el atado al hombro, deja el conejo abajo y se endereza con la mano vacía', () => {
    const [lleva, deja, vacia] = POSES_NINA.dejar_conejo;
    expect(deja.m.length).toBeLessThan(lleva.m.length);
    expect(deja.mano[1]).toBeGreaterThan(lleva.mano[1]);
    expect(cuenta(vacia.m.join(''), 'p')).toBeLessThan(cuenta(lleva.m.join(''), 'p'));
  });
});
