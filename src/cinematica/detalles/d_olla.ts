// P2.5 · La olla vacía y el estante vacío (encargo V11a). Dos vistas de 1,5 s: un cucharón raspa el
// fondo de una olla de hierro donde no queda nada; un estante con las marcas de lo que hubo.
import { elipse, limpiar, linea, pegar, rect, tramado } from '../nucleo/bufer';
import { luzBase, luzRedonda, parpadeo } from '../nucleo/luz';
import { azar } from '../nucleo/ruido';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { HIERRO, MADERA } from './d_tipos';
import { cadena, masa, tela, type Tela } from './d_trazo';

/** Centro de la boca de la olla y centro del estante. */
export const ANCLAS = { boca: { x: 104, y: 204 }, fondo: { x: 104, y: 222 }, estante: { x: 104, y: 236 } };
const B = ANCLAS.boca;

const CUERPO: Tela = (() => {                                 // panza de hierro, vista un poco desde arriba
  const t = tela(207, 150);
  masa(t, [[12, 34, 7, 22, 44, 6], [195, 34, 7, 185, 44, 6]], HIERRO);          // las asas
  masa(t, [[60, 52, 44, 147, 52, 44], [70, 78, 40, 137, 78, 40]], HIERRO);      // la panza
  masa(t, cadena([[60, 124], [56, 138]], [6, 4]), HIERRO);                      // dos patas
  masa(t, cadena([[147, 124], [151, 138]], [6, 4]), HIERRO);
  return t;
})();
const CUCHARON: Tela = (() => {                               // cucharón de palo: mango largo que sale por arriba
  const t = tela(120, 150);
  masa(t, cadena([[112, 2], [70, 70], [34, 122]], [4, 4.5, 5]), MADERA);
  masa(t, [[24, 130, 15, 28, 126, 14]], MADERA);
  masa(t, [[24, 129, 9, 26, 127, 9]], { luz: 'm', base: 'm', sombra: 'c', linea: 'c' });   // el cuenco, vacío
  return t;
})();
const CUENCO = { x: 24, y: 136 };                              // el borde que raspa, dentro de la tela

/** Rayones del fondo: arcos claros donde el cucharón ya pasó mil veces. */
function rayones(l: Lienzo, hasta: number): void {
  for (let i = 0; i < 6; i++) {
    const y = B.y + 12 + (i % 5) * 4 + (i > 4 ? 2 : 0), x0 = B.x - 44 + Math.floor(azar(71, i) * 30), w = 20 + Math.floor(azar(72, i) * 38);
    if (x0 > hasta) continue;
    for (let x = x0; x < Math.min(x0 + w, hasta); x++) {
      const comba = Math.round(((x - B.x) * (x - B.x)) / 900);
      rect(l, x, y - comba, 1, 1, (x + i) % 9 === 0 ? 'a' : (x + i) % 3 ? 'i' : 'G');
    }
  }
}

function olla(l: Lienzo, t: number): void {
  limpiar(l, 'k');
  tramado(l, 0, 0, 207, 448, 'k', 'b', 5);                    // el cuarto helado
  tramado(l, 0, 292, 207, 156, 'b', 'F', 5);                  // la losa del hogar
  rect(l, 0, 292, 207, 1, 'k');
  elipse(l, B.x, 308, 80, 9, 'k');                           // sombra de la olla
  pegar(l, CUERPO, 0, B.y - 36);
  elipse(l, B.x, B.y, 82, 31, 'k');                           // el borde: aro de hierro
  elipse(l, B.x, B.y - 1, 80, 29, 'i');
  elipse(l, B.x + 2, B.y + 1, 77, 27, 'F');
  elipse(l, B.x, B.y + 3, 73, 25, 'k');                       // adentro: negro
  elipse(l, B.x, B.y + 9, 64, 19, 'F');                       // la pared de adentro: dos aros de luz muy baja
  elipse(l, B.x, B.y + 11, 62, 18, 'k');
  elipse(l, B.x, B.y + 18, 54, 13, 'F');                      // el fondo, pelado y oscuro
  tramado(l, B.x - 54, B.y + 5, 108, 27, '.', 'k', 11);
  elipse(l, B.x, B.y + 20, 50, 10, 'k');
  elipse(l, B.x - 6, B.y + 21, 34, 6, 'F');                    // un resto de luz en el hierro pelado
  tramado(l, B.x - 40, B.y + 15, 68, 13, '.', 'k', 8);
  const vaiven = Math.sin(t / 240), cx = B.x + Math.round(vaiven * 30), cy = B.y + 18 + Math.round(Math.cos(t / 240) * 2);
  rayones(l, B.x + 60);
  for (let i = 0; i < 4; i++) rect(l, cx - 6 - i * 4 * Math.sign(Math.cos(t / 240)), cy + 5 + (i & 1), 3, 1, 'a');   // el raspón de ahora
  for (const [dx, dy] of [[-30, 2], [18, 6], [36, -1]]) rect(l, B.x + dx, B.y + 18 + dy, 2, 1, 'u');   // tres migajas pegadas
  pegar(l, CUCHARON, cx - CUENCO.x, cy - CUENCO.y + 2);
  rect(l, B.x - 60, B.y - 22, 30, 1, 'a'); rect(l, B.x - 68, B.y - 18, 8, 1, 'a');   // brillo frío en el aro
  luzBase(l, 2);
  luzRedonda(l, 10, 330, 150 + parpadeo(t), 3);               // lumbre mínima, abajo a la izquierda
  luzRedonda(l, B.x, B.y, 96, 4);
}

