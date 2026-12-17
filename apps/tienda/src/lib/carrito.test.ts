import { describe, expect, test } from 'vitest';
import { agregar, ahorro, articulos, cambiar, reconciliar, subtotal, type Linea, type ProductoCatalogo } from './carrito';

const linea = (x: Partial<Linea> = {}): Linea => ({
  slug: 'especiero', unidades: 1, cantidad: 1, nombre: 'Especiero', foto: '/e.svg', fondo: '#fff', precio: 89900, ...x,
});

const producto = (x: Partial<ProductoCatalogo> = {}): ProductoCatalogo => ({
  slug: 'especiero', nombre: 'Especiero', foto: '/e.svg', fondo: '#fff', disponible: true,
  packs: [{ unidades: 1, precio: 89900 }, { unidades: 2, precio: 149900 }], ...x,
});

describe('carrito', () => {
  test('el mismo pack dos veces suma en una sola línea', () => {
    const c = agregar(agregar([], linea()), linea());
    expect(c).toHaveLength(1);
    expect(articulos(c)).toBe(2);
    expect(subtotal(c)).toBe(179800);
  });

  test('un pack distinto va en otra línea', () => {
    const c = agregar(agregar([], linea()), linea({ unidades: 2, precio: 149900 }));
    expect(c).toHaveLength(2);
    expect(subtotal(c)).toBe(239800);
  });

  test('bajar a cero lo quita', () => {
    expect(cambiar([linea()], 'especiero', 1, 0)).toEqual([]);
  });

  test('no pasa de 9', () => {
    expect(cambiar([linea()], 'especiero', 1, 50)[0].cantidad).toBe(9);
    expect(agregar([linea({ cantidad: 9 })], linea())[0].cantidad).toBe(9);
  });
});

describe('ahorro del pack', () => {
  test('dos por 149.900 ahorra 29.900 frente a dos de 89.900', () => {
    const { packs } = producto();
    expect(ahorro(packs, packs[1])).toBe(29900);
    expect(ahorro(packs, packs[0])).toBe(0);
  });

  test('funciona si el pack más pequeño trae varias unidades', () => {
    const packs = [{ unidades: 6, precio: 129900 }, { unidades: 12, precio: 219900 }];
    expect(ahorro(packs, packs[1])).toBe(39900);
  });
});

describe('carrito guardado hace días', () => {
  test('actualiza el precio y avisa', () => {
    const r = reconciliar([linea({ precio: 50000 })], [producto()]);
    expect(r.lineas[0].precio).toBe(89900);
    expect(r.avisos).toEqual(['El precio de Especiero cambió.']);
  });

  test('saca lo agotado', () => {
    const r = reconciliar([linea()], [producto({ disponible: false })]);
    expect(r.lineas).toEqual([]);
    expect(r.avisos[0]).toContain('se agotó');
  });

  test('saca el producto que ya no existe', () => {
    expect(reconciliar([linea({ slug: 'viejo' })], [producto()]).lineas).toEqual([]);
  });

  test('si nada cambió, no avisa nada', () => {
    expect(reconciliar([linea()], [producto()]).avisos).toEqual([]);
  });
});
