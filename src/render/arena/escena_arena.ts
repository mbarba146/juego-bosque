// Escena de la arena (Phaser 4): dibuja la pelea leyendo el estado del combate sin modificarlo.
// Cámara fija con la arena entera a la vista; 1 px de arte = 1 px de mundo; sin rotar ni escalar sprites en vivo.
import * as Phaser from 'phaser';
import type { ConfigCombate, EstadoCombate, EventoCombate, Vec } from '../../game/combate/tipos';
import { PAL } from '../paleta';
import { AvisosArena } from './avisos';
import { EfectosArena, ORIGENES, registrarTexturas } from './efectos';
import { NIEVE } from './matrices_arena';
import { BOCA_ESCOPETA, FRAMES_JEFE, HITBOX_JEFE, type EstadoJefe as PoseJefe, type FrameRef } from './sprites_arena';
import { PAL_ARENA } from './paleta_arena';
import { ALFAS_NIEBLA } from './texturas_codigo';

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

/** Frame del jefe según fase, estado y ataque (tabla FRAMES_JEFE). Puro: se prueba sin navegador. */
export function frameDeJefe(c: EstadoCombate, cfg: ConfigCombate, caminando: boolean, relojMs: number): FrameRef {
  void cfg;
  const j = c.jefe, t = FRAMES_JEFE[j.fase];
  const lista = (p: PoseJefe, ms: number): FrameRef | undefined => {
    const l = t.estados[p];
    return l && l.length ? l[Math.floor(relojMs / ms) % l.length] : undefined;
  };
  const ataque = j.ataque ? (t.ataques as Record<string, { aviso: FrameRef; activo: FrameRef } | undefined>)[j.ataque] : undefined;
  let r: FrameRef | undefined;
  switch (j.estado) {
    case 'SENTADO': r = lista('sentado', 400); break;
    case 'TELEGRAPH': r = ataque?.aviso; break;
    case 'ACTIVO': r = ataque?.activo; break;
    case 'RECUPERACION': r = lista('recuperacion', 400); break;
    case 'ATURDIDO': r = lista('aturdido', 400); break;
    case 'TRANSICION': r = lista('transicion', 400) ?? lista('aturdido', 400); break;
    case 'RENDIDO': r = lista('rendido', 400); break;
    default: r = caminando ? lista('caminar', 200) : lista('neutral', 400);
  }
  return r ?? lista('neutral', 400) ?? { textura: `jefe_f${j.fase}`, frame: 0 };
}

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
  private lumbre!: Phaser.GameObjects.Image;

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
    this.construirSuelo();
    this.construirDecorado();
    this.avisos = new AvisosArena(this);
    this.efectos = new EfectosArena(this, this.puente.cfg, this.ancho, this.alto, this.origen, !!this.puente.reducirMovimiento);
    this.crearActores();
  }

  /** Nieve en tiles de 16×16 (4 variantes), anillo de niebla en 4 escalones de alfa y niebla plana fuera (arte-v2 §2.12). */
  private construirSuelo(): void {
    const { ancho: W, alto: H, origen } = this;
    const tex = this.textures.createCanvas('arena_suelo', W, H);
    if (!tex) return;
    const ctx = tex.getContext(), img = ctx.createImageData(W, H);
    const rgb = (k: string): [number, number, number] => {
      const n = hex(k);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const niebla = rgb('f');
    const R = this.puente.cfg.arena.radio_px, A = this.puente.cfg.arena.niebla_ancho_px;
    for (let v = 0; v < H; v++) {
      for (let u = 0; u < W; u++) {
        const wx = u - origen.x, wy = v - origen.y;
        const tx = Math.floor(wx / 16), ty = Math.floor(wy / 16);
        const variante = (((tx * 73856093) ^ (ty * 19349663)) >>> 0) % 4;
        const ch = NIEVE[variante][((wy % 16) + 16) % 16][((wx % 16) + 16) % 16];
        let [r, g, b] = rgb(ch);
        const d = Math.hypot(wx + 0.5, wy + 0.5);
        if (d >= R) {
          const a = d >= R + A ? 0.8 : ALFAS_NIEBLA[Math.min(3, Math.floor((d - R) / (A / 4)))];
          r = Math.round(r + (niebla[0] - r) * a);
          g = Math.round(g + (niebla[1] - g) * a);
          b = Math.round(b + (niebla[2] - b) * a);
        }
        const i = (v * W + u) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    tex.refresh();
    this.add.image(-origen.x, -origen.y, 'arena_suelo').setOrigin(0, 0).setDepth(-1000000);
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

  private poner(key: string, x: number, y: number, depth: number, frame = 0): Phaser.GameObjects.Image {
    const o = ORIGENES.get(key) ?? [0.5, 1];
    return this.add.image(Math.round(x), Math.round(y), key, frame).setOrigin(o[0], o[1]).setDepth(depth);
  }

  /** Lumbre, mesa, tocones y árboles pelados (fuera del radio, entre la niebla). Todo ordena por la y de sus pies. */
  private construirDecorado(): void {
    const a = this.puente.cfg.arena;
    this.lumbre = this.poner('arena_lumbre', a.lumbre.x, a.lumbre.y, a.lumbre.y);
    const baseMesa = a.mesa.y + a.mesa.alto_px / 2;
    this.add.image(Math.round(a.mesa.x), Math.round(baseMesa + 3), this.sombra(46)).setDepth(-900000);
    this.poner('arena_mesa', a.mesa.x, baseMesa, baseMesa);
    for (const t of a.tocones) this.poner('arena_tocon', t.x, t.y + 5, t.y + 5);
    const arboles: Array<[number, number]> = [[-122, -84], [124, -76], [-128, 58], [104, 102], [8, -150], [-70, 126]];
    for (const [x, y] of arboles) this.poner('arena_arbol_pelado', x, y, y).setAlpha(0.6);
  }

  // ---- Jefe -------------------------------------------------------------------------------------------------
  private jefe!: Phaser.GameObjects.Image;
  private jefeSombra!: Phaser.GameObjects.Image;
  private mareo!: Phaser.GameObjects.Image;
  private puntos: Phaser.GameObjects.Image[] = [];
  private jefePrev: Vec = { x: 0, y: 0 };
  private jefeMov = 0;

  private crearActores(): void {
    this.jefe = this.add.image(0, 0, 'jefe_f1', 0);
    this.jefeSombra = this.add.image(0, 0, this.sombra(44));
    this.mareo = this.poner('vfx_mareo', 0, 0, 800000).setVisible(false);
    for (let i = 0; i < 3; i++) {
      this.puntos.push(this.add.image(0, 0, 'arena_px').setDisplaySize(2, 2).setTint(hex('x')).setVisible(false).setDepth(800000));
    }
    this.crearJugador();
  }

  private dibujarJefe(c: EstadoCombate): void {
    const j = c.jefe, cfg = this.puente.cfg;
    const hb = HITBOX_JEFE[j.fase];
    const moviendo = Math.hypot(j.x - this.jefePrev.x, j.y - this.jefePrev.y) > 0.05;
    this.jefeMov = moviendo ? 120 : Math.max(0, this.jefeMov - 16);
    this.jefePrev = { x: j.x, y: j.y };
    const ref = frameDeJefe(c, cfg, this.jefeMov > 0, this.reloj);
    this.jefe.setTexture(ref.textura, ref.frame);
    const o = ORIGENES.get(ref.textura) ?? [0.5, 1];
    this.jefe.setOrigin(o[0], o[1]);
    let px = Math.round(j.x - hb.cx), py = Math.round(j.y - hb.cy);
    const at = cfg.jefe.fases.find(f => f.id === j.fase)?.ataques.find(a => a.id === j.ataque);
    // Temblor de ±1 px en los últimos 150 ms del aviso.
    if (j.estado === 'TELEGRAPH' && at && at.telegraph_ms - j.tEstado <= 150) px += Math.floor(this.reloj / 50) % 2 ? 1 : -1;
    this.jefe.setPosition(px, py).setDepth(py);
    this.jefeSombra.setTexture(this.sombra(j.fase === 1 ? 44 : j.fase === 2 ? 28 : 14)).setPosition(Math.round(j.x), py).setDepth(py - 1);
    if (this.efectos.jefeBlancoMs > 0) this.jefe.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else this.jefe.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    const aturdido = j.estado === 'ATURDIDO';
    this.mareo.setVisible(aturdido);
    if (aturdido) this.mareo.setFrame(Math.floor(this.reloj / 250) % 2).setPosition(px, py - this.jefe.height + 6).setDepth(py + 1);
    // El conteo se ve: tres puntos sobre la cabeza que se encienden de uno en uno.
    const conteo = j.fase === 3 && j.ataque === 'conteo' && j.estado !== 'NEUTRAL';
    const lit = conteo ? Math.min(3, j.golpeIdx + (j.estado === 'TELEGRAPH' ? 0 : 1)) : 0;
    this.puntos.forEach((p, i) => p.setVisible(conteo && i < lit).setPosition(px - 4 + i * 4, py - this.jefe.height - 4).setDepth(py + 1));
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
      const key = t.includes('pino') ? 'arena_pino_nieve' : t.includes('conejo') ? 'animal_conejo_nieve'
        : t.includes('venado') ? 'animal_venado_nieve' : t.includes('jabal') ? 'animal_jabali_nieve'
        : t.includes('oso') ? 'animal_oso_alzado_nieve' : t.includes('raiz') ? 'vfx_raices' : 'arena_monticulo';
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

  // ---- Final de la pelea: el jefe se deshace en hojas secas y queda el papel sobre la nieve ----------------------
  private disolucionMs = -1;
  private hojasSecas: Array<{ im: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number }> = [];
  private papel: Phaser.GameObjects.Image | null = null;

  private empezarDisolucion(c: EstadoCombate): void {
    if (this.disolucionMs >= 0) return;
    this.disolucionMs = 0;
    const { x, y } = c.jefe;
    for (let i = 0; i < 18; i++) {
      const hx = x + (i % 6 - 2.5) * 3, hy = y - 8 - (i % 3) * 7;
      const im = this.add.image(Math.round(hx), Math.round(hy), 'arena_px').setDisplaySize(2, 2)
        .setTint(i % 2 ? 0x8a6a3a : 0x6f9a4a).setDepth(900000);
      this.hojasSecas.push({ im, x: hx, y: hy, vx: (i % 5 - 2) * 6, vy: -6 + (i % 4) * 3 });
    }
    this.papel = this.add.image(Math.round(x), Math.round(y), 'arena_px').setDisplaySize(8, 6)
      .setTint(0xfbecc8).setAlpha(0).setDepth(Math.round(y) + 1);
  }

  private actualizarDisolucion(dt: number): void {
    if (this.disolucionMs < 0) return;
    this.disolucionMs += dt;
    const k = Math.min(1, this.disolucionMs / 700);
    this.jefe.setAlpha(1 - k);
    this.jefeSombra.setAlpha(1 - k);
    this.papel?.setAlpha(Math.max(0, (this.disolucionMs - 450) / 450));
    const mueve = !this.puente.reducirMovimiento;
    for (const h of this.hojasSecas) {
      if (mueve) { h.x += (h.vx * dt) / 1000; h.y += ((h.vy + 14) * dt) / 1000; }
      h.im.setPosition(Math.round(h.x), Math.round(h.y)).setAlpha(Math.max(0, 1 - this.disolucionMs / 1400));
    }
  }

  private dibujarActores(c: EstadoCombate, ev: readonly EventoCombate[], dt: number): void {
    this.dibujarJugador(c);
    this.efectos.procesar(ev, c, this.boca, this.pies);
    this.efectos.actualizar(dt);
    if (ev.some(e => e.t === 'victoria')) this.empezarDisolucion(c);
    this.dibujarJefe(c);
    this.actualizarDisolucion(dt);
    this.dibujarInvocaciones(c);
  }

  update(_t: number, delta: number): void {
    const dt = Math.min(100, delta);
    this.reloj += dt;
    this.puente.antesDeDibujar?.(dt);
    this.lumbre.setFrame(Math.floor(this.reloj / 140) % 3);
    const c = this.puente.estado();
    const ev = this.puente.eventos ? this.puente.eventos() : c.eventos;
    this.dibujarActores(c, ev, dt);
    this.avisos.actualizar(c, this.puente.cfg);
  }
}
