// Final de la pelea: el jefe se deshace en ceniza (`k` y `p`) que sube hacia el norte y queda la carta sobre la mancha.
import * as Phaser from 'phaser';
import type { ConfigCombate, EstadoCombate } from '../../game/combate/tipos';
import { ORIGENES } from './efectos';
import { HITBOX_JEFE } from './hitbox_jefe';
import type { JefeArena } from './jefe_arena';
import { PAL_ARENA } from './paleta_arena';
import { BAJA_MANCHA_PX } from './suelo_arena';

const GRANOS = 18;
/** Ms que tarda el jefe en desvanecerse, y ms hasta que la carta está del todo visible; la ceniza dura el doble. */
const DISUELVE_MS = 700, CARTA_DESDE_MS = 450, CARTA_MS = 450, CENIZA_MS = 1400;
const hex = (k: string): number => parseInt(PAL_ARENA[k].slice(1), 16);

interface Grano { im: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number }

export class FinalArena {
  private ms = -1;
  private readonly granos: Grano[] = [];
  private carta: Phaser.GameObjects.Image | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly cfg: ConfigCombate, private readonly jefe: JefeArena, private readonly reducido: boolean) {}

  get activo(): boolean { return this.ms >= 0; }

  /** Empieza la disolución: ceniza sobre el cuerpo del jefe y la carta, aún invisible, sobre la mancha. */
  empezar(c: EstadoCombate): void {
    if (this.ms >= 0) return;
    this.ms = 0;
    const { x, y: yLogica } = c.jefe, y = yLogica - HITBOX_JEFE[c.jefe.fase].cy, alto = this.jefe.imagen.height;
    for (let i = 0; i < GRANOS; i++) {
      const gx = x + ((i % 6) - 2.5) * 3, gy = y - 4 - (i % 3) * (alto / 4);
      const im = this.scene.add.image(Math.round(gx), Math.round(gy), 'arena_px').setTint(hex(i % 2 ? 'k' : 'p')).setDepth(900000);
      im.setDisplaySize(i % 3 ? 1 : 2, i % 3 ? 1 : 2);
      // Hacia el norte: vy siempre negativa; un poco de deriva a los lados.
      this.granos.push({ im, x: gx, y: gy, vx: ((i % 5) - 2) * 3, vy: -(10 + (i % 4) * 5) });
    }
    const L = this.cfg.arena.lumbre, o = ORIGENES.get('arena_carta_suelo') ?? [0.5, 1];
    this.carta = this.scene.add.image(Math.round(L.x), Math.round(L.y + BAJA_MANCHA_PX), 'arena_carta_suelo').setOrigin(o[0], o[1]).setAlpha(0).setDepth(-4500);
  }

  actualizar(dtMs: number): void {
    if (this.ms < 0) return;
    this.ms += dtMs;
    this.jefe.atenuar(1 - Math.min(1, this.ms / DISUELVE_MS));
    this.carta?.setAlpha(Math.min(1, Math.max(0, (this.ms - CARTA_DESDE_MS) / CARTA_MS)));
    for (const g of this.granos) {
      if (!this.reducido) { g.x += (g.vx * dtMs) / 1000; g.y += (g.vy * dtMs) / 1000; }
      g.im.setPosition(Math.round(g.x), Math.round(g.y)).setAlpha(Math.max(0, 1 - this.ms / CENIZA_MS));
    }
  }
}
