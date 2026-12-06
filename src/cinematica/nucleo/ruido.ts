// Azar y suavizados deterministas: todo es función de sus argumentos (tecnica-cinematica.md §3).

/** Número estable en [0, 1) para (semilla, i). Sirve para partículas: posición = f(semilla, índice). */
export function azar(semilla: number, i: number): number {
  let h = (Math.imul(semilla | 0, 0x9e3779b1) ^ Math.imul(i | 0, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Entero estable en [0, n). */
export function azarEntero(semilla: number, i: number, n: number): number {
  return Math.floor(azar(semilla, i) * n);
}

/** 0..1 → 0..1 con arranque y frenado suaves (smoothstep). Recorta fuera de rango. */
export function suave(p: number): number {
  const x = p <= 0 ? 0 : p >= 1 ? 1 : p;
  return x * x * (3 - 2 * x);
}

/** 0 → 1 → 0: entra suave durante `entrada` (fracción), se sostiene y sale suave durante `salida`. */
export function entraSale(p: number, entrada = 0.25, salida = entrada): number {
  if (p <= 0 || p >= 1) return 0;
  if (p < entrada) return suave(p / entrada);
  if (p > 1 - salida) return suave((1 - p) / salida);
  return 1;
}

/** Ruido continuo en [0, 1): interpola suave entre valores de `azar` en t entero. `t` en la unidad que quieras. */
export function ruido1(semilla: number, t: number): number {
  const i = Math.floor(t);
  const a = azar(semilla, i);
  return a + (azar(semilla, i + 1) - a) * suave(t - i);
}

/** Cuadro de un ciclo: con `ms` por cuadro y `n` cuadros, devuelve 0..n−1 (también con t negativo). */
export function paso(t: number, ms: number, n: number): number {
  const c = Math.floor(t / ms) % n;
  return c < 0 ? c + n : c;
}

/** Avance de t entre a y b, recortado a 0..1. `entre(t, 500, 1500)` vale 0 antes de 500 y 1 después de 1500. */
export function entre(t: number, a: number, b: number): number {
  if (b <= a) return t >= b ? 1 : 0;
  const p = (t - a) / (b - a);
  return p <= 0 ? 0 : p >= 1 ? 1 : p;
}

/** Mezcla lineal redondeada a píxel entero. */
export function mezcla(a: number, b: number, p: number): number {
  return Math.round(a + (b - a) * p);
}
