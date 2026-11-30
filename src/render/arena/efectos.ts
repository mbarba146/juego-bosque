// Efectos de la arena por evento (arte-v2 §3): fogonazo, perdigones, impactos, destellos, sacudida y marco de golpe.
// Solo lee los eventos del combate; nunca modifica el estado. Aquí vive también el registro de texturas de la arena.
import * as Phaser from 'phaser';
import { rayoContraCirculo, rayoContraRect } from '../../game/combate/geometria';
import type { ConfigCombate, EstadoCombate, EventoCombate, Vec } from '../../game/combate/tipos';
import { PAL_ARENA } from './paleta_arena';
import { spritesArena } from './sprites_arena';

/** Pivote (0–1) de cada textura registrada. */
export const ORIGENES = new Map<string, [number, number]>();

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Crea (una sola vez) las texturas de spritesArena() y la textura de 1×1 blanco. */
export function registrarTexturas(scene: Phaser.Scene): void {
  if (!scene.textures.exists('arena_px')) {
    const t = scene.textures.createCanvas('arena_px', 1, 1);
    if (t) { t.getContext().fillStyle = '#ffffff'; t.getContext().fillRect(0, 0, 1, 1); t.refresh(); }
  }
  for (const s of spritesArena()) {
    ORIGENES.set(s.key, s.origin);
    if (scene.textures.exists(s.key)) continue;
    const h = s.frames[0].length, w = s.frames[0][0].length, total = w * s.frames.length;
    const tex = scene.textures.createCanvas(s.key, total, h);
    if (!tex) continue;
    const ctx = tex.getContext(), img = ctx.createImageData(total, h);
    s.frames.forEach((rows, f) => rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const [r, g, b] = rgb(s.pal[ch]), i = (y * total + f * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    })));
    ctx.putImageData(img, 0, 0);
    s.frames.forEach((_, f) => tex.add(f, 0, f * w, 0, w, h));
    tex.refresh();
  }
}

/** Hit-stop en ms que piden los eventos de un paso (40 al acertar, 90 al recibir, 150 al cambiar de fase). */
export function hitStopDe(eventos: readonly EventoCombate[]): number {
  let ms = 0;
  for (const e of eventos) {
    if (e.t === 'cambio_fase') ms = Math.max(ms, 150);
    else if (e.t === 'golpe_jugador') ms = Math.max(ms, 90);
    else if (e.t === 'impacto_jefe') ms = Math.max(ms, 40);
  }
  return ms;
}

/** Lado del fogonazo horneado más cercano a una dirección (las diagonales se resuelven con el lado dominante). */
export function ladoFogonazo(d: Vec): 'e' | 'o' | 'n' | 's' {
  if (Math.abs(d.x) >= Math.abs(d.y)) return d.x >= 0 ? 'e' : 'o';
  return d.y >= 0 ? 's' : 'n';
}

interface Trazo { x0: number; y0: number; x1: number; y1: number; t: number; punto: string | null }
interface Efecto { img: Phaser.GameObjects.Image; t: number; dur: number; frames: number }

const hex = (k: string): number => parseInt(PAL_ARENA[k].slice(1), 16);

export class EfectosArena {
  /** Ms desde el último disparo (para la pose) y ms restantes de cada destello. */
  msDesdeDisparo = 9999;
  jefeBlancoMs = 0;
  jugBlancoMs = 0;
  jugParpadeoMs = 0;
  private readonly trazos: Trazo[] = [];
  private readonly efectos: Efecto[] = [];
  private readonly capa: Phaser.Textures.CanvasTexture | null;
  private readonly marco: Phaser.GameObjects.Image[] = [];
  private marcoMs = 0;
  private flashMs = 0;
  private readonly flash: Phaser.GameObjects.Image;
  private sucia = false;

  constructor(
    private readonly scene: Phaser.Scene, private readonly cfg: ConfigCombate,
    private readonly ancho: number, private readonly alto: number, private readonly origen: Vec,
    private readonly reducido: boolean,
  ) {
    this.capa = scene.textures.createCanvas('arena_trazos', ancho, alto);
    scene.add.image(-origen.x, -origen.y, 'arena_trazos').setOrigin(0, 0).setDepth(900000);
    this.flash = scene.add.image(-origen.x, -origen.y, 'arena_px').setOrigin(0, 0).setDepth(900002)
      .setDisplaySize(ancho, alto).setTint(hex('x')).setAlpha(0.4).setVisible(false);
    // Marco de golpe: tres escalones de 4 px hacia dentro (alfa 0,4 / 0,25 / 0,1), arte-v2 §3.7.
    const alfas = [0.4, 0.25, 0.1];
    for (let k = 0; k < 3; k++) {
      for (let lado = 0; lado < 4; lado++) {
        const horiz = lado < 2;
        const w = horiz ? ancho - 8 * k : 4, h = horiz ? 4 : alto - 8 * k;
        const x = lado === 3 ? ancho - 4 - 4 * k : 4 * k, y = lado === 1 ? alto - 4 - 4 * k : 4 * k;
        this.marco.push(scene.add.image(-origen.x + x, -origen.y + y, 'arena_px').setOrigin(0, 0).setDepth(900001)
          .setDisplaySize(w, h).setTint(hex('d')).setAlpha(alfas[k]).setVisible(false));
      }
    }
  }

  private sprite(key: string, x: number, y: number, dur: number, frames: number): void {
    const o = ORIGENES.get(key) ?? [0.5, 0.5];
    const img = this.scene.add.image(Math.round(x), Math.round(y), key, 0).setOrigin(o[0], o[1]).setDepth(800000);
    this.efectos.push({ img, t: 0, dur, frames });
  }

