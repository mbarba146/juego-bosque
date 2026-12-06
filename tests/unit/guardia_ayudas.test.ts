// La guardia del CI (scripts/guardia-ayudas.mjs): saca del código las ayudas de pruebas y las busca en el build.
import { describe, expect, it } from 'vitest';
import hook from '../../src/hook.ts?raw';
import main from '../../src/main.ts?raw';
import panel from '../../src/cinematica/revision/panel.ts?raw';
import { buscar, nombresDe } from '../../scripts/guardia-ayudas.mjs';

const nombres: string[] = nombresDe([hook, main, panel]);

describe('guardia de ayudas de pruebas', () => {
  it('saca del código todas las ayudas, también __texturas y las del panel', () => {
    for (const n of ['__vencerJefe', '__colocar', '__vidaOso', '__racha', '__pelicula', '__texturas', '__listo', '__error', '__cine', '__planos']) {
      expect(nombres).toContain(n);
    }
  });
  it('detecta una ayuda que se coló en un archivo del build', () => {
    const archivos = [{ ruta: 'assets/a.js', texto: 'x={__texturas(){return 1}}' }, { ruta: 'assets/b.js', texto: 'nada' }];
    expect(buscar(nombres, archivos)).toEqual(['assets/a.js: __texturas']);
  });
  it('no confunde nombres legítimos del juego o de Phaser con ayudas', () => {
    const archivos = [{ ruta: 'assets/c.js', texto: 'k="__arena";o.__proto__;P.__BASE;__WHITE;s.__listos=1;__coloca' }];
    expect(buscar(nombres, archivos)).toEqual([]);
  });
  it('falla si no encuentra ninguna ayuda en las fuentes (nunca pasa en vacío)', () => {
    expect(() => nombresDe(['const a = 1;'])).toThrow(/no se encontró/);
  });
});
