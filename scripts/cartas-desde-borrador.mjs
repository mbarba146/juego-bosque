// Pasa las 15 cartas de los borradores (design/v3b/cartas-borrador-1.md y -2.md) a data/cartas.json, o las compara.
//   node scripts/cartas-desde-borrador.mjs generar   reescribe data/cartas.json desde los .md
//   node scripts/cartas-desde-borrador.mjs comparar  falla (código 1) si el JSON difiere de los .md en un carácter
// Los borradores viven solo en la raíz del proyecto (design/ es privado): se leen con BORRADORES o, por defecto, desde ahí.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const json = join(aqui, '..', 'data', 'cartas.json');
const dir = process.env.BORRADORES ?? join(aqui, '..', 'design', 'v3b'); // desde un worktree: BORRADORES=<raíz>/design/v3b
// Voz del borrador -> valor de `voz` que el código ya entiende (src/ui/carta.ts): el demonio usa 'bosque' (hojas, letra de sistema),
// Lucía usa 'lucia' (sin efecto especial) y la falsa usa 'tu' con falsa:true (letra del jugador, hojas, orejas abajo).
const VOZ = { lucia: { voz: 'lucia' }, demonio: { voz: 'bosque' }, falsa: { voz: 'tu', falsa: true } };

export function leer() {
  const cartas = [];
  for (const f of ['cartas-borrador-1.md', 'cartas-borrador-2.md']) {
    const bloques = readFileSync(join(dir, f), 'utf8').replace(/\r/g, '').split(/^### Carta /m).slice(1);
    for (const b of bloques) {
      const lineas = b.split('\n');
      const id = Number(lineas[0].trim());
      const campo = k => (lineas.find(l => l.startsWith(`- ${k}:`)) ?? '').slice(k.length + 3).trim();
      const zona = campo('zona');
      const v = VOZ[campo('voz')];
      if (!v) throw new Error(`carta ${id}: voz desconocida`);
      const c = { id, zona_minima: zona === 'jefe' ? 6 : Number(zona), voz: v.voz };
      if (v.falsa) c.falsa = true;
      c.titulo = campo('titulo');
      c.texto = lineas.filter(l => l.startsWith('> ')).map(l => l.slice(2).trimEnd()).join('\n');
      c.firma = campo('firma');
      c.rayas = Number(campo('rayas'));
      cartas.push(c);
    }
  }
  return cartas.sort((a, b) => a.id - b.id);
}

const modo = process.argv[2];
if (modo === 'generar') {
  writeFileSync(json, JSON.stringify({ cartas: leer() }, null, 2) + '\n');
  console.log('data/cartas.json escrito: 15 cartas');
} else if (modo === 'comparar') {
  const md = leer();
  const js = JSON.parse(readFileSync(json, 'utf8')).cartas;
  const mal = [];
  if (md.length !== 15 || js.length !== 15) mal.push(`cantidad: md ${md.length}, json ${js.length}`);
  for (const m of md) {
    const j = js.find(x => x.id === m.id);
    if (!j || JSON.stringify(j) !== JSON.stringify(m)) mal.push(`carta ${m.id} difiere`);
  }
  if (mal.length) { console.error(mal.join('\n')); process.exit(1); }
  console.log(`OK: las ${md.length} cartas del JSON son idénticas a los borradores`);
} else {
  console.error('uso: node scripts/cartas-desde-borrador.mjs generar|comparar');
  process.exit(2);
}
