// Clima de la arena en Phaser: copos, vetas de la banda, aviso de la ventisca y velo. Se pinta con tres `Graphics` y un
// rectángulo reutilizados cada cuadro: no se crea ninguna textura por cuadro.
import * as Phaser from 'phaser';
import type { ConfigCombate, EstadoCombate, Vec } from '../../game/combate/tipos';
import { CLIMA, crearCopos, moverCopos, trazosCopo, vetasBanda, vetasViento, type Copo, type Trazo } from './clima_calculo';
import { PAL_ARENA } from './paleta_arena';

const hex = (k: string): number => parseInt(PAL_ARENA[k].slice(1), 16);

export class ClimaArena {
  private readonly banda: Phaser.GameObjects.Graphics;
  private readonly viento: Phaser.GameObjects.Graphics;
  private readonly nieve: Phaser.GameObjects.Graphics;
  private readonly velo: Phaser.GameObjects.Image;
  private copos: Copo[] = [];
  private faseCopos = 0;

  constructor(scene: Phaser.Scene, private readonly cfg: ConfigCombate, private readonly ancho: number, private readonly alto: number,
    private readonly origen: Vec, private readonly reducido: boolean) {
    // Las vetas de la banda y las del aviso van sobre la nieve y bajo los avisos y los personajes; los copos, sobre todo.
    this.banda = scene.add.graphics().setDepth(-6000);
    this.viento = scene.add.graphics().setDepth(-4000);
    this.nieve = scene.add.graphics().setPosition(-origen.x, -origen.y).setDepth(850000);
    this.velo = scene.add.image(-origen.x, -origen.y, 'arena_px').setOrigin(0, 0).setDisplaySize(ancho, alto).setDepth(860000).setVisible(false);
  }

  private pintar(g: Phaser.GameObjects.Graphics, trazos: Trazo[]): void {
    for (const t of trazos) { g.fillStyle(hex(t.k), 1); g.fillRect(t.x, t.y, t.w, t.h); }
  }

  actualizar(c: EstadoCombate, tMs: number, dtMs: number): void {
    const fase = c.jefe.fase, A = this.cfg.arena, V = this.cfg.jefe.viento, e = c.jefe.ext;
    const v = CLIMA[fase]?.velo ?? null;
    this.velo.setVisible(!!v);
    if (v) this.velo.setTint(hex(v[0])).setAlpha(v[1]);
    const t = this.reducido ? 0 : tMs;
    this.banda.clear();
    this.pintar(this.banda, vetasBanda(fase, t, A.radio_px, A.niebla_ancho_px));
    // La ventisca se ve: vetas durante el aviso (600 ms) y la racha, según la fase y la dirección que trae el motor.
    this.viento.clear();
    const fv = fase === 2 && e && e.vientoFase !== 'espera' ? e.vientoFase : null;
    if (fv) {
      const avance = 1 - Math.max(0, c.jefe.vientoMs) / Math.max(1, fv === 'aviso' ? V.aviso_ms : V.duracion_ms);
      this.pintar(this.viento, vetasViento(e!.vientoDir, avance, fv === 'racha'));
    }
    if (this.faseCopos !== fase) { this.copos = crearCopos(fase, this.ancho, this.alto); this.faseCopos = fase; }
    if (!this.reducido) moverCopos(this.copos, fase, dtMs, this.ancho, this.alto, fv === 'racha' ? e!.vientoDir : null);
    this.nieve.clear();
    for (const p of this.copos) this.pintar(this.nieve, trazosCopo(p, fase, fv === 'racha' ? e!.vientoDir : null));
  }
}
