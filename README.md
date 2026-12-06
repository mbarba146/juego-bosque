# El bosque

Juego casual para el navegador, pensado para jugarse en vertical en el teléfono: talas árboles,
cazas, vendes la carne en tu puesto y mejoras tu base. En el bosque también hay cartas.

Hecho con Phaser 4, Vite y TypeScript. No tiene servidor, cuentas ni anuncios: la partida se
guarda solo en tu navegador.

## Desarrollo

Hace falta Node 22.12 o posterior y npm 11.10 o posterior.

```bash
npm ci                 # instala lo que fija package-lock.json (sin scripts de instalación)
npm run dev            # servidor de desarrollo
npm run test:unit      # pruebas unitarias (Vitest)
npm run build          # build de producción en dist/
npm run test:e2e       # pruebas en navegador (Playwright)
```

Las pruebas en navegador usan Chrome, Edge o Chromium si están instalados (variable
`PAGE_SHOT_BROWSER` para elegir uno); si no, `npx playwright install chromium-headless-shell`.

## Estructura

- `src/game/`: la lógica del juego, sin navegador y con pruebas unitarias.
- `src/render/`: el dibujo con Phaser.
- `src/ui/`: la interfaz en HTML.
- `data/`: los valores de balance y los textos.
- `tests/`: pruebas unitarias y de integración.

## Seguridad

El sitio se publica con GitHub Actions desde `dist/`. Si encuentras un problema de seguridad,
repórtalo en privado desde la pestaña Security del repositorio ("Report a vulnerability").

## Derechos

© 2026 mbarba146. Todos los derechos reservados. El código, la historia, los textos de las cartas
y el arte de este repositorio no tienen licencia de uso: puedes verlos, pero no copiarlos,
modificarlos ni redistribuirlos sin permiso.

Las partes de terceros conservan su licencia original; ver `THIRD_PARTY_NOTICES.md`.
