// Escena de Phaser 4: dibuja el estado de src/game (no decide nada del juego) y hace el jugo visual.
// v2: seis zonas con su paleta y bruma (arte-v2 §1.2), leña y carne en el almacén, clientes con paciencia visible,
// empleados trabajando a la vista, cámara de la celebración al abrir una zona (ux-v2 §3) y puerta de la arena.
import * as Phaser from 'phaser';
import { arenaStatus, entryCost } from '../game/arena';
import { arenaZone, derive, zoneAt, zoneNumber } from '../game/estado';
import { guideTarget } from '../game/guia';
import {
  catchUpDiscount, catchUpTarget, circlePos, costOf, fractionOf, progressOf, visibleUpgrades,
} from '../game/mejoras';
import { poleSize, poleText } from '../game/poste';
import { readCards } from '../game/estado';
import { celebrationPhase } from '../game/zonas';
import { textos } from '../game/narrativa/textos';
import type { Animal, Cost, Customer, GameData, GameEvent, Progress, State, Tree } from '../game/tipos';
import { PAL, hexNum } from './paleta';
import { allSprites } from './sprites';
import { Reacciones } from './reacciones';
import { VistaEstructuras } from './estructuras/vista';
import { etapaClienta } from '../game/narrativa/reacciones';
import { buildTextures, textKey, type ZoneBand } from './texturas';
import { FichasCarga, type FichaVista } from './acopio';
import { piezasApiladas, resumenCarga } from '../game/acopio';
import type { EventoMonte } from '../game/osos/tipos';
import { Huellas, Lagrimas, NieveRamas, Ventisca } from './nieve';
import { OfrendaVista } from './ofrenda_vista';
import { filasOfrenda } from './ofrenda_filas';
import { ICONO_OFRENDA } from './matrices_ofrenda';
import { VistaOsos } from './osos/vista_osos';
import { eventosDelMonte } from './monte_eventos';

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
const MAX_ENTRIES = 4;
const DEPTH_VELO_VENTISCA = 5500; // el velo; los copos van encima y los avisos de los osos por encima de todo
const CULL = 330; // los círculos más lejos que esto de la cámara no se dibujan

interface Entry { icon: Phaser.GameObjects.Image; txt: Phaser.GameObjects.Image }
interface CircleVis {
  circle: Phaser.GameObjects.Image;
  entries: Entry[];
  card: Phaser.GameObjects.Image;
  leaf: Phaser.GameObjects.Image;
  name1: Phaser.GameObjects.Image;
  name2: Phaser.GameObjects.Image;
  last: string;
}

interface Spot {
  id: string; x: number; y: number; locked: boolean; cost: Cost; paid: Progress; name: string;
  card: number | null; discount: boolean;
}

interface CustomerVis {
  body: Phaser.GameObjects.Image; bubble: Phaser.GameObjects.Image; label: Phaser.GameObjects.Image | null; labelKey: string;
  bar: Phaser.GameObjects.Image; barBack: Phaser.GameObjects.Image; pauseIcon: Phaser.GameObjects.Image;
}

interface EmployeeVis {
  body: Phaser.GameObjects.Image; icon: Phaser.GameObjects.Image;
  /** Solo carreteros: fichas y piezas apiladas de la carreta, y lo último que llevaba (para el vuelo al descargar). */
  fichas?: FichasCarga; pila?: Phaser.GameObjects.Image[]; ultima?: string[];
}

const clampN = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const smooth = (p: number): number => 0.5 - 0.5 * Math.cos(Math.PI * clampN(p, 0, 1));

export class MundoScene extends Phaser.Scene {
  private readonly bridge: RenderBridge;
  private origins = new Map<string, [number, number]>();
  private clock = 0;

  private trees = new Map<number, { tree: Phaser.GameObjects.Image; stump: Phaser.GameObjects.Image; shakeAt: number }>();
  private animals = new Map<number, Phaser.GameObjects.Image>();
  private customers = new Map<number, CustomerVis>();
  private employees = new Map<number, EmployeeVis>();
  private circleVis = new Map<string, CircleVis>();
  private pile: Phaser.GameObjects.Image[] = [];
  private pileLabel!: Phaser.GameObjects.Image;
  private pileLabelKey = '';
  private counterMeat: Phaser.GameObjects.Image[] = [];
  private coinStack: Phaser.GameObjects.Image[] = [];
  private fences = new Map<number, { img: Phaser.GameObjects.Image; gone: boolean }[]>();
  private prota!: Phaser.GameObjects.Image;
  private protaShadow!: Phaser.GameObjects.Image;
  private axe!: Phaser.GameObjects.Image;
  private seller!: Phaser.GameObjects.Image;
  private cashiers: Phaser.GameObjects.Image[] = [];
  private lenera!: Phaser.GameObjects.Image;
  private estructuras!: VistaEstructuras;
  private stockLabels: { key: string; img: Phaser.GameObjects.Image }[] = [];
  private dropBoxImg!: Phaser.GameObjects.Image;
  private acopioFichas!: FichasCarga;
  private ofrenda!: OfrendaVista;
  private acopioBarra!: Phaser.GameObjects.Image;
  private acopioFondo!: Phaser.GameObjects.Image;
  private acopioPop = 0;
  private door!: Phaser.GameObjects.Image;
  private cabin!: Phaser.GameObjects.Image;
  private counterImg!: Phaser.GameObjects.Image;
  private poleTxt: Phaser.GameObjects.Image | null = null;
  private poleTxtKey = '';
  private cardLoot!: Phaser.GameObjects.Image;
  private cardShadow!: Phaser.GameObjects.Image;
  private arrow!: Phaser.GameObjects.Image;
  private fog!: Phaser.GameObjects.Image;
  private veil!: Phaser.GameObjects.Image;
  private vignette: { img: Phaser.GameObjects.Image; side: 'l' | 'r' | 't' | 'b'; ring: number }[] = [];
  private ambient: Phaser.GameObjects.Image[] = [];
  private wasMoving = false;
  private axeT = 0;
  private pileSquash = 0;
  private camX = 0;
  private camY = 0;
  private camInit = false;
  private sellerShown = false;
  private hiredSeen = new Set<number>();
  private fencesReady = false;
  private reacciones!: Reacciones;
  // Zona 5 (vuelta 3): los osos, la nieve y la escopeta en su percha.
  private vistaOsos!: VistaOsos;
  private lagrimas!: Lagrimas;
  private huellas!: Huellas;
  private ramas!: NieveRamas;
  private ventisca!: Ventisca;
  private percha!: Phaser.GameObjects.Image;
  /** Destello de la escopeta en su percha (1 px que se enciende 120 ms cada 2,5 s). */
  private perchaBrillo!: Phaser.GameObjects.Image;
  /** Chevrones de borde: avisan de un oso que se acerca por encima del HUD (osos en ALERTA, ACECHO o AVISO). */
  private chevrones: Phaser.GameObjects.Image[] = [];
  /** Eventos del monte de este cuadro: `handleEvents` vacía `state.events`, así que se guardan antes. */
  private eventosMonte: EventoMonte[] = [];

  constructor(bridge: RenderBridge) {
    super('mundo');
    this.bridge = bridge;
  }

