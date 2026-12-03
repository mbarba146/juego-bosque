// VistaOsos: dibuja el monte de la zona 5 leyendo `state.monte` y sus eventos, sin modificarlos. Entrega un módulo:
// la escena del mundo solo crea la clase y llama `sync` en cada cuadro. Todo vive en reservas fijas de imágenes.
import * as Phaser from 'phaser';
import type { ConfigCombate, Vec } from '../../game/combate/tipos';
import type { ConfigOsos, EstadoMonte, EventoMonte, FormaAviso, IdOso, Oso } from '../../game/osos/tipos';
import { ALFA_FRANJA_TENUE, AvisoOso, formaZonaDe } from './avisos_oso';
import { PoolEfectos } from './efectos_oso';
import { ProtagonistaMonte } from './protagonista_monte';
import { claveSombra, ORIGENES_OSO, registrarTexturasOsos } from './registro';
import { frameDeOso } from './sprites_oso';

export interface OpcionesVistaOsos {
  cfg: ConfigOsos;
  combate: ConfigCombate;
  reducirMovimiento?: boolean;
  /** Sacudida de cámara pedida por un choque o un golpe (el mundo decide cómo hacerla). */
  temblor?(ms: number, fuerza: number): void;
  /** Profundidad del aviso en el suelo: sobre el suelo y bajo todo lo que tiene altura. */
  profundidadAviso?: number;
}

/** Ms que se ve la barra del oso después de soltar la pelea. */
export const BARRA_RESTO_MS = 3000;
const ESTADOS_PELEA = new Set(['ALERTA', 'ACECHO', 'AVISO', 'ACTIVO', 'RECUPERACION', 'ATURDIDO', 'FURIA', 'RETIRADA']);

interface Actor {
  id: IdOso;
  img: Phaser.GameObjects.Image; sombra: Phaser.GameObjects.Image;
  fondo: Phaser.GameObjects.Image; relleno: Phaser.GameObjects.Image;
  rugido: Phaser.GameObjects.Image; vaho: Phaser.GameObjects.Image; estrellas: Phaser.GameObjects.Image;
  izq: boolean; blancoMs: number; barraHasta: number; gotaMs: number;
}

export class VistaOsos {
  private readonly actores = new Map<IdOso, Actor>();
  private readonly avisoImg: AvisoOso;
  private readonly fx: PoolEfectos;
  private readonly prota: ProtagonistaMonte;
  private readonly botines: Phaser.GameObjects.Image[] = [];
  private readonly avisos = new Map<IdOso, { forma: FormaAviso; ms: number }>();
  private prev = -1;

  constructor(private readonly scene: Phaser.Scene, private readonly o: OpcionesVistaOsos) {
    registrarTexturasOsos(scene);
    this.fx = new PoolEfectos(scene);
    this.avisoImg = new AvisoOso(scene, o.profundidadAviso ?? 0.5);
    this.prota = new ProtagonistaMonte(scene, o.combate, this.fx);
    for (const ind of o.cfg.individuos) this.actores.set(ind.id, this.crearActor(ind.id));
    for (let i = 0; i < 6; i++) this.botines.push(scene.add.image(0, 0, 'osofx_botin').setOrigin(0.5, 0.9).setVisible(false));
  }

  private crearActor(id: IdOso): Actor {
    const s = this.scene, px = 'osos_px';
    return {
      id, img: s.add.image(0, 0, 'osofx_botin').setVisible(false), sombra: s.add.image(0, 0, claveSombra(28)).setVisible(false),
      fondo: s.add.image(0, 0, px).setOrigin(0, 0).setTint(0x1a1220).setDepth(700_000).setVisible(false),
      relleno: s.add.image(0, 0, px).setOrigin(0, 0).setTint(0xd9574a).setDepth(700_001).setVisible(false),
      rugido: s.add.image(0, 0, 'osofx_rugido').setOrigin(0, 0.5).setDepth(700_002).setVisible(false),
      vaho: s.add.image(0, 0, 'osofx_vaho').setOrigin(0, 1).setDepth(700_002).setVisible(false),
      estrellas: s.add.image(0, 0, 'osofx_estrellas').setOrigin(0.5, 1).setDepth(700_002).setVisible(false),
      izq: false, blancoMs: 0, barraHasta: -1, gotaMs: 0,
    };
  }

  /** Las imágenes del protagonista que dibuja esta vista (el mundo oculta el suyo mientras tanto). */
  get boca(): Vec { return this.prota.boca; }
  get pies(): Vec { return this.prota.pies; }
  get efectosActivos(): number { return this.fx.activos; }

