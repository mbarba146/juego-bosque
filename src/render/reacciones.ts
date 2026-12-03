// Reacciones del mundo y actores de la escena final. Solo dibuja lo que dicta el estado (src/game/final.ts y
// src/game/narrativa/reacciones.ts); los textos salen de data/textos.json y los números de data/mundo_layout.json.
import * as Phaser from 'phaser';
import { dist, queueSlotX, readCards } from '../game/estado';
import { banderasFinal, pasoActual, progresoPaso } from '../game/final';
import { fraseCliente, textoEmpleado, textoObjeto, tramoClientes } from '../game/narrativa/reacciones';
import { textos } from '../game/narrativa/textos';
import type { GameData, Pos, State } from '../game/tipos';
import { PAL, hexNum } from './paleta';
import { textKey } from './texturas';

const DEPTH_FX = 6000;
const TINTE_MADERA = 0xc9a06a;
const TINTE_FRIO = 0xb8d0ee;

type Mk = (key: string, x: number, y: number, frame?: number) => Phaser.GameObjects.Image;

export class Reacciones {
  private readonly conejo: Phaser.GameObjects.Image;
  private readonly liston: Phaser.GameObjects.Image;
  private readonly cazado: Phaser.GameObjects.Image;
  private readonly lucia: Phaser.GameObjects.Image;
  private readonly conejoNino: Phaser.GameObjects.Image;
  private readonly tinte: Phaser.GameObjects.Image;
  private readonly copos: Phaser.GameObjects.Image[] = [];
  private readonly niebla: Phaser.GameObjects.Image[] = [];
  private tacto: Phaser.GameObjects.Image | null = null;
  private tactoKey = '';
  private tactoFondo: Phaser.GameObjects.Image | null = null;
  private frase: Phaser.GameObjects.Image | null = null;
  private fraseFondo: Phaser.GameObjects.Image | null = null;
  private fraseHasta = -1;
  private proxima = 0;
  private readonly rng = { rng: 12345 };
  private burbujas: { key: string; img: Phaser.GameObjects.Image }[] = [];

  constructor(private readonly scene: Phaser.Scene, private readonly data: GameData, mk: Mk, private readonly reduced: boolean) {
    const lm = data.layout.landmarks;
    this.conejo = mk('conejo_madera', lm.conejo_madera[0], lm.conejo_madera[1]).setDepth(lm.conejo_madera[1]).setTint(TINTE_MADERA);
    this.liston = mk('liston', lm.liston[0], lm.liston[1]).setDepth(lm.liston[1]).setVisible(false);
    const c = data.layout.counter;
    this.cazado = mk('conejo_z1', c.meat_x + 8, c.meat_y - 4).setDepth(c.y + 0.4).setVisible(false);
    this.lucia = mk('clienta_3', 0, 0).setVisible(false);
    this.conejoNino = mk('conejo_madera', 0, 0).setTint(TINTE_MADERA).setScale(0.5).setVisible(false);
    const W = scene.scale.width, H = scene.scale.height;
    this.tinte = scene.add.image(0, 0, 'pixel').setOrigin(0, 0).setScrollFactor(0).setTint(TINTE_FRIO).setAlpha(0).setDepth(DEPTH_FX - 4)
      .setDisplaySize(W, H);
    scene.scale.on('resize', () => this.tinte.setDisplaySize(scene.scale.width, scene.scale.height));
    const n = data.layout.ui.final.copos;
    for (let i = 0; i < n; i++) {
      this.copos.push(scene.add.image(0, 0, 'pixel').setOrigin(0, 0).setScrollFactor(0).setTint(hexNum(PAL.x)).setDisplaySize(1, 1).setVisible(false).setDepth(DEPTH_FX - 1));
    }
    const baseY = data.balance.world.height;
    for (let i = 0; i < 4; i++) {
      this.niebla.push(scene.add.image(0, baseY - 20 + i * 25, 'pixel').setOrigin(0, 0).setTint(hexNum(PAL.f)).setDisplaySize(data.balance.world.width, 26)
        .setAlpha(0).setDepth(DEPTH_FX - 6));
    }
  }