function estante(l: Lienzo, t: number): void {
  limpiar(l, 'p');
  for (let i = 0; i < 9; i++) {                               // pared de troncos
    rect(l, 0, i * 52 - 10, 207, 52, i % 2 ? 'c' : 'p');
    tramado(l, 0, i * 52 + 16, 207, 26, i % 2 ? 'c' : 'p', 'k', 6);
    rect(l, 0, i * 52 - 10, 207, 2, 'k');
  }
  for (const y of [166, 262]) {                               // dos tablas con sus escuadras
    rect(l, 10, y + 8, 187, 12, 'k');                         // sombra bajo la tabla
    rect(l, 8, y, 191, 9, 'm'); rect(l, 8, y, 191, 2, 'r'); rect(l, 8, y + 8, 191, 2, 'c');
    rect(l, 7, y - 1, 193, 1, 'k'); rect(l, 7, y + 10, 193, 1, 'k');
    for (const x of [30, 170]) { for (let j = 0; j < 14; j++) rect(l, x, y + 11 + j, 14 - j, 1, 'c'); linea(l, x, y + 11, x, y + 25, 'k'); linea(l, x + 14, y + 11, x, y + 25, 'k'); }
  }
  // Lo que hubo: cercos de polvo donde estaban los frascos, y nada encima.
  for (const [x, y, r] of [[48, 163, 15], [92, 163, 11], [150, 163, 17], [64, 259, 13], [128, 259, 16]]) {
    elipse(l, x, y, r, 3, 'D'); elipse(l, x, y, r - 2, 2, 'm');
  }
  // Un jarro volcado y vacío en la tabla de abajo.
  elipse(l, 168, 250, 13, 10, 'k'); elipse(l, 168, 250, 12, 9, 'i'); elipse(l, 160, 250, 5, 8, 'k'); elipse(l, 159, 250, 3, 6, 'F');
  rect(l, 172, 244, 6, 2, 'a');
  // Telaraña en el rincón de arriba.
  for (let i = 0; i < 5; i++) linea(l, 8, 96, 8 + 12 + i * 11, 164 - i * 15, 'i');
  for (let r = 1; r <= 3; r++) for (let i = 0; i < 4; i++) {
    linea(l, 8 + (12 + i * 11) * r / 3.4, 96 + (68 - i * 15) * r / 3.4, 8 + (23 + i * 11) * r / 3.4, 96 + (53 - i * 15) * r / 3.4 + 2, 'G');
  }
  const mota = Math.floor(t / 400) % 3;                       // una mota de polvo que cae, lo único que se mueve
  rect(l, 110 + mota, 190 + Math.floor((t % 1500) / 30), 1, 1, 'a');
  luzBase(l, 2);
  luzRedonda(l, 20, 400, 240 + parpadeo(t), 3);
  luzRedonda(l, 104, 220, 200, 3);
}

export interface OpcionesOlla { /** Qué vista; sin ella, la olla hasta 1 500 ms y luego el estante. */ vista?: 'olla' | 'estante' }

export function dibujar(l: Lienzo, t: number, o: OpcionesOlla = {}): void {
  if ((o.vista ?? (t < 1500 ? 'olla' : 'estante')) === 'olla') olla(l, t); else estante(l, t);
}

export const FICHAS: Fichas = {
  /** t en ms (0..3000): la olla y, desde 1 500, el estante. */
  olla(l, t) { dibujar(l, t); },
};
