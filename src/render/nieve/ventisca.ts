// Ventisca de la zona 5 (osos-v3 §9): hasta 48 copos y UNA imagen de velo con un claro alrededor del jugador, generada una vez
// por tamaño de pantalla. Sin filtros, sin shaders y sin texturas nuevas por cuadro. El reloj de la ventisca (calma, aviso,
// racha) vive en la lógica; aquí solo se dibuja lo que esa fase pide.
import type { GameObjects, Scene } from 'phaser';
import { hexNum } from '../paleta';
import { posicionCopo, tonoVentisca, type CfgVentisca, type FaseVentisca } from './reloj';

/** Gris azulado de tormenta: MÁS OSCURO que la nieve, para que la nieve «se apague» y los copos blancos ganen fondo (R2 G2). */
const VELO_RGB: [number, number, number] = [0xa9, 0xb8, 0xca];
/** Cada escalón del borde del claro mide esto, en px. */
export const ESCALON_PX = 6;
/** Escalones de alfa del borde del claro. */
export const ESCALONES = 5;
/** Dentro del claro el velo no es 0: queda esta fracción, para que no parezca un foco recortado. */
export const ALFA_CLARO = 0.15;
/** Meseta del velo cerca del claro; hacia el borde de la pantalla sube hasta 1 (viñeta: la ventisca «se cierra»). */
export const MESETA_VELO = 0.77;
/** Copos «lejanos»: uno de cada cuatro, oscuro, para leerse también sobre la nieve sin velo. */
const COPO_LEJANO = '#7f8ea3';
export const CLAVE_VELO = 'velo_ventisca';

/**
 * Máscara RGBA del velo: dentro de `claro` px del centro solo `ALFA_CLARO` de la meseta y, hacia afuera, `ESCALONES`
 * escalones de alfa de `ESCALON_PX` cada uno; después la viñeta sube la meseta hasta 1 en la esquina. Devuelve `ancho × alto × 4` bytes.
 */
export function mascaraVelo(ancho: number, alto: number, claro: number, alfa: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(ancho * alto * 4);
  const cx = ancho / 2, cy = alto / 2;
  const a = alfa * 255;
  const rmax = Math.hypot(cx, cy);
  for (let y = 0; y < alto; y++) {
    const dy = y + 0.5 - cy;
    for (let x = 0; x < ancho; x++) {
      const r = Math.hypot(x + 0.5 - cx, dy);
      const paso = r < claro ? 0 : Math.min(ESCALONES, Math.floor((r - claro) / ESCALON_PX) + 1);
      const vineta = MESETA_VELO + (1 - MESETA_VELO) * Math.min(1, r / rmax);
      const f = paso === 0 ? ALFA_CLARO * MESETA_VELO : (paso / ESCALONES) * vineta;
      const i = (y * ancho + x) * 4;
      out[i] = VELO_RGB[0]; out[i + 1] = VELO_RGB[1]; out[i + 2] = VELO_RGB[2];
      out[i + 3] = Math.round(a * f);
    }
  }
  return out;
}

export interface OpcionesVentisca {
  reducido?: boolean;
  /** Profundidad del velo; los copos van encima. Los avisos y las barras de los osos deben ir por encima de ambos. */
  profundidad?: number;
  /** Multiplica el alfa del velo (tope `ALFA_MAX_VELO`). 1 = el número de data tal cual. */
  refuerzoVelo?: number;
  /** Copos más grandes y, en la racha, rayas inclinadas como el viento (en vez de puntos de 1 y 2 px). */
  coposVisibles?: boolean;
}

/** El velo nunca pasa de este alfa, por mucho refuerzo que se pida: el claro y los avisos siguen leyéndose. */
export const ALFA_MAX_VELO = 0.85;

export class Ventisca {
  private readonly copos: GameObjects.Image[] = [];
  private readonly velo: GameObjects.Image;
  private readonly reducido: boolean;
  private readonly refuerzo: number;
  private readonly grandes: boolean;
  private tamano = '';
  private recorrido = 0;
  private ultimoMs = -1;
  /** Cuántas veces se generó la imagen del velo (la prueba comprueba que no es una por cuadro). */
  generados = 0;

  constructor(private readonly scene: Scene, private readonly cfg: CfgVentisca, opciones: OpcionesVentisca = {}) {
    this.reducido = opciones.reducido ?? false;
    this.refuerzo = opciones.refuerzoVelo ?? 1;
    this.grandes = opciones.coposVisibles ?? false;
    const prof = opciones.profundidad ?? 5500;
    this.velo = scene.add.image(0, 0, 'pixel').setScrollFactor(0).setDepth(prof).setVisible(false);
    for (let i = 0; i < cfg.copos_racha; i++) {
      const tinte = i % 4 === 3 ? COPO_LEJANO : '#ffffff';
      this.copos.push(scene.add.image(0, 0, 'pixel').setOrigin(0, 0).setScrollFactor(0).setTint(hexNum(tinte)).setDepth(prof + 1).setVisible(false));
    }
  }

