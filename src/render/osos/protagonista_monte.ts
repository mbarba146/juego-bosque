// El protagonista en la zona 5: las mismas vistas con escopeta, rodada, disparo, frasco y caída de la arena
// (matrices_prota), leyendo el EstadoJugador del monte. Se dibuja igual que `dibujarJugador` de la arena.
import * as Phaser from 'phaser';
import type { ConfigCombate, EstadoJugador, Vec } from '../../game/combate/tipos';
import type { EventoMonte } from '../../game/osos/tipos';
import { BOCA_ESCOPETA } from '../arena/sprites_arena';
import { PAL_ARENA } from '../arena/paleta_arena';
import type { PoolEfectos } from './efectos_oso';
import { claveSombra, ORIGENES_OSO } from './registro';

export type Direccion = 'abajo' | 'derecha' | 'arriba';

/** Qué textura y frame usa el protagonista. Puro: se prueba sin navegador. */
export function poseDeProta(p: Pick<EstadoJugador, 'mira' | 'rodando' | 'tRodada' | 'curaMs' | 'vida'>, msDesdeDisparo: number, mov: boolean, reloj: number):
  { key: string; frame: number; sobre: string | null; debajo: boolean; izq: boolean; dir: Direccion } {
  const lado = Math.abs(p.mira.x) >= Math.abs(p.mira.y);
  const izq = lado && p.mira.x < 0;
  const dir: Direccion = lado ? 'derecha' : p.mira.y < 0 ? 'arriba' : 'abajo';
  const anda = Math.floor(reloj / 150) % 2;
  const r = { key: 'char_prota_vistas', frame: 0, sobre: null as string | null, debajo: false, izq, dir };
  if (p.vida <= 0) r.key = 'char_prota_caido';
  else if (p.curaMs > 0) r.key = 'char_prota_beber';
  else if (p.rodando) { r.key = 'char_prota_rodada'; r.frame = Math.min(2, Math.floor(p.tRodada / 133)); }
  else if (msDesdeDisparo < 260) {
    r.key = 'char_prota_disparo';
    r.frame = (dir === 'abajo' ? 0 : dir === 'derecha' ? 2 : 4) + (msDesdeDisparo < 70 ? 1 : 0);
  } else if (dir === 'abajo') { r.key = 'char_prota_escopeta_espalda'; r.frame = mov ? 1 + anda : 0; }
  else if (dir === 'arriba') { r.frame = 1; r.sobre = 'osos_esc_arriba'; }
  else { r.frame = mov ? 3 + anda : 2; r.sobre = 'osos_esc_lado'; r.debajo = true; }
  return r;
}

const hex = (k: string): number => parseInt(PAL_ARENA[k].slice(1), 16);

export class ProtagonistaMonte {
  private readonly prota: Phaser.GameObjects.Image;
  private readonly escopeta: Phaser.GameObjects.Image;
  private readonly sombra: Phaser.GameObjects.Image;
  private readonly estela: Phaser.GameObjects.Image[] = [];
  private historial: Array<{ t: number; x: number; y: number; frame: number }> = [];
  private prev: Vec = { x: 0, y: 0 };
  private mov = 0;
  private msDesdeDisparo = 9999;
  private blancoMs = 0;
  /** Boca del cañón y pies en el mundo, del último cuadro. */
  boca: Vec = { x: 0, y: 0 };
  pies: Vec = { x: 0, y: 0 };

  constructor(private readonly scene: Phaser.Scene, private readonly combate: ConfigCombate, private readonly fx: PoolEfectos) {
    this.sombra = scene.add.image(0, 0, claveSombra(20));
    this.prota = scene.add.image(0, 0, 'char_prota_vistas', 0);
    this.escopeta = scene.add.image(0, 0, 'osos_esc_arriba');
    for (let i = 0; i < 3; i++) this.estela.push(scene.add.image(0, 0, 'char_prota_rodada', 0).setVisible(false));
  }

