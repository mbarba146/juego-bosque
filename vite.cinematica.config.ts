// HTML de revisión de la cinemática en UN solo archivo (design/v4/tecnica-cinematica.md §6):
//   npx vite build -c vite.cinematica.config.ts   →   dist-cinematica/cinematica.html
// Todo el JS y el CSS van dentro; se abre con doble clic (file://), sin servidor y sin red.
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [viteSingleFile()],
  optimizeDeps: { entries: ['cinematica.html'] },
  build: {
    outDir: 'dist-cinematica',
    emptyOutDir: true,
    rollupOptions: { input: 'cinematica.html' },
  },
});