  private evento(e: EventoMonte, reloj: number, m: EstadoMonte): void {
    const a = 'oso' in e ? this.actores.get(e.oso) : undefined;
    const temblar = (ms: number, f: number): void => { if (!this.o.reducirMovimiento) this.o.temblor?.(ms, f); };
    switch (e.t) {
      case 'oso_aviso': this.avisos.set(e.oso, { forma: e.forma, ms: e.ms }); break;
      case 'oso_golpeado':
        if (a) { a.barraHasta = reloj + BARRA_RESTO_MS; if (e.abierto) a.blancoMs = 60; }
        this.fx.sprite(e.abierto ? 'osofx_salpicadura' : 'osofx_mechon', e.x, e.y - 8, e.abierto ? 270 : 200, e.abierto ? 3 : 2);
        break;
      case 'oso_activo': {
        if (e.ataque === 'zarpazo') {
          const lado = Math.abs(e.dir.x) >= Math.abs(e.dir.y) ? (e.dir.x >= 0 ? 'e' : 'o') : e.dir.y >= 0 ? 's' : 'n';
          this.fx.sprite(`osofx_garra_${lado === 'o' ? 'e' : lado}`, e.x + e.dir.x * 14, e.y + e.dir.y * 14 - 6, 180, 3, { flipX: lado === 'o' });
        } else if (e.ataque === 'aplastar') { this.fx.sprite('osofx_onda_nieve', e.x, e.y + 4, 300, 3); temblar(120, 0.004); }
        break;
      }
      case 'oso_recuperacion': {
        // La caída del salto: nieve y sacudida donde cae (el círculo que se avisó).
        const o = e.ataque === 'salto' ? m.osos.find(x => x.id === e.oso) : undefined;
        if (o) { this.fx.sprite('osofx_onda_nieve', o.x, o.y + 4, 300, 3); temblar(140, 0.005); }
        break;
      }
      case 'oso_choque':
        if (e.contraArbol) { this.fx.particulasDe(e.x, e.y - 24, 10, 0xe4e9ee, { vy: -20, g: 120, dur: 900 }); temblar(120, 0.006); }
        break;
      case 'oso_muere': this.fx.particulasDe(e.x, e.y, 6, 0xaab6c6); break;
      case 'golpe_jugador': temblar(140, 0.007); break;
      default: break;
    }
  }

  private dibujarOso(o: Oso, a: Actor, reloj: number, dt: number): void {
    const t = this.o.cfg.tipos[o.tipo], esc = t.escala_dibujo;
    const f = frameDeOso(o, reloj), or = ORIGENES_OSO.get(f.textura) ?? [0.5, 1];
    a.blancoMs = Math.max(0, a.blancoMs - dt);
    if (Math.abs(o.mira.x) > 0.2) a.izq = o.mira.x < 0;
    const x = Math.round(o.x), y = Math.round(o.y + t.cuerpo_radio_px);
    // En el vuelo del salto el oso sube en arco y su sombra se queda en la nieve.
    const S = this.o.cfg.ataques.salto;
    const elev = o.estado === 'ACTIVO' && o.ataque === 'salto' ? Math.round(Math.sin(Math.PI * Math.min(1, o.tEstado / S.vuelo_ms)) * S.alto_px) : 0;
    const muerto = o.estado === 'MUERTO';
    const alfa = muerto ? Math.max(0, 1 - Math.max(0, o.tEstado - 1200) / 1000) : 1;
    a.img.setTexture(f.textura, f.frame).setOrigin(or[0], or[1]).setPosition(x, y - elev).setScale(esc).setFlipX(a.izq)
      .setDepth(y).setAlpha(alfa).setVisible(alfa > 0);
    if (a.blancoMs > 0) a.img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else a.img.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    a.sombra.setTexture(claveSombra(esc > 1 ? 32 : 28)).setPosition(x, y).setDepth(y - 1).setAlpha(alfa).setVisible(alfa > 0);
    const alto = a.img.displayHeight, signo = a.izq ? -1 : 1;
    // Barra de 24×3 (con borde de 1 px) desde que ruge hasta 3 s después de soltar la pelea.
    if (ESTADOS_PELEA.has(o.estado)) a.barraHasta = Math.max(a.barraHasta, reloj + BARRA_RESTO_MS);
    const barra = !muerto && reloj <= a.barraHasta;
    a.fondo.setVisible(barra).setPosition(x - 13, y - alto - 7).setDisplaySize(26, 5);
    a.relleno.setVisible(barra).setPosition(x - 12, y - alto - 6)
      .setDisplaySize(Math.max(0, Math.round((24 * o.vida) / o.vidaMax)), 3);
    const ruge = o.estado === 'ALERTA' || o.estado === 'FURIA';
    a.rugido.setVisible(ruge).setPosition(x + signo * 10, y - alto * 0.75).setFlipX(a.izq).setFrame(Math.floor(reloj / 170) % 2);
    const resopla = (o.estado === 'RECUPERACION' && o.ataque !== 'embestida') || (o.furiaUsada && o.estado === 'ACECHO' && reloj % 1400 < 400);
    a.vaho.setVisible(resopla).setTexture(o.furiaUsada ? 'osofx_vaho_furia' : 'osofx_vaho').setFrame(Math.floor(reloj / 220) % 2)
      .setPosition(x + signo * 14, y - alto * 0.45).setFlipX(a.izq);
    a.estrellas.setVisible(o.estado === 'ATURDIDO').setFrame(Math.floor(reloj / 200) % 2).setPosition(x + signo * 8, y - alto + 10);
    // Cojera: deja gotas en la nieve cada 350 ms.
    a.gotaMs = o.estado === 'RETIRADA' ? a.gotaMs + dt : 0;
    if (a.gotaMs >= 350) { a.gotaMs -= 350; this.fx.sprite('osofx_gota', x, y, 3000, 1, { alfa: 0.8, profundidad: 1 }); }
  }

