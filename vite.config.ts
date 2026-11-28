// npm run build        -> dist/: el build en carpeta, el que se publicará (con public/: manifest e íconos)
// npm run build:single -> dist-single/index.html: un solo archivo con todo adentro, el que abren las pruebas
// Vitest lee el bloque test; Playwright tiene su propia config.
import { defineConfig, type Plugin } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** En el build de un solo archivo no hay public/: se quitan los <link> del manifest y del ícono (marcados data-pwa). */
function quitarPwaEnSingle(): Plugin {
  return {
    name: 'quitar-pwa-en-single',
    transformIndexHtml: html => html.replace(/<link [^>]*data-pwa[^>]*>\n?/g, ''),
  };
}

export default defineConfig(({ mode }) => ({
  // Rutas relativas, para que el build funcione desde cualquier carpeta.
  base: './',
  // public/ lleva el manifest y los íconos de la PWA; el archivo único no los necesita.
  publicDir: mode === 'single' ? false : 'public',
  plugins: mode === 'single' ? [quitarPwaEnSingle(), viteSingleFile()] : [],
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
