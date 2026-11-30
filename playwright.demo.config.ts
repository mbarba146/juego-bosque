// Playwright para las demos sueltas de tests/demo/ (un solo worker: la laptop tiene 8 GB).
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/demo',
  workers: 1,
  use: {
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      executablePath: process.env.PAGE_SHOT_BROWSER,
      args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
    },
  },
});
