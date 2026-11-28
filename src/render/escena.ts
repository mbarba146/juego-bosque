// Escena de Phaser 4: dibuja el estado de src/game (no decide nada del juego) y hace el jugo visual.
// Efectos (máximo 6, arte.md §4): 1 sacudida y astillas al talar, 2 números flotantes, 3 monedas que vuelan al HUD,
// 4 pila que se balancea, 5 squash & stretch del protagonista, 6 "poof" al caer un animal.
import * as Phaser from 'phaser';
import { derive } from '../game/estado';
import { guideTarget } from '../game/guia';
import { poleSize, poleText } from '../game/poste';
import { circlePos, fraction, progressOf, visibleUpgrades } from '../game/mejoras';
import type { Animal, Customer, GameData, GameEvent, State, Tree } from '../game/tipos';
import { PAL, hexNum } from './paleta';
import { allSprites } from './sprites';
import { buildTextures, textKey } from './texturas';

/** Lo que la escena necesita del resto de la página. */
export interface RenderBridge {
  data: GameData;
  state(): State;
  /** Avanza la simulación `dt` segundos (con la entrada del joystick o el teclado); solo fuera del modo manual. */
  tick(dt: number): void;
  manual: boolean;
  reducedMotion: boolean;
  /** Posición del icono de monedas del HUD en píxeles del juego (pantalla), o null. */
  hudCoinTarget(): { x: number; y: number } | null;
  /** Eventos del paso para el sonido y el HUD. */
  onEvents(events: GameEvent[]): void;
  /** Un cambio de recurso que el HUD anima. */
  hudPop(kind: 'coins' | 'wood' | 'cards'): void;
  /** La escena ya puede dibujar y recibir pasos: aquí se instala el hook de pruebas. */
  ready(scene: MundoScene): void;
}

const DEPTH_FX = 6000;
const DEPTH_GROUND_ITEMS = 10;
const PILE_SHOW = 8;

interface UpgradeVis {
  circle: Phaser.GameObjects.Image;
  coinIcon: Phaser.GameObjects.Image;
  coinTxt: Phaser.GameObjects.Image;
  woodIcon: Phaser.GameObjects.Image;
  woodTxt: Phaser.GameObjects.Image;
  name1: Phaser.GameObjects.Image;
  name2: Phaser.GameObjects.Image;
  last: string;
  pop: number;
}

export class MundoScene extends Phaser.Scene {
  private readonly bridge: RenderBridge;
  private origins = new Map<string, [number, number]>();
  private clock = 0;
  private acc = 0;

  private trees = new Map<number, { tree: Phaser.GameObjects.Image; stump: Phaser.GameObjects.Image; shakeAt: number; alive: boolean }>();
  private animals = new Map<number, Phaser.GameObjects.Image>();
  private customers = new Map<number, { body: Phaser.GameObjects.Image; bubble: Phaser.GameObjects.Image; label: Phaser.GameObjects.Image | null; labelKey: string; scarf: boolean }>();
  private upgradeVis = new Map<string, UpgradeVis>();
  private pile: Phaser.GameObjects.Image[] = [];
  private pileLabel!: Phaser.GameObjects.Image;
  private pileLabelKey = '';
  private counterMeat: Phaser.GameObjects.Image[] = [];
  private coinStack: Phaser.GameObjects.Image[] = [];
  private fence: Phaser.GameObjects.Image[] = [];
  private prota!: Phaser.GameObjects.Image;
  private protaShadow!: Phaser.GameObjects.Image;
  private axe!: Phaser.GameObjects.Image;
  private seller!: Phaser.GameObjects.Image;
  private counterImg!: Phaser.GameObjects.Image;
  private poleTxt: Phaser.GameObjects.Image | null = null;
  private poleTxtKey = '';
  private cardLoot!: Phaser.GameObjects.Image;
  private cardShadow!: Phaser.GameObjects.Image;
  private arrow!: Phaser.GameObjects.Image;
  private fog!: Phaser.GameObjects.Image;
  private wasMoving = false;
  private axeT = 0;
  private pileSquash = 0;
  private camX = 0;
  private camY = 0;
  private camInit = false;
  private sellerShown = false;

