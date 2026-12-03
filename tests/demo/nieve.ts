// Demo suelta de la nieve: las tres caras, el tocón, la lágrima, el suelo de la zona 5, la frontera con la zona 4, las huellas
// y la ventisca. Parámetros: ?vista=caras|tocon|frontera|racha|aviso|huellas|todo, ?zoom=N, ?t=ms (reloj fijo),
// ?avance=0..1 (de la fase de la ventisca), ?reducido=1 (fuerza prefers-reduced-motion). Con ?manual=1 el reloj solo
// avanza con window.nieve.fijar({ t, fase, avance }).
import * as Phaser from 'phaser';
import './nieve.css';
import osos from '../../data/osos.json';
import { Huellas, Lagrimas, NieveRamas, Ventisca } from '../../src/render/nieve';
import { allSprites } from '../../src/render/sprites';
import { buildTextures } from '../../src/render/texturas';
import type { FaseVentisca } from '../../src/render/nieve';

const q = new URLSearchParams(location.search);
const vista = q.get('vista') ?? 'todo';
const zoom = Number(q.get('zoom') ?? 1);
const manual = q.get('manual') === '1';
const reducido = q.get('reducido') === '1' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const W = 414, H = 896;
const MUNDO_H = 1000;
/** La frontera entre la zona 4 (arriba) y la zona 5 (abajo) está en esta y. */
const FRONTERA = 300;

/** Dónde mira la cámara en cada vista (centro, en coordenadas del mundo de la demo). */
const CENTRO: Record<string, [number, number]> = {
  todo: [207, 560], caras: [207, 450], tocon: [207, 560], frontera: [207, FRONTERA], racha: [207, 700], aviso: [207, 700], huellas: [330, 770],
};

const ARBOLES = [
  { id: 1, x: 70, y: 460, variant: 0 }, { id: 2, x: 207, y: 460, variant: 1 }, { id: 3, x: 344, y: 460, variant: 2 },
];
const TOCON = { x: 207, y: 580 };
const PINOS = [[200, 372], [336, 316], [24, 400], [330, 660], [60, 690], [190, 820]];

class Demo extends Phaser.Scene {
  private lagrimas!: Lagrimas;
  private huellas!: Huellas;
  private ventisca!: Ventisca;
  private ramas!: NieveRamas;
  private prota!: Phaser.GameObjects.Image;
  private fase: FaseVentisca = 'calma';
  private avance = 0;
  private reloj = Number(q.get('t') ?? 0);
  private recorrido = 0;

  constructor() { super('demo'); }

