// Avisos de la arena en Phaser: zona rayada que se llena en el suelo, charco de la manta y hielo que deja el vaso o los
// pinos. Una imagen por zona, reutilizadas entre cuadros; las texturas se guardan en una caché con tope que borra la
// menos usada (LRU): cada imagen visible pide su textura en cada cuadro, así que nunca se borra una que está en pantalla.
import * as Phaser from 'phaser';
import type { ConfigCombate, EstadoCombate, Zona } from '../../game/combate/tipos';
import {
  avanceZona, escalonDe, formaDeAtaque, PALETA_NIEVE_AVISO, cajaDe, rasterAviso, claveAviso, type ExtraAviso, type FormaAviso, type PaletaAviso,
} from './avisos';
import { PAL_ARENA } from './paleta_arena';

const MAX_CACHE = 160;
/** La manta no hace daño: todo su aviso en lavanda `z` (guia.md). */
const MANTA: PaletaAviso = { d: PAL_ARENA.z, q: PAL_ARENA.z, o: PAL_ARENA.z, e: PAL_ARENA.z };
/** El vaso de agua: contorno `d` y relleno `e` (sin el cambio de la nieve, que los pondría del mismo color). */
const VASO: PaletaAviso = { d: PAL_ARENA.d, e: PAL_ARENA.e };

/** Pinta los avisos y las zonas que quedan en el suelo. Todo se recorta al borde duro de la arena (radio_px). */
export class AvisosArena {
  private readonly imgs: Phaser.GameObjects.Image[] = [];
  private readonly cache: string[] = [];
  private hiloImg?: Phaser.GameObjects.Image;
  private hiloUsado = false;

  constructor(private readonly scene: Phaser.Scene, private readonly paletaManta: PaletaAviso = MANTA) {}

  private textura(f: FormaAviso, escalon: number, x: number, y: number, radio: number, estilo: ExtraAviso['estilo'], paleta: PaletaAviso): { key: string; ox: number; oy: number } {
    const extra: ExtraAviso = { rayaPx: 2, recorte: { x, y, radio }, estilo };
    const key = `aviso:${claveAviso(f, escalon, extra)}:${paleta === PALETA_NIEVE_AVISO ? 'n' : 'm'}`;
    const c = cajaDe(f);
    if (this.scene.textures.exists(key)) {
      // Usada en este cuadro: pasa al final. Si se borrara por ser la más vieja (el charco de la manta se reutiliza toda
      // la pelea), Phaser lanzaría al dibujar la imagen que la sigue usando y el bucle de cuadros moriría (bug-arena).
      const usada = this.cache.indexOf(key);
      if (usada >= 0) this.cache.push(...this.cache.splice(usada, 1));
    } else {
      const r = rasterAviso(f, escalon, 2, paleta, extra);
      const tex = this.scene.textures.createCanvas(key, r.w, r.h);
      if (tex) {
        const ctx = tex.getContext();
        const im = ctx.createImageData(r.w, r.h);
        im.data.set(r.rgba);
        ctx.putImageData(im, 0, 0);
        tex.refresh();
        this.cache.push(key);
        if (this.cache.length > MAX_CACHE) {
          const viejo = this.cache.shift() as string;
          if (this.scene.textures.exists(viejo)) this.scene.textures.remove(viejo);
        }
      }
    }
    return { key, ox: c.x0, oy: c.y0 };
  }

  private imagen(i: number): Phaser.GameObjects.Image {
    let im = this.imgs[i];
    if (!im) {
      im = this.scene.add.image(0, 0, 'arena_px').setOrigin(0, 0);
      this.imgs[i] = im;
    }
    return im.setVisible(true).setAlpha(1).setFlipX(false);
  }

  /** Pone una forma en el suelo. Los avisos van bajo todo lo que tiene altura (depth negativo). */
  private poner(i: number, cfg: ConfigCombate, f: FormaAviso, x: number, y: number, escalon: number, estilo: ExtraAviso['estilo'] = 'aviso', paleta: PaletaAviso = PALETA_NIEVE_AVISO): Phaser.GameObjects.Image {
    // Las franjas de la zona traen sus extremos en coordenadas del mundo (no relativos al origen de la zona): el origen del dibujo es (0, 0).
    if (f.tipo === 'franja') { x = 0; y = 0; }
    const t = this.textura(f, escalon, x, y, cfg.arena.radio_px, estilo, paleta);
    return this.imagen(i).setTexture(t.key).setPosition(Math.round(x + t.ox), Math.round(y + t.oy)).setDepth(-5000);
  }

