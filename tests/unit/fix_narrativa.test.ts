// Correcciones de presentación de la lectura final: contratos de CSS, de datos y de funciones puras.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { partesFirma } from '../../src/ui/carta';
import { ICONOS } from '../../src/ui/iconos';
import { allSprites } from '../../src/render/sprites';
import { mostrarLinea } from '../../src/arena/letrero';

const leer = (f: string): string => readFileSync(f, 'utf8');
const json = (f: string) => JSON.parse(leer(`data/${f}`));

/** Declaraciones de todas las reglas cuyo selector (en una lista separada por comas) es exactamente `sel`, en orden. */
function declaraciones(css: string, sel: string): string {
  const out: string[] = [];
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].split(',').map(s => s.trim()).includes(sel)) out.push(m[2]);
  }
  return out.join(';');
}
const ultimo = (decl: string, prop: string): string => {
  const r = [...decl.matchAll(new RegExp(String.raw`(?:^|[;\s])${prop}\s*:\s*([^;]+)`, 'g'))].map(m => m[1].trim());
  return r[r.length - 1] ?? '';
};

describe('letra de cada voz', () => {
  const final = leer('src/render/final.css');
  it('la última línea lleva la letra firme de las cartas y los créditos la sans', () => {
    const l = declaraciones(final, '.final-linea');
    expect(ultimo(l, 'font')).toMatch(/italic/);
    expect(ultimo(l, 'font')).toMatch(/Georgia/);
    const c = declaraciones(final, '.final-credito');
    expect(ultimo(c, 'font')).toMatch(/system-ui/);
    expect(ultimo(c, 'font')).not.toMatch(/Georgia|italic/);
  });
  it('fuera de las cartas cada voz conserva su letra', () => {
    const puerta = declaraciones(leer('src/arena/integracion.css'), '.letrero-inscripcion');
    expect(ultimo(puerta, 'font')).toMatch(/Georgia/);
    expect(ultimo(puerta, 'font')).toMatch(/italic/);
    const tor = declaraciones(leer('src/arena/integracion.css'), '.letrero-linea[data-torcido="2"]');
    expect(tor).toMatch(/Georgia/);
    const cb = leer('src/ui/combate/combate.css');
    expect(declaraciones(cb, '.cb-flotante.letra-perfecta')).not.toMatch(/Courier/);
    expect(declaraciones(cb, '.cb-flotante.letra-perfecta')).toMatch(/system-ui/);
    expect(declaraciones(cb, '.cb-flotante.susurro')).toMatch(/Georgia/);
    expect(declaraciones(cb, '.cb-flotante.se-tuerce')).toMatch(/rotate\(-1\.5deg\)/);
  });
  it('la letra de Lucía cambia con los años: solo la 14 (más grande) y la 15 (de niña) se apartan de la letra común, sin efecto de prisa en la 2', () => {
    const html = leer('index.html');
    const conRegla = [...html.matchAll(/\[data-card="(\d+)"\]/g)].map(m => m[1]);
    expect([...new Set(conRegla)].sort()).toEqual(['14', '15']);
    const tam = (n: number): number => Number(new RegExp(`\\[data-card="${n}"\\] \\.paper-body[^{]*\\{[^}]*?(?:font-size: |font: )(\\d+)px`).exec(html)![1]);
    expect(tam(15)).toBeGreaterThan(tam(14));
    expect(html).toMatch(/\[data-card="15"\] \.paper-body[^{]*\{[^}]*cursive/);
  });
});

describe('hojas de la pausa', () => {
  it('las hojas tienen reglas y solo se muestran con la clase hojas', () => {
    const html = leer('index.html');
    expect(html).toMatch(/\.leaves i\s*\{[^}]*animation:\s*hoja/);
    expect(html).toMatch(/\.hojas \.leaves\s*\{[^}]*display:\s*block/);
    expect(html).toMatch(/@keyframes hoja/);
    expect(html).toMatch(/prefers-reduced-motion[^{]*\{[^}]*\.leaves i/);
  });
});

describe('rótulo de la fase 3', () => {
  it('vacío deja un renglón en blanco y no desaparece', () => {
    const d = declaraciones(leer('src/ui/combate/combate.css'), '.cb-fase:empty');
    expect(d).not.toMatch(/display:\s*none/);
    expect(d).toMatch(/border-bottom/);
  });
});

describe('firma de las cartas', () => {
  it('separa las marcas del texto', () => {
    expect(partesFirma('[conejito]', false)).toEqual({ conejo: true, orejasAbajo: false, bufanda: false, texto: '' });
    expect(partesFirma('[conejito orejas abajo]', true)).toMatchObject({ conejo: true, orejasAbajo: true, texto: '' });
    expect(partesFirma('[conejito] de mí, para mí', false)).toMatchObject({ conejo: true, texto: 'de mí, para mí' });
    expect(partesFirma('Lucía, 12 años [bufanda]', false)).toMatchObject({ conejo: false, bufanda: true, texto: 'Lucía, 12 años' });
    expect(partesFirma('tu casa', false)).toMatchObject({ conejo: false, bufanda: false, texto: 'tu casa' });
    expect(partesFirma('', false).texto).toBe('');
  });
  it('ninguna firma real deja corchetes en el texto', () => {
    for (const c of json('cartas.json').cartas as { firma: string; falsa?: boolean }[]) {
      expect(partesFirma(c.firma, !!c.falsa).texto).not.toMatch(/[\[\]]/);
    }
  });
  it('el conejo de orejas caídas es otro dibujo del mismo tamaño', () => {
    const a = ICONOS.conejo, b = ICONOS.conejoOrejasAbajo;
    expect(b).toBeDefined();
    expect(b.length).toBe(a.length);
    expect(b[0].length).toBe(a[0].length);
    expect(b.join('')).not.toBe(a.join(''));
    expect(ICONOS.bufanda?.length).toBeGreaterThan(0);
  });
});

describe('cabaña', () => {
  it('queda junto a la base, no junto a la puerta de la arena', () => {
    const lay = json('mundo_layout.json');
    const [cx, cy] = lay.upgrade_circles.cabana as number[];
    const [rx, ry] = lay.landmarks.cabin_respawn as number[];
    const [sx, sy] = lay.player.start as number[];
    const [dx, dy] = lay.landmarks.arena_door as number[];
    expect(Math.hypot(cx - sx, cy - sy)).toBeLessThan(120);
    expect(Math.hypot(rx - sx, ry - sy)).toBeLessThan(120);
    expect(Math.hypot(cx - dx, cy - dy)).toBeGreaterThan(1000);
  });
});

describe('clienta de la bufanda', () => {
  const f = (n: number) => allSprites().find(s => s.key === `clienta_${n}`)!.frames;
  const top = (rows: string[]): number => rows.findIndex(r => /[^.]/.test(r));
  const colores = (fr: string[][]): string => [...new Set(fr.flat().join('').replace(/\./g, ''))].sort().join('');
  it('es la misma persona en las tres primeras etapas, más baja cuanto menos cartas', () => {
    expect(colores(f(0))).toBe(colores(f(2)));
    expect(colores(f(1))).toBe(colores(f(2)));
    expect(top(f(0)[0])).toBe(top(f(2)[0]) + 4);
    expect(top(f(1)[0])).toBe(top(f(2)[0]) + 2);
  });
  it('la de la etapa más baja lleva la bufanda colgando hasta las rodillas', () => {
    const ult = (fr: string[]) => fr.map((r, y) => (r.includes('y') ? y : -1)).reduce((a, b) => Math.max(a, b), -1);
    expect(ult(f(0)[0])).toBeGreaterThan(ult(f(2)[0]));
  });
});

describe('puerta con la partida terminada', () => {
  it('la línea del bosque se esconde cuando ya se ganó', () => {
    expect(mostrarLinea('algo', false)).toBe(true);
    expect(mostrarLinea('algo', true)).toBe(false);
    expect(mostrarLinea('', false)).toBe(false);
  });
});

describe('burbujas del final', () => {
  it('la primera queda arriba', () => {
    expect(leer('src/render/reacciones.ts')).toMatch(/q\.y - 58 \+ i \* 12/);
  });
});
