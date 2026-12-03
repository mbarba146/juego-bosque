// Efectos pequeños de los osos (osos-v3 §10.4, §11): garra, onda de nieve, salpicadura, mechón, vaho, estrellas, ondas
// de rugido, gotas y el montón de carne. Se arman con el pintor de rejillas; todas las claves están en la paleta.
import { ellipse, grid, outline, px, rect, toRows, type Grid } from '../pixel';
import { linea } from './pintor_oso';

const cada = (n: number, f: (i: number) => string[]): string[][] => Array.from({ length: n }, (_, i) => f(i));

/** Arco de garra hacia la derecha, 3 frames de 18×18: tres rayas curvas rojas que crecen y se oscurecen. */
export const GARRA: string[][] = cada(3, f => {
  const g = grid(18, 18);
  const alcance = 8 + f * 3;
  for (const dy of [-5, 0, 5]) {
    const cy = 9 + dy;
    for (let i = 0; i <= alcance; i++) {
      const y = Math.round(cy - 3 + (i * 6) / alcance + Math.sin((i / alcance) * Math.PI) * -1);
      px(g, 2 + i, y, f === 2 ? 'd' : 'e');
    }
  }
  outline(g, 'k');
  return toRows(g);
});

/** Onda de nieve del aplastamiento, 3 frames de 44×14: un anillo plano que se abre con terrones. */
export const ONDA_NIEVE: string[][] = cada(3, f => {
  const g = grid(44, 14);
  const rx = 8 + f * 6, ry = 3 + f * 1.5;
  for (let a = 0; a < 48; a++) {
    const t = (a / 48) * Math.PI * 2;
    px(g, Math.round(22 + Math.cos(t) * rx), Math.round(7 + Math.sin(t) * ry), a % 3 ? 'x' : 'j');
  }
  for (let i = 0; i < 6; i++) rect(g, 22 + (i - 3) * (3 + f * 2), 4 - f - (i % 2), 2, 2, 'j');
  outline(g, 'q');
  return toRows(g);
});

/** Salpicadura roja del golpe abierto, 3 frames de 14×14. */
export const SALPICADURA: string[][] = cada(3, f => {
  const g = grid(14, 14);
  const r = 2 + f * 2;
  ellipse(g, 7, 7, r, r, f === 2 ? 'd' : 'e');
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2;
    px(g, Math.round(7 + Math.cos(t) * (r + 2)), Math.round(7 + Math.sin(t) * (r + 2)), 'd');
  }
  if (f === 2) ellipse(g, 7, 7, 1.5, 1.5, '.');
  return toRows(g);
});

/** Mechón gris del golpe en la piel, 2 frames de 10×10. */
export const MECHON: string[][] = cada(2, f => {
  const g = grid(10, 10);
  for (const [x, y] of f === 0 ? [[4, 5], [5, 4], [6, 6], [3, 3]] : [[2, 3], [7, 2], [8, 7], [5, 8], [3, 7]]) rect(g, x, y, 2, 1, f ? 'a' : 'i');
  return toRows(g);
});

/** Vaho del resoplido, 2 frames de 10×8 (en la furia se tiñe de `e`). */
export const VAHO: string[][] = cada(2, f => {
  const g = grid(10, 8);
  ellipse(g, 3 + f * 2, 5 - f, 2.5, 1.8, 'x');
  ellipse(g, 6 + f * 2, 3 - f, 2, 1.5, 'a');
  return toRows(g);
});

/** Estrellas del aturdimiento, 2 frames de 22×8: tres estrellas que giran sobre la cabeza. */
export const ESTRELLAS: string[][] = cada(2, f => {
  const g = grid(22, 8);
  const xs = f ? [2, 9, 16] : [4, 11, 18];
  xs.forEach((x, i) => { const y = (i + f) % 2 ? 1 : 4; px(g, x, y, 'y'); px(g, x - 1, y, 'o'); px(g, x + 1, y, 'o'); px(g, x, y - 1, 'o'); px(g, x, y + 1, 'o'); });
  return toRows(g);
});

/** Ondas de rugido hacia la derecha, 2 frames de 26×22: tres arcos que se alejan de la boca. */
export const ONDAS_RUGIDO: string[][] = cada(2, f => {
  const g = grid(26, 22);
  for (let k = 0; k < 3; k++) {
    const r = 5 + k * 5 + f * 2, a = 0.9 - k * 0.1;
    for (let i = 0; i <= 18; i++) {
      const t = -a + (2 * a * i) / 18;
      px(g, Math.round(2 + Math.cos(t) * r), Math.round(11 + Math.sin(t) * r * 1.2), k === 0 ? 'x' : 'a');
    }
  }
  return toRows(g);
});

/** Gota de sangre en la nieve (cojera), 1 frame de 3×3. */
export const GOTA: string[][] = [['.d.', 'ded', '.d.']];

/** Montón de carne de oso, 14×10. */
export const MONTON_CARNE: string[][] = (() => {
  const g: Grid = grid(14, 10);
  ellipse(g, 5, 6, 4.5, 3, 'e');
  ellipse(g, 9.5, 5.5, 4, 3, 'e');
  ellipse(g, 7, 3.5, 3.5, 2.5, 'o');
  rect(g, 3, 6, 4, 1, 'd'); rect(g, 8, 6, 4, 1, 'd');
  linea(g, 10, 2, 12, 0, 1, 'w');
  px(g, 4, 5, 'w'); px(g, 11, 4, 'w');
  outline(g, 'k');
  return [toRows(g)];
})();