  actualizar(c: EstadoCombate, cfg: ConfigCombate): void {
    let n = 0;
    this.hiloUsado = false;
    const idsConZona = new Set<string>();
    const golpeando = (c.zonas as Zona[]).some(z => z.dueno === 'raices' && z.tipo === 'dano');
    for (const z of c.zonas as Zona[]) {
      idsConZona.add(z.dueno);
      const activa = z.tipo !== 'aviso' && z.tMs >= z.avisoMs;
      if (z.tipo === 'muro') { // lo que queda tras el golpe: hielo del vaso o astillas de los pinos; se derrite
        if (z.dueno === 'raices' && golpeando) continue; // el hielo no tapa el rojo mientras la franja aún pega
        const resto = Math.min(1, Math.max(0, (z.tMs - z.avisoMs) / Math.max(1, z.activaMs)));
        this.poner(n++, cfg, z.forma, z.x, z.y, 0, 'hielo').setAlpha(1 - resto * 0.8);
        continue;
      }
      if (z.dueno === 'cobija') { // la manta no daña: aviso lavanda y, activa, charco de sombra tibia
        this.poner(n++, cfg, z.forma, z.x, z.y, activa ? 0 : escalonDe(z.forma, avanceZona(z.tipo, z.tMs, z.activaMs)), activa ? 'charco' : 'vaso', this.paletaManta);
        continue;
      }
      // Todo lo que avisa o pega: la forma a su tamaño final desde el primer cuadro, y solo sube la opacidad durante los ms reales del aviso.
      const llena = avanceZona(z.tipo, z.tMs, z.activaMs);
      this.poner(n++, cfg, z.forma, z.x, z.y, escalonDe(z.forma, llena), 'vaso', VASO);
      if (z.dueno === 'raices') this.hilo(c, z, cfg.arena.radio_px); // el hilo de agua es solo adorno
    }
    const j = c.jefe;
    if (j.ataque && (j.estado === 'TELEGRAPH' || j.estado === 'ACTIVO') && !idsConZona.has(j.ataque)) {
      const forma = formaDeAtaque(cfg, j.fase, j.ataque, j.apunta);
      const at = cfg.jefe.fases.find(f => f.id === j.fase)?.ataques.find(a => a.id === j.ataque);
      if (forma && at) {
        const nivel = j.estado === 'ACTIVO' ? 1 : j.tEstado / Math.max(1, at.telegraph_ms);
        this.poner(n++, cfg, forma, j.x, j.y, escalonDe(forma, nivel), 'vaso', VASO);
      }
    }
    if (!this.hiloUsado) this.hiloImg?.setVisible(false);
    for (let i = n; i < this.imgs.length; i++) this.imgs[i].setVisible(false);
  }

  /** Hilo de agua del jefe a la franja: 1 px, `f`, sin rojo; solo decora (el daño es la franja). Se corta en el borde de la arena. */
  private hilo(c: EstadoCombate, z: Zona, radio: number): void {
    this.hiloUsado = true;
    const im = this.hiloImg ?? (this.hiloImg = this.scene.add.image(0, 0, 'arena_px').setOrigin(0, 0).setDepth(-5001));
    const px = c.jefe.x, py = c.jefe.y, dx = z.x - px, dy = z.y - py, l = Math.hypot(dx, dy) || 1;
    const b = (px * dx + py * dy) / l;
    const borde = -b + Math.sqrt(Math.max(0, b * b - (px * px + py * py - radio * radio)));
    const largo = Math.min(l, borde);
    im.setVisible(largo > 2).setPosition(px, py).setRotation(Math.atan2(dy, dx)).setDisplaySize(largo, 1)
      .setTint(parseInt(PAL_ARENA.f.slice(1), 16)).setAlpha(0.8);
  }
}
