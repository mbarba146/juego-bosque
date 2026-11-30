// Icono de 16×16 del último ataque que tumbó al jugador (pantalla de caída): sale de la forma del área, no de un dibujo por ataque.
import type { ConfigCombate } from '../game/combate/tipos';

const N = 16;

function rejilla(f: (x: number, y: number) => boolean): string[] {
  return Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => (f(x + 0.5 - N / 2, y + 0.5 - N / 2) ? '#' : '.')).join(''));
}

const anillo = (r1: number, r2: number) => (x: number, y: number): boolean => { const d = Math.hypot(x, y); return d >= r1 && d <= r2; };

/** Rejilla de 16×16 según la forma del área del ataque (`.` vacío, `#` relleno). */
export function iconoDeForma(forma: string): string[] {
  switch (forma) {
    case 'cono':
    case 'semicirculo':
      // cuña que se abre hacia arriba, con la punta abajo
      return rejilla((x, y) => y < 6 && y > -7 && Math.abs(x) <= (y + 7) * 0.6 + 0.5 && Math.hypot(x, y + 7) < 14);
    case 'franja':
    case 'franjas_paralelas':
      return rejilla((x, y) => Math.abs(y) < 7 && (Math.abs(x + 4) < 1.6 || Math.abs(x - 4) < 1.6 || (forma === 'franja' && Math.abs(x) < 1.6)));
    case 'invocacion':
      return rejilla((x, y) => (Math.hypot(x + 4, y + 2) < 2.6) || (Math.hypot(x - 4, y - 3) < 2.6) || (Math.hypot(x - 3, y + 4) < 2));
    case 'circulos':
    case 'circulos_en_linea':
      return rejilla((x, y) => anillo(1.8, 3.2)(x + 5, y) || anillo(1.8, 3.2)(x - 5, y) || anillo(1.8, 3.2)(x, y));
    default:
      return rejilla(anillo(5, 7));
  }
}

/** Forma del área de un ataque según data/combate.json (null si no existe o no tiene área). */
export function formaDeAtaque(cfg: ConfigCombate, id: string | null): string | null {
  if (!id) return null;
  for (const f of cfg.jefe.fases) for (const a of f.ataques) if (a.id === id) return typeof a.area?.forma === 'string' ? a.area.forma : null;
  return null;
}

/** El icono del último ataque; sin ataque conocido, un anillo simple. */
export function iconoAtaque(cfg: ConfigCombate, id: string | null): string[] {
  return iconoDeForma(formaDeAtaque(cfg, id) ?? 'otra');
}

/** Forma de aviso para el timbre del sonido. */
export function formaAviso(cfg: ConfigCombate, id: string): 'circulo' | 'cono' | 'franja' | 'rect' | 'otra' {
  const f = formaDeAtaque(cfg, id) ?? '';
  if (f.startsWith('cono') || f === 'semicirculo') return 'cono';
  if (f.startsWith('franja')) return 'franja';
  if (f.startsWith('circulo') || f === 'invocacion') return 'circulo';
  return 'otra';
}
