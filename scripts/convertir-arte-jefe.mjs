// Convierte las láminas de arte del jefe y la arena (design/v3b/arte/*.md) en los módulos matrices_umbral_*.ts.
// Uso (desde un worktree): node scripts/convertir-arte-jefe.mjs [carpeta-raiz-del-proyecto]
// La raíz trae design/ (privado, no está en los worktrees). Aplica los parches de las láminas, escribe los módulos
// y comprueba, leyendo los módulos ya escritos, que cada matriz y cada pivote son idénticos a los de la lámina.
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(process.argv[2] ?? process.env.RAIZ_BOSQUE ?? 'C:/Users/marce/Documents/juego-bosque');
const destino = join(aqui, '..', 'src', 'render', 'arena');
const url = (...r) => pathToFileURL(join(raiz, ...r)).href;
const { cargarTs } = await import(url('design', 'v3b', 'html', 'leer-ts.mjs'));
const { leerArte } = await import(url('design', 'v3b', 'html', 'leer-arte.mjs'));
const { PAL_ARENA } = await cargarTs(join(destino, 'paleta_arena.ts'));
const arte = leerArte(join(raiz, 'design', 'v3b', 'arte'), PAL_ARENA);

const MAX = 185; // líneas por módulo (el tope del proyecto es 200)
const grupos = new Map();
for (const s of Object.values(arte.sprites)) {
  const amb = s.id.split('.')[0];
  if (!grupos.has(amb)) grupos.set(amb, []);
  grupos.get(amb).push(s);
}
const nombreConst = (id) => id.replace('.', '_').toUpperCase();
const cabecera = (arch) => `// GENERADO por scripts/convertir-arte-jefe.mjs desde design/v3b/arte/${arch}. No se edita a mano: cambia la lámina y vuelve a correr el script.\n`;

for (const f of readdirSync(destino)) if (/^matrices_umbral_.*\.ts$/.test(f)) unlinkSync(join(destino, f));
const indice = []; // [id, constante, módulo]
const modulos = [];
for (const [amb, lista] of grupos) {
  let letra = 0, actual = [], lineas = 3;
  const cerrar = () => {
    if (!actual.length) return;
    const nombre = `matrices_umbral_${amb}_${'abcdefgh'[letra++]}`;
    const arch = [...new Set(actual.map((s) => s.archivo))].join(', ');
    const cuerpo = actual.map((s) => `export const ${nombreConst(s.id)}: Pose = {\n  px: ${s.px}, py: ${s.py},\n  filas: [\n${s.filas.map((r) => `    '${r}',`).join('\n')}\n  ],\n};\n`);
    writeFileSync(join(destino, `${nombre}.ts`), `${cabecera(arch)}import type { Pose } from './pose';\n\n${cuerpo.join('\n')}`);
    for (const s of actual) indice.push([s.id, nombreConst(s.id), nombre]);
    modulos.push(nombre);
    actual = []; lineas = 3;
  };
  for (const s of lista) {
    const n = s.filas.length + 6;
    if (actual.length && lineas + n > MAX) cerrar();
    actual.push(s); lineas += n;
  }
  cerrar();
}
const porModulo = new Map();
for (const [, c, m] of indice) porModulo.set(m, [...(porModulo.get(m) ?? []), c]);
const imports = [...porModulo].map(([m, cs]) => `import { ${cs.join(', ')} } from './${m}';`).join('\n');
const tabla = indice.map(([id, c]) => `  '${id}': ${c},`).join('\n');
const sombra = JSON.stringify(arte.mapas.sombra).replace(/"/g, "'").replace(/'(\w)':/g, '$1:');
writeFileSync(join(destino, 'matrices_umbral_indice.ts'),
  `${cabecera('*.md')}import type { Pose } from './pose';\n${imports}\n\n/** Todas las matrices de las láminas, por id (\`f1.idle_a\`, \`arena.nieve_tile\`...). */\nexport const ARTE: Record<string, Pose> = {\n${tabla}\n};\n\n/** MAPA_SOMBRA de jefe-f2-1.md: recolorea a los animales de la fase 2. */\nexport const MAPA_SOMBRA: Record<string, string> = ${sombra};\n`);

// ---- Comprobación: lo escrito es idéntico a las láminas ------------------------------------------
const { ARTE, MAPA_SOMBRA } = await cargarTs(join(destino, 'matrices_umbral_indice.ts'));
let n = 0, mal = 0;
for (const s of Object.values(arte.sprites)) {
  const p = ARTE[s.id];
  const igual = p && p.px === s.px && p.py === s.py && p.filas.length === s.filas.length && p.filas.every((f, i) => f === s.filas[i]);
  if (igual) n++; else { mal++; console.error(`DISTINTA: ${s.id}`); }
}
const sombraOk = JSON.stringify(MAPA_SOMBRA) === JSON.stringify(arte.mapas.sombra);
console.log(`${n} matrices idénticas a design/v3b/arte (${mal} distintas); MAPA_SOMBRA ${sombraOk ? 'idéntico' : 'DISTINTO'}`);
console.log(modulos.map((m) => `${m}.ts: ${readFileSync(join(destino, m + '.ts'), 'utf8').split('\n').length - 1} líneas`).join('\n'));
if (mal || !sombraOk || n !== Object.keys(arte.sprites).length) process.exit(1);