  /** Eventos del jugador que se ven: fogonazo, esquiva perfecta y destello al recibir un golpe. */
  procesar(eventos: readonly EventoMonte[]): void {
    for (const e of eventos) {
      if (e.t === 'disparo') {
        this.msDesdeDisparo = 0;
        const lado = Math.abs(e.dir.x) >= Math.abs(e.dir.y) ? (e.dir.x >= 0 ? 'e' : 'o') : e.dir.y >= 0 ? 's' : 'n';
        this.fx.sprite(`vfx_fogonazo_${lado}`, this.boca.x, this.boca.y, 100, 2);
      } else if (e.t === 'esquiva_perfecta') this.fx.sprite('vfx_esquiva_perfecta', this.pies.x, this.pies.y - 8, 240, 1);
      else if (e.t === 'golpe_jugador') this.blancoMs = 66;
    }
  }

  /** `visible` false esconde todo (modo fuera de la zona 5). */
  sync(p: EstadoJugador, reloj: number, dt: number, visible: boolean): void {
    const cfg = this.combate.jugador;
    this.msDesdeDisparo += dt;
    this.blancoMs = Math.max(0, this.blancoMs - dt);
    const px = Math.round(p.x), py = Math.round(p.y + cfg.hitbox_radio_px);
    this.pies = { x: px, y: py };
    this.mov = Math.hypot(p.x - this.prev.x, p.y - this.prev.y) > 0.05 ? 120 : Math.max(0, this.mov - dt);
    this.prev = { x: p.x, y: p.y };
    const pose = poseDeProta(p, this.msDesdeDisparo, this.mov > 0, reloj);
    const o = ORIGENES_OSO.get(pose.key) ?? [0.5, 1];
    const aire = p.rodando && p.tRodada >= cfg.rodada_iframes_desde_ms && p.tRodada <= cfg.rodada_iframes_hasta_ms;
    const parpadeo = p.tInvuln > 0 && !p.rodando && Math.floor(reloj / 62.5) % 2 === 1;
    this.prota.setTexture(pose.key, pose.frame).setOrigin(o[0], o[1]).setPosition(px, py).setDepth(py).setFlipX(pose.izq)
      .setAlpha(parpadeo ? 0.3 : aire ? 0.6 : 1).setVisible(visible);
    if (this.blancoMs > 0) this.prota.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else this.prota.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.escopeta.setVisible(visible && !!pose.sobre);
    if (pose.sobre) this.escopeta.setTexture(pose.sobre).setOrigin(8 / 16, 19 / 20).setPosition(px, py).setFlipX(pose.izq).setDepth(py + (pose.debajo ? -0.5 : 0.5));
    this.sombra.setPosition(px, py).setDepth(py - 1).setVisible(visible);
    const b = pose.dir === 'abajo' ? BOCA_ESCOPETA.abajo : pose.dir === 'arriba' ? BOCA_ESCOPETA.arriba : BOCA_ESCOPETA.derecha;
    this.boca = { x: px + (pose.izq ? -b.x : b.x), y: py + b.y };
    if (p.rodando) this.historial.push({ t: reloj, x: px, y: py, frame: pose.frame });
    this.historial = this.historial.filter(h => h.t > reloj - 400);
    [50, 100, 150].forEach((lag, i) => {
      const h = [...this.historial].reverse().find(m => m.t <= reloj - lag);
      const im = this.estela[i];
      im.setVisible(visible && p.rodando && !!h);
      if (h) im.setFrame(h.frame).setOrigin(o[0], o[1]).setPosition(h.x, h.y).setDepth(h.y - 0.1)
        .setAlpha([0.5, 0.3, 0.15][i]).setFlipX(pose.izq).setTint(hex('b')).setTintMode(Phaser.TintModes.FILL);
    });
  }

  destruir(): void {
    this.prota.destroy(); this.escopeta.destroy(); this.sombra.destroy();
    this.estela.forEach(e => e.destroy());
  }
}