  /** Alfa de la niebla del sur: baja con cada zona abierta y desaparece en el final. */
  static nieblaSur(st: State, data: GameData): number {
    if (banderasFinal(st)?.sinNiebla) return 0;
    const l = data.layout.ui.final.niebla_sur;
    return l[Math.min(l.length, Math.max(1, st.world.deepest)) - 1] ?? 0;
  }

  private texto(t: string, color: string, size: number): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, textKey(this.scene, t, color, size)).setDepth(DEPTH_FX);
  }

  /** Texto al tocar el objeto más cercano dentro del alcance (uno a la vez). */
  private syncTacto(st: State): void {
    const lm = this.data.layout.landmarks;
    const objs: [string, Pos][] = [['conejo_madera', lm.conejo_madera], ['liston', lm.liston], ['encino', lm.encino], ['carbonera', this.data.layout.structures.carbonera_tacto]];
    let texto: string | null = null;
    let pos: Pos | null = null;
    let dy = -30;
    if (st.mode === 'play' && !st.arena.terminado) {
      for (const [id, p] of objs) {
        if (id === 'conejo_madera' && st.arena.won) continue;
        if (dist(st.player.x, st.player.y, p[0], p[1]) > lm.reaccion_range) continue;
        texto = textoObjeto(id, readCards(st));
        pos = p;
        dy = lm.reaccion_dy[id] ?? dy;
        break;
      }
      // Los empleados también hablan al acercarse ("Lo que usted diga." y, desde la carta 8, "Yo también firmé.").
      if (!texto) {
        let mejor = lm.reaccion_range;
        for (const e of st.employees) {
          const d = dist(st.player.x, st.player.y, e.x, e.y);
          if (d > mejor) continue;
          mejor = d; texto = textoEmpleado(readCards(st)); pos = [e.x, e.y];
        }
      }
    }
    if (!texto || !pos) { this.tacto?.setVisible(false); this.tactoFondo?.setVisible(false); this.tactoKey = ''; return; }
    if (texto !== this.tactoKey) {
      this.tactoKey = texto;
      this.tacto?.destroy();
      this.tacto = this.texto(texto, PAL.w, 8);
    }
    const mitad = (this.tacto?.width ?? 0) / 2 + 4; // sin salirse del mundo
    const tx = Math.round(Math.min(Math.max(pos[0], mitad), this.data.balance.world.width - mitad)), ty = Math.round(pos[1] + dy);
    this.tacto?.setVisible(true).setPosition(tx, ty).setDepth(DEPTH_FX + 0.1);
    // Placa ciruela como la de las líneas de la pelea: el texto claro se lee también sobre la nieve.
    this.tactoFondo ??= this.scene.add.image(0, 0, 'pixel').setTint(0x3b2433).setAlpha(0.85).setDepth(DEPTH_FX);
    this.tactoFondo.setVisible(true).setPosition(tx, ty).setDisplaySize((this.tacto?.width ?? 0) + 4, (this.tacto?.height ?? 0) + 2);
  }

  /** Frase corta sobre un cliente que espera, como mucho una cada frase_cada_s. */
  private syncFrases(st: State, clock: number): void {
    const L = this.data.layout.ui.final;
    const quieto = st.mode !== 'play' || st.arena.terminado;
    if (this.frase && (clock >= this.fraseHasta || quieto)) { this.frase.destroy(); this.frase = null; this.fraseFondo?.destroy(); this.fraseFondo = null; }
    if (quieto || this.frase || clock < this.proxima) return;
    const c = st.customers.find(k => k.phase === 'waiting' && !k.scarf);
    if (!c) return;
    this.rng.rng = (this.rng.rng + Math.floor(clock * 1000)) | 0;
    const f = fraseCliente(tramoClientes(readCards(st), st.arena.deaths), this.rng);
    this.frase = this.texto(f, PAL.w, 8).setDepth(c.y + 1);
    // 16 px por encima del globo de pedido y sobre una placa ciruela, para que no se mezcle con los números del mostrador.
    this.frase.setPosition(Math.round(c.x), Math.round(c.y - 58));
    this.fraseFondo = this.scene.add.image(Math.round(c.x), Math.round(c.y - 58), 'pixel').setTint(0x3b2433).setAlpha(0.85)
      .setDisplaySize(this.frase.width + 2, this.frase.height).setDepth(c.y + 0.95);
    this.fraseHasta = clock + L.frase_dura_s;
    this.proxima = clock + L.frase_cada_s;
  }

  /** Nieve, tinte frío y niebla del sur. */
  private syncAmbiente(st: State, clock: number): void {
    const b = banderasFinal(st);
    const nieva = !!b?.nieve;
    this.tinte.setAlpha(nieva ? this.data.layout.ui.final.tinte_alfa : 0);
    const W = this.scene.scale.width, H = this.scene.scale.height;
    const t = this.reduced ? 0 : clock;
    this.copos.forEach((img, i) => {
      if (!nieva) { img.setVisible(false); return; }
      const sx = (i * 97) % W;
      const x = (((sx + Math.sin(t * 0.7 + i) * 6) % W) + W) % W;
      const y = ((((i * 61) % H) + t * (10 + (i % 4) * 3)) % H + H) % H;
      img.setVisible(true).setPosition(Math.round(x), Math.round(y)).setAlpha(0.9);
    });
    const a = Reacciones.nieblaSur(st, this.data);
    this.niebla.forEach((img, i) => img.setAlpha(a * (0.35 + 0.2 * i)));
  }

  /** Lucía con el niño, el conejo del mostrador, las burbujas y la caminata final. */
  private syncEscena(st: State): void {
    const id = pasoActual(st);
    const q = this.data.layout.queue;
    const L = this.data.layout.ui.final;
    const orden = ['lucia', 'burbujas', 'sur', 'ultima_linea', 'creditos'];
    const en = st.mode === 'final' && id !== null && orden.includes(id);
    this.cazado.setVisible(en || st.arena.terminado);
    this.liston.setVisible(st.world.deepest >= 4);
    this.conejo.setVisible(!st.arena.won);
    this.lucia.setVisible(en);
    this.conejoNino.setVisible(en && id === 'sur');
    if (en) {
      let x = queueSlotX(this.data, 2), y = q.y;
      if (id === 'sur') { x = st.player.x + L.grupo_dx; y = st.player.y; }
      this.lucia.setPosition(Math.round(x), Math.round(y)).setDepth(y).setFlipX(false).setFrame(0);
      this.conejoNino.setPosition(Math.round(x + 9), Math.round(y - 5)).setDepth(y + 0.1);
      if (id === 'sur') this.lucia.setFrame(1 + (Math.floor(st.final!.ms / 125) % 2));
    }
    // Burbujas: se suman una a una y se quedan hasta el paso siguiente.
    const lista = textos().final.burbujas;
    const n = id === 'burbujas' ? Math.min(lista.length, 1 + Math.floor(progresoPaso(st) * lista.length)) : 0;
    while (this.burbujas.length > n) this.burbujas.pop()!.img.destroy();
    for (let i = this.burbujas.length; i < n; i++) {
      this.burbujas.push({ key: lista[i].texto, img: this.texto(lista[i].texto, PAL.w, 8) });
    }
    this.burbujas.forEach((b, i) => b.img.setPosition(Math.round(queueSlotX(this.data, 2)), Math.round(q.y - 58 + i * 12)).setDepth(DEPTH_FX));
  }

  sync(st: State, clock: number): void {
    this.syncTacto(st);
    this.syncFrases(st, clock);
    this.syncAmbiente(st, clock);
    this.syncEscena(st);
  }
}
