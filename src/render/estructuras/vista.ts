// Vista de las estructuras (B6): crea las imágenes una vez, muestra u oculta cada pieza según la lógica de
// src/game/estructuras.ts y la ordena por profundidad con el jugador (la `y` de los pies). Sin colisión.
// No crea texturas ni imágenes por cuadro: las piezas y las partículas de humo son una reserva fija.
import * as Phaser from 'phaser';
import { piesDe, piezasVisibles, profundidadDe, toldoVisible } from '../../game/estructuras';
import type { GameData, PiezaEstructura, State } from '../../game/tipos';
import { PAL, hexNum } from '../paleta';
import { aparecer } from './aparicion';
import { CLAVE_SIN_TOLDO, crearTexturasEstructuras, type Dibujo } from './texturas_estructuras';

interface Copia { img: Phaser.GameObjects.Image; pies: [number, number]; shown: boolean }
interface Humo { img: Phaser.GameObjects.Image; t0: number; x: number; y: number; vivo: boolean }

const MAX_HUMO = 24;

export class VistaEstructuras {
  private readonly copias = new Map<string, Copia[]>();
  private readonly dibujos: Map<string, Dibujo>;
  private readonly humos: Humo[] = [];
  private readonly sinToldo: Phaser.GameObjects.Image;
  private visibles = new Set<string>();
  private listo = false;
  private ultimoHumo = 0;

  constructor(
    private readonly scene: Phaser.Scene, private readonly data: GameData,
    private readonly mostrador: Phaser.GameObjects.Image, private readonly reducido: boolean,
  ) {
    this.dibujos = crearTexturasEstructuras(scene, data);
    const c = data.layout.counter;
    const h = scene.textures.getFrame(CLAVE_SIN_TOLDO).height;
    this.sinToldo = scene.add.image(c.x, c.y, CLAVE_SIN_TOLDO).setOrigin(0.5, (h - 1) / h).setDepth(c.y).setVisible(false);
    for (const [id, p] of Object.entries(data.layout.structures.piezas)) {
      const d = this.dibujos.get(id)!;
      this.copias.set(id, piesDe(p).map((pies, i): Copia => ({
        pies, shown: false,
        img: scene.add.image(pies[0], pies[1], d.key, d.frame).setOrigin(0.5, 1).setDepth(profundidadDe(data, id, i)).setVisible(false),
      })));
    }
    for (let i = 0; i < MAX_HUMO; i++) this.humos.push({ img: scene.add.image(0, 0, 'pixel').setVisible(false).setDepth(6000 - 20), t0: 0, x: 0, y: 0, vivo: false });
  }

  /** Cuánto sube la cifra de la leñera (px, negativo) porque el techo nuevo queda encima. */
  get etiquetaLeneraDy(): number {
    return this.visibles.has('lenador/lenera_techo') ? this.data.layout.structures.lenera_etiqueta_dy : 0;
  }

  /** Un cuadro: muestra y oculta piezas según el estado, y mueve el humo. `ahora` en segundos del reloj de la escena. */
  sync(st: State, ahora: number): void {
    const L = this.data.layout.structures;
    const nuevos = new Set(piezasVisibles(st, this.data));
    const toldo = toldoVisible(st, this.data);
    this.mostrador.setVisible(toldo);
    this.sinToldo.setVisible(!toldo);
    for (const [id, copias] of this.copias) {
      const debe = nuevos.has(id);
      copias.forEach((c, i) => {
        if (debe === c.shown) return;
        c.shown = debe;
        if (!debe) { c.img.setVisible(false); return; }
        const p = L.piezas[id];
        const animar = this.listo && !this.reducido && this.enPantalla(c.pies);
        if (!animar) { c.img.setVisible(true).setAlpha(1); return; }
        // Los tiles repetidos aparecen uno tras otro dentro de los mismos 600 ms; una pieza que sustituye cambia a los 100 ms.
        const n = copias.length;
        const retardo = (p.sustituye ? L.aparicion.polvo_ms / 2 : 0) + (n > 1 ? (i / n) * (L.aparicion.ms - L.aparicion.polvo_ms) : 0);
        aparecer(this.scene, L.aparicion, c.img, c.pies, retardo, n === 1 || i % 4 === 0);
      });
    }
    this.visibles = nuevos;
    this.listo = true;
    this.humear(ahora);
  }

  private enPantalla([x, y]: [number, number]): boolean {
    return this.scene.cameras.main.worldView.contains(x, y);
  }

  /** Humo: partículas `a` e `i` de 2 px que suben `humo_sube` px en `humo_ms`, una por punto cada `humo_cada_ms`. */
  private humear(ahora: number): void {
    const A = this.data.layout.structures.aparicion;
    const ms = ahora * 1000;
    for (const h of this.humos) {
      if (!h.vivo) continue;
      const t = (ms - h.t0) / A.humo_ms;
      if (t >= 1) { h.vivo = false; h.img.setVisible(false); continue; }
      h.img.setPosition(Math.round(h.x + Math.sin(t * 6) * 1.5), Math.round(h.y - A.humo_sube * t)).setAlpha(1 - t * t);
    }
    if (this.reducido || ms - this.ultimoHumo < A.humo_cada_ms) return;
    this.ultimoHumo = ms;
    for (const id of this.visibles) {
      const p: PiezaEstructura = this.data.layout.structures.piezas[id];
      if (!p.humo) continue;
      const d = this.dibujos.get(id)!;
      if (!this.enPantalla([p.x, p.y - d.h / 2])) continue;
      for (const [hx, hy] of p.humo) this.soltar(p.x - Math.floor(d.w / 2) + hx, p.y - d.h + hy, ms);
    }
  }

  private soltar(x: number, y: number, ms: number): void {
    const h = this.humos.find(k => !k.vivo);
    if (!h) return;
    Object.assign(h, { vivo: true, t0: ms, x, y });
    h.img.setVisible(true).setDisplaySize(2, 2).setOrigin(0, 0).setTint(hexNum(Math.floor(ms / 400) % 2 ? PAL.i : PAL.a)).setPosition(x, y);
  }
}
