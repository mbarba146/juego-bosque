// Guardia del CI: ninguna ayuda de pruebas (__vencerJefe, __colocar, __texturas, las del panel de revisión…) puede
// llegar al build publicado. La lista no se escribe a mano: sale del código, así que una ayuda nueva queda vigilada sola.
//   node scripts/guardia-ayudas.mjs [carpeta]   (por defecto dist/) → código 1 si encuentra alguna
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Donde se declaran las ayudas: window.game (hook.ts y main.ts) y window del panel de revisión. */
export const FUENTES = ['src/hook.ts', 'src/main.ts', 'src/cinematica/revision/panel.ts'];

/** Los nombres `__minúscula…` que se declaran o definen (seguidos de `(`, `:` o `?:`) en esos textos. */
export function nombresDe(textos) {
  const nombres = new Set();
  for (const t of textos) for (const m of t.matchAll(/\b(__[a-z][A-Za-z0-9]*)\??\s*[:(]/g)) nombres.add(m[1]);
  if (nombres.size === 0) throw new Error('guardia-ayudas: no se encontró ninguna ayuda en las fuentes (¿cambió el código?)');
  return [...nombres].sort();
}

/** Los archivos cuyo texto contiene alguno de los nombres, como palabra completa. */
export function buscar(nombres, archivos) {
  const re = new RegExp(`\\b(${nombres.join('|')})\\b`);
  return archivos.filter(a => re.test(a.texto)).map(a => `${a.ruta}: ${re.exec(a.texto)[1]}`);
}

function archivosDe(dir) {
  const out = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) out.push(...archivosDe(p));
    else if (/\.(js|mjs|html|css|json|webmanifest|txt)$/.test(e)) out.push(p);
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
  const dist = process.argv[2] ?? join(raiz, 'dist');
  const nombres = nombresDe(FUENTES.map(f => readFileSync(join(raiz, f), 'utf8')));
  const archivos = archivosDe(dist).map(p => ({ ruta: relative(dist, p), texto: readFileSync(p, 'utf8') }));
  if (archivos.length === 0) { console.error(`guardia-ayudas: ${dist} no tiene archivos`); process.exit(1); }
  const malos = buscar(nombres, archivos);
  if (malos.length) {
    console.error(`guardia-ayudas: hay ayudas de pruebas en el build publicado:\n  ${malos.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`guardia-ayudas: OK (${nombres.length} ayudas vigiladas en ${archivos.length} archivos: ${nombres.join(', ')})`);
}
