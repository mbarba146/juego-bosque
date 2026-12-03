// El jefe en la arena: su pose, su sombra, el mareo y los tres puntos del conteo. Los pies están en la posición lógica
// del jefe (como en el HTML de revisión). Solo lee el estado del combate; nunca lo modifica.
import * as Phaser from 'phaser';
import type { ConfigCombate, EstadoCombate, Vec } from '../../game/combate/tipos';
import { ORIGENES } from './efectos';
import { frameDeJefe } from './frame_jefe';
import { HITBOX_JEFE, SOMBRA_JEFE } from './hitbox_jefe';
import { PAL_ARENA } from './paleta_arena';
import { sombraPlana } from './suelo_arena';

/** Del centro del cuerpo a los pies de la rodada del jefe en F3 (la pose gira sobre su centro, `dy -11` en el HTML). */
const CUERPO_RODADA_PX = 11;
const ms = (reloj: number, ciclo: number): number => Math.floor(reloj / ciclo);

export class JefeArena {
  readonly imagen: Phaser.GameObjects.Image;
  private readonly sombra: Phaser.GameObjects.Image;
  private readonly cuernos: Phaser.GameObjects.Image;
  private readonly mareo: Phaser.GameObjects.Image;
  private readonly puntos: Phaser.GameObjects.Image[] = [];
  private prev: Vec = { x: 0, y: 0 };
  private mov = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly cfg: ConfigCombate) {
    this.imagen = scene.add.image(0, 0, 'jefe_f1_idle_a', 0);
    this.sombra = scene.add.image(0, 0, sombraPlana(scene, SOMBRA_JEFE[1].w, SOMBRA_JEFE[1].h)).setOrigin(0.5, 0);
    this.cuernos = scene.add.image(0, 0, 'jefe_f2_sombra_cuernos').setVisible(false);
    this.mareo = scene.add.image(0, 0, 'vfx_mareo', 0).setOrigin(0.5, 1).setVisible(false).setDepth(800000);
    for (let i = 0; i < 3; i++) {
      const c = parseInt(PAL_ARENA.x.slice(1), 16);
      this.puntos.push(scene.add.image(0, 0, 'arena_px').setDisplaySize(2, 2).setTint(c).setVisible(false).setDepth(800000));
    }
  }

  /** Transparencia del jefe y su sombra (la disolución final). */
  atenuar(a: number): void {
    this.imagen.setAlpha(a);
    this.sombra.setAlpha(a);
    this.cuernos.setAlpha(a);
  }

  dibujar(c: EstadoCombate, reloj: number, blancoMs: number): void {
    const j = c.jefe, hb = HITBOX_JEFE[j.fase];
    const mueve = Math.hypot(j.x - this.prev.x, j.y - this.prev.y) > 0.05;
    this.mov = mueve ? 120 : Math.max(0, this.mov - 16);
    this.prev = { x: j.x, y: j.y };
    const ref = frameDeJefe(c, this.cfg, this.mov > 0, reloj);
    const rueda = ref.textura.startsWith('jefe_f3_rodada_');
    this.imagen.setTexture(ref.textura, ref.frame);
    const o = ORIGENES.get(ref.textura) ?? [0.5, 1];
    this.imagen.setOrigin(o[0], o[1]);
    const x0 = Math.round(j.x - hb.cx), y0 = Math.round(j.y - hb.cy); // pies
    let px = x0, py = rueda ? y0 - CUERPO_RODADA_PX : y0;
    const at = this.cfg.jefe.fases.find(f => f.id === j.fase)?.ataques.find(a => a.id === j.ataque);
    // Temblor de ±1 px en los últimos 150 ms del aviso; en F3 el cuerpo tiembla también en reposo y sube y baja al caminar.
    if (j.estado === 'TELEGRAPH' && at && at.telegraph_ms - j.tEstado <= 150) px += ms(reloj, 50) % 2 ? 1 : -1;
    else if (j.fase === 3 && j.estado === 'NEUTRAL') { if (this.mov > 0) py -= ms(reloj, 140) % 2; else px += ms(reloj, 120) % 2; }
    this.imagen.setPosition(px, py).setDepth(y0);
    this.sombras(j.fase, x0, y0, reloj);
    if (blancoMs > 0) this.imagen.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else this.imagen.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    const aturdido = j.estado === 'ATURDIDO';
    this.mareo.setVisible(aturdido);
    if (aturdido) this.mareo.setFrame(ms(reloj, 250) % 2).setPosition(px, y0 - this.imagen.height + 6).setDepth(y0 + 1);
    const conteo = j.fase === 3 && j.ataque === 'conteo' && j.estado !== 'NEUTRAL';
    const lit = conteo ? Math.min(3, j.golpeIdx + (j.estado === 'TELEGRAPH' ? 0 : 1)) : 0;
    this.puntos.forEach((p, i) => p.setVisible(conteo && i < lit).setPosition(px - 4 + i * 4, y0 - this.imagen.height - 4).setDepth(y0 + 1));
  }

  /** Elipse `p` en F1 y F3; en F2, la sombra de cuernos que late (alfa 1,0 y 0,8, y sube 1 px en el cuadro tenue). */
  private sombras(fase: 1 | 2 | 3, x: number, y: number, reloj: number): void {
    this.cuernos.setVisible(fase === 2);
    this.sombra.setVisible(fase !== 2);
    if (fase === 2) {
      const tenue = ms(reloj, 540) % 2 === 1;
      const k = 'jefe_f2_sombra_cuernos', o = ORIGENES.get(k) ?? [0.5, 0.5];
      this.cuernos.setOrigin(o[0], o[1]).setPosition(x, y - (tenue ? 1 : 0)).setAlpha(tenue ? 0.8 : 1).setDepth(y - 1);
      return;
    }
    const s = SOMBRA_JEFE[fase];
    this.sombra.setTexture(sombraPlana(this.scene, s.w, s.h)).setPosition(x, y + 1 - s.h).setAlpha(1).setDepth(y - 1);
  }
}
