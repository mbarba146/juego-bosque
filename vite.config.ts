// npm run build        -> dist/: el build en carpeta, el que se publica (con public/: manifest e íconos, y con CSP)
// npm run build:single -> dist-single/index.html: un solo archivo con todo adentro, el que abren las pruebas
// Vitest lee el bloque test; Playwright tiene su propia config.
import { createHash } from 'node:crypto';
import { defineConfig, type Plugin } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { TIEMPOS_TS, vaciarNombres } from './scripts/sin-nombres-planos.ts';

/** En el build de un solo archivo no hay public/: se quitan los <link> del manifest y del ícono (marcados data-pwa). */
function quitarPwaEnSingle(): Plugin {
  return {
    name: 'quitar-pwa-en-single',
    transformIndexHtml: html => html.replace(/<link [^>]*data-pwa[^>]*>\n?/g, ''),
  };
}

/**
 * La película final va en el juego, pero los nombres de sus planos son del panel de revisión: se vacían al compilar
 * (scripts/sin-nombres-planos.ts). Antes de quitar los tipos (`pre`), sobre el TypeScript tal como está en disco.
 */
function sinNombresDePlanos(): Plugin {
  return {
    name: 'sin-nombres-de-planos',
    apply: 'build', // ni en Vitest ni en el servidor de desarrollo: las pruebas del panel leen los nombres
    enforce: 'pre',
    transform(code, id) {
      if (!TIEMPOS_TS.test(id)) return null;
      const r = vaciarNombres(code);
      if (r.vaciados === 0) throw new Error('sin-nombres-de-planos: no se vació ningún nombre de src/cinematica/planos/tiempos.ts');
      return { code: r.codigo, map: null };
    },
  };
}

/**
 * Content-Security-Policy del build publicado (dist/). GitHub Pages no deja poner cabeceras,
 * así que va en un <meta>. Solo en `vite build` normal: el servidor de desarrollo necesita
 * scripts en línea y WebSocket, y el build de un solo archivo lleva todo el JS en línea.
 *
 * - Sin 'unsafe-eval' ni 'unsafe-inline': el único <style> en línea se autoriza por su hash.
 * - img-src lleva data: porque Phaser crea sus texturas internas desde imágenes data: al arrancar
 *   (sin eso no dibuja nada). blob: no hace falta.
 * - Si algún día el HTML lleva un <script> en línea o un atributo style=, el build falla aquí
 *   en vez de publicar una página que el navegador bloquearía.
 * tests/integration/csp.spec.ts comprueba que el juego corre con esta política sin violaciones.
 */
function cspEnBuild(): Plugin {
  return {
    name: 'csp-en-build',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (/<script\b(?![^>]*\bsrc=)[^>]*>/i.test(html)) throw new Error('CSP: hay un <script> en línea en index.html');
        if (/\sstyle\s*=/i.test(html.replace(/<style[\s\S]*?<\/style>/gi, ''))) throw new Error('CSP: hay un atributo style= en index.html');
        // El navegador calcula el hash sobre el texto ya leído, con los saltos de línea como \n.
        const hashes = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
          .map(m => `'sha256-${createHash('sha256').update(m[1].replace(/\r\n?/g, '\n')).digest('base64')}'`);
        const csp = [
          "default-src 'self'",
          "script-src 'self'",
          `style-src 'self' ${hashes.join(' ')}`.trim(),
          "img-src 'self' data:",
          "connect-src 'self'",
          "manifest-src 'self'",
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join('; ');
        const metas = `<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="referrer" content="no-referrer">`;
        if (!/<meta charset="utf-8">/i.test(html)) throw new Error('CSP: no se encontró <meta charset> en index.html');
        // Justo después del charset: antes de cualquier estilo o script, que es desde donde aplica.
        return html.replace(/<meta charset="utf-8">/i, m => `${m}\n${metas}`);
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  // Rutas relativas, para que el build funcione desde cualquier carpeta.
  base: './',
  // public/ lleva el manifest y los íconos de la PWA; el archivo único no los necesita.
  publicDir: mode === 'single' ? false : 'public',
  plugins: mode === 'single' ? [sinNombresDePlanos(), quitarPwaEnSingle(), viteSingleFile()] : [sinNombresDePlanos(), cspEnBuild()],
  // Solo la página del juego: otras páginas del proyecto no se escanean en busca de paquetes.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    emptyOutDir: true,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
}));