  constructor(bridge: RenderBridge) {
    super('mundo');
    this.bridge = bridge;
  }

  // ---- Arranque ---------------------------------------------------------------------------------
  create(): void {
    const { data } = this.bridge;
    const w = data.balance.world;
    const worldH = w.height + 80; // un colchón de suelo bajo la base para que la cámara suba al jugador
    buildTextures(this, w.width, worldH, data.balance.zones.zone_1.y_min, data.layout.counter.x + 52);
    for (const s of allSprites()) this.origins.set(s.key, s.origin);
    this.cameras.main.setBackgroundColor(PAL.k);
    this.cameras.main.setBounds(0, 0, w.width, worldH);

    this.add.image(0, 0, 'suelo').setOrigin(0, 0).setDepth(0);
    this.makeShadows();
    this.buildFences(w.width);
    this.buildStatics();

    const st = this.bridge.state();
    for (const t of st.trees) this.addTree(t);
    for (const a of st.animals) this.addAnimal(a);

    this.prota = this.mk('prota', 0, 0);
    this.protaShadow = this.add.image(0, 0, 'sombra_12').setAlpha(1);
    this.axe = this.mk('hacha', 0, 0).setVisible(false);
    for (let i = 0; i < 14; i++) this.pile.push(this.mk('carne', 0, 0).setVisible(false));
    this.pileLabel = this.add.image(0, 0, 'pixel').setVisible(false).setDepth(DEPTH_FX);
    for (let i = 0; i < PILE_SHOW; i++) this.counterMeat.push(this.mk('carne', 0, 0).setVisible(false));
    for (let i = 0; i < 16; i++) this.coinStack.push(this.mk('moneda_canto', 0, 0).setVisible(false));
    this.cardLoot = this.mk('carta', 0, 0).setVisible(false);
    this.cardShadow = this.add.image(0, 0, 'sombra_12').setVisible(false);
    this.arrow = this.mk('flecha', 0, 0).setVisible(false).setDepth(DEPTH_FX);

    // Bruma por profundidad: velo a pantalla completa que sube de 0 a 0,22 al internarse.
    this.fog = this.add.image(0, 0, 'pixel').setOrigin(0, 0).setScrollFactor(0).setTint(hexNum(PAL.f)).setAlpha(0).setDepth(DEPTH_FX - 1);
    this.fog.setDisplaySize(this.scale.width, this.scale.height);

    for (const up of data.balance.upgrades) this.addUpgradeVis(up.id);
    this.syncFrame(0, true);
    this.scale.on('resize', () => this.fog.setDisplaySize(this.scale.width, this.scale.height));
    this.bridge.ready(this);
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.25);
    if (!this.bridge.manual) this.bridge.tick(dt);
    this.syncFrame(dt, false);
  }

  /** Dibuja ahora (modo manual y capturas): la cámara salta a su lugar en vez de acercarse poco a poco. */
  drawNow(): void {
    this.syncFrame(0, true);
    // Con el bucle dormido (modo manual) hay que pedirle a Phaser un cuadro para que de verdad dibuje.
    if (this.bridge.manual) this.game.step(performance.now(), 1000 / 60);
  }

  // ---- Utilidades -----------------------------------------------------------------------------------
  private mk(key: string, x: number, y: number, frame = 0): Phaser.GameObjects.Image {
    const o = this.origins.get(key) ?? [0.5, 0.5];
    return this.add.image(x, y, key, frame).setOrigin(o[0], o[1]);
  }

  private makeShadows(): void {
    for (const [w, h] of [[12, 4], [10, 3], [20, 5], [24, 6]] as const) {
      const tex = this.textures.createCanvas(`sombra_${w}`, w, h);
      if (!tex) continue;
      const ctx = tex.getContext();
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const d = ((x + 0.5 - w / 2) / (w / 2)) ** 2 + ((y + 0.5 - h / 2) / (h / 2)) ** 2;
        if (d > 1) continue;
        const i = (y * w + x) * 4;
        img.data[i] = 0x3b; img.data[i + 1] = 0x24; img.data[i + 2] = 0x33; img.data[i + 3] = 90;
      }
      ctx.putImageData(img, 0, 0);
      tex.refresh();
    }
  }

  private buildFences(width: number): void {
    const { layout } = this.bridge.data;
    for (let x = 0; x < width; x += 16) {
      this.fence.push(this.mk('valla', x, layout.fence.y).setDepth(layout.fence.y));
      this.mk('valla_b', x, layout.fence.top_y).setDepth(layout.fence.top_y);
    }
  }

  private buildStatics(): void {
    const { layout, balance } = this.bridge.data;
    const c = layout.counter;
    this.counterImg = this.mk('mostrador', c.x, c.y).setDepth(c.y);
    this.mk('sombra_24', c.x, c.y).setDepth(c.y - 0.5);
    const pole = layout.pole;
    this.mk('poste', pole.x, pole.y).setDepth(pole.y);
    this.add.image(pole.x, pole.y, 'sombra_12').setDepth(pole.y - 0.5);
    this.seller = this.mk('vendedor', c.seller_x, c.seller_y).setDepth(c.seller_y).setVisible(false);
    // Zona 3 (no jugable): niebla oscura sobre el letrero "continuará".
    const top = layout.fence.top_y;
    const veil = this.add.image(0, 0, 'pixel').setOrigin(0, 0).setTint(hexNum(PAL.p)).setAlpha(0.55).setDepth(top + 4);
    veil.setDisplaySize(balance.world.width, top);
    for (let i = 0; i < 6; i++) {
      const band = this.add.image(0, top - 6 * (i + 1) * 0, 'pixel').setOrigin(0, 0).setTint(hexNum(PAL.f)).setAlpha(0.05 + i * 0.03).setDepth(top + 5);
      band.setDisplaySize(balance.world.width, 10).setY(top - 10 - i * 10);
    }
    const sign = this.add.image(balance.world.width / 2, top - 22, textKey(this, 'continuará...', PAL.w, 10)).setDepth(top + 6);
    sign.setOrigin(0.5, 0.5);
  }

  private treeKeys(t: Tree): { tree: string; stump: string } {
    const bruma = t.zone >= 2 ? '_b' : '';
    return { tree: `${t.kind === 'oak' ? 'arbol_roble' : 'arbol_pino'}${bruma}`, stump: `tocon${bruma}` };
  }

  private addTree(t: Tree): void {
    const k = this.treeKeys(t);
    const tree = this.mk(k.tree, t.x, t.y).setDepth(t.y).setFlipX(t.variant === 1);
    const stump = this.mk(k.stump, t.x, t.y).setDepth(t.y);
    this.trees.set(t.id, { tree, stump, shakeAt: -10, alive: true });
    const sh = this.add.image(t.x, t.y - 1, 'sombra_24').setDepth(t.y - 0.5);
    void sh;
  }

  private addAnimal(a: Animal): void {
    const key = `${a.kind === 'deer' ? 'venado' : 'conejo'}${a.zone >= 2 ? '_b' : ''}`;
    this.animals.set(a.id, this.mk(key, a.x, a.y).setDepth(a.y));
  }

  private addUpgradeVis(id: string): void {
    const mkI = (key: string, d = 4000) => this.mk(key, 0, 0).setDepth(d).setVisible(false);
    const blank = () => this.add.image(0, 0, 'pixel').setDepth(4000).setVisible(false).setOrigin(0, 0.5);
    this.upgradeVis.set(id, {
      circle: this.mk('circulo', 0, 0).setDepth(DEPTH_GROUND_ITEMS).setVisible(false),
      coinIcon: mkI('moneda'), coinTxt: blank(), woodIcon: mkI('tronco'), woodTxt: blank(),
      name1: this.add.image(0, 0, 'pixel').setDepth(4000).setVisible(false),
      name2: this.add.image(0, 0, 'pixel').setDepth(4000).setVisible(false),
      last: '', pop: -10,
    });
  }

  // ---- Efectos --------------------------------------------------------------------------------------
  private arc(img: Phaser.GameObjects.Image, x0: number, y0: number, x1: number, y1: number, h: number, ms: number, ease: string, done?: () => void): void {
    const o = { p: 0 };
    this.tweens.add({
      targets: o, p: 1, duration: ms, ease,
      onUpdate: () => img.setPosition(Math.round(x0 + (x1 - x0) * o.p), Math.round(y0 + (y1 - y0) * o.p - Math.sin(Math.PI * o.p) * h)),
      onComplete: () => done?.(),
    });
  }

  private floatText(text: string, x: number, y: number, color: string = PAL.y): void {
    const jitter = Phaser.Math.Between(-4, 4);
    const img = this.add.image(Math.round(x + jitter), Math.round(y), textKey(this, text, color, 10)).setDepth(DEPTH_FX).setAlpha(1);
    this.tweens.add({ targets: img, y: Math.round(y - 14), duration: 500, ease: 'Back.easeOut' });
    this.tweens.add({ targets: img, alpha: 0, delay: 650, duration: 200, onComplete: () => img.destroy() });
  }

  private poof(x: number, y: number): void {
    const p = this.mk('poof', x, y).setDepth(DEPTH_FX);
    const o = { f: 0 };
    this.tweens.add({
      targets: o, f: 2.99, duration: 320, ease: 'Linear',
      onUpdate: () => p.setFrame(Math.floor(o.f)),
      onComplete: () => p.destroy(),
    });
  }

  private splinters(x: number, y: number, face: number): void {
    for (let i = 0; i < 5; i++) {
      const s = this.mk(i % 2 ? 'astilla' : 'hoja', x, y).setDepth(DEPTH_FX);
      const dir = -face * (1 + (i % 3) * 0.7);
      this.arc(s, x, y, x + dir * 6 - face * 2, y + 6 + (i % 2) * 2, 8 + i * 1.5, 320 + i * 25, 'Quad.easeOut', () => s.destroy());
    }
  }

  private flyCoins(fromX: number, fromY: number, n: number): void {
    const target = this.bridge.hudCoinTarget();
    if (!target) return;
    const cam = this.cameras.main;
    const sx = fromX - cam.scrollX, sy = fromY - cam.scrollY;
    const count = Math.min(6, Math.max(3, n));
    for (let i = 0; i < count; i++) {
      this.time.delayedCall(40 * i, () => {
        const c = this.mk('moneda', sx, sy).setDepth(DEPTH_FX).setScrollFactor(0);
        this.arc(c, sx, sy, target.x, target.y, 14, 450, 'Quad.easeIn', () => {
          c.destroy();
          this.bridge.hudPop('coins');
        });
      });
    }
  }

  private squash(sp: Phaser.GameObjects.Image, to: number, ms: number): void {
    if (this.bridge.reducedMotion) return;
    this.tweens.killTweensOf(sp);
    sp.setScale(1, 1);
    this.tweens.add({ targets: sp, scaleY: to, duration: ms, yoyo: true, ease: 'Quad.easeOut' });
  }

  private handleEvents(st: State): void {
    if (st.events.length === 0) return;
    const pl = st.player;
    for (const e of st.events) {
      switch (e.t) {
        case 'hit': {
          if (e.kind === 'tree') {
            const t = this.trees.get(e.id);
            if (t) t.shakeAt = this.clock;
            this.splinters(e.x - e.face * 4, e.y - 12, e.face);
            if (!this.bridge.reducedMotion) this.cameras.main.shake(60, 0.004);
          } else {
            const a = this.animals.get(e.id);
            if (a) this.squash(a, 0.8, 70);
          }
          this.axeT = 0.22;
          this.squash(this.prota, 18 / 20, 70);
          break;
        }
        case 'felled':
          this.floatText(`+${e.wood}`, pl.x, pl.y - 30);
          this.pileSquash = 0.12;
          this.bridge.hudPop('wood');
          break;
        case 'caught': {
          this.poof(e.x, e.y - 4);
          const m = this.mk('carne', e.x, e.y - 6).setDepth(DEPTH_FX);
          this.arc(m, e.x, e.y - 6, pl.x, pl.y - 30, 14, 350, 'Quad.easeOut', () => { m.destroy(); this.pileSquash = 0.12; });
          this.floatText(`+${e.n}`, pl.x, pl.y - 30);
          break;
        }
        case 'drop': {
          const c = this.bridge.data.layout.counter;
          const m = this.mk('carne', pl.x, pl.y - 20).setDepth(DEPTH_FX);
          this.arc(m, pl.x, pl.y - 20, c.meat_x, c.meat_y - 6, 10, 220, 'Quad.easeOut', () => m.destroy());
          this.squash(this.prota, 21 / 20, 140);
          break;
        }
        case 'coins': {
          const c = this.bridge.data.layout.counter;
          this.flyCoins(c.coin_x, c.coin_y - 6, e.amount);
          this.floatText(`+${e.amount}`, pl.x, pl.y - 30);
          this.squash(this.prota, 18 / 20, 140);
          break;
        }
        case 'buy': {
          const pos = circlePos(this.bridge.data, e.id);
          if (pos) { this.poof(pos[0], pos[1]); this.poof(pos[0] + 8, pos[1] - 6); }
          if (e.id === 'vendedor') this.seller.setScale(0.01).setVisible(true);
          if (e.id === 'camino_z2') for (const f of this.fence) this.poof(f.x + 8, f.y - 6);
          break;
        }
        case 'card_drop': {
          const m = this.mk('carta', e.x, e.y - 20).setDepth(DEPTH_FX);
          this.arc(m, e.x, e.y - 20, e.x, e.y, 10, 300, 'Quad.easeIn', () => m.destroy());
          break;
        }
        case 'card_open':
          this.poof(pl.x, pl.y - 6);
          this.bridge.hudPop('cards');
          break;
        case 'respawn':
          if (e.kind === 'tree') {
            const t = this.trees.get(e.id);
            if (t) { t.tree.setScale(0.6); this.tweens.add({ targets: t.tree, scale: 1, duration: 300, ease: 'Back.easeOut' }); this.poof(t.tree.x, t.tree.y - 4); }
          }
          break;
        default:
          break;
      }
    }
    this.bridge.onEvents(st.events);
    st.events.length = 0;
  }

  // ---- Dibujo del estado en cada cuadro ----------------------------------------------------------
  private syncFrame(dt: number, snap: boolean): void {
    const st = this.bridge.state();
    const data = this.bridge.data;
    this.clock += dt;
    this.handleEvents(st);
    const pl = st.player;

    // Árboles: tocón mientras se rebrota.
    const shake = [2, -2, 1, -1, 0];
    for (const t of st.trees) {
      const v = this.trees.get(t.id);
      if (!v) continue;
      const age = Math.floor((this.clock - v.shakeAt) / 0.03);
      const dx = v.shakeAt > -5 && age >= 0 && age < shake.length && !this.bridge.reducedMotion ? shake[age] : 0;
      v.tree.setVisible(t.alive).setX(t.x + dx);
      v.stump.setVisible(!t.alive);
      v.alive = t.alive;
    }

    // Animales: saltan al huir.
    for (const a of st.animals) {
      const img = this.animals.get(a.id);
      if (!img) continue;
      img.setVisible(a.alive).setPosition(Math.round(a.x), Math.round(a.y)).setDepth(a.y).setFlipX(a.face < 0);
      const hop = a.fleeT > 0 && Math.floor(this.clock * 6) % 2 === 0;
      const graze = a.kind === 'deer' && a.fleeT <= 0 && (Math.floor(this.clock / 2) + a.id) % 3 === 0;
      img.setFrame(a.kind === 'rabbit' ? (hop ? 1 : 0) : (graze ? 1 : 0));
    }

    // Protagonista.
    const moving = pl.moving;
    if (moving && !this.wasMoving) this.squash(this.prota, 22 / 20, 60);
    if (!moving && this.wasMoving) this.squash(this.prota, 18 / 20, 80);
    this.wasMoving = moving;
    const px = Math.round(pl.x), py = Math.round(pl.y);
    this.prota.setPosition(px, py).setDepth(py).setFlipX(pl.face < 0).setFrame(moving ? 1 + (Math.floor(this.clock * 8) % 2) : 0);
    this.protaShadow.setPosition(px, py - 1).setDepth(py - 0.6).setOrigin(0.5, 0.5);
    this.axeT = Math.max(0, this.axeT - dt);
    const swing = this.axeT > 0.11;
    this.axe.setVisible(this.axeT > 0).setPosition(px + pl.face * (swing ? 6 : 10), py - (swing ? 14 : 8)).setDepth(py + 0.2).setFlipX(pl.face < 0);

    // Pila a la espalda, se balancea (efecto 4).
    this.pileSquash = Math.max(0, this.pileSquash - dt);
    const n = Math.min(st.carry.length, PILE_SHOW);
    const amp = moving ? 4 : 2;
    this.pile.forEach((img, i) => {
      if (i >= n) { img.setVisible(false); return; }
      const item = st.carry[i];
      const dx = Math.round(Math.sin(this.clock * 9 - i * 0.6) * amp * (i / Math.max(1, n)));
      const sq = this.pileSquash > 0 ? 1 : 0;
      const wood = item === 'wood';
      img.setTexture(wood ? 'tronco' : 'carne', 0)
        .setVisible(true)
        .setPosition(px + dx, py - 14 - i * 5 + sq)
        .setDepth(py - 0.5 + i * 0.001)
        .setFlipX(i % 2 === 1);
    });
    const extra = st.carry.length > PILE_SHOW ? String(st.carry.length) : '';
    if (extra) {
      if (extra !== this.pileLabelKey) { this.pileLabelKey = extra; this.pileLabel.setTexture(textKey(this, extra, PAL.w, 10)); }
      this.pileLabel.setVisible(true).setPosition(px + 13, py - 14 - (PILE_SHOW - 1) * 5).setDepth(DEPTH_FX);
    } else this.pileLabel.setVisible(false);

    // Mostrador: pila de carne y monedas.
    const lay = data.layout.counter;
    this.counterMeat.forEach((img, i) => {
      const item = st.counter.meat[i];
      if (!item) { img.setVisible(false); return; }
      img.setVisible(true).setPosition(lay.meat_x + (i % 2) * 2, lay.meat_y - 3 - i * 3).setDepth(lay.y + 0.2 + i * 0.001).setFlipX(i % 2 === 1);
    });
    const coinShown = Math.min(st.groundCoins, this.coinStack.length);
    this.coinStack.forEach((img, i) => {
      if (i >= coinShown) { img.setVisible(false); return; }
      img.setVisible(true).setPosition(lay.coin_x + (i % 2) * 4 - 2, lay.coin_y - Math.floor(i / 2) * 2).setDepth(lay.y + 0.3);
    });

    // Vendedor contratado.
    const hasSeller = derive(st, data).seller;
    if (hasSeller && !this.sellerShown) {
      this.sellerShown = true;
      this.seller.setVisible(true);
      if (this.seller.scaleX < 0.5) this.tweens.add({ targets: this.seller, scale: 1, duration: 300, ease: 'Back.easeOut' });
    }
    if (!hasSeller) { this.sellerShown = false; this.seller.setVisible(false); }
    if (hasSeller) this.seller.setFrame(Math.floor(this.clock * 2) % 2 === 0 && st.counter.serveT > 0 ? 1 : 0);

    this.syncCustomers(st);
    this.syncPole(st);
    this.syncUpgrades(st);
    this.syncCard(st);
    this.syncFence(st);
    this.syncGuide(st);
    this.syncCamera(st, dt, snap);
  }

  /** Texto flotante del poste mientras el jugador está a su alcance. */
  private syncPole(st: State): void {
    const text = poleText(st, this.bridge.data);
    if (!text) { this.poleTxt?.setVisible(false); this.poleTxtKey = ''; return; }
    if (text !== this.poleTxtKey) {
      this.poleTxtKey = text;
      this.poleTxt?.destroy();
      this.poleTxt = this.add.image(0, 0, textKey(this, text, PAL.w, 8)).setDepth(DEPTH_FX);
    }
    const p = this.bridge.data.layout.pole;
    const h = poleSize(p).h;
    this.poleTxt?.setVisible(true).setPosition(Math.round(p.x), Math.round(p.y - h - 8));
  }

  private syncCustomers(st: State): void {
    const seen = new Set<number>();
    for (const c of st.customers) {
      seen.add(c.id);
      let v = this.customers.get(c.id);
      if (!v) {
        v = { body: this.mk(this.customerKey(c), c.x, c.y), bubble: this.mk('globo', c.x, c.y).setDepth(c.y + 0.5), label: null, labelKey: '', scarf: c.scarf };
        this.customers.set(c.id, v);
      }
      const walking = c.phase !== 'waiting';
      v.body.setPosition(Math.round(c.x), Math.round(c.y)).setDepth(c.y).setFlipX(c.face > 0)
        .setFrame(walking ? 1 + (Math.floor(this.clock * 8) % 2) : 0);
      const h = v.body.height;
      const showBubble = c.phase === 'waiting' && !c.scarf; // la de la bufanda no pide nada: sin globo
      v.bubble.setVisible(showBubble).setPosition(Math.round(c.x), Math.round(c.y - h - 1)).setDepth(c.y + 0.5);
      const left = c.wants - c.served;
      const key = left > 1 ? `x${left}` : '';
      if (key !== v.labelKey) {
        v.labelKey = key;
        v.label?.destroy();
        v.label = key ? this.add.image(0, 0, textKey(this, key, PAL.w, 8)).setDepth(c.y + 0.6) : null;
      }
      v.label?.setVisible(showBubble).setPosition(Math.round(c.x + 12), Math.round(c.y - h - 8)).setDepth(c.y + 0.6);
    }
    for (const [id, v] of this.customers) {
      if (seen.has(id)) continue;
      v.body.destroy(); v.bubble.destroy(); v.label?.destroy();
      this.customers.delete(id);
    }
  }

  private customerKey(c: Customer): string {
    return `cliente_${c.variant}${c.scarf ? '_bufanda' : ''}`;
  }

  private syncUpgrades(st: State): void {
    const data = this.bridge.data;
    const vis = visibleUpgrades(st, data);
    const shown = new Set(vis.map(v => v.up.id));
    for (const [id, v] of this.upgradeVis) {
      if (shown.has(id)) continue;
      for (const o of [v.circle, v.coinIcon, v.coinTxt, v.woodIcon, v.woodTxt, v.name1, v.name2]) o.setVisible(false);
    }
    for (const { up, status } of vis) {
      const v = this.upgradeVis.get(up.id);
      const pos = circlePos(data, up.id);
      if (!v || !pos) continue;
      const [x, y] = pos;
      const locked = status === 'locked';
      const p = progressOf(st, up.id);
      const frac = fraction(st, up);
      const standing = Math.hypot(st.player.x - x, st.player.y - y) <= data.layout.buy.radius;
      // El anillo late mientras se llena (alfa de 0,7 a 1 cada 250 ms).
      const pulse = standing && frac < 1 ? 0.7 + 0.3 * (Math.floor(this.clock / 0.125) % 2) : 0.85;
      v.circle.setVisible(true).setPosition(x, y).setFrame(Math.min(8, Math.floor(frac * 8 + 1e-6)))
        .setAlpha(locked ? 0.5 : pulse);
      if (locked) v.circle.setTint(0x8a8a8a); else v.circle.clearTint();

      const coins = Math.max(0, up.coins - p.coins), wood = Math.max(0, up.wood - p.wood);
      const sig = `${coins}/${wood}/${locked}`;
      const c1 = locked ? '#ff9c8f' : PAL.y;
      if (sig !== v.last) {
        v.last = sig;
        v.coinTxt.setTexture(textKey(this, String(coins), c1, 9));
        v.woodTxt.setTexture(textKey(this, String(wood), locked ? '#ff9c8f' : PAL.t, 9));
        const parts = up.name.split(' ');
        const mid = Math.ceil(parts.length / 2);
        v.name1.setTexture(textKey(this, parts.slice(0, mid).join(' '), PAL.w, 8, PAL.k));
        v.name2.setTexture(textKey(this, parts.slice(mid).join(' ') || ' ', PAL.w, 8, PAL.k));
        v.pop = this.clock;
      }
      const wCoin = v.coinTxt.width, wWood = v.woodTxt.width;
      const total = 8 + 1 + wCoin + 5 + 10 + 1 + wWood;
      let cx = Math.round(x - total / 2);
      const ty = y - 28; // por encima de la cabeza del jugador cuando está parado encima
      v.coinIcon.setVisible(true).setPosition(cx + 4, ty); cx += 9;
      v.coinTxt.setVisible(true).setPosition(cx, ty + 1); cx += wCoin + 5;
      v.woodIcon.setVisible(true).setPosition(cx + 5, ty); cx += 11;
      v.woodTxt.setVisible(true).setPosition(cx, ty + 1);
      v.name1.setVisible(true).setPosition(x, y + 13);
      v.name2.setVisible(true).setPosition(x, y + 21);
      for (const o of [v.coinIcon, v.coinTxt, v.woodIcon, v.woodTxt, v.name1, v.name2]) o.setAlpha(locked ? 0.7 : 1);
    }
  }

  private syncCard(st: State): void {
    const loot = st.cards.loot;
    this.cardLoot.setVisible(!!loot);
    this.cardShadow.setVisible(!!loot);
    if (!loot) return;
    const bob = Math.round(Math.sin((this.clock / 1.2) * Math.PI * 2) * 1.5);
    this.cardLoot.setPosition(loot.x, loot.y - 8 + bob).setDepth(loot.y + 1);
    this.cardShadow.setPosition(loot.x, loot.y - 1).setDepth(loot.y - 0.6);
    const flash = Math.floor(this.clock / 0.25) % 8 === 0;
    this.cardLoot.setTint(flash ? 0xffffff : 0xffffff);
  }

  private syncFence(st: State): void {
    const open = derive(st, this.bridge.data).zones.includes('zone_2');
    for (const f of this.fence) f.setVisible(!open);
  }

  private syncGuide(st: State): void {
    const target = guideTarget(st, this.bridge.data);
    if (!target) { this.arrow.setVisible(false); return; }
    const cam = this.cameras.main;
    const view = { w: this.scale.width, h: this.scale.height };
    const tx = target.x - this.camX, ty = target.y - this.camY - (target.kind === 'tree' ? 50 : target.kind === 'animal' ? 14 : target.kind === 'counter' ? 46 : 22);
    const bounce = Math.round(Math.sin(this.clock * 6) * (this.bridge.reducedMotion ? 0 : 2));
    const margin = 14;
    const inside = tx > margin && tx < view.w - margin && ty > margin + 30 && ty < view.h - margin - 60;
    this.arrow.setVisible(true).setScrollFactor(0);
    if (inside) {
      this.arrow.setRotation(0).setPosition(Math.round(tx), Math.round(ty + bounce));
    } else {
      // Flecha pegada al borde, girada en pasos de 90° para no deformar los píxeles.
      const cx = view.w / 2, cy = view.h / 2;
      const dx = tx - cx, dy = ty - cy;
      const vertical = Math.abs(dy) * view.w > Math.abs(dx) * view.h;
      let rot = 0, ex = clampN(tx, margin + 6, view.w - margin - 6), ey = clampN(ty, margin + 40, view.h - margin - 70);
      if (vertical) { rot = dy < 0 ? 0 : Math.PI; ey = dy < 0 ? margin + 40 : view.h - margin - 70; }
      else { rot = dx < 0 ? -Math.PI / 2 : Math.PI / 2; ex = dx < 0 ? margin + 6 : view.w - margin - 6; }
      this.arrow.setRotation(rot).setPosition(Math.round(ex), Math.round(ey + bounce));
    }
    void cam;
  }

  private syncCamera(st: State, dt: number, snap: boolean): void {
    const cam = this.cameras.main;
    const w = this.scale.width, h = this.scale.height;
    const worldW = this.bridge.data.balance.world.width;
    const worldH = this.bridge.data.balance.world.height + 80;
    const pl = st.player;
    const look = pl.moving ? pl.face * 10 : 0;
    const tx = worldW <= w ? -(w - worldW) / 2 : clampN(pl.x + look - w / 2, 0, worldW - w);
    const ty = clampN(pl.y - h * 0.42, 0, worldH - h);
    if (snap || !this.camInit) { this.camX = tx; this.camY = ty; this.camInit = true; }
    else {
      const k = 1 - Math.exp(-dt * 8);
      this.camX += (tx - this.camX) * k;
      this.camY += (ty - this.camY) * k;
    }
    cam.setScroll(Math.round(this.camX), Math.round(this.camY));
    // Bruma de profundidad: sube con la altura del jugador en el mapa.
    const depth = clampN((1100 - pl.y) / 700, 0, 1);
    this.fog.setAlpha(depth * 0.22);
  }
}

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