  // ---- Arranque ---------------------------------------------------------------------------------
  create(): void {
    const { data } = this.bridge;
    const w = data.balance.world;
    const lay = data.layout;
    const worldH = w.height + 80; // un colchón de suelo bajo la base para que la cámara suba al jugador
    const bands: ZoneBand[] = [];
    for (const [key, z] of Object.entries(data.balance.zones)) {
      const n = zoneNumber(key);
      bands.push({ zone: n, yMin: n === 6 ? 0 : z.y_min, yMax: n === 1 ? worldH : z.y_max });
    }
    buildTextures(this, w.width, worldH, bands, { x: lay.path.x, half: lay.path.half_w }, lay.path.plaza_y, lay.zone_look.blend_px);
    for (const s of allSprites()) this.origins.set(s.key, s.origin);
    this.cameras.main.setBackgroundColor(PAL.k);
    this.cameras.main.setBounds(0, 0, w.width, worldH);

    this.add.image(0, 0, 'suelo').setOrigin(0, 0).setDepth(0);
    this.makeShadows();
    this.buildFences(w.width);
    this.buildStatics();
    this.estructuras = new VistaEstructuras(this, data, this.counterImg, this.bridge.reducedMotion); // B6: crecen al contratar

    const st = this.bridge.state();
    for (const t of st.trees) this.addTree(t);
    for (const a of st.animals) this.addAnimal(a);

    this.prota = this.mk('prota', 0, 0);
    this.protaShadow = this.add.image(0, 0, 'sombra_12').setAlpha(1);
    this.axe = this.mk('hacha', 0, 0).setVisible(false);
    for (let i = 0; i < 14; i++) this.pile.push(this.mk('carne', 0, 0).setVisible(false));
    this.pileLabel = this.add.image(0, 0, 'pixel').setVisible(false).setDepth(DEPTH_FX);
    for (let i = 0; i < data.balance.firewood.counter_display.meat; i++) this.counterMeat.push(this.mk('carne', 0, 0).setVisible(false));
    for (let i = 0; i < 16; i++) this.coinStack.push(this.mk('moneda_canto', 0, 0).setVisible(false));
    this.cardLoot = this.mk('carta', 0, 0).setVisible(false);
    this.cardShadow = this.add.image(0, 0, 'sombra_12').setVisible(false);
    this.arrow = this.mk('flecha', 0, 0).setVisible(false).setDepth(DEPTH_FX);

    // Capas de pantalla: velo cálido, bruma por profundidad, viñeta en escalones y partículas del ambiente.
    this.veil = this.add.image(0, 0, 'pixel').setOrigin(0, 0).setScrollFactor(0).setTint(hexNum(PAL.t)).setAlpha(0).setDepth(DEPTH_FX - 3);
    this.fog = this.add.image(0, 0, 'pixel').setOrigin(0, 0).setScrollFactor(0).setTint(hexNum(PAL.f)).setAlpha(0).setDepth(DEPTH_FX - 2);
    for (const side of ['l', 'r', 't', 'b'] as const) {
      for (let ring = 0; ring < 3; ring++) {
        this.vignette.push({ img: this.add.image(0, 0, 'pixel').setOrigin(0, 0).setScrollFactor(0).setTint(hexNum(PAL.p)).setAlpha(0).setDepth(DEPTH_FX - 1), side, ring });
      }
    }
    for (let i = 0; i < 26; i++) this.ambient.push(this.add.image(0, 0, 'pixel').setOrigin(0, 0).setScrollFactor(0).setVisible(false).setDepth(DEPTH_FX - 1));
    this.layoutScreen();
    this.montarNieveYOsos();
    this.reacciones = new Reacciones(this, data, (k, x, y, f) => this.mk(k, x, y, f), this.bridge.reducedMotion);

    this.syncFrame(0, true);
    this.scale.on('resize', () => this.layoutScreen());
    this.bridge.ready(this);
  }

