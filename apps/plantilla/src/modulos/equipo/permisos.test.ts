import { describe, expect, it } from 'vitest';
import { puede } from './permisos';

describe('los permisos', () => {
  it('cada rol hace lo suyo', () => {
    expect(puede({ rol: 'dueno' }, 'equipo')).toBe(true);
    expect(puede({ rol: 'ventas' }, 'equipo')).toBe(false);
    expect(puede({ rol: 'bodega' }, 'datos')).toBe(false);
    expect(puede({ rol: 'lectura' }, 'pedidos')).toBe(false);
    expect(puede({ rol: 'lectura', precios: 1 }, 'productos')).toBe(true);
    expect(puede({ rol: 'inventado' }, 'visitas')).toBe(false);
    expect(puede(null, 'visitas')).toBe(false);
  });
});