  /** Crea los efectos de los eventos nuevos. `boca` es la boca del cañón en el mundo y `pies` los pies del jugador. */
  procesar(eventos: readonly EventoCombate[], c: EstadoCombate, boca: Vec, pies: Vec): void {
    for (const e of eventos) {
      if (e.t === 'disparo') {
        this.msDesdeDisparo = 0;
        this.sprite(`vfx_fogonazo_${ladoFogonazo(e.dir)}`, boca.x, boca.y, 100, 2);
        this.crearTrazos(c, boca, e.dir);
      } else if (e.t === 'impacto_jefe') {
        this.jefeBlancoMs = 66;
        this.sprite(`vfx_impacto_f${c.jefe.fase}`, e.x, e.y, 180, 3);
        this.sacudir(60, 0.003);
      } else if (e.t === 'golpe_jugador') {
        this.jugBlancoMs = 66;
        this.jugParpadeoMs = 700;
        this.marcoMs = 250;
        this.sacudir(140, 0.007);
      } else if (e.t === 'esquiva_perfecta') {
        this.sprite('vfx_esquiva_perfecta', pies.x, pies.y - 8, 240, 1);
      } else if (e.t === 'cambio_fase') {
        this.flashMs = 50;
        this.sacudir(300, 0.008);
      }
    }
  }

  private sacudir(ms: number, fuerza: number): void {
    if (!this.reducido) this.scene.cameras.main.shake(ms, fuerza);
  }

  private crearTrazos(c: EstadoCombate, boca: Vec, dir: Vec): void {
    const es = this.cfg.escopeta, n = Math.max(1, es.perdigones);
    const base = Math.atan2(dir.y, dir.x), disp = (es.dispersion_total_grados * Math.PI) / 180;
    const fase = this.cfg.jefe.fases.find(f => f.id === c.jefe.fase);
    for (let i = 0; i < n; i++) {
      const a = base + (n === 1 ? 0 : (i / (n - 1) - 0.5) * disp);
      const d = { x: Math.cos(a), y: Math.sin(a) };
      let largo = es.alcance_max_px, punto: string | null = 'q';
      const hj = fase ? rayoContraCirculo(boca, d, { x: c.jefe.x, y: c.jefe.y }, fase.hitbox_radio_px) : null;
      if (hj !== null && hj < largo) { largo = hj; punto = null; }
      const m = this.cfg.arena.mesa;
      const hm = m.bloquea_perdigones ? rayoContraRect(boca, d, { x: m.x, y: m.y }, m.ancho_px, m.alto_px) : null;
      if (hm !== null && hm < largo) { largo = hm; punto = 'a'; }
      this.trazos.push({ x0: boca.x, y0: boca.y, x1: boca.x + d.x * largo, y1: boca.y + d.y * largo, t: 0, punto });
    }
  }

  actualizar(dtMs: number): void {
    this.msDesdeDisparo += dtMs;
    this.jefeBlancoMs = Math.max(0, this.jefeBlancoMs - dtMs);
    this.jugBlancoMs = Math.max(0, this.jugBlancoMs - dtMs);
    this.jugParpadeoMs = Math.max(0, this.jugParpadeoMs - dtMs);
    this.marcoMs = Math.max(0, this.marcoMs - dtMs);
    this.flashMs = Math.max(0, this.flashMs - dtMs);
    this.flash.setVisible(this.flashMs > 0);
    this.marco.forEach(m => m.setVisible(this.marcoMs > 0));
    for (let i = this.efectos.length - 1; i >= 0; i--) {
      const s = this.efectos[i];
      s.t += dtMs;
      if (s.t >= s.dur) { s.img.destroy(); this.efectos.splice(i, 1); continue; }
      s.img.setFrame(Math.min(s.frames - 1, Math.floor((s.t / s.dur) * s.frames)));
    }
    for (const t of this.trazos) t.t += dtMs;
    const habia = this.trazos.length > 0;
    const vivos = this.trazos.filter(t => t.t < 300);
    this.trazos.length = 0;
    this.trazos.push(...vivos);
    if (habia || this.sucia) this.pintarTrazos();
  }

  private pintarTrazos(): void {
    if (!this.capa) return;
    const ctx = this.capa.getContext();
    ctx.clearRect(0, 0, this.ancho, this.alto);
    const css = (k: string): string => PAL_ARENA[k];
    for (const t of this.trazos) {
      const x0 = Math.round(t.x0 + this.origen.x), y0 = Math.round(t.y0 + this.origen.y);
      const x1 = Math.round(t.x1 + this.origen.x), y1 = Math.round(t.y1 + this.origen.y);
      if (t.t < 100) {
        const f1 = t.t >= 50;
        ctx.fillStyle = css(f1 ? 'e' : 'o'); // cálidos y visibles sobre la nieve (el `x` blanco se pierde)
        let x = x0, y = y0, err = Math.abs(x1 - x0) - Math.abs(y1 - y0);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        err = dx + dy;
        for (let k = 0; k < 600; k++) {
          if (!f1 || k % 2 === 0) ctx.fillRect(x, y, 1, 1);
          if (x === x1 && y === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x += sx; }
          if (e2 <= dx) { err += dx; y += sy; }
        }
      }
      if (t.punto) { ctx.fillStyle = css(t.punto); ctx.fillRect(x1, y1, 2, 1); }
    }
    this.capa.refresh();
    this.sucia = this.trazos.length > 0;
  }
}
