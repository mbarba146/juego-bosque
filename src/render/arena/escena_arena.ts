// Escena de la arena (Phaser 4): dibuja la pelea leyendo el estado del combate sin modificarlo.
// Cámara fija con la arena entera a la vista; 1 px de arte = 1 px de mundo; sin rotar ni escalar sprites en vivo.
import * as Phaser from 'phaser';
import type { ConfigCombate, EstadoCombate, EventoCombate, Vec } from '../../game/combate/tipos';
import { PAL } from '../paleta';
import { AvisosArena } from './avisos_arena';
import { EfectosArena, ORIGENES, registrarTexturas } from './efectos';
import { construirArboles } from './arboles_arena';
import { ClimaArena } from './clima_arena';
import { FinalArena } from './final_arena';
import { JefeArena } from './jefe_arena';
import { PAL_ARENA } from './paleta_arena';
import { construirSuelo } from './suelo_arena';
import { BOCA_ESCOPETA } from './sprites_arena';

export { frameDeJefe } from './frame_jefe';

/** Lo que la escena necesita del exterior. */
export interface PuenteArena {
  estado(): EstadoCombate;
  cfg: ConfigCombate;
  /** Eventos acumulados desde el último dibujo (se vacían al leerlos). Si falta, se leen de estado().eventos. */
  eventos?(): EventoCombate[];
  reducirMovimiento?: boolean;
  /** Fila (px lógicos) donde queda el centro de la arena; por omisión, centrada entre el HUD y los botones. */
  centroY?(alto: number): number;
  /** Se llama al inicio de cada cuadro con los ms reales: ahí `montar` corre los pasos de lógica. */
  antesDeDibujar?(dtMs: number): void;
}

export const ESCALA_Y = 1;

const hex = (k: string): number => parseInt(PAL_ARENA[k].slice(1), 16);

/** Fila del centro de la arena: entre el HUD (~43 px lógicos) y la línea del 60 % de la pantalla. */
export function centroPorOmision(alto: number): number {
  const arriba = 43, abajo = alto * 0.6;
  return Math.round(Math.max(arriba + 128, arriba + (abajo - arriba) / 2));
}

export class ArenaScene extends Phaser.Scene {
  readonly puente: PuenteArena;
  origen: Vec = { x: 0, y: 0 };
  ancho = 0;
  alto = 0;
  reloj = 0;
  avisos!: AvisosArena;
  efectos!: EfectosArena;
  clima!: ClimaArena;
  final!: FinalArena;

  constructor(puente: PuenteArena) {
    super('arena');
    this.puente = puente;
  }

  /**
   * La escena es dueña de sus texturas: se anotan las que había al arrancar y, al desmontarse, se quitan todas las
   * demás (las del suelo, las sombras, los avisos, las escopetas...). Así volver a montarla no choca con ninguna.
   */
  init(): void {
    const previas = new Set(this.textures.getTextureKeys());
    const soltar = (): void => {
      for (const k of this.textures.getTextureKeys()) if (!previas.has(k)) this.textures.remove(k);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, soltar);
    this.events.once(Phaser.Scenes.Events.DESTROY, soltar);
  }

  create(): void {
    registrarTexturas(this);
    this.ancho = this.scale.gameSize.width;
    this.alto = this.scale.gameSize.height;
    const cy = (this.puente.centroY ?? centroPorOmision)(this.alto);
    this.origen = { x: Math.round(this.ancho / 2), y: cy };
    const cam = this.cameras.main;
    cam.setBackgroundColor(PAL.k);
    cam.setScroll(-this.origen.x, -this.origen.y);
    const red = !!this.puente.reducirMovimiento;
    construirSuelo(this, this.puente.cfg, this.origen, this.ancho, this.alto);
    this.avisos = new AvisosArena(this);
    this.efectos = new EfectosArena(this, this.puente.cfg, this.ancho, this.alto, this.origen, red);
    this.crearActores();
    construirArboles(this, this.puente.cfg, this.origen, this.ancho, this.alto);
    this.clima = new ClimaArena(this, this.puente.cfg, this.ancho, this.alto, this.origen, red);
    this.final = new FinalArena(this, this.puente.cfg, this.jefe, red);
  }

