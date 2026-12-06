// Capturas oficiales de la cinemática: abre el HTML de revisión en Chrome por CDP con
// Emulation.setDeviceMetricsOverride (414 × 896, escala 2, móvil) y guarda PNG con nombres neutros.
//   node scripts/cine-capturar.mjs --plano P3.8 --p 0,0.5,1   → oficial/acto3/P3.8-clave1.png, -clave2, -clave3
//   node scripts/cine-capturar.mjs --hoja P3.8 --n 6          → oficial/acto3/P3.8-hoja.png (página entera)
//   node scripts/cine-capturar.mjs --acto 3 [--n 6]           → la hoja de cada plano del acto
//   node scripts/cine-capturar.mjs --todo [--n 6]             → la hoja de los 54 planos
// Otros (no son de la prueba a ciegas; van a oficial/ o a --salida):
//   --t 90000                un instante en limpio            → oficial/t90000.png
//   --anillo [--t 90000]     manteniendo pulsado ~0,6 s        → oficial/anillo.png
//   --panel [--t 90000]      la página con panel, a 1280 × 950 de escritorio → oficial/panel.png
//   --ficha lenador.caminar --t 0,300 [--ambiente lumbre]      → oficial/ficha-lenador.caminar.png
//   --segura                 con las bandas de la zona segura  --sinrecortables   --cols N (hojas)
//   --html <ruta>            otro HTML (por omisión design/v4/revision-cinematica.html de la raíz)
//   --salida <ruta.png>      solo cuando el pedido produce UNA imagen     --dir <carpeta>  en vez de oficial/
// NO toma el turno del navegador: quien lo llama hace mkdir/rmdir de .wt/.turno-e2e (V00-reglas.md §5).
// Sale con código 1 si la página dio un error, o si la consola de Chrome tuvo errores o avisos.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
/** La raíz del proyecto es la carpeta que tiene design/v4 (este script puede vivir en un worktree de .wt/). */
function buscarRaiz() {
  for (let d = aqui; d !== dirname(d); d = dirname(d)) if (existsSync(join(d, 'design', 'v4'))) return d;
  throw new Error('No encuentro la raíz del proyecto (la carpeta con design/v4).');
}
const raiz = buscarRaiz();
const { chromium } = createRequire(import.meta.url)('playwright-core');

const arg = {};
const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) {
  if (!av[i].startsWith('--')) continue;
  arg[av[i].slice(2)] = av[i + 1] && !av[i + 1].startsWith('--') ? av[++i] : '1';
}
const ruta = (r) => (isAbsolute(r) ? r : resolve(process.cwd(), r));
const html = arg.html ? ruta(arg.html) : join(raiz, 'design', 'v4', 'revision-cinematica.html');
if (!existsSync(html)) throw new Error(`No existe ${html}. Ármalo antes: npx vite build -c vite.cinematica.config.ts`);
const oficial = arg.dir ? ruta(arg.dir) : join(raiz, 'docs', 'capturas', 'v4', 'oficial');
const MOVIL = { width: 414, height: 896, deviceScaleFactor: 2, mobile: true };
const ESCRITORIO = { width: 1280, height: 950, deviceScaleFactor: 1, mobile: false };
const comunes = { ...(arg.segura ? { segura: 1 } : {}), ...(arg.sinrecortables ? { sinrecortables: 1 } : {}) };
const columnas = arg.cols ? { cols: arg.cols } : {};
const actoDe = (id) => `acto${id[1]}`;