  create(): void {
    const bandas = [{ zone: 4, yMin: 0, yMax: FRONTERA }, { zone: 5, yMin: FRONTERA, yMax: MUNDO_H }];
    buildTextures(this, W, MUNDO_H, bandas, { x: 207, half: 18 }, MUNDO_H - 4, 32);
    for (const [w, h] of [[24, 6], [36, 8]] as const) {
      const tex = this.textures.createCanvas(`sombra_${w}`, w, h)!;
      const ctx = tex.getContext();
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (((x + 0.5 - w / 2) / (w / 2)) ** 2 + ((y + 0.5 - h / 2) / (h / 2)) ** 2 > 1) continue;
        const i = (y * w + x) * 4;
        img.data[i] = 0x3b; img.data[i + 1] = 0x24; img.data[i + 2] = 0x33; img.data[i + 3] = 90;
      }
      ctx.putImageData(img, 0, 0); tex.refresh();
    }
    const origen = new Map(allSprites().map(s => [s.key, s.origin] as const));
    const mk = (key: string, x: number, y: number, frame = 0) => {
      const o = origen.get(key) ?? [0.5, 0.5];
      return this.add.image(x, y, key, frame).setOrigin(o[0], o[1]).setDepth(y);
    };
    this.add.image(0, 0, 'suelo').setOrigin(0, 0).setDepth(-10);
    for (const a of ARBOLES) { mk('arbol_antiguo_z5', a.x, a.y, a.variant); this.add.image(a.x, a.y - 1, 'sombra_36').setDepth(a.y - 0.5); }
    mk('tocon_viejo_z5', TOCON.x, TOCON.y); this.add.image(TOCON.x, TOCON.y - 1, 'sombra_24').setDepth(TOCON.y - 0.5);
    for (const [x, y] of PINOS) mk(y < FRONTERA + 20 ? 'arbol_pino_z4' : 'pino_nevado', x, y);
    mk('arbol_pino_z4', 30, 250); mk('arbol_pino_z4', 360, 270);
    this.prota = mk('prota', 207, 760);
    this.lagrimas = new Lagrimas(this, reducido);
    this.huellas = new Huellas(this, reducido);
    this.ramas = new NieveRamas(this, reducido);
    this.ventisca = new Ventisca(this, osos.ventisca, { reducido });
    const [cx, cy] = CENTRO[vista] ?? CENTRO.todo;
    const cam = this.cameras.main;
    cam.setZoom(zoom).centerOn(cx, cy);
    cam.setBounds(0, 0, W, MUNDO_H);
    if (vista === 'racha') { this.fase = 'racha'; this.avance = Number(q.get('avance') ?? 0.5); }
    if (vista === 'aviso') { this.fase = 'aviso'; this.avance = Number(q.get('avance') ?? 0.6); }
    if (q.get('fase')) this.fase = q.get('fase') as FaseVentisca;
    if (q.get('avance')) this.avance = Number(q.get('avance'));
    // Las huellas del jugador y de un oso: un recorrido previo, para que se vean sin esperar.
    this.caminar(0, true);
    (window as unknown as { nieve: unknown }).nieve = {
      fijar: (o: { t?: number; fase?: FaseVentisca; avance?: number; golpe?: boolean }) => {
        if (o.t !== undefined) this.reloj = o.t;
        if (o.fase) this.fase = o.fase;
        if (o.avance !== undefined) this.avance = o.avance;
        if (o.golpe) this.ramas.soltar(ARBOLES[1].x, ARBOLES[1].y, this.reloj);
        this.dibujar();
      },
      huellas: () => ({ jugador: this.huellas.vivas('jugador'), oso: this.huellas.vivas('oso') }),
    };
    this.dibujar();
  }

  /** Pasea al jugador en un óvalo y a un oso en otro; con `previo` lo hace de golpe hasta dejar rastro. */
  private caminar(dtMs: number, previo = false): void {
    if (vista === 'racha' || vista === 'aviso') { this.prota.setPosition(207, 700).setDepth(700); return; } // el jugador en el claro
    const paso = previo ? 150 : 1;
    for (let i = 0; i < paso; i++) {
      this.recorrido += previo ? 0.045 : dtMs / 1000 * 0.9;
      const a = this.recorrido;
      const px = 207 + Math.cos(a) * 120, py = 770 + Math.sin(a) * 30;
      this.prota.setPosition(px, py).setDepth(py);
      const t = previo ? this.reloj - 3500 + i * 20 : this.reloj;
      this.huellas.pisar('jugador', 1, px, py, t);
      this.huellas.pisar('oso', 1, 207 + Math.cos(a * 0.7 + 2) * 150, 700 + Math.sin(a * 0.7 + 2) * 40, t);
    }
  }

  private dibujar(): void {
    this.lagrimas.sync(ARBOLES, this.reloj);
    this.huellas.sync(this.reloj);
    this.ramas.sync(this.reloj);
    const cam = this.cameras.main;
    // El jugador en pantalla: su posición en el mundo menos el desplazamiento de la cámara, por el zoom.
    const sx = (this.prota.x - cam.midPoint.x) * cam.zoom + W / 2, sy = (this.prota.y - cam.midPoint.y) * cam.zoom + H / 2;
    const enPantalla = { x: sx, y: sy };
    this.ventisca.sync(this.fase, this.avance, enPantalla, this.reloj);
  }

  update(_t: number, dt: number): void {
    if (manual) return;
    this.reloj += dt;
    this.caminar(dt);
    this.dibujar();
  }
}

new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'mundo',
  width: W,
  height: H,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  backgroundColor: '#1a1220',
  scale: { mode: Phaser.Scale.NONE },
  input: { mouse: false, touch: false, keyboard: false, gamepad: false },
  audio: { noAudio: true },
  banner: false,
  scene: new Demo(),
});
