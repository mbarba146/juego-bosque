// Build de una demo suelta: DEMO=arena npx vite build --config vite.demo.config.ts
// Entrada tests/demo/${DEMO}.html, salida dist-demo/${DEMO}/ en un solo archivo. Sin CSP.
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const demo = process.env.DEMO ?? 'arena';

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [viteSingleFile()],
  optimizeDeps: { entries: [`tests/demo/${demo}.html`] },
  build: {
    outDir: `dist-demo/${demo}`,
    emptyOutDir: true,
    rollupOptions: { input: `tests/demo/${demo}.html` },
  },
});