/** Los trabajos pedidos: { q: parámetros de URL, salida, vista, entera, pulsar }. */
function trabajos(planos) {
  const lista = [], n = arg.n ?? '6';
  const hoja = (id) => lista.push({
    q: { hoja: id, n, ...columnas }, salida: join(oficial, actoDe(id), `${id}-hoja.png`), entera: true,
  });
  const existe = (id) => { if (!planos.includes(id)) throw new Error(`No existe el plano "${id}".`); return id; };
  if (arg.todo) planos.forEach(hoja);
  if (arg.acto) planos.filter((id) => id[1] === String(arg.acto)).forEach(hoja);
  if (arg.hoja) hoja(existe(arg.hoja));
  if (arg.plano) {
    const id = existe(arg.plano);
    (arg.p ?? '0,0.5,1').split(',').forEach((p, i) => lista.push({
      q: { limpio: 1, plano: id, p, ...comunes }, salida: join(oficial, actoDe(id), `${id}-clave${i + 1}.png`),
    }));
  }
  if (arg.ficha) {
    lista.push({
      q: { ficha: arg.ficha, t: arg.t ?? '0', ...(arg.ambiente ? { ambiente: arg.ambiente } : {}), ...columnas },
      salida: join(oficial, `ficha-${arg.ficha.replace(/[^\w.,-]/g, '_')}.png`), entera: true,
    });
  } else if (arg.panel) {
    lista.push({ q: { t: arg.t ?? '0', ...comunes }, salida: join(oficial, 'panel.png'), vista: ESCRITORIO });
  } else if (arg.anillo) {
    lista.push({ q: { limpio: 1, t: arg.t ?? '90000', ...comunes }, salida: join(oficial, 'anillo.png'), pulsar: 600 });
  } else if (arg.t && !arg.plano) {
    lista.push({ q: { limpio: 1, t: arg.t, ...comunes }, salida: join(oficial, `t${arg.t}.png`) });
  }
  if (!lista.length) throw new Error('Nada que capturar: usa --plano, --hoja, --acto, --todo, --t, --anillo, --panel o --ficha.');
  if (arg.salida) {
    if (lista.length > 1) throw new Error('--salida solo vale cuando el pedido produce una imagen.');
    lista[0].salida = ruta(arg.salida);
  }
  return lista;
}

const consola = [];
let fallos = 0;
const navegador = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  const pagina = await navegador.newPage({ viewport: { width: MOVIL.width, height: MOVIL.height } });
  pagina.setDefaultTimeout(20000);
  let donde = '[inicio]';
  pagina.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consola.push(`${donde} ${m.type()}: ${m.text()}`); });
  pagina.on('pageerror', (e) => consola.push(`${donde} pageerror: ${e.message}`));
  const cdp = await pagina.context().newCDPSession(pagina);
  const abrir = async (q, vista) => {
    await pagina.setViewportSize({ width: vista.width, height: vista.height });   // el recorte de la captura de Playwright
    await cdp.send('Emulation.setDeviceMetricsOverride', vista);
    const params = new URLSearchParams(q).toString();
    await pagina.goto(pathToFileURL(html).href + (params ? '?' + params : ''));
    await pagina.waitForFunction('window.__listo === true');
    return pagina.evaluate('window.__error || ""');
  };
  // Por CDP y no con pagina.screenshot(): la de Playwright ignora la escala 2 y devuelve 414 × 896.
  const capturar = async (salida, vista, entera) => {
    const ancho = entera ? Math.max(vista.width, await pagina.evaluate('document.documentElement.scrollWidth')) : vista.width;
    const alto = entera ? await pagina.evaluate('document.documentElement.scrollHeight') : vista.height;
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: entera, clip: { x: 0, y: 0, width: ancho, height: alto, scale: 1 },
    });
    writeFileSync(salida, Buffer.from(data, 'base64'));
  };
  await abrir({ limpio: 1 }, MOVIL);
  const lista = trabajos(await pagina.evaluate('window.__planos'));
  for (const [i, tr] of lista.entries()) {
    donde = `[${Object.entries(tr.q).map(([k, v]) => `${k}=${v}`).join('&')}]`;
    const vista = tr.vista ?? MOVIL;
    const error = await abrir(tr.q, vista);
    if (error) { fallos++; console.log(`FALLO ${donde}: ${error}`); continue; }
    mkdirSync(dirname(tr.salida), { recursive: true });
    if (tr.pulsar) {
      await pagina.mouse.move(vista.width / 2, vista.height / 2);
      await pagina.mouse.down();
      await pagina.waitForTimeout(tr.pulsar);
    }
    await capturar(tr.salida, vista, Boolean(tr.entera));
    if (tr.pulsar) await pagina.mouse.up();
    console.log(`${i + 1}/${lista.length} ${tr.salida} (${vista.width}x${vista.height} a escala ${vista.deviceScaleFactor}, ${vista.mobile ? 'móvil' : 'escritorio'})`);
  }
  console.log(consola.length ? 'Consola:\n  ' + consola.join('\n  ') : 'Consola: sin errores ni avisos');
} finally {
  await navegador.close();
}
process.exitCode = fallos || consola.length ? 1 : 0;
