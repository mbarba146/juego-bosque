#!/usr/bin/env node
// Láminas PNG de la cinemática SIN navegador (design/v4/tecnica-cinematica.md §7).
//
//   node scripts/cine-lamina.mjs --modulo src/cinematica/nucleo/muestra.ts --ficha lumbre \
//        --t 0,250,500,750 --ambiente lumbre --salida C:/…/docs/capturas/v4/V01/lumbre.png
//
//   --modulo    archivo .ts que exporta FICHAS (o PLANOS); ruta relativa a donde estés o absoluta
//   --ficha     nombre dentro de FICHAS            | --plano P3.8  (busca un Plano con ese id en el módulo)
//   --t         instantes en ms, separados por coma | --p 0,0.5,1   (fracciones del plano, con --plano)
//   --ambiente  uno, varios separados por coma o "todos" (un PNG por ambiente); por defecto "neutro"
//               (paleta sin teñir). Con --plano, por defecto el ambiente del plano.
//   --salida    ruta del PNG. Con varios ambientes se usa {ambiente} en el nombre, o se añade -<ambiente>.
//   --escala    ampliación entera: por defecto 4 con un instante y 2 en hoja de contacto
//   --columnas  columnas de la hoja de contacto (por defecto, todas en una fila hasta 6)
//   --lista     solo dice qué fichas y planos trae el módulo
//
// Varios instantes = una hoja de contacto (rejilla) en un solo PNG.
// Carga el TS empaquetándolo al vuelo con rolldown (viene con Vite) a un .mjs temporal. Funciona desde
// cualquier worktree .wt/v4-*: los paquetes se resuelven hacia arriba, hasta la raíz del proyecto.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

export const ANCHO = 207, ALTO = 448;
const SEPARA = 3; // píxeles lógicos entre celdas de la hoja
const FONDO_HOJA = [72, 72, 80];

/** RGBA (w × h × 4) → PNG RGB de 8 bits. Codificador propio: solo node:zlib. */
export function codificarPNG(rgba, w, h) {
  const crudo = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0, o = 0, i = 0; y < h; y++) {
    crudo[o++] = 0; // filtro "ninguno"
    for (let x = 0; x < w; x++, i += 4) { crudo[o++] = rgba[i]; crudo[o++] = rgba[i + 1]; crudo[o++] = rgba[i + 2]; }
  }
  const trozo = (tipo, datos) => {
    const cuerpo = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]);
    const b = Buffer.alloc(cuerpo.length + 8);
    b.writeUInt32BE(datos.length, 0); cuerpo.copy(b, 4); b.writeUInt32BE(crc32(cuerpo), cuerpo.length + 4);
    return b;
  };
  const cab = Buffer.alloc(13);
  cab.writeUInt32BE(w, 0); cab.writeUInt32BE(h, 4); cab[8] = 8; cab[9] = 2; // 8 bits, RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    trozo('IHDR', cab), trozo('IDAT', deflateSync(crudo, { level: 6 })), trozo('IEND', Buffer.alloc(0)),
  ]);
}

/** Rejilla de cuadros RGBA de 207 × 448, ampliada: cada píxel lógico es un cuadro de escala × escala. */
export function componer(cuadros, escala, columnas) {
  const n = cuadros.length, col = Math.min(n, columnas), fil = Math.ceil(n / col);
  const lw = col * ANCHO + (col - 1) * SEPARA, lh = fil * ALTO + (fil - 1) * SEPARA;
  const w = lw * escala, h = lh * escala, rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < rgba.length; i += 4) { rgba.set(FONDO_HOJA, i); rgba[i + 3] = 255; }
  cuadros.forEach((c, k) => {
    const bx = (k % col) * (ANCHO + SEPARA) * escala, by = Math.floor(k / col) * (ALTO + SEPARA) * escala;
    for (let y = 0; y < ALTO * escala; y++) {
      const fila = ((y / escala) | 0) * ANCHO;
      let o = ((by + y) * w + bx) * 4;
      for (let x = 0; x < ANCHO * escala; x++, o += 4) {
        const i = (fila + ((x / escala) | 0)) * 4;
        rgba[o] = c[i]; rgba[o + 1] = c[i + 1]; rgba[o + 2] = c[i + 2]; rgba[o + 3] = 255;
      }
    }
  });
  return { rgba, w, h };
}

const barras = ruta => ruta.replace(/\\/g, '/');

/** Sube desde el módulo hasta dar con el núcleo de SU worktree; si no, usa el de este script. */
function carpetaNucleo(modulo) {
  for (let d = dirname(modulo), antes = ''; d !== antes; antes = d, d = dirname(d)) {
    if (existsSync(join(d, 'src/cinematica/nucleo/bufer.ts'))) return join(d, 'src/cinematica/nucleo');
  }
  return resolve(dirname(fileURLToPath(import.meta.url)), '../src/cinematica/nucleo');
}