  /** Sombra elíptica de `w` px de ancho (una textura por ancho, en un solo escalón de alfa). */
  sombra(w: number): string {
    const key = `arena_sombra_${w}`;
    if (this.textures.exists(key)) return key;
    const h = Math.max(3, Math.round(w / 3));
    const tex = this.textures.createCanvas(key, w, h);
    if (tex) {
      const ctx = tex.getContext(), im = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const nx = (x + 0.5 - w / 2) / (w / 2), ny = (y + 0.5 - h / 2) / (h / 2);
        if (nx * nx + ny * ny <= 1) { const i = (y * w + x) * 4; im.data[i] = 26; im.data[i + 1] = 18; im.data[i + 2] = 32; im.data[i + 3] = 70; }
      }
      ctx.putImageData(im, 0, 0);
      tex.refresh();
    }
    return key;
  }

  // ---- Jefe -------------------------------------------------------------------------------------------------
  private jefe!: JefeArena;

  private crearActores(): void {
    this.jefe = new JefeArena(this, this.puente.cfg);
    this.crearJugador();
  }

  // ---- Jugador ----------------------------------------------------------------------------------------------
  private prota!: Phaser.GameObjects.Image;
  private escopeta!: Phaser.GameObjects.Image;
  private protaSombra!: Phaser.GameObjects.Image;
  private estela: Phaser.GameObjects.Image[] = [];
  private historial: Array<{ t: number; x: number; y: number; frame: number }> = [];
  private protaPrev: Vec = { x: 0, y: 0 };
  private protaMov = 0;
  boca: Vec = { x: 0, y: 0 };
  pies: Vec = { x: 0, y: 0 };

  private crearJugador(): void {
    this.protaSombra = this.add.image(0, 0, this.sombra(12));
    this.prota = this.add.image(0, 0, 'char_prota_vistas', 0);
    this.crearEscopetas();
    this.escopeta = this.add.image(0, 0, 'arena_esc_arriba');
    for (let i = 0; i < 3; i++) this.estela.push(this.add.image(0, 0, 'char_prota_rodada', 0).setVisible(false));
  }

  /** Overlays de la escopeta a la espalda para espaldas y lado (arte-v2 §2.8), dibujados por código sobre 16×20. */
  private crearEscopetas(): void {
    const hacer = (key: string, pix: Array<[number, number, string]>): void => {
      const tex = this.textures.createCanvas(key, 16, 20);
      if (!tex) return;
      const ctx = tex.getContext();
      for (const [x, y, k] of pix) { ctx.fillStyle = PAL_ARENA[k]; ctx.fillRect(x, y, 1, 1); }
      tex.refresh();
    };
    const diag: Array<[number, number, string]> = [];
    for (let i = 0; i <= 8; i++) diag.push([4 + i, 15 - Math.round((i * 6) / 8), i < 2 ? 'm' : 'F']);
    for (let i = 2; i <= 8; i++) diag.push([4 + i, 14 - Math.round((i * 6) / 8), 'k']);
    hacer('arena_esc_arriba', diag);
    const lado: Array<[number, number, string]> = [];
    for (let y = 5; y <= 8; y++) { lado.push([3, y, 'k'], [4, y, 'F'], [5, y, 'F'], [6, y, 'k']); }
    hacer('arena_esc_lado', lado);
    ORIGENES.set('arena_esc_arriba', [8 / 16, 19 / 20]);
    ORIGENES.set('arena_esc_lado', [8 / 16, 19 / 20]);
  }

  private dibujarJugador(c: EstadoCombate): void {
    const p = c.jugador, cfg = this.puente.cfg;
    const px = Math.round(p.x), py = Math.round(p.y + cfg.jugador.hitbox_radio_px);
    this.pies = { x: px, y: py };
    this.protaMov = Math.hypot(p.x - this.protaPrev.x, p.y - this.protaPrev.y) > 0.05 ? 120 : Math.max(0, this.protaMov - 16);
    this.protaPrev = { x: p.x, y: p.y };
    const lado = Math.abs(p.mira.x) >= Math.abs(p.mira.y);
    const izq = lado && p.mira.x < 0;
    const dir: 'abajo' | 'derecha' | 'arriba' = lado ? 'derecha' : p.mira.y < 0 ? 'arriba' : 'abajo';
    const anda = Math.floor(this.reloj / 150) % 2;
    let key = 'char_prota_vistas', frame = 0, sobre: string | null = null, debajo = false;
    if (c.resultado === 'caida') { key = 'char_prota_caido'; }
    else if (p.curaMs > 0) { key = 'char_prota_beber'; }
    else if (p.rodando) { key = 'char_prota_rodada'; frame = Math.min(2, Math.floor(p.tRodada / 133)); }
    else if (this.efectos.msDesdeDisparo < 260) {
      key = 'char_prota_disparo';
      frame = (dir === 'abajo' ? 0 : dir === 'derecha' ? 2 : 4) + (this.efectos.msDesdeDisparo < 70 ? 1 : 0);
    } else if (dir === 'abajo') { key = 'char_prota_escopeta_espalda'; frame = this.protaMov > 0 ? 1 + anda : 0; }
    else if (dir === 'arriba') { frame = 1; sobre = 'arena_esc_arriba'; }
    else { frame = this.protaMov > 0 ? 3 + anda : 2; sobre = 'arena_esc_lado'; debajo = true; }
    const o = ORIGENES.get(key) ?? [0.5, 1];
    const aire = p.rodando && p.tRodada >= cfg.jugador.rodada_iframes_desde_ms && p.tRodada <= cfg.jugador.rodada_iframes_hasta_ms;
    const parpadeo = p.tInvuln > 0 && !p.rodando && Math.floor(this.reloj / 62.5) % 2 === 1;
    this.prota.setTexture(key, frame).setOrigin(o[0], o[1]).setPosition(px, py).setDepth(py).setFlipX(izq)
      .setAlpha(parpadeo ? 0.3 : aire ? 0.6 : 1);
    if (this.efectos.jugBlancoMs > 0) this.prota.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else this.prota.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.escopeta.setVisible(!!sobre);
    if (sobre) this.escopeta.setTexture(sobre).setOrigin(8 / 16, 19 / 20).setPosition(px, py).setFlipX(izq).setDepth(py + (debajo ? -0.5 : 0.5));
    this.protaSombra.setPosition(px, py).setDepth(py - 1);
    const b = dir === 'abajo' ? BOCA_ESCOPETA.abajo : dir === 'arriba' ? BOCA_ESCOPETA.arriba : BOCA_ESCOPETA.derecha;
    this.boca = { x: px + (izq ? -b.x : b.x), y: py + b.y };
    // Estela de la rodada: siluetas de hace 50, 100 y 150 ms, en azul noche (arte-v2 §3.6).
    if (p.rodando) this.historial.push({ t: this.reloj, x: px, y: py, frame });
    this.historial = this.historial.filter(h => h.t > this.reloj - 400);
    [50, 100, 150].forEach((lag, i) => {
      const h = [...this.historial].reverse().find(m => m.t <= this.reloj - lag);
      const im = this.estela[i];
      im.setVisible(p.rodando && !!h);
      if (h) im.setFrame(h.frame).setOrigin(o[0], o[1]).setPosition(h.x, h.y).setDepth(h.y - 0.1)
        .setAlpha([0.5, 0.3, 0.15][i]).setFlipX(izq).setTint(hex('b')).setTintMode(Phaser.TintModes.FILL);
    });
  }

  private invs = new Map<number, Phaser.GameObjects.Image>();

  /** Animales de nieve, pinos y raíces que invoca el jefe; ordenan por la y de sus pies. */
  private dibujarInvocaciones(c: EstadoCombate): void {
    const vivas = new Set<number>();
    for (const v of c.invocaciones) {
      vivas.add(v.id);
      const t = v.tipo;
      const key = t.includes('pino') ? 'arena_pino_nieve' : t.includes('conejo') ? 'animal_conejo_sombra'
        : t.includes('venado') ? 'animal_venado_sombra' : t.includes('jabal') ? 'animal_jabali_sombra'
        : t.includes('oso') ? 'animal_oso_alzado_sombra' : t.includes('raiz') ? 'vfx_raices' : 'arena_monticulo';
      let im = this.invs.get(v.id);
      if (!im) { im = this.add.image(0, 0, key); this.invs.set(v.id, im); }
      const o = ORIGENES.get(key) ?? [0.5, 1];
      const n = this.textures.get(key).frameTotal - 1;
      const y = Math.round(v.y + v.radio);
      im.setTexture(key, n > 1 ? Math.floor(this.reloj / 120) % n : 0).setOrigin(o[0], o[1])
        .setPosition(Math.round(v.x), y).setDepth(y).setFlipX(v.vx < 0 && key !== 'arena_pino_nieve');
    }
    for (const [id, im] of this.invs) if (!vivas.has(id)) { im.destroy(); this.invs.delete(id); }
  }

  private dibujarActores(c: EstadoCombate, ev: readonly EventoCombate[], dt: number): void {
    this.dibujarJugador(c);
    this.efectos.procesar(ev, c, this.boca, this.pies);
    this.efectos.actualizar(dt);
    if (ev.some(e => e.t === 'victoria')) this.final.empezar(c);
    this.jefe.dibujar(c, this.reloj, this.efectos.jefeBlancoMs);
    this.final.actualizar(dt);
    this.dibujarInvocaciones(c);
  }

  update(_t: number, delta: number): void {
    const dt = Math.min(100, delta);
    this.reloj += dt;
    this.puente.antesDeDibujar?.(dt);
    const c = this.puente.estado();
    const ev = this.puente.eventos ? this.puente.eventos() : c.eventos;
    this.dibujarActores(c, ev, dt);
    this.avisos.actualizar(c, this.puente.cfg);
    this.clima.actualizar(c, this.reloj, dt);
  }
}
