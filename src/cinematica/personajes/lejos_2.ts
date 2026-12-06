// Escala L, segunda parte (V15 A5; partido de `lejos.ts` por tamaño): el elenco L corregido para que sea el
// MISMO que a escala M. Transformaciones puras de las matrices del juego, al cargar el módulo (nunca en `dibujar`):
//   - el leñador con gorro (la vuelta `r` del gorro de M) y barba; joven (barba `c`/`m`) o viejo (canoso `i`/`a`,
//     camisa desteñida, overol `z` y encorvado: la cabeza 1 px más abajo, y en perfil 1 px adelante);
//   - Lucía L castaña con trenzas (dos de niña, una de muchacha y de mujer), nunca rubia;
//   - poses nuevas hechas con piezas del juego: de espaldas con la escopeta al hombro (andando) y agachado.
export type EdadL = 'joven' | 'viejo';
type Vista = 'frente' | 'perfil' | 'espaldas';
const BARBA: Record<EdadL, Record<string, string>> = { joven: { 1: 'c', 2: 'm' }, viejo: { 1: 'i', 2: 'a' } };
const ROPA_VIEJO: Record<string, string> = { e: 'd', d: 'p', b: 'z' };

/** Máscaras (desde la fila de los ojos y la `k` de la nuca o del lado izquierdo): `?` deja lo que hay. */
const FRENTE: Record<number, string> = {
  [-2]: '?rrrrrrrrrr?', [-1]: '?1????????1?', 1: '?11?1111?11?', 2: '??11222211??', 3: '????1221????',
};
const FRENTE_CHATA: Record<number, string> = { [-2]: '?rrrrrrrrrr?', [-1]: '?1????????1?', 1: '??11222211??', 2: '????1221????' };
const PERFIL: Record<number, string> = {
  [-2]: '?rrrrrrrrrr', [-1]: '?1111', 0: '?111', 1: '?11?11221', 2: '??11122211k', 3: '??????1221k',
};

/** Dónde está la cara: la fila de los ojos y la columna de la `k` izquierda de la cabeza. */
function cara(m: string[]): { vista: Vista; y: number; x: number } {
  for (let y = 0; y < m.length; y++) {
    const f = /k(ss)k(ssss)k(ss)k/.exec(m[y]);
    if (f) return { vista: 'frente', y, x: f.index };
    const p = /kc+s+ksk/.exec(m[y]);
    if (p) return { vista: 'perfil', y, x: p.index };
  }
  const y = m.findIndex((f) => /k{6}/.test(f));
  return { vista: 'espaldas', y: y + 5, x: m[y + 3].indexOf('k') };
}

function estampa(g: string[][], mascara: Record<number, string>, y0: number, x0: number): void {
  for (const [dy, fila] of Object.entries(mascara)) {
    const y = y0 + Number(dy);
    if (y < 0 || y >= g.length) continue;
    for (let i = 0; i < fila.length; i++) {
      const x = x0 + i, c = fila[i];
      if (c === '?' || x >= g[y].length) continue;
      if (c === 'r' && !'cr'.includes(g[y][x])) continue;                 // la vuelta del gorro, solo sobre el pelo
      if ((c === '1' || c === '2') && g[y][x] === 'k' && fila !== mascara[2] && fila !== mascara[3]) continue;
      g[y][x] = c;
    }
  }
}

/** El leñador L con gorro y barba, de la edad pedida. */
export function lenadorL(m: string[], edad: EdadL): string[] {
  const g = m.map((f) => [...f]), c = cara(m);
  if (c.vista === 'frente') estampa(g, /e/.test(m[c.y + 1]) ? FRENTE : FRENTE_CHATA, c.y, c.x);
  else if (c.vista === 'perfil') estampa(g, PERFIL, c.y, c.x);
  else for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = 0; x < g[y].length; x++) {   // de espaldas: la vuelta y la nuca
    if ('cr'.includes(g[y][x])) g[y][x] = y === c.y - 2 ? 'r' : '1';
  }
  const tinte = BARBA[edad], cuello = c.y + (c.vista === 'perfil' ? 3 : 2);
  // el overol `b` no sale en ninguna cabeza: se destiñe entero (también en las poses raras, como rodar); la camisa, solo bajo el cuello
  const viejo = (ch: string, y: number): string => (ch === 'b' || y > cuello ? ROPA_VIEJO[ch] ?? ch : ch);
  const out = g.map((f, y) => f.map((ch) => tinte[ch] ?? (edad === 'viejo' ? viejo(ch, y) : ch)).join(''));
  return edad === 'viejo' ? encorva(out, cuello, c.vista === 'perfil' ? 1 : 0) : out;
}

