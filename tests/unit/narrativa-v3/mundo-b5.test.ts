// B5: el mundo cuadra con la historia. Comprueba el enlace de los textos con el juego, no los textos mismos.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { textoObjeto } from '../../../src/game/narrativa/reacciones';
import { textos } from '../../../src/game/narrativa/textos';

const t = textos();
const leer = (f: string): string => readFileSync(f, 'utf8');
const layout = JSON.parse(leer('data/mundo_layout.json')) as { pole: { after_card: number; text: string; text_after: string } };
const balance = JSON.parse(leer('data/balance.json')) as { zones: Record<string, { name: string }> };

function fuentes(dir: string): string[] {
  return readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? fuentes(p) : /\.(ts|css)$/.test(n) ? [p] : [];
  });
}
const SRC = fuentes('src');

describe('objetos del mundo', () => {
  it('el encino cambia a su segunda etapa al leer su carta y ninguna etapa menciona la escopeta', () => {
    const e = t.objetos.encino.etapas;
    expect(textoObjeto('encino', [])).toBe(e[0].texto);
    expect(textoObjeto('encino', [e[1].carta])).toBe(e[1].texto);
    for (const x of e) expect(x.texto.toLowerCase()).not.toContain('escopeta');
  });
  it('el poste del layout cambia en la misma carta que la etapa de textos.json', () => {
    const e = t.objetos.poste.etapas;
    expect(layout.pole.after_card).toBe(e[1].carta);
    expect(layout.pole.text_after).toBe(e[1].texto);
    expect(layout.pole.text).toBe(e[0].texto);
  });
});

describe('caída por oso', () => {
  it('la disculpa llega a la pantalla de caída desde textos.json y cabe dentro de sus 3,2 s', () => {
    expect(t.oso.caida.disculpa.length).toBeGreaterThan(0);
    const main = leer('src/main.ts');
    expect(main).toMatch(/pantallaCaida\(\{[^}]*linea: textoOso\.caida\.disculpa/);
    const p = leer('src/ui/combate/pantallas.ts');
    const num = (k: string): number => Number(new RegExp(k + '\\s*=\\s*(\\d+)').exec(p)![1]);
    expect(num('LINEA_MS')).toBeLessThan(num('CAIDA_TOTAL_MS'));
    const pantallaS = (JSON.parse(leer('data/osos.json')) as { caida: { pantalla_s: number } }).caida.pantalla_s;
    expect(num('CAIDA_TOTAL_MS')).toBe(pantallaS * 1000); // sin alargar la secuencia
  });
});

describe('restos y nombres', () => {
  it('el nombre de zona solo lo lee la celebración de apertura (hud.ts); ningún banner nuevo', () => {
    const nombres = Object.values(balance.zones).map(z => z.name);
    expect(nombres.length).toBeGreaterThan(0);
    const LEE_NOMBRE = /zones[^;]*\.name\b|\bz\.name\b|\bzone\.name\b/;
    const lectores = SRC.filter(f => LEE_NOMBRE.test(leer(f))).map(f => f.split(sep).join('/'));
    expect(lectores).toEqual(['src/ui/hud.ts']);
    for (const f of SRC) for (const n of nombres) expect(leer(f).includes(`'${n}'`) || leer(f).includes(`"${n}"`), `${f} lleva "${n}"`).toBe(false);
  });
  it('src no trae textos de la historia vieja', () => {
    for (const f of SRC.filter(x => !x.includes('matrices'))) {
      const c = leer(f);
      for (const r of ['TU CASA', 'NOSOTROS', 'Bajo Encino', 'mesa de piedra']) expect(c, `${f}: ${r}`).not.toContain(r);
    }
  });
});
