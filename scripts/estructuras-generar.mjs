// Genera, desde las láminas de design/v3b/arte/estructuras/ (B4), las matrices de src/render/estructuras/
// y el texto de los bloques `structures` de data/. Uso: node scripts/estructuras-generar.mjs [matrices|datos]
// Las láminas viven en la raíz del proyecto (privada): ruta por DISENO o la de la raíz de este repositorio.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const DISENO = process.env.DISENO ?? resolve(aqui, '..', 'design', 'v3b', 'arte', 'estructuras'); // desde un worktree: DISENO=<raíz>/design/...
const LAMINAS = ['base-1', 'base-2', 'base-3', 'campamento-1', 'campamento-2'];
const salida = resolve('src/render/estructuras');
// Mapa de color (ronda 8): el amarillo (y) es solo de Lucía y ella no mandó construir nada; el listón y los banderines pasan al rojo del toldo (e).
const COLOR = { y: 'e' };
const recolorea = fila => [...fila].map(c => COLOR[c] ?? c).join('');

function leerLamina(n) {
  const md = readFileSync(`${DISENO}/${n}.md`, 'utf8');
  const out = {};
  for (const m of md.matchAll(/### (\w+)\n[\s\S]*?```\n([\s\S]*?)```/g)) out[m[1]] = m[2].trim().split('\n');
  return out;
}

function matrices() {
  for (const n of LAMINAS) {
    const piezas = leerLamina(n);
    const id = n.replace('-', '_');
    let ts = `// Matrices de las estructuras (lámina ${n}.md del encargo B4), generadas por scripts/estructuras-generar.mjs.\n`;
    ts += '// Una cadena por fila, un carácter por píxel, `.` transparente, claves de PAL2. No editar a mano: edita la lámina y regenera.\n';
    ts += `export const MATRICES_${id.toUpperCase()}: Record<string, string[]> = {\n`;
    for (const [k, rows] of Object.entries(piezas)) {
      const w = rows[0].length;
      if (rows.some(r => r.length !== w)) throw new Error(`${k}: filas de distinto ancho`);
      ts += `  ${k}: [\n${rows.map(r => `    '${recolorea(r)}',`).join('\n')}\n  ],\n`;
    }
    ts += '};\n';
    writeFileSync(`${salida}/matrices_${id}.ts`, ts);
    console.log(n, Object.keys(piezas).length, 'matrices,', ts.split('\n').length, 'líneas');
  }
}

const SUSTITUYE = {
  'lenador/carbonera_encendida': 'nivel_0/carbonera_apagada',
  'lenador_3/carbonera_grande': 'lenador/carbonera_encendida',
  'vendedor/fogata_encendida': 'nivel_0/fogata_fria',
  'nivel_1/fogata_encendida': 'nivel_0/fogata_fria_2',
  'nivel_2/fogata_encendida': 'nivel_0/fogata_fria_3',
};
const PEGADA = { 'lenador/lenera_techo': 'lenera', 'lenador_2/lenera_techo': 'lenador_2/lenera', 'vendedor/liston_lazo': 'mostrador', 'nivel_1/liston_lazo': 'mostrador' };
const REUTILIZA = { lenera: { sprite: 'lenera_z1', frame: 3 }, tronco: { sprite: 'tronco', frame: 0 } };

function datos() {
  const guia = readFileSync(`${DISENO}/guia.md`, 'utf8');
  const filas = guia.split('## Tabla maestra')[1].split('## Para el encargo B6')[0].split('\n')
    .filter(l => l.startsWith('| `')).map(l => l.split('|').slice(1, -1).map(c => c.trim().replace(/`/g, '')));
  const vistos = {};
  const piezas = {};
  const activa = {};
  const pegadas = {};
  for (const [de, lugar, matriz, pies, capa, , notas] of filas) {
    if (matriz.startsWith('mostrador_') || (de === 'nivel_0' && matriz === 'lenera')) continue; // la leñera de siempre ya existe // el toldo lo gobierna structures.toldo_desde
    let id = `${de}/${matriz}`;
    vistos[id] = (vistos[id] ?? 0) + 1;
    if (vistos[id] > 1) id += `_${vistos[id]}`;
    const [x, y] = pies.split(',').map(Number);
    const p = { ...(REUTILIZA[matriz] ?? { matriz }), lugar: lugar.startsWith('camp') ? 'campamento' : 'base', x, y, capa };
    const rep = notas.match(/×(\d+), paso \((-?\d+), (-?\d+)\)/);
    if (rep) p.rep = { n: Number(rep[1]), dx: Number(rep[2]), dy: Number(rep[3]) };
    const humo = [...notas.matchAll(/humo en ((?:\(\d+, \d+\)(?: y )?)+)/g)].flatMap(m => [...m[1].matchAll(/\((\d+), (\d+)\)/g)].map(q => [Number(q[1]), Number(q[2])]));
    if (humo.length) p.humo = humo;
    if (SUSTITUYE[id]) p.sustituye = SUSTITUYE[id];
    if (PEGADA[id]) p.pegada_a = PEGADA[id];
    if (matriz === 'banderines' && capa === 'pegada') pegadas[id] = 'nivel_2/cerca_troncos';
    piezas[id] = p;
    (activa[de] ??= []).push(id);
  }
  for (const [id, host] of Object.entries(pegadas)) piezas[id].pegada_a = host;
  const lin = o => JSON.stringify(o).replace(/,"/g, ', "').replace(/":/g, '": ').replace(/^\{/, '{ ').replace(/\}$/, ' }');
  const bloque = (indent, entradas) => entradas.map(([k, v]) => `${indent}"${k}": ${v}`).join(',\n');
  const layout = '  "structures": {\n' + bloque('    ', [
    ['_nota', '"Estructuras que crecen al contratar (B6). Cada pieza: matriz (src/render/estructuras) o sprite+frame ya existente, lugar, pies (x, y), capa (suelo | orden-y | pegada), rep (n, dx, dy), sustituye, pegada_a (mostrador, lenera o la id de otra pieza), humo ([x, y] dentro de la matriz). Quitar una pieza: borra su línea aquí y su id en balance.json structures.piezas."'],
    ['toldo_filas', '10'], ['margen', '12'], ['carbonera_tacto', '[54, 2290]'], ['lenera_etiqueta_dy', '-6'],
    ['capas', lin({ suelo: 0.5, pegada_delta: 0.1 })],
    ['aparicion', lin({ ms: 600, subida: 4, golpes_ms: [200, 350, 500], golpe_ms: 60, golpe_escala: 0.92, polvo_ms: 200, humo_cada_ms: 400, humo_sube: 12, humo_ms: 1500 })],
  ]) + ',\n    "piezas": {\n' + bloque('      ', Object.entries(piezas).map(([k, v]) => [k, lin(v)])) + '\n    }\n  }';
  const bal = '  "structures": {\n' + bloque('    ', [
    ['_nota', '"Estructuras que crecen (B6). niveles: contrataciones que suben el conjunto de nivel (1, 4, 8). piezas: por id de mejora (o nivel_N) las piezas que activa. toldo_desde: la contratación que trae el toldo del mostrador (null = siempre). apagar: true oculta todo el sistema."'],
    ['apagar', 'false'], ['toldo_desde', '"vendedor"'], ['niveles', '[1, 4, 8]'], ['ahumadero_mejora', '"ahumadero"'],
  ]) + ',\n    "piezas": {\n' + bloque('      ', [...Object.entries(activa).map(([k, v]) => [k, JSON.stringify(v).replace(/,/g, ', ')]), ['ahumadero', '["cazador_3/ahumadero"]']]) + '\n    }\n  }';
  for (const [f, txt] of [['data/mundo_layout.json', layout], ['data/balance.json', bal]]) {
    let s = readFileSync(f, 'utf8');
    if (s.includes('"structures"')) { console.log(f, 'ya tiene structures'); continue; }
    const i = s.lastIndexOf('}');
    s = s.slice(0, i).replace(/\s*$/, '') + ',\n' + txt + '\n}\n';
    writeFileSync(f, s);
  }
  console.log(Object.keys(piezas).length, 'piezas');
}

({ matrices, datos })[process.argv[2] ?? 'matrices']();
