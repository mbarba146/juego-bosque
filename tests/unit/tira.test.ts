// Tira de la tienda (plan-v3 §1b): resumenTienda. Cada prueba arma una fila a mano.
import { describe, expect, it } from 'vitest';
import { currentReserve } from '../../src/game/mostrador';
import { resumenTienda } from '../../src/game/tira';
import { bought, data, emptyState, waiting } from './ayuda';

describe('resumenTienda', () => {
  it('con la fila vacía no falta nada y el nivel es ok', () => {
    const r = resumenTienda(emptyState(), data);
    expect(r).toEqual({ fila: 0, falta: { firewood: 0, meat: 0 }, nivel: 'ok' });
  });

  it('pide 5 de leña con 2 en el almacén: faltan 3', () => {
    const s = emptyState();
    s.stock.wood = 2;
    waiting(s, 0, 'firewood', 5);
    const r = resumenTienda(s, data);
    expect(r.fila).toBe(1);
    expect(r.falta).toEqual({ firewood: 3, meat: 0 });
    expect(r.nivel).toBe('falta');
  });

  it('con existencias de sobra el nivel es ok aunque haya fila', () => {
    const s = emptyState();
    s.stock.wood = 9;
    waiting(s, 0, 'firewood', 5);
    expect(resumenTienda(s, data).nivel).toBe('ok');
  });

  it('lo apartado no cuenta como vendible', () => {
    const s = emptyState();
    bought(s, ['hacha_hierro']);
    s.coins = 10000; // con las monedas juntas, el camino de la zona 2 aparta su leña
    const apartada = currentReserve(s, data).anyFirewood + Object.values(currentReserve(s, data).specific).reduce((a, b) => a + b, 0);
    expect(apartada).toBeGreaterThan(0);
    s.stock.wood = apartada;
    waiting(s, 0, 'firewood', 2);
    const r = resumenTienda(s, data);
    expect(r.falta.firewood).toBe(2);
    expect(r.nivel).toBe('falta');
  });

  it('un cliente a medio atender solo pide lo que le falta', () => {
    const s = emptyState();
    s.stock.wood = 1;
    const c = waiting(s, 0, 'firewood', 4);
    c.served = 2;
    expect(resumenTienda(s, data).falta.firewood).toBe(1);
  });

  it('la clienta que no pide no suma a la fila ni a lo que falta', () => {
    const s = emptyState();
    const c = waiting(s, 0, 'firewood', 0);
    c.scarf = true;
    waiting(s, 1, 'meat', 3);
    const r = resumenTienda(s, data);
    expect(r.fila).toBe(1);
    expect(r.falta).toEqual({ firewood: 0, meat: 3 });
  });

  it('los clientes que ya se van no cuentan', () => {
    const s = emptyState();
    waiting(s, 0, 'meat', 3).phase = 'leaving';
    expect(resumenTienda(s, data).fila).toBe(0);
  });

  it('los tres umbrales: falta, urge bajo 50 % y critico bajo 25 %', () => {
    const s = emptyState();
    const c = waiting(s, 0, 'meat', 2);
    c.patience = c.patienceMax * 0.6;
    expect(resumenTienda(s, data).nivel).toBe('falta');
    c.patience = c.patienceMax * 0.49;
    expect(resumenTienda(s, data).nivel).toBe('urge');
    c.patience = c.patienceMax * 0.24;
    expect(resumenTienda(s, data).nivel).toBe('critico');
  });

  it('la prisa de un cliente cuyo pedido sí hay no enciende la tira', () => {
    const s = emptyState();
    s.stock.wood = 5;
    const apurado = waiting(s, 0, 'firewood', 2);
    apurado.patience = apurado.patienceMax * 0.1;
    waiting(s, 1, 'meat', 2); // este sí falta, con paciencia llena
    expect(resumenTienda(s, data).nivel).toBe('falta');
  });
});