  /** Coloca las capas de pantalla según el tamaño de la vista. */
  private layoutScreen(): void {
    const W = this.scale.width, H = this.scale.height;
    this.fog.setDisplaySize(W, H);
    this.veil.setDisplaySize(W, H);
    const t = 8; // cada anillo de la viñeta mide 8 px de arte
    for (const v of this.vignette) {
      const o = v.ring * t;
      if (v.side === 'l') v.img.setPosition(o, 0).setDisplaySize(t, H);
      else if (v.side === 'r') v.img.setPosition(W - o - t, 0).setDisplaySize(t, H);
      else if (v.side === 't') v.img.setPosition(0, o).setDisplaySize(W, t);
      else v.img.setPosition(0, H - o - t).setDisplaySize(W, t);
    }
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
    for (const [w, h] of [[12, 4], [10, 3], [20, 5], [24, 6], [36, 8]] as const) {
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

  /** Una cerca por cada frontera de zona (2 a 6): cae al abrir la zona. En la 6 el hueco es de la puerta de la arena. */
  private buildFences(width: number): void {
    const { balance, layout } = this.bridge.data;
    for (let n = 2; n <= arenaZone(this.bridge.data); n++) {
      const y = balance.zones[`zone_${n}`].y_max;
      const list: { img: Phaser.GameObjects.Image; gone: boolean }[] = [];
      for (let x = 0; x < width; x += 16) {
        if (n === 6 && Math.abs(x + 8 - layout.landmarks.arena_door[0]) < 32) continue;
        list.push({ img: this.mk(`valla_z${n}`, x, y).setDepth(y), gone: false });
      }
      this.fences.set(n, list);
    }
  }

  private buildStatics(): void {
    const { layout } = this.bridge.data;
    const c = layout.counter;
    this.counterImg = this.mk('mostrador', c.x, c.y).setDepth(c.y);
    this.mk('sombra_24', c.x, c.y).setDepth(c.y - 0.5);
    this.lenera = this.mk('lenera_z1', c.lenera_x, c.lenera_y).setDepth(c.lenera_y);
    this.mk('sombra_20', c.lenera_x, c.lenera_y).setDepth(c.lenera_y - 0.5);
    const pole = layout.pole;
    this.mk('poste', pole.x, pole.y).setDepth(pole.y);
    this.add.image(pole.x, pole.y, 'sombra_12').setDepth(pole.y - 0.5);
    this.seller = this.mk('vendedora', c.seller_x, c.seller_y).setDepth(c.seller_y).setVisible(false);
    for (let i = 0; i < c.cashiers.length; i++) {
      this.cashiers.push(this.mk('cajero', c.cashiers[i][0], c.cashiers[i][1]).setDepth(c.cashiers[i][1]).setVisible(false));
    }
    const lm = layout.landmarks;
    this.dropBoxImg = this.mk('caja_acopio_z4', lm.drop_box[0], lm.drop_box[1]).setDepth(lm.drop_box[1]);
    this.mk('sombra_24', lm.drop_box[0], lm.drop_box[1]).setDepth(lm.drop_box[1] - 0.5);
    this.acopioFichas = new FichasCarga(3, () => this.add.image(0, 0, 'tronco'), (t, rojo) => this.fichaTexto(t, rojo));
    this.ofrenda = new OfrendaVista(this, 4001);
    if (!this.textures.exists('acopio_px')) {
      const px = this.textures.createCanvas('acopio_px', 1, 1);
      if (px) { const c = px.getContext(); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 1, 1); px.refresh(); }
    }
    this.acopioFondo = this.add.image(0, 0, 'acopio_px').setTint(hexNum(PAL.k)).setVisible(false);
    this.acopioBarra = this.add.image(0, 0, 'acopio_px').setVisible(false);
    this.door = this.mk('puerta_arena_z5', lm.arena_door[0], lm.arena_door[1]).setDepth(lm.arena_door[1]);
    // La cabaña junto a la arena: aparece al construirla (arte-v2 §2.9), en el sitio de su círculo.
    const cab = layout.upgrade_circles.cabana;
    this.cabin = this.mk('env_cabana', cab[0], cab[1] + 12).setDepth(cab[1] + 12).setVisible(false);
  }

  /** Clave de textura de un árbol según su especie y zona: el pino redondo de la Linde, el roble viejo, el abeto y el árbol antiguo. */
  private treeKeys(t: Tree): { tree: string; stump: string; frame: number } {
    const z = `_z${t.zone}`;
    const base = t.kind === 'oak' ? 'roble_viejo' : t.kind === 'birch' ? 'abeto' : t.kind === 'ancient' ? 'arbol_antiguo' : 'arbol_pino';
    return { tree: `${base}${z}`, stump: `${t.kind === 'pine' ? 'tocon' : 'tocon_viejo'}${z}`, frame: 0 };
  }

  private addTree(t: Tree): void {
    const k = this.treeKeys(t);
    // El árbol antiguo usa el fotograma de su variante (la cara asimétrica y la lágrima no se voltean); los demás se voltean.
    const antiguo = t.kind === 'ancient';
    const tree = this.mk(k.tree, t.x, t.y, antiguo ? t.variant : 0).setDepth(t.y).setFlipX(!antiguo && t.variant === 1);
    const stump = this.mk(k.stump, t.x, t.y).setDepth(t.y);
    this.trees.set(t.id, { tree, stump, shakeAt: -10 });
    this.add.image(t.x, t.y - 1, t.kind === 'ancient' ? 'sombra_36' : 'sombra_24').setDepth(t.y - 0.5);
  }

  private addAnimal(a: Animal): void {
    const base = { rabbit: 'conejo', deer: 'venado', boar: 'jabali', bear: 'oso' }[a.kind] ?? 'conejo';
    this.animals.set(a.id, this.mk(`${base}_z${a.zone}`, a.x, a.y).setDepth(a.y));
  }

  private makeCircleVis(): CircleVis {
    const blank = (d = 4000) => this.add.image(0, 0, 'pixel').setDepth(d).setVisible(false);
    const entries: Entry[] = [];
    for (let i = 0; i < MAX_ENTRIES; i++) entries.push({ icon: this.mk('moneda', 0, 0).setDepth(4000).setVisible(false), txt: blank().setOrigin(0, 0.5) });
    return {
      circle: this.mk('circulo', 0, 0).setDepth(DEPTH_GROUND_ITEMS).setVisible(false), entries,
      card: this.mk('carta', 0, 0).setDepth(4000).setVisible(false),
      leaf: this.mk('hoja', 0, 0).setDepth(4001).setVisible(false),
      name1: blank(), name2: blank(), last: '',
    };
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

  private flyCoins(fromX: number, fromY: number, n: number, golden = false): void {
    const target = this.bridge.hudCoinTarget();
    if (!target) return;
    const cam = this.cameras.main;
    const sx = fromX - cam.scrollX, sy = fromY - cam.scrollY;
    const cap = this.bridge.data.layout.ui.combo_coin_cap;
    const count = Math.min(cap, Math.max(3, n));
    for (let i = 0; i < count; i++) {
      this.time.delayedCall(30 * i, () => {
        const c = this.mk('moneda', sx, sy).setDepth(DEPTH_FX).setScrollFactor(0);
        if (golden) c.setTint(0xfff3a0);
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

  private isFirewood(item: string): boolean {
    return this.bridge.data.balance.resources[item]?.category === 'firewood';
  }

  private handleEvents(st: State): void {
    this.eventosMonte = eventosDelMonte(st.events);
    if (st.events.length === 0) return;
    const pl = st.player;
    const lay = this.bridge.data.layout;
    for (const e of st.events) {
      switch (e.t) {
        case 'hit': {
          if (e.kind === 'tree') {
            const t = this.trees.get(e.id);
            if (t) t.shakeAt = this.clock;
            const arb = st.trees.find(k => k.id === e.id);
            if (arb?.kind === 'ancient' && arb.zone === 5) this.ramas.soltar(arb.x, arb.y, this.clock * 1000);
            this.splinters(e.x - e.face * 4, e.y - 12, e.face);
            if (!this.bridge.reducedMotion && !e.by) this.cameras.main.shake(60, 0.004);
          } else {
            const a = this.animals.get(e.id);
            if (a) this.squash(a, 0.8, 70);
          }
          if (!e.by) {
            this.axeT = 0.22;
            this.squash(this.prota, 18 / 20, 70);
          }
          break;
        }
        case 'felled':
          if (e.by) break;
          this.floatText(`+${e.wood}`, pl.x, pl.y - 30);
          this.pileSquash = 0.12;
          this.bridge.hudPop('wood');
          break;
        case 'caught': {
          this.poof(e.x, e.y - 4);
          if (e.by) break;
          const m = this.mk('carne', e.x, e.y - 6).setDepth(DEPTH_FX);
          this.arc(m, e.x, e.y - 6, pl.x, pl.y - 30, 14, 350, 'Quad.easeOut', () => { m.destroy(); this.pileSquash = 0.12; });
          this.floatText(`+${e.n}`, pl.x, pl.y - 30);
          break;
        }
        case 'drop': {
          const c = lay.counter;
          const wood = this.isFirewood(e.item);
          const m = this.mk(wood ? 'tronco' : 'carne', pl.x, pl.y - 20).setDepth(DEPTH_FX);
          if (e.to === 'box') {
            const ic = this.itemIcon(e.item);
            m.setTexture(ic.tex);
            if (ic.tint !== null) m.setTint(ic.tint);
            const b = lay.landmarks.drop_box;
            this.arc(m, pl.x, pl.y - 20, b[0], b[1] - 22, 12, 200, 'Quad.easeOut', () => { m.destroy(); this.acopioPop = 0.14; });
            this.squash(this.prota, 21 / 20, 140);
            break;
          }
          const tx = wood ? c.lenera_x : c.meat_x, ty = (wood ? c.lenera_y : c.meat_y) - 6;
          this.arc(m, pl.x, pl.y - 20, tx, ty, 10, 220, 'Quad.easeOut', () => m.destroy());
          this.squash(this.prota, 21 / 20, 140);
          break;
        }
        case 'cart_load': {
          if (this.employees.has(e.id)) this.poof(e.x, e.y - 4);
          break;
        }
        case 'cart_unload': {
          const v = this.employees.get(e.id);
          const items = v?.ultima ?? [];
          const c = lay.counter;
          const volar = Math.min(items.length, 6);
          for (let i = 0; i < volar; i++) {
            const it = items[Math.floor((i * items.length) / volar)];
            const wood = this.isFirewood(it);
            const ic = this.itemIcon(it);
            const m = this.mk(ic.tex, e.x, e.y - 10).setDepth(DEPTH_FX);
            if (ic.tint !== null) m.setTint(ic.tint);
            const tx = wood ? c.lenera_x : c.meat_x, ty = (wood ? c.lenera_y : c.meat_y) - 6;
            this.time.delayedCall(i * 60, () => this.arc(m, e.x, e.y - 10, tx, ty, 14, 380, 'Quad.easeOut', () => m.destroy()));
          }
          this.floatText(`+${e.n}`, e.x, e.y - 28);
          break;
        }
        case 'coins': {
          const c = lay.counter;
          const combo = st.combo.n;
          this.flyCoins(c.coin_x, c.coin_y - 6, Math.min(3 + combo, 12), combo >= 5);
          this.floatText(`+${e.amount}`, pl.x, pl.y - 30);
          this.squash(this.prota, 18 / 20, 140);
          break;
        }
        case 'tip':
          this.floatText(`+${e.coins}`, lay.counter.coin_x + 10, lay.counter.coin_y - 20, PAL.w);
          break;
        case 'combo':
          if ((e.n === 5 || e.n === 10) && !this.bridge.reducedMotion) this.cameras.main.shake(80, 0.003);
          this.floatText(`x${e.n}!`, lay.counter.coin_x + 14, lay.counter.coin_y - 32, e.n >= 5 ? PAL.y : PAL.w);
          break;
        case 'angry': {
          const v = this.customers.get(e.customerId);
          if (v) this.poof(v.body.x, v.body.y - 8);
          break;
        }
        case 'stun':
          if (!this.bridge.reducedMotion) this.cameras.main.shake(120, 0.006);
          this.floatText('¡Uf!', pl.x, pl.y - 32, PAL.w);
          break;
        case 'buy': {
          const pos = circlePos(this.bridge.data, e.id);
          if (pos) { this.poof(pos[0], pos[1]); this.poof(pos[0] + 8, pos[1] - 6); }
          break;
        }
        case 'hire': {
          const pos = circlePos(this.bridge.data, e.id);
          if (pos) { this.poof(pos[0], pos[1]); this.poof(pos[0] - 8, pos[1] - 4); }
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
    const stats = derive(st, data);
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
    }
    this.estructuras.sync(st, this.clock);
    // La escopeta cuelga de su percha hasta comprarla.
    this.syncPercha(stats.shotgun);

    // Animales: saltan al huir, el jabalí escarba antes de embestir.
    for (const a of st.animals) {
      const img = this.animals.get(a.id);
      if (!img) continue;
      img.setVisible(a.alive).setPosition(Math.round(a.x), Math.round(a.y)).setDepth(a.y).setFlipX(a.face < 0);
      const hop = a.fleeT > 0 && Math.floor(this.clock * 6) % 2 === 0;
      const graze = a.kind === 'deer' && a.fleeT <= 0 && (Math.floor(this.clock / 2) + a.id) % 3 === 0;
      if (a.kind === 'rabbit') img.setFrame(hop ? 1 : 0);
      else if (a.kind === 'deer') img.setFrame(graze ? 1 : 0);
      else if (a.kind === 'boar') img.setFrame(a.stunCd > 0 ? 2 : Math.floor(this.clock * 1.5 + a.id) % 6 === 0 ? 2 : Math.floor(this.clock * 2) % 2);
      else img.setFrame(Math.floor(this.clock * 1.2 + a.id) % 2);
    }

    // Protagonista.
    const moving = pl.moving;
    if (moving && !this.wasMoving) this.squash(this.prota, 22 / 20, 60);
    if (!moving && this.wasMoving) this.squash(this.prota, 18 / 20, 80);
    this.wasMoving = moving;
    const px = Math.round(pl.x), py = Math.round(pl.y);
    this.prota.setPosition(px, py).setDepth(py).setFlipX(pl.face < 0).setFrame(moving ? 1 + (Math.floor(this.clock * 8) % 2) : 0);
    this.prota.setAlpha(pl.stunT > 0 && Math.floor(this.clock * 12) % 2 === 0 ? 0.6 : 1);
    this.protaShadow.setPosition(px, py - 1).setDepth(py - 0.6).setOrigin(0.5, 0.5);
    this.axeT = Math.max(0, this.axeT - dt);
    const swing = this.axeT > 0.11;
    this.axe.setVisible(this.axeT > 0).setPosition(px + pl.face * (swing ? 6 : 10), py - (swing ? 14 : 8)).setDepth(py + 0.2).setFlipX(pl.face < 0);

    // Pila a la espalda, ordenada por tipo: la leña abajo y la carne arriba (ux-v2 §7.3); se balancea.
    this.pileSquash = Math.max(0, this.pileSquash - dt);
    const sorted = [...st.carry].sort((a, b) => Number(this.isFirewood(b)) - Number(this.isFirewood(a)));
    const n = Math.min(sorted.length, PILE_SHOW);
    const full = st.carry.length >= stats.capacity;
    const amp = (moving ? 4 : 2) * (full ? 2 : 1);
    this.pile.forEach((img, i) => {
      if (i >= n) { img.setVisible(false); return; }
      const dx = Math.round(Math.sin(this.clock * 9 - i * 0.6) * amp * (i / Math.max(1, n)));
      const sq = this.pileSquash > 0 ? 1 : 0;
      img.setTexture(this.isFirewood(sorted[i]) ? 'tronco' : 'carne', 0)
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

    this.syncShopProps(st, stats.seller, stats.hires.cajera ?? 0);
    this.syncCustomers(st);
    this.syncEmployees(st);
    this.syncAcopio(st, dt);
    this.syncPole(st);
    this.syncUpgrades(st);
    this.syncDoor(st);
    this.cabin.setVisible(st.upgrades.bought.includes('cabana'));
    this.syncCard(st);
    this.syncFence(st);
    this.syncGuide(st);
    this.syncCamera(st, dt, snap);
    this.syncLook(st);
    this.reacciones.sync(st, this.clock);
    this.syncMonte(st);
  }

  // ---- Zona 5: osos, nieve y percha ---------------------------------------------------------------
  /** Crea la vista de los osos, la ventisca, las lágrimas, las huellas, la nieve de las ramas, los pinos nevados y la percha. */
  private montarNieveYOsos(): void {
    const { data, reducedMotion } = this.bridge;
    const lm = data.layout.landmarks;
    for (const [x, y] of lm.pinos_nevados) {
      this.mk('pino_nevado', x, y).setDepth(y);
      this.add.image(x, y - 1, 'sombra_24').setDepth(y - 0.5);
    }
    // La escopeta colgada de un poste del portón, del lado de la zona 4 (osos-v3 §3): se dibuja una vez en un lienzo pequeño.
    if (!this.textures.exists('percha_escopeta')) {
      const tex = this.textures.createCanvas('percha_escopeta', 22, 18);
      if (tex) {
        const c = tex.getContext();
        const r = (col: string, x: number, y: number, w: number, h: number): void => { c.fillStyle = col; c.fillRect(x, y, w, h); };
        r(PAL.c, 10, 4, 3, 14); r(PAL.m, 10, 4, 1, 14);
        // Escopeta de 2 px de cañón con contorno oscuro de 1 px (se lee sobre el verde de la zona 4) y culata de 4×3.
        r(PAL.k, 0, 0, 16, 5); r(PAL.k, 14, 0, 8, 7);
        r(PAL.i, 1, 1, 14, 2); r(PAL.a, 1, 1, 14, 1); r(PAL.k, 1, 3, 14, 1);
        r(PAL.m, 15, 1, 6, 4); r(PAL.c, 17, 3, 4, 3);
        tex.refresh();
      }
    }
    this.percha = this.add.image(lm.escopeta_percha[0], lm.escopeta_percha[1], 'percha_escopeta').setOrigin(0.5, 1).setDepth(lm.escopeta_percha[1]);
    this.add.image(lm.escopeta_percha[0], lm.escopeta_percha[1] - 1, 'sombra_12').setDepth(lm.escopeta_percha[1] - 0.5);
    // El 1 px del destello va sobre la punta del cañón (el lienzo mide 22×18 y el origen es abajo al centro).
    this.perchaBrillo = this.add.image(lm.escopeta_percha[0] - 11 + 2, lm.escopeta_percha[1] - 18 + 1, 'pixel').setOrigin(0, 0).setTint(hexNum(PAL.x)).setDepth(lm.escopeta_percha[1] + 0.1).setVisible(false);
    // La vista dibuja los pies en jugador.y + radio; el mundo usa player.y como pies, así que el radio se pone a 0.
    const combate = { ...data.combate, jugador: { ...data.combate.jugador, hitbox_radio_px: 0 } };
    this.vistaOsos = new VistaOsos(this, {
      cfg: data.osos, combate, reducirMovimiento: reducedMotion,
      temblor: (ms, f) => { if (!reducedMotion) this.cameras.main.shake(ms, f); },
      profundidadAviso: DEPTH_VELO_VENTISCA + 100, // los avisos por encima del velo: nunca se tapan
    });
    this.lagrimas = new Lagrimas(this, reducedMotion);
    this.huellas = new Huellas(this, reducedMotion);
    this.ramas = new NieveRamas(this, reducedMotion);
    this.ventisca = new Ventisca(this, data.osos.ventisca, { reducido: reducedMotion, profundidad: DEPTH_VELO_VENTISCA, refuerzoVelo: 1, coposVisibles: true });
    this.montarChevrones();
  }

  /** Un cuadro de la zona 5: osos, ventisca, huellas, lágrimas y nieve de las ramas. El protagonista del mundo cede su lugar. */
  private syncMonte(st: State): void {
    const m = st.monte, pl = st.player, cam = this.cameras.main;
    const ms = this.clock * 1000;
    const dentro = m.dentro;
    this.prota.setVisible(!dentro);
    this.protaShadow.setVisible(!dentro);
    if (dentro) this.axe.setVisible(false);
    this.vistaOsos.sync(m, ms, this.eventosMonte);
    const arboles = st.trees.filter(t => t.kind === 'ancient' && t.zone === 5 && t.alive).map(t => ({ id: t.id, x: t.x, y: t.y }));
    this.lagrimas.sync(arboles, ms);
    for (const e of this.eventosMonte) {
      if (e.t !== 'oso_choque' || !e.contraArbol) continue;
      const cerca = arboles.find(a => Math.hypot(a.x - e.x, a.y - e.y) < 40);
      if (cerca) this.ramas.soltar(cerca.x, cerca.y, ms);
    }
    this.ramas.sync(ms);
    if (dentro) {
      this.huellas.pisar('jugador', 0, pl.x, pl.y, ms);
      for (const o of m.osos) {
        if (o.estado === 'MUERTO') this.huellas.olvidar('oso', o.id);
        else this.huellas.pisar('oso', o.id, o.x, o.y, ms);
      }
    }
    this.huellas.sync(ms);
    if (!dentro) { this.ventisca.ocultar(); return; }
    const v = m.ventisca, cfg = this.bridge.data.osos.ventisca;
    const avance = v.fase === 'aviso' ? v.t / cfg.aviso_s : v.fase === 'racha' ? v.t / cfg.racha_s : 0;
    // El velo y los copos se recortan en el borde sur de la zona 5: la zona 4 que asoma por abajo no lleva ventisca (R2 G3).
    const frontera = this.bridge.data.balance.zones[`zone_${this.bridge.data.osos.zona}`].y_max - cam.scrollY;
    this.ventisca.sync(v.fase, avance, { x: pl.x - cam.scrollX, y: pl.y - 10 - cam.scrollY }, ms, frontera);
    this.syncChevrones(m.osos, cam.scrollX, cam.scrollY);
  }

  /** Cuatro chevrones rojos de 9×6 px, reutilizados: el aviso de borde de la fila 3 (R2 G4). */
  private montarChevrones(): void {
    if (!this.textures.exists('chevron_oso')) {
      const tex = this.textures.createCanvas('chevron_oso', 11, 7);
      if (tex) {
        const c = tex.getContext();
        // Punta hacia arriba: contorno oscuro de 1 px y relleno rojo.
        const fila = (col: string, y: number, x0: number, w: number): void => { c.fillStyle = col; c.fillRect(x0, y, w, 1); };
        for (let y = 0; y < 7; y++) { fila(PAL.k, y, 5 - Math.min(y, 5), 1 + 2 * Math.min(y, 5)); }
        for (let y = 1; y < 6; y++) { fila(PAL.e, y, 6 - Math.min(y, 5), 2 * Math.min(y, 5) - 1); }
        tex.refresh();
      }
    }
    for (let i = 0; i < 4; i++) this.chevrones.push(this.add.image(0, 0, 'chevron_oso').setOrigin(0.5, 0).setScrollFactor(0).setDepth(DEPTH_VELO_VENTISCA + 120).setVisible(false));
  }

  /** Un chevron bajo la fila 3 del HUD (y = 124 pt) por cada oso que se acerca y cuya figura queda detrás de las píldoras. */
  private syncChevrones(osos: State['monte']['osos'], scrollX: number, scrollY: number): void {
    const w = this.scale.width;
    const cssW = this.game.canvas.getBoundingClientRect().width;
    const k = cssW > 0 ? cssW / w : 1.5; // pt por px de juego
    const umbral = 124 / k;
    let n = 0;
    for (const o of osos) {
      if (n >= this.chevrones.length) break;
      if (o.estado !== 'ALERTA' && o.estado !== 'ACECHO' && o.estado !== 'AVISO') continue;
      const sy = o.y - scrollY;
      if (sy >= umbral) continue;
      const sx = clampN(o.x - scrollX, 8, w - 8);
      this.chevrones[n++].setPosition(Math.round(sx), Math.round(umbral)).setVisible(true);
    }
    for (; n < this.chevrones.length; n++) this.chevrones[n].setVisible(false);
  }

  /** La escopeta cuelga de su percha, junto al portón de la zona 5, hasta que se compra. */
  private syncPercha(shotgun: boolean): void {
    this.percha.setVisible(!shotgun);
    // Destello: 120 ms cada 2,5 s; con movimiento reducido no parpadea nada.
    const brilla = !shotgun && !this.bridge.reducedMotion && (this.clock * 1000) % 2500 < 120;
    this.perchaBrillo.setVisible(brilla);
  }

  /** Leñera, mostrador, vendedora y cajeros, monedas apiladas. */
  private syncShopProps(st: State, sellerLevel: number, cashiers: number): void {
    const data = this.bridge.data;
    const lay = data.layout.counter;
    const fw = Object.entries(st.stock).filter(([i]) => this.isFirewood(i)).reduce((a, [, k]) => a + k, 0);
    const meatItems = Object.entries(st.stock).filter(([i]) => !this.isFirewood(i)).reduce((a, [, k]) => a + k, 0);
    const cdF = data.balance.firewood.counter_display.firewood, cdM = data.balance.firewood.counter_display.meat;
    this.lenera.setFrame(fw === 0 ? 0 : Math.min(3, Math.ceil((fw / cdF) * 3)));
    this.counterMeat.forEach((img, i) => {
      if (i >= Math.min(meatItems, cdM)) { img.setVisible(false); return; }
      img.setVisible(true).setPosition(lay.meat_x + (i % 2) * 2, lay.meat_y - 3 - i * 3).setDepth(lay.y + 0.2 + i * 0.001).setFlipX(i % 2 === 1);
    });
    this.setStockLabel(0, fw, lay.lenera_x, lay.lenera_y - 18 + this.estructuras.etiquetaLeneraDy);
    this.setStockLabel(1, meatItems, lay.meat_x, lay.meat_y - 34);
    const coinShown = Math.min(st.groundCoins, this.coinStack.length);
    this.coinStack.forEach((img, i) => {
      if (i >= coinShown) { img.setVisible(false); return; }
      img.setVisible(true).setPosition(lay.coin_x + (i % 2) * 4 - 2, lay.coin_y - Math.floor(i / 2) * 2).setDepth(lay.y + 0.3);
    });

    // Vendedora contratada: aparece con un pop y mueve las manos al cobrar.
    const serving = st.customers.some(c => c.serving);
    if (sellerLevel > 0 && !this.sellerShown) {
      this.sellerShown = true;
      this.seller.setVisible(true).setScale(0.01);
      this.tweens.add({ targets: this.seller, scale: 1, duration: 300, ease: 'Back.easeOut' });
    }
    if (sellerLevel === 0) { this.sellerShown = false; this.seller.setVisible(false); }
    if (sellerLevel > 0) this.seller.setFrame(serving && Math.floor(this.clock * 4) % 2 === 0 ? 1 : 0);
    this.cashiers.forEach((img, i) => {
      const on = i < cashiers;
      if (on && !img.visible) { img.setVisible(true).setScale(0.01); this.tweens.add({ targets: img, scale: 1, duration: 300, ease: 'Back.easeOut' }); }
      if (!on) img.setVisible(false);
      if (on) img.setFrame(serving && Math.floor(this.clock * 4 + i) % 2 === 0 ? 1 : 0);
    });
    this.dropBoxImg.setVisible(st.world.deepest >= 4);
  }

  private setStockLabel(slot: number, n: number, x: number, y: number): void {
    let l = this.stockLabels[slot];
    if (!l) { l = { key: '', img: this.add.image(0, 0, 'pixel').setDepth(DEPTH_FX - 5) }; this.stockLabels[slot] = l; }
    if (n <= 0) { l.img.setVisible(false); return; }
    const key = `x${n}`;
    if (key !== l.key) { l.key = key; l.img.setTexture(textKey(this, key, PAL.w, 8)); }
    l.img.setVisible(true).setPosition(Math.round(x), Math.round(y));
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
    const mitad = (this.poleTxt?.width ?? 0) / 2 + 4; // el poste está cerca del borde oeste: el texto no se sale del mundo
    this.poleTxt?.setVisible(true).setPosition(Math.round(Math.min(Math.max(p.x, mitad), this.bridge.data.balance.world.width - mitad)), Math.round(p.y - h - 8));
  }

  private customerBody(c: Customer): { key: string; frame: number } {
    const walking = c.phase !== 'waiting';
    const f = walking ? 1 + (Math.floor(this.clock * 8) % 2) : 0;
    if (c.cat === 'firewood' && !c.scarf) return { key: 'cliente_lena', frame: f + (c.served > 0 ? 3 : 0) };
    if (c.scarf) return { key: `clienta_${etapaClienta(readCards(this.bridge.state()), this.bridge.state().arena.terminado)}`, frame: f };
    return { key: `cliente_${c.variant}`, frame: f };
  }

  private syncCustomers(st: State): void {
    const ui = this.bridge.data.layout.ui;
    const paused = st.mode !== 'play';
    const seen = new Set<number>();
    for (const c of st.customers) {
      if (c.scarf && st.mode === 'final') continue; // en la escena final ella se dibuja aparte
      seen.add(c.id);
      let v = this.customers.get(c.id);
      const look = this.customerBody(c);
      if (!v) {
        v = {
          body: this.mk(look.key, c.x, c.y), bubble: this.mk(c.cat === 'firewood' ? 'globo_lena' : 'globo', c.x, c.y).setDepth(c.y + 0.5),
          label: null, labelKey: '',
          barBack: this.add.image(0, 0, 'pixel').setTint(hexNum(PAL.k)).setDisplaySize(12, 4),
          bar: this.add.image(0, 0, 'pixel').setOrigin(0, 0.5),
          pauseIcon: this.add.image(0, 0, 'pixel').setTint(hexNum(PAL.w)).setDisplaySize(1, 3).setVisible(false),
        };
        this.customers.set(c.id, v);
      }
      if (v.body.texture.key !== look.key) v.body.setTexture(look.key);
      v.body.setFrame(look.frame).setPosition(Math.round(c.x), Math.round(c.y)).setDepth(c.y).setFlipX(c.face > 0);
      if (c.angry) v.body.setTint(0xff9c8f); else v.body.clearTint();
      const h = v.body.height;
      const showBubble = c.phase === 'waiting' && !c.scarf; // la de la bufanda no pide nada: sin globo
      const frac = c.patience / c.patienceMax;
      const crit = frac < ui.patience_critical;
      const warn = frac < ui.patience_warn;
      // El globo se mece al impacientarse y tiembla a punto de irse (ux-v2 §2.1).
      const wob = this.bridge.reducedMotion || paused ? 0 : crit ? (Math.floor(this.clock * 10) % 2 ? 1 : -1) : warn ? Math.round(Math.sin(this.clock * 7.8)) : 0;
      const bubbleTex = c.cat === 'firewood' ? 'globo_lena' : 'globo';
      if (v.bubble.texture.key !== bubbleTex) v.bubble.setTexture(bubbleTex);
      v.bubble.setTexture(bubbleTex).setVisible(showBubble).setPosition(Math.round(c.x) + wob, Math.round(c.y - h - 1)).setDepth(c.y + 0.5);
      // Barra de paciencia: verde, oro y carne que parpadea a 4 Hz; con el juego pausado se queda quieta con su ícono de pausa.
      const showBar = showBubble && !c.angry;
      const bx = Math.round(c.x) - 5, by = Math.round(c.y - h - 14);
      const color = crit ? PAL.e : warn ? PAL.y : PAL.h;
      const blinkOff = crit && !paused && Math.floor(this.clock * 8) % 2 === 0;
      v.barBack.setVisible(showBar).setPosition(Math.round(c.x), by).setDepth(c.y + 0.55);
      v.bar.setVisible(showBar && !blinkOff).setPosition(bx, by).setDepth(c.y + 0.56).setTint(hexNum(color))
        .setDisplaySize(Math.max(1, Math.round(10 * clampN(frac, 0, 1))), 2);
      v.pauseIcon.setVisible(showBar && paused).setPosition(Math.round(c.x) + 8, by).setDepth(c.y + 0.57);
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
      v.body.destroy(); v.bubble.destroy(); v.label?.destroy(); v.bar.destroy(); v.barBack.destroy(); v.pauseIcon.destroy();
      this.customers.delete(id);
    }
  }

  private syncEmployees(st: State): void {
    const seen = new Set<number>();
    for (const e of st.employees) {
      seen.add(e.id);
      let v = this.employees.get(e.id);
      if (!v) {
        v = { body: this.mk(e.kind, e.x, e.y), icon: this.mk('icono_estado', e.x, e.y).setDepth(DEPTH_FX - 10) };
        if (e.kind === 'carretero') {
          v.fichas = new FichasCarga(3, () => this.add.image(0, 0, 'tronco'), (t, rojo) => this.fichaTexto(t, rojo), this.add.image(0, 0, 'pixel').setOrigin(0.5, 0.5).setTint(hexNum(PAL.k)).setAlpha(0.7));
          v.pila = [0, 1, 2, 3].map(() => this.mk('tronco', e.x, e.y).setVisible(false));
          v.ultima = [];
        }
        this.employees.set(e.id, v);
        if (!this.hiredSeen.has(e.id)) { this.hiredSeen.add(e.id); this.poof(e.x, e.y - 4); }
      }
      const calm = st.mode === 'final' || st.arena.terminado; // dejaron las herramientas
      const working = e.phase === 'work' && !calm;
      const moving = !calm && (e.phase === 'walk' || e.phase === 'return' || e.phase === 'down' || e.phase === 'up');
      let frame = 0;
      if (e.kind === 'carretero') frame = moving ? 1 + (Math.floor(this.clock * 8) % 2) : 0;
      else frame = working && Math.floor(this.clock * 2.2) % 2 === 0 ? 1 : 0;
      v.body.setFrame(frame).setPosition(Math.round(e.x), Math.round(e.y)).setDepth(e.y).setFlipX(e.face < 0);
      // Ícono de estado (ux-v2 §6.3): hacha, carne, caja, zzz.
      const icon = e.phase === 'rest' ? 4 : e.kind === 'lenador' ? 0 : e.kind === 'cazador' ? 1 : 2;
      const cargada = e.kind === 'carretero' && e.carry.length > 0;
      v.icon.setVisible(st.mode !== 'final' && !st.arena.terminado && !cargada);
      v.icon.setFrame(icon).setPosition(Math.round(e.x), Math.round(e.y - v.body.height - 1));
      if (v.fichas && v.pila) this.syncCarreta(v, e.carry, e.x, e.y, calm);
      if (cargada && v.ultima) v.ultima = [...e.carry];
    }
    for (const [id, v] of this.employees) {
      if (seen.has(id)) continue;
      v.body.destroy(); v.icon.destroy(); v.fichas?.ocultar(); v.pila?.forEach(i => i.destroy());
      this.employees.delete(id);
    }
  }

  /** Los círculos de compra visibles: disponibles, el siguiente bloqueado y la ofrenda de la arena. */
  private spots(st: State): Spot[] {
    const data = this.bridge.data;
    const out: Spot[] = [];
    const target = catchUpTarget(st, data);
    const discount = catchUpDiscount(st, data) > 0;
    for (const { up, status } of visibleUpgrades(st, data)) {
      const pos = circlePos(data, up.id);
      if (!pos) continue;
      const read = up.requires_card === undefined || readCards(st).includes(up.requires_card);
      out.push({
        id: up.id, x: pos[0], y: pos[1], locked: status === 'locked', cost: costOf(st, data, up), paid: progressOf(st, up.id), name: up.id === 'escopeta' ? textos().mundo.escopeta.circulo : up.name,
        card: read ? null : (up.requires_card ?? null), discount: discount && target?.id === up.id,
      });
    }
    const a = arenaStatus(st, data);
    const c = data.layout.landmarks.arena_circle;
    if (a === 'payable') out.push({ id: '__arena', x: c[0], y: c[1], locked: false, cost: entryCost(st, data), paid: st.arena.progress, name: 'Ofrenda', card: null, discount: false });
    return out;
  }

  private fichaTexto(texto: string, rojo: boolean): string {
    return textKey(this, texto, rojo ? PAL.e : PAL.w, 8);
  }

  private fichasDe(items: readonly string[], max: number): FichaVista[] {
    const r = resumenCarga(items, max);
    const out: FichaVista[] = r.fichas.map(f => { const ic = this.itemIcon(f.item); return { tex: ic.tex, tint: ic.tint, texto: String(f.n) }; });
    if (r.mas > 0) out.push({ tex: null, tint: null, texto: `+${r.mas}` });
    return out;
  }

  /** Una sola ficha con el total y el ícono del tipo que más lleva: «+13» sin ícono no decía de qué era (R2 M6). */
  private fichasCarreta(carry: readonly string[]): FichaVista[] {
    const cuenta = new Map<string, number>();
    for (const it of carry) cuenta.set(it, (cuenta.get(it) ?? 0) + 1);
    let dom = carry[0], mejor = 0;
    for (const [it, n] of cuenta) if (n > mejor) { dom = it; mejor = n; }
    const ic = this.itemIcon(dom);
    return [{ tex: ic.tex, tint: ic.tint, texto: String(carry.length) }];
  }

  /** Piezas apiladas y fichas sobre una carreta; sustituyen al ícono de estado mientras lleva carga. */
  private syncCarreta(v: EmployeeVis, carry: readonly string[], x: number, y: number, calm: boolean): void {
    const pila = v.pila!;
    const n = calm ? 0 : piezasApiladas(carry.length);
    const dom = carry.length > 0 ? this.itemIcon(carry[0]) : null;
    pila.forEach((img, i) => {
      if (i >= n || !dom) { img.setVisible(false); return; }
      img.setTexture(dom.tex);
      if (dom.tint === null) img.clearTint(); else img.setTint(dom.tint);
      img.setVisible(true).setPosition(Math.round(x + (i % 2) * 3 - 2), Math.round(y - 6 - i * 3)).setDepth(y + 0.1 + i * 0.001);
    });
    if (calm || carry.length === 0) v.fichas!.ocultar();
    else v.fichas!.mostrar(this.fichasCarreta(carry), x, y - 18 - n * 3, DEPTH_FX - 5);
  }

  /** Fichas sobre el puesto de acopio, la barrita al 80 % y el aviso de lleno. */
  private syncAcopio(st: State, dt: number): void {
    const lm = this.bridge.data.layout.landmarks;
    const cap = this.bridge.data.balance.employees.carretero.box_cap;
    const visible = st.world.deepest >= 4 && st.mode !== 'final' && !st.arena.terminado;
    const items = st.dropBox;
    if (!visible || items.length === 0) {
      this.acopioFichas.ocultar(); this.acopioBarra.setVisible(false); this.acopioFondo.setVisible(false);
      this.acopioPop = 0;
      return;
    }
    this.acopioPop = Math.max(0, this.acopioPop - dt);
    const lleno = items.length >= cap;
    const x = lm.drop_box[0], y = lm.drop_box[1] - 22 - (this.acopioPop > 0 ? 3 : 0);
    const fichas = this.fichasDe(items, lleno ? 2 : 3); // con el aviso de lleno caben 2 tipos más "LLENO" en las 3 fichas
    if (lleno) fichas.push({ tex: null, tint: null, texto: this.bridge.data.layout.ui.box_full });
    this.acopioFichas.mostrar(fichas.slice(0, 3), x, y, DEPTH_FX - 5, lleno);
    const frac = items.length / cap;
    const d = lm.drop_box[1] - 22 + 3;
    if (frac >= 0.8) {
      this.acopioFondo.setVisible(true).setPosition(x, d).setDisplaySize(26, 3).setDepth(DEPTH_FX - 6);
      this.acopioBarra.setVisible(true).setPosition(x - 12, d).setOrigin(0, 0.5).setDisplaySize(Math.max(1, Math.round(24 * Math.min(1, frac))), 1)
        .setTint(hexNum(lleno ? PAL.e : PAL.y)).setDepth(DEPTH_FX - 5.5);
    } else { this.acopioBarra.setVisible(false); this.acopioFondo.setVisible(false); }
  }

  private itemIcon(key: string): { tex: string; tint: number | null } {
    const r = this.bridge.data.balance.resources[key];
    if (key === 'firewood_any') return { tex: 'tronco', tint: null };
    if (r?.category === 'meat') return { tex: 'carne', tint: key === 'meat_bear' ? 0xc4a07a : null };
    if (key === 'wood_ancient') return { tex: 'tronco', tint: 0xe4e9ee };
    if (key === 'wood_oak') return { tex: 'tronco', tint: 0xd98a52 };
    if (key === 'wood_birch') return { tex: 'tronco', tint: 0xfbecc8 };
    return { tex: 'tronco', tint: null };
  }

  private syncUpgrades(st: State): void {
    const data = this.bridge.data;
    const cam = this.cameras.main;
    const spots = this.spots(st);
    let ofrendaVista = false;
    const shown = new Set(spots.map(s => s.id));
    for (const [id, v] of this.circleVis) {
      if (shown.has(id)) continue;
      this.hideCircle(v);
    }
    for (const sp of spots) {
      let v = this.circleVis.get(sp.id);
      if (!v) { v = this.makeCircleVis(); this.circleVis.set(sp.id, v); }
      const near = Math.abs(sp.y - (cam.scrollY + this.scale.height / 2)) < CULL;
      if (!near) { this.hideCircle(v); continue; }
      const frac = fractionOf(sp.paid, sp.cost);
      const standing = Math.hypot(st.player.x - sp.x, st.player.y - sp.y) <= data.layout.buy.radius;
      // El anillo late mientras se llena (alfa de 0,7 a 1 cada 250 ms).
      const pulse = standing && frac < 1 ? 0.7 + 0.3 * (Math.floor(this.clock / 0.125) % 2) : 0.85;
      v.circle.setVisible(true).setPosition(sp.x, sp.y).setFrame(Math.min(8, Math.floor(frac * 8 + 1e-6))).setAlpha(sp.locked ? 0.5 : pulse);
      if (sp.locked) v.circle.setTint(0x8a8a8a); else v.circle.clearTint();

      // Lo que falta por pagar: monedas e íconos de recursos.
      const rows: { tex: string; tint: number | null; n: number }[] = [];
      const coinsLeft = Math.max(0, sp.cost.coins - sp.paid.coins);
      if (sp.cost.coins > 0) rows.push({ tex: 'moneda', tint: null, n: coinsLeft });
      for (const [k, need] of sp.id === '__arena' ? [] : Object.entries(sp.cost.items)) {
        const ic = ICONO_OFRENDA[k] ? { tex: ICONO_OFRENDA[k], tint: null } : this.itemIcon(k);
        rows.push({ tex: ic.tex, tint: ic.tint, n: Math.max(0, need - (sp.paid.items[k] ?? 0)) });
      }
      const sig = rows.map(r => `${r.tex}${r.n}`).join('|') + `/${sp.locked}/${sp.card}/${sp.name}`;
      const ty = sp.y - 28; // por encima de la cabeza del jugador cuando está parado encima
      if (sig !== v.last) {
        v.last = sig;
        const color = sp.locked ? '#ff9c8f' : PAL.y;
        rows.slice(0, MAX_ENTRIES).forEach((r, i) => v!.entries[i].txt.setTexture(textKey(this, String(r.n), i === 0 && sp.cost.coins > 0 ? color : (sp.locked ? '#ff9c8f' : PAL.t), 9)));
        const parts = sp.name.split(' ');
        const mid = Math.ceil(parts.length / 2);
        v.name1.setTexture(textKey(this, parts.slice(0, mid).join(' '), PAL.w, 8, PAL.k));
        v.name2.setTexture(textKey(this, parts.slice(mid).join(' ') || ' ', PAL.w, 8, PAL.k));
      }
      const shownRows = rows.slice(0, MAX_ENTRIES);
      const widths = shownRows.map((_, i) => 10 + v!.entries[i].txt.width + 4);
      // Las etiquetas nunca se cortan en el borde de la pantalla: 5 px de juego (≈8 pt) de margen (R2 m3).
      const MARGEN = 5, izq = cam.scrollX + MARGEN, der = cam.scrollX + this.scale.width - MARGEN;
      const acotar = (x: number, ancho: number): number => Math.round(clampN(x, izq + ancho / 2, Math.max(izq + ancho / 2, der - ancho / 2)));
      const anchoPrecio = widths.reduce((a, b) => a + b, 0);
      let cx = acotar(sp.x, anchoPrecio) - Math.round(anchoPrecio / 2);
      v.entries.forEach((en, i) => {
        const r = shownRows[i];
        if (!r) { en.icon.setVisible(false); en.txt.setVisible(false); return; }
        en.icon.setTexture(r.tex);
        if (r.tint !== null) en.icon.setTint(r.tint); else en.icon.clearTint();
        en.icon.setVisible(true).setPosition(cx + 4, ty).setAlpha(sp.locked ? 0.7 : 1);
        en.txt.setVisible(true).setPosition(cx + 10, ty + 1).setAlpha(sp.locked ? 0.7 : 1);
        cx += widths[i];
      });
      // La puerta que pide una carta sin leer muestra el sobre (la historia nunca atasca: cae sola).
      v.card.setVisible(sp.card !== null).setPosition(Math.round(sp.x + 16), ty - 10).setAlpha(0.8);
      // La ayuda para el torpe: una hoja que cae sobre el precio.
      const fall = (this.clock * 8) % 10;
      v.leaf.setVisible(sp.discount).setPosition(Math.round(sp.x - 10 + Math.sin(this.clock * 3) * 3), Math.round(ty - 12 + fall));
      v.name1.setVisible(true).setPosition(acotar(sp.x, v.name1.width), sp.y + 13).setAlpha(sp.locked ? 0.7 : 1);
      v.name2.setVisible(true).setPosition(acotar(sp.x, v.name2.width), sp.y + 21).setAlpha(sp.locked ? 0.7 : 1);
      if (sp.id === '__arena') {
        ofrendaVista = true;
        const cerca = Math.hypot(st.player.x - sp.x, st.player.y - sp.y) <= data.layout.buy.radius * 4;
        this.ofrenda.mostrar(filasOfrenda(sp.cost.items, sp.paid.items, textos().ofrenda.pistas), sp.x, ty - 2, izq, der, cerca);
      }
    }
    if (!ofrendaVista) this.ofrenda.ocultar();
  }

  private hideCircle(v: CircleVis): void {
    v.circle.setVisible(false); v.card.setVisible(false); v.leaf.setVisible(false); v.name1.setVisible(false); v.name2.setVisible(false);
    for (const e of v.entries) { e.icon.setVisible(false); e.txt.setVisible(false); }
  }

  /** La puerta de la arena: cerrada con sus rayas por caída, abierta cuando la ofrenda está pagada. */
  private syncDoor(st: State): void {
    const a = arenaStatus(st, this.bridge.data);
    const d = st.arena.deaths;
    this.door.setFrame(a === 'open' || a === 'inside' || a === 'won' ? 3 : d >= 20 ? 2 : d >= 7 ? 1 : 0);
  }

  private syncCard(st: State): void {
    const loot = st.cards.loot;
    this.cardLoot.setVisible(!!loot);
    this.cardShadow.setVisible(!!loot);
    if (!loot) return;
    const bob = Math.round(Math.sin((this.clock / 1.2) * Math.PI * 2) * 1.5);
    this.cardLoot.setPosition(loot.x, loot.y - 8 + bob).setDepth(loot.y + 1);
    this.cardShadow.setPosition(loot.x, loot.y - 1).setDepth(loot.y - 0.6);
  }

  /** Cada cerca cae poste a poste durante la celebración de su zona (ux-v2 §3.1) y queda abierta después. */
  private syncFence(st: State): void {
    const ui = this.bridge.data.layout.ui;
    for (const [n, list] of this.fences) {
      const celebrating = st.celebration?.zone === n && st.mode === 'zone';
      const open = st.world.deepest >= n && n <= 5 && !celebrating;
      list.forEach((f, i) => {
        let gone = open;
        if (celebrating && st.celebration) gone = st.celebration.t >= ui.zone_pan_end_s + i * ui.zone_post_s;
        if (gone && !f.gone && this.fencesReady) this.poof(f.img.x + 8, f.img.y - 6);
        f.gone = gone;
        f.img.setVisible(!gone);
      });
    }
    this.fencesReady = true; // la primera pasada (partida cargada) coloca las cercas caídas sin polvo
  }

  private syncGuide(st: State): void {
    const target = guideTarget(st, this.bridge.data);
    if (!target) { this.arrow.setVisible(false); return; }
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
  }

  private syncCamera(st: State, dt: number, snap: boolean): void {
    const cam = this.cameras.main;
    const data = this.bridge.data;
    const w = this.scale.width, h = this.scale.height;
    const worldW = data.balance.world.width;
    const worldH = data.balance.world.height + 80;
    const pl = st.player;
    const look = pl.moving ? pl.face * 10 : 0;
    let tx = worldW <= w ? -(w - worldW) / 2 : clampN(pl.x + look - w / 2, 0, worldW - w);
    // En la zona 5 el jugador baja en pantalla: el HUD de tres filas tapa el norte, de donde llegan los osos (R2 G4).
    const bajaMonte = st.monte.dentro ? Math.round(h * 0.12) : 0;
    let ty = clampN(pl.y - h * 0.42 - bajaMonte, 0, worldH - h);
    let direct = false;
    // Celebración: la cámara viaja a la zona nueva, se queda y vuelve (ux-v2 §3.1: 150–900 ms y 2900–3600 ms).
    if (st.celebration && st.mode === 'zone') {
      const ui = data.layout.ui;
      const z = data.balance.zones[`zone_${st.celebration.zone}`];
      const zy = clampN((z.y_min + z.y_max) / 2 - h * 0.5, 0, worldH - h);
      const t = st.celebration.t;
      let k = 1;
      const phase = celebrationPhase(data, t);
      if (t < ui.zone_pan_start_s) k = 0;
      else if (phase === 'pan') k = smooth((t - ui.zone_pan_start_s) / (ui.zone_pan_end_s - ui.zone_pan_start_s));
      else if (phase === 'return') k = 1 - smooth((t - ui.zone_hold_end_s) / (ui.zone_return_end_s - ui.zone_hold_end_s));
      else if (phase === 'end') k = 0;
      if (this.bridge.reducedMotion) k = phase === 'hold' && t >= ui.zone_pan_end_s ? 1 : 0;
      ty = ty + (zy - ty) * k;
      direct = true;
    }
    if (snap || !this.camInit || direct) { this.camX = tx; this.camY = ty; this.camInit = true; }
    else {
      const k = 1 - Math.exp(-dt * 8);
      this.camX += (tx - this.camX) * k;
      this.camY += (ty - this.camY) * k;
    }
    cam.setScroll(Math.round(this.camX), Math.round(this.camY));
  }

  /** Valor de una lista por zona, interpolado en escalones de 4 a lo largo de la frontera (arte-v2 §1.2, "al cruzar una frontera"). */
  private lookAt(list: number[], y: number): number {
    const data = this.bridge.data;
    const half = data.layout.zone_look.blend_px / 2;
    const z = zoneAt(data, y);
    let v = list[z - 1];
    for (let n = 2; n <= 6; n++) {
      const edge = data.balance.zones[`zone_${n}`].y_max; // frontera entre la zona n (arriba) y la n-1 (abajo)
      const d = y - edge;
      if (Math.abs(d) < half) {
        const k = Math.round(((1 - d / half) / 2) * 4) / 4; // 0 abajo del borde, 1 arriba
        v = list[n - 2] + (list[n - 1] - list[n - 2]) * clampN(k, 0, 1);
      }
    }
    return v;
  }

  /** Niebla, viñeta, luz y partículas del ambiente de la zona donde está el jugador. */
  private syncLook(st: State): void {
    const look = this.bridge.data.layout.zone_look;
    const y = st.player.y;
    this.fog.setAlpha(this.lookAt(look.fog, y));
    this.veil.setAlpha(this.lookAt(look.veil, y));
    const vig = this.lookAt(look.vignette, y);
    const alphas = [0.8, 1.3, 1.8];
    for (const v of this.vignette) v.img.setAlpha(vig * alphas[v.ring]);
    // Partículas: hojas en la Linde, polen en el Claro, humo en el Campamento y esporas en las zonas hondas.
    const zone = zoneAt(this.bridge.data, y);
    const W = this.scale.width, H = this.scale.height;
    const tints = [PAL.h, PAL.t, PAL.i, PAL.L ?? '#a7d0c0', '#a7d0c0', PAL.x];
    this.ambient.forEach((img, i) => {
      const quiet = this.bridge.reducedMotion || st.mode !== 'play';
      const t = quiet ? 0 : this.clock;
      const seedX = (i * 97) % W, seedY = (i * 61) % H;
      const speed = zone === 1 ? 9 : zone === 2 ? -6 : zone === 3 ? -5 : 2;
      const x = ((seedX + (zone === 1 ? Math.sin(t * 0.8 + i) * 8 + t * 4 : Math.sin(t * 0.5 + i) * 6)) % W + W) % W;
      const yy = (((seedY + t * speed) % H) + H) % H;
      const count = zone >= 4 ? 5 : zone === 6 ? 26 : 12;
      img.setVisible(i < count).setPosition(Math.round(x), Math.round(yy)).setTint(hexNum(tints[zone - 1] ?? PAL.x)).setDisplaySize(1, 1)
        .setAlpha(zone === 1 ? 0.6 : 0.5);
    });
  }
}
