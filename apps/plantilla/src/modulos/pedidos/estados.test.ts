import { describe, expect, it } from 'vitest';
import { permisosDe } from '../equipo';
import { efectoDeCambio, puedeCambiar, saludar, sePuedeCancelar } from './estados';

describe('los estados de un pedido', () => {
  it('bodega solo mueve la preparación, el envío y la entrega', () => {
    const bodega = permisosDe({ rol: 'bodega' });
    const ventas = permisosDe({ rol: 'ventas' });
    expect(puedeCambiar('pagado', 'preparacion', bodega)).toBeNull();
    expect(puedeCambiar('nuevo', 'confirmado', bodega)).toMatch(/rol/);
    expect(puedeCambiar('nuevo', 'confirmado', ventas)).toBeNull();
    expect(puedeCambiar('nuevo', 'entregado', ventas)).toMatch(/no se puede/);
    expect(puedeCambiar('cancelado', 'nuevo', ventas)).toMatch(/no se puede/);
    expect(sePuedeCancelar('enviado')).toBe(false);
    expect(sePuedeCancelar('pagado')).toBe(true);
  });

  it('cada cambio de estado tiene su efecto en el inventario', () => {
    expect(efectoDeCambio('nuevo', 'confirmado')).toBe('reservar');
    expect(efectoDeCambio('nuevo', 'cancelado')).toBe(null);
    expect(efectoDeCambio('confirmado', 'pagado')).toBe(null);
    expect(efectoDeCambio('preparacion', 'enviado')).toBe('sacar');
    expect(efectoDeCambio('pagado', 'cancelado')).toBe('liberar');
    expect(efectoDeCambio('preparacion', 'devuelto')).toBe('liberar');
    expect(efectoDeCambio('entregado', 'devuelto')).toBe(null);
    expect(efectoDeCambio('entregado', 'devuelto', true)).toBe('devolver');
  });

  it('saluda por el primer nombre y sin nombre también', () => {
    expect(saludar('Ana María Rojas', 'pedido 261212-AB12')).toBe('Hola Ana, te escribimos de Tienda de muestra por tu pedido 261212-AB12.');
    expect(saludar(null, 'solicitud PQR-1')).toBe('Hola, te escribimos de Tienda de muestra por tu solicitud PQR-1.');
  });
});