/** Encorvado: la cabeza (hasta la barbilla) baja 1 px sobre el cuello y, de perfil, se adelanta `dx`. */
function encorva(m: string[], fin: number, dx: number): string[] {
  const top = m.findIndex((f) => /k/.test(f)), g = m.map((f, y) => (y >= top && y <= fin ? [...'.'.repeat(f.length)] : [...f]));
  for (let y = top; y <= fin; y++) for (let x = 0; x < m[y].length; x++) {
    if (m[y][x] !== '.' && x + dx < m[y].length) g[y + 1][x + dx] = m[y][x];
  }
  return g.map((f) => f.join(''));
}

/** Lucía L (de frente): castaña (el rubio `t`/`o` de la cabeza pasa a `c`/`m`) y con trenzas que caen por delante de los hombros hasta un lazo `r`. */
export function luciaL(m: string[], trenzas: 1 | 2): string[] {
  const g = m.map((f) => [...f]), c = cara(m), cols = trenzas === 2 ? [c.x + 1, c.x + 10] : [c.x + 1];
  for (let y = 0; y < c.y; y++) for (let x = 0; x < g[y].length; x++) g[y][x] = g[y][x] === 't' ? 'c' : g[y][x] === 'o' ? 'm' : g[y][x];
  for (const bx of cols) {
    const fuera = bx < c.x + 5 ? -1 : 1;
    for (let y = c.y - 1; y <= c.y + 6 && y < g.length; y++) {
      g[y][bx] = y <= c.y + 1 ? 'c' : y === c.y + 6 ? 'r' : (y - c.y) % 2 ? 'm' : 'c';
      if (y > c.y + 1 && g[y][bx + fuera] === '.') g[y][bx + fuera] = 'k';
    }
  }
  return g.map((f) => f.join(''));
}

/** Pone `b` encima de `a` (sin el `.`) con la esquina en (dx, dy). */
function encima(a: string[], b: string[], dx: number, dy: number): string[] {
  const g = a.map((f) => [...f]);
  b.forEach((f, y) => { for (let x = 0; x < f.length; x++) if (f[x] !== '.' && g[y + dy]?.[x + dx] !== undefined) g[y + dy][x + dx] = f[x]; });
  return g.map((f) => f.join(''));
}
/** La escopeta vista por la espalda: el cañón sube por detrás del hombro derecho y la culata cruza la espalda. */
const ESCOPETA_DORSO = [
  '..............kk', '.............kak', '.............kFk', '.............kFk', '.............kFk', '.............kFk',
  '............kFk.', '............kFk.', '...........kFk..', '..........kmmk..', '.........kmmk...', '........kmck....', '........kkk.....',
];
/**
 * De espaldas, andando, con la escopeta al hombro (3, como los pasos del juego: quieto, paso, paso). `espalda` es la
 * vista de espaldas del juego; `pasos`, los tres cuadros de andar de frente (de ahí salen las piernas y el bote).
 */
export function espaldasEscopeta(espalda: string[], pasos: string[][]): string[][] {
  return pasos.map((p, i) => {
    const cuerpo = i === 0 ? espalda : ['.'.repeat(16), ...espalda.slice(0, 12), ...p.slice(13).map((f) => f.replace(/y/g, 'm'))];
    return encima(cuerpo, ESCOPETA_DORSO, 0, i === 0 ? 0 : 1);
  });
}
/** Agachado (para encender la lumbre), de perfil: la cabeza y el torso de `perfil`, los muslos adelante y la mano al suelo. */
export function agachado(perfil: string[]): string[] {
  return [
    ...perfil.slice(0, 13),
    '....kbbbbbbbbbk.',
    '....kbbbbbbbbbbk',
    '.....kppk..kcskk',
    '.....kkkk..kppk.',
    '...........kkkk.',
  ];
}
