// La película en el juego: el juego entra a ella solo por src/cinematica/indice.ts y con import() diferido (un chunk
// aparte), y el panel de revisión (src/cinematica/revision/, con los nombres de los planos) no entra: ninguna
// importación que parte de src/main.ts llega a él. Se leen las importaciones del código (estáticas, dinámicas y
// re-exportaciones). Además, los nombres de los planos se vacían al compilar (scripts/sin-nombres-planos.ts).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TIEMPOS } from '../../src/cinematica/indice';
import { TIEMPOS_TS, vaciarNombres } from '../../scripts/sin-nombres-planos';

interface Arista { a: string; dinamica: boolean; soloTipos: boolean }

const IMPORTA = /(?:^|[\s;])(?:import|export)\s+(type\s+)?(?:[^'"`;]*?\sfrom\s+)?['"]([^'"\n]+)['"]|import\(\s*['"]([^'"\n]+)['"]\s*\)/g;
const ruta = (p: string): string => normalize(p).replace(/\\/g, '/');

/** El archivo al que apunta una importación relativa (o null si es un paquete). */
function resolver(desde: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const base = join(dirname(desde), spec);
  const archivo = [base, `${base}.ts`, join(base, 'index.ts')].find(c => existsSync(c) && statSync(c).isFile());
  if (!archivo) throw new Error(`no se resuelve "${spec}" desde ${desde}`);
  return ruta(archivo);
}

/** Las importaciones de un archivo (sin comentarios). */
function aristas(archivo: string): Arista[] {
  if (!archivo.endsWith('.ts')) return [];
  const codigo = readFileSync(archivo, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  const out: Arista[] = [];
  for (const m of codigo.matchAll(IMPORTA)) {
    const dinamica = m[3] !== undefined, a = resolver(archivo, m[2] ?? m[3]);
    if (a) out.push({ a, dinamica, soloTipos: Boolean(m[1]) });
  }
  return out;
}

/** Todo lo que se carga partiendo de `inicio` (las importaciones solo de tipos se borran al compilar: no cuentan). */
function alcanzables(inicio: string): Map<string, Arista[]> {
  const vistos = new Map<string, Arista[]>(), pila = [ruta(inicio)];
  while (pila.length) {
    const f = pila.pop()!;
    if (vistos.has(f)) continue;
    const as = aristas(f);
    vistos.set(f, as);
    for (const x of as) if (!x.soloTipos) pila.push(x.a);
  }
  return vistos;
}

describe('la película en el bundle del juego', () => {
  const juego = alcanzables('src/main.ts');

  it('el juego llega a la película (y a su reproductor), así que el análisis sí sigue las importaciones', () => {
    expect(juego.has('src/cinematica/indice.ts')).toBe(true);
    expect(juego.has('src/cinematica/tiempo/reproductor.ts')).toBe(true);
    expect(juego.has('src/render/cinematica_capa.ts')).toBe(true);
  });

  it('ninguna ruta desde src/main.ts llega al panel de revisión', () => {
    const panel = [...juego.keys()].filter(f => f.startsWith('src/cinematica/revision/'));
    expect(panel).toEqual([]);
    // Control: desde el propio panel el análisis sí lo encuentra.
    expect(alcanzables('src/cinematica/revision/panel.ts').has('src/cinematica/revision/controles.ts')).toBe(true);
  });

  it('desde fuera de src/cinematica solo se importa su índice, y solo con import() diferido', () => {
    const entradas: string[] = [];
    for (const [f, as] of juego) {
      if (f.startsWith('src/cinematica/')) continue;
      for (const x of as) if (x.a.startsWith('src/cinematica/') && !x.soloTipos) entradas.push(`${f} → ${x.a}${x.dinamica ? '' : ' (estática)'}`);
    }
    expect(entradas.length).toBeGreaterThan(0);
    expect(entradas.every(e => e.endsWith('→ src/cinematica/indice.ts')), entradas.join('\n')).toBe(true);
  });
});

describe('los nombres de los planos no van en el juego', () => {
  const fuente = readFileSync('src/cinematica/planos/tiempos.ts', 'utf8');

  it('al compilar se vacía el nombre de cada uno de los planos, y nada más', () => {
    const r = vaciarNombres(fuente);
    expect(r.vaciados).toBe(TIEMPOS.length);
    for (const t of TIEMPOS) {
      expect(fuente).toContain(`'${t.nombre}'`);
      expect(r.codigo, t.nombre).not.toContain(`'${t.nombre}'`);
      expect(r.codigo).toContain(`['${t.id}', ''`);
    }
    expect(r.codigo.replace(/\['(P\d+\.\d+)', ''/g, '').length).toBe(fuente.replace(/\['(P\d+\.\d+)', '(?:[^'\\]|\\.)*'/g, '').length);
  });

  it('el build reconoce el archivo con rutas de Windows y de POSIX', () => {
    expect(TIEMPOS_TS.test('C:\\juego\\src\\cinematica\\planos\\tiempos.ts')).toBe(true);
    expect(TIEMPOS_TS.test('/juego/src/cinematica/planos/tiempos.ts?v=1')).toBe(true);
    expect(TIEMPOS_TS.test('/juego/src/cinematica/planos/tiempos_extra.ts')).toBe(false);
  });
});