/** Empaqueta el módulo TS junto con el núcleo y lo importa. */
export async function cargar(rutaModulo) {
  const modulo = resolve(rutaModulo);
  if (!existsSync(modulo)) throw new Error(`No existe el módulo: ${modulo}`);
  const nucleo = barras(carpetaNucleo(modulo));
  const carpeta = join(tmpdir(), 'cine-lamina');
  mkdirSync(carpeta, { recursive: true });
  const base = join(carpeta, `l${process.pid}-${Date.now()}`);
  writeFileSync(`${base}.entrada.ts`, [
    `export * as modulo from '${barras(modulo)}';`,
    `export { crearLienzo, limpiar } from '${nucleo}/bufer.ts';`,
    `export { aRGBA, crearTabla, AMBIENTES, AMBIENTE_IDS } from '${nucleo}/paleta_cine.ts';`,
  ].join('\n'));
  try {
    const { build } = await import('rolldown');
    await build({ input: `${base}.entrada.ts`, logLevel: 'silent', output: { file: `${base}.mjs`, format: 'esm' } });
    return await import(pathToFileURL(`${base}.mjs`).href);
  } finally {
    rmSync(`${base}.entrada.ts`, { force: true });
    rmSync(`${base}.mjs`, { force: true });
  }
}

function buscarPlano(modulo, id) {
  const todos = [];
  for (const v of Object.values(modulo)) {
    const lista = Array.isArray(v) ? v : v && typeof v === 'object' ? [v, ...Object.values(v)] : [];
    for (const p of lista) if (p && typeof p.dibujar === 'function' && typeof p.id === 'string') todos.push(p);
  }
  return { plano: todos.find(p => p.id === id), ids: [...new Set(todos.map(p => p.id))] };
}

/** Dibuja y devuelve los cuadros RGBA (uno por instante) de una ficha o de un plano. */
export function cuadros(m, { ficha, plano, ts, ps, ambiente }) {
  let dibujar, instantes, amb = ambiente;
  if (plano) {
    const { plano: pl, ids } = buscarPlano(m.modulo, plano);
    if (!pl) throw new Error(`No hay un plano "${plano}" en el módulo. Hay: ${ids.join(', ') || 'ninguno'}`);
    instantes = ts ?? (ps ?? [0, 0.5, 1]).map(p => Math.min(pl.ms - 1, Math.round(p * pl.ms)));
    dibujar = (l, t) => pl.dibujar(l, t, t / pl.ms);
    amb ??= pl.ambiente;
  } else {
    const f = m.modulo.FICHAS?.[ficha];
    if (!f) throw new Error(`No hay una ficha "${ficha}". Hay: ${Object.keys(m.modulo.FICHAS ?? {}).join(', ') || 'ninguna'}`);
    dibujar = f; instantes = ts ?? [0];
  }
  const tabla = !amb || amb === 'neutro'
    ? m.crearTabla({ sombra: '#1a1220', tinte: '#ffffff', fuerza: 0, luzBase: 4 })
    : m.AMBIENTE_IDS.includes(amb) ? amb : null;
  if (!tabla) throw new Error(`Ambiente desconocido: "${amb}". Hay: neutro, ${m.AMBIENTE_IDS.join(', ')}`);
  const l = m.crearLienzo();
  return instantes.map(t => {
    l.cam.x = 0; l.cam.y = 0;
    m.limpiar(l, 0, 4);
    dibujar(l, t);
    const rgba = new Uint8ClampedArray(ANCHO * ALTO * 4);
    m.aRGBA(l, tabla, rgba);
    return rgba;
  });
}

function argumentos(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) throw new Error(`No entiendo "${argv[i]}" (los argumentos son --nombre valor)`);
    const sigue = argv[i + 1];
    a[argv[i].slice(2)] = sigue === undefined || sigue.startsWith('--') ? true : argv[++i];
  }
  return a;
}
const numeros = v => (typeof v === 'string' ? v.split(',').map(Number) : undefined);

async function main() {
  const t0 = performance.now();
  const a = argumentos(process.argv.slice(2));
  if (!a.modulo) throw new Error('Falta --modulo <archivo.ts>. Mira la cabecera de scripts/cine-lamina.mjs');
  const m = await cargar(a.modulo);
  if (a.lista) {
    console.log('fichas:', Object.keys(m.modulo.FICHAS ?? {}).join(', ') || '(ninguna)');
    console.log('planos:', buscarPlano(m.modulo, '').ids.join(', ') || '(ninguno)');
    return;
  }
  if (!a.ficha && !a.plano) throw new Error('Falta --ficha <nombre> o --plano <id>');
  if (typeof a.salida !== 'string') throw new Error('Falta --salida <ruta.png>');
  const ts = numeros(a.t), ps = numeros(a.p);
  const ambientes = a.ambiente === 'todos' ? m.AMBIENTE_IDS : typeof a.ambiente === 'string' ? a.ambiente.split(',') : [undefined];
  for (const ambiente of ambientes) {
    const lista = cuadros(m, { ficha: a.ficha, plano: a.plano, ts, ps, ambiente });
    const escala = Number(a.escala) || (lista.length > 1 ? 2 : 4);
    const { rgba, w, h } = componer(lista, escala, Number(a.columnas) || 6);
    let salida = resolve(a.salida);
    if (ambientes.length > 1) {
      salida = salida.includes('{ambiente}') ? salida.replace('{ambiente}', ambiente) : salida.replace(/(\.png)?$/i, `-${ambiente}.png`);
    }
    mkdirSync(dirname(salida), { recursive: true });
    writeFileSync(salida, codificarPNG(rgba, w, h));
    console.log(`lámina: ${barras(salida)}  ${w}×${h}  (${lista.length} cuadro${lista.length > 1 ? 's' : ''}, ×${escala})`);
  }
  console.log(`listo en ${Math.round(performance.now() - t0)} ms`);
}

const directo = process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (directo) main().catch(e => { console.error(`cine-lamina: ${e.message}`); process.exit(1); });