  private dibujarAvisos(m: EstadoMonte): void {
    let mostrado = false;
    for (const o of m.osos) {
      const r = this.avisos.get(o.id);
      if (!r || (o.estado !== 'AVISO' && o.estado !== 'ACTIVO')) { if (r && o.estado !== 'AVISO' && o.estado !== 'ACTIVO') this.avisos.delete(o.id); continue; }
      if (mostrado) continue;
      const f = r.forma;
      let dir: Vec | undefined;
      if (f.tipo === 'franja') {
        const d = o.fijado && Math.hypot(o.dirAtaque.x, o.dirAtaque.y) > 0.01 ? o.dirAtaque : { x: m.jugador.x - f.x, y: m.jugador.y - f.y };
        const l = Math.hypot(d.x, d.y) || 1;
        dir = { x: d.x / l, y: d.y / l };
      }
      const avance = o.estado === 'ACTIVO' ? 1 : Math.min(1, o.tEstado / Math.max(1, r.ms));
      this.avisoImg.mostrar(formaZonaDe(f, dir), f.x, f.y, avance, f.tipo === 'franja' && !o.fijado ? ALFA_FRANJA_TENUE : 1);
      mostrado = true;
    }
    if (!mostrado) this.avisoImg.ocultar();
  }

  private dibujarBotin(m: EstadoMonte, reloj: number): void {
    const { dura_s, parpadea_s } = this.o.cfg.botin;
    this.botines.forEach((im, i) => {
      const b = m.botin[i];
      const parpadeo = !!b && b.t >= dura_s - parpadea_s && Math.floor(reloj / 160) % 2 === 1;
      im.setVisible(!!b && !parpadeo);
      if (b) im.setPosition(Math.round(b.x), Math.round(b.y)).setDepth(b.y);
    });
  }

  /** Dibuja un cuadro. `eventos` son los de ese paso (los de `state.events` que empiezan por oso_, botin_, etc.). */
  sync(m: EstadoMonte, relojMs: number, eventos: readonly EventoMonte[] = []): void {
    const dt = this.prev < 0 ? 16 : Math.min(100, Math.max(0, relojMs - this.prev));
    this.prev = relojMs;
    for (const e of eventos) this.evento(e, relojMs, m);
    this.prota.procesar(eventos);
    this.prota.sync(m.jugador, relojMs, dt, m.dentro);
    for (const o of m.osos) {
      const a = this.actores.get(o.id);
      if (a) this.dibujarOso(o, a, relojMs, dt);
    }
    this.dibujarAvisos(m);
    this.dibujarBotin(m, relojMs);
    this.fx.actualizar(dt);
  }

  destruir(): void {
    for (const a of this.actores.values()) [a.img, a.sombra, a.fondo, a.relleno, a.rugido, a.vaho, a.estrellas].forEach(i => i.destroy());
    this.botines.forEach(i => i.destroy());
    this.actores.clear();
    this.avisoImg.destruir(); this.fx.destruir(); this.prota.destruir();
  }
}
