// Huellas en la nieve de la zona 5 (osos-v3 §10.3): el jugador deja 1 px `q` cada 8 px y los osos 2 px. Duran 4 s y hay una
// reserva fija de 24 + 24 imágenes: cuando se acaba, la huella más vieja se reutiliza. Nada se crea durante el juego.
import type { GameObjects, Scene } from 'phaser';

export const HUELLAS_RESERVA = 24;
export const HUELLA_CADA_PX = 8;
export const HUELLA_DURA_MS = 4000;
/** Último tramo en que la huella se desvanece. */
export const HUELLA_FUNDIDO_MS = 800;
/** Un salto mayor que esto entre dos cuadros es un teletransporte (reaparecer): no deja huellas en el camino. */
export const HUELLA_SALTO_PX = 64;

/** La `q` sola se confunde con las motas del suelo (mismo color): se oscurece un poco al dibujarla. */
export const TINTE_HUELLA = 0xc0c8d4;

export type TipoHuella = 'jugador' | 'oso';

export interface Huella {
  x: number; y: number; nacioMs: number; viva: boolean;
}

/** Anillo de `n` huellas: al llenarse reutiliza la más vieja. Lógica pura. */
export class Anillo {
  readonly huellas: Huella[];
  private sig = 0;
  constructor(n: number) { this.huellas = Array.from({ length: n }, () => ({ x: 0, y: 0, nacioMs: 0, viva: false })); }
  poner(x: number, y: number, ahoraMs: number): number {
    const i = this.sig;
    this.sig = (this.sig + 1) % this.huellas.length;
    Object.assign(this.huellas[i], { x, y, nacioMs: ahoraMs, viva: true });
    return i;
  }
  /** Marca como muertas las que ya cumplieron su tiempo y devuelve cuántas siguen vivas. */
  caducar(ahoraMs: number): number {
    let n = 0;
    for (const h of this.huellas) {
      if (h.viva && ahoraMs - h.nacioMs >= HUELLA_DURA_MS) h.viva = false;
      if (h.viva) n++;
    }
    return n;
  }
}

/** Opacidad de una huella de edad `edadMs`: llena hasta el último tramo y luego se apaga. */
export function alfaHuella(edadMs: number): number {
  if (edadMs < 0 || edadMs >= HUELLA_DURA_MS) return 0;
  return Math.min(1, (HUELLA_DURA_MS - edadMs) / HUELLA_FUNDIDO_MS);
}

/** Cuenta la distancia andada por cada caminante y dice dónde toca dejar huella (una cada `HUELLA_CADA_PX`). */
export class Pisadas {
  private readonly ultimo = new Map<string | number, { x: number; y: number; resto: number; pie: 1 | -1 }>();

  mover(id: string | number, x: number, y: number): { x: number; y: number }[] {
    const u = this.ultimo.get(id);
    if (!u) { this.ultimo.set(id, { x, y, resto: 0, pie: 1 }); return []; }
    const dx = x - u.x, dy = y - u.y;
    const d = Math.hypot(dx, dy);
    u.x = x; u.y = y;
    if (d > HUELLA_SALTO_PX) { u.resto = 0; return []; }
    const out: { x: number; y: number }[] = [];
    u.resto += d;
    while (u.resto >= HUELLA_CADA_PX && d > 0) {
      u.resto -= HUELLA_CADA_PX;
      // Perpendicular al avance: un pie a la izquierda y el siguiente a la derecha.
      out.push({ x: Math.round(x - dy / d * u.pie), y: Math.round(y + dx / d * u.pie) });
      u.pie = u.pie === 1 ? -1 : 1;
    }
    return out;
  }

  olvidar(id: string | number): void { this.ultimo.delete(id); }
}

export class Huellas {
  private readonly anillos: Record<TipoHuella, Anillo> = { jugador: new Anillo(HUELLAS_RESERVA), oso: new Anillo(HUELLAS_RESERVA) };
  private readonly imagenes: Record<TipoHuella, GameObjects.Image[]>;
  private readonly pisadas = new Pisadas();

  /** `profundidad`: por debajo de todo lo que se mueve pero por encima del suelo. */
  constructor(scene: Scene, private readonly reducido = false, profundidad = 1) {
    const crear = (key: string): GameObjects.Image[] => Array.from({ length: HUELLAS_RESERVA }, () =>
      scene.add.image(0, 0, key).setOrigin(0.5, 0.5).setTint(TINTE_HUELLA).setDepth(profundidad).setVisible(false));
    this.imagenes = { jugador: crear('huella_jugador'), oso: crear('huella_oso') };
  }

  /** Avisa de dónde está un caminante este cuadro; si anduvo lo suficiente deja huella. */
  pisar(tipo: TipoHuella, id: string | number, x: number, y: number, ahoraMs: number): void {
    for (const p of this.pisadas.mover(`${tipo}:${id}`, x, y)) this.anillos[tipo].poner(p.x, p.y, ahoraMs);
  }

  /** Olvida a un caminante (por ejemplo, un oso que vuelve a su guarida). */
  olvidar(tipo: TipoHuella, id: string | number): void { this.pisadas.olvidar(`${tipo}:${id}`); }

  /** Pinta las huellas vivas. Con prefers-reduced-motion no se desvanecen: están y desaparecen de golpe. */
  sync(ahoraMs: number): void {
    for (const tipo of ['jugador', 'oso'] as const) {
      this.anillos[tipo].caducar(ahoraMs);
      this.anillos[tipo].huellas.forEach((h, i) => {
        const img = this.imagenes[tipo][i];
        img.setVisible(h.viva);
        if (!h.viva) return;
        img.setPosition(h.x, h.y).setAlpha(this.reducido ? 1 : alfaHuella(ahoraMs - h.nacioMs));
      });
    }
  }

  /** Cuántas huellas hay a la vista (para pruebas y para la demo). */
  vivas(tipo: TipoHuella): number { return this.anillos[tipo].huellas.filter(h => h.viva).length; }

  destroy(): void {
    for (const t of ['jugador', 'oso'] as const) for (const i of this.imagenes[t]) i.destroy();
  }
}