  /** Genera (si cambió el tamaño de la pantalla) la textura del velo: dos pantallas de lado a lado. */
  private asegurarVelo(ancho: number, alto: number): void {
    const clave = `${ancho}x${alto}`;
    if (clave === this.tamano) return;
    const w = ancho * 2, h = alto * 2;
    if (this.scene.textures.exists(CLAVE_VELO)) this.scene.textures.remove(CLAVE_VELO);
    const tex = this.scene.textures.createCanvas(CLAVE_VELO, w, h);
    if (!tex) return;
    const ctx = tex.getContext();
    const img = ctx.createImageData(w, h);
    img.data.set(mascaraVelo(w, h, this.cfg.claro_px, 1));
    ctx.putImageData(img, 0, 0);
    tex.refresh();
    this.velo.setTexture(CLAVE_VELO).setOrigin(0.5, 0.5);
    this.tamano = clave;
    this.generados++;
  }

  /**
   * `fase` y `avance` (0–1 dentro de la fase) los da la lógica; `jugadorEnPantalla` es dónde está el jugador en la pantalla
   * (el claro lo sigue); `reloj` son los ms del reloj del juego. `fronteraY` (opcional) es la y de pantalla del borde sur
   * de la zona 5: por debajo no hay velo ni copos (si no, la zona 4 se vería bajo la ventisca, con un disco verde en el claro).
   */
  sync(fase: FaseVentisca, avance: number, jugadorEnPantalla: { x: number; y: number }, reloj: number, fronteraY?: number): void {
    const W = Math.round(this.scene.scale.width), H = Math.round(this.scene.scale.height);
    const dt = this.ultimoMs < 0 ? 0 : Math.min(0.1, Math.max(0, (reloj - this.ultimoMs) / 1000));
    this.ultimoMs = reloj;
    const tono = tonoVentisca(fase, avance, this.cfg, this.reducido);
    this.recorrido += tono.vel * dt;
    // Velo: una sola imagen; solo se mueve, se tiñe de alfa y se muestra.
    if (tono.velo > 0.001) {
      this.asegurarVelo(W, H);
      const alfa = Math.min(ALFA_MAX_VELO, tono.velo * this.refuerzo);
      this.velo.setPosition(jugadorEnPantalla.x, jugadorEnPantalla.y).setAlpha(alfa);
      // Recorte: solo la parte del velo que queda sobre la zona 5 (el velo mide 2W × 2H y está centrado en el jugador).
      const hTex = H * 2;
      const corte = fronteraY === undefined ? hTex : Math.min(hTex, Math.max(0, Math.round(fronteraY - (jugadorEnPantalla.y - H))));
      if (corte <= 0) this.velo.setVisible(false);
      else { this.velo.setCrop(0, 0, W * 2, corte); this.velo.setVisible(true); }
    } else this.velo.setVisible(false);
    // Copos: del primero al `tono.copos`.
    for (let i = 0; i < this.copos.length; i++) {
      const c = this.copos[i];
      if (i >= tono.copos) { c.setVisible(false); continue; }
      const p = posicionCopo(i, this.recorrido, tono.inclina, W, H);
      if (fronteraY !== undefined && p.y >= fronteraY) { c.setVisible(false); continue; }
      if (!this.grandes) { c.setPosition(p.x, p.y).setDisplaySize(p.grande ? 2 : 1, p.grande ? 2 : 1).setVisible(true); continue; }
      // Visibles: 2 o 3 px de lado y, con el viento fuerte, una raya larga inclinada en el sentido de la caída.
      const raya = tono.inclina > 0.3 ? (p.grande ? 16 : 10) : 0;
      if (raya > 0) c.setPosition(p.x, p.y).setDisplaySize(p.grande ? 3 : 2, raya).setRotation(-Math.atan(tono.inclina)).setVisible(true);
      else c.setPosition(p.x, p.y).setDisplaySize(p.grande ? 3 : 2, p.grande ? 3 : 2).setRotation(0).setVisible(true);
    }
  }

  /** Esconde el velo y los copos (el jugador salió de la zona 5). */
  ocultar(): void {
    this.velo.setVisible(false);
    for (const c of this.copos) c.setVisible(false);
    this.ultimoMs = -1;
  }

  /** Cuántos copos se ven ahora. */
  coposVisibles(): number { return this.copos.filter(c => c.visible).length; }

  destroy(): void {
    for (const c of this.copos) c.destroy();
    this.velo.destroy();
    if (this.scene.textures.exists(CLAVE_VELO)) this.scene.textures.remove(CLAVE_VELO);
  }
}
