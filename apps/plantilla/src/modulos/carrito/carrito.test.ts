import { describe, expect, test } from 'vitest';
import { agregar, ahorro, articulos, cambiar, cargaDe, etiqueta, llevaAlcohol, reconciliar, subtotal, type Linea, type ProductoCatalogo } from './carrito';

const linea = (x: Partial<Linea> = {}): Linea => ({
  slug: 'helado',
  presentacion: '500 g',
  cantidad: 1,
  nombre: 'Helado',
  foto: '/b.svg',
  fondo: '#fff',
  precio: 7000,
  pesoGramos: 515,
  conservacion: 'congelado',
  soloMayores: false,
  ...x,
});

const helado = (x: Partial<ProductoCatalogo> = {}): ProductoCatalogo => ({
  slug: 'helado',
  nombre: 'Helado',
  foto: '/b.svg',
  fondo: '#fff',
  disponible: true,
  conservacion: 'congelado',
  soloMayores: false,
  presentaciones: [
    { etiqueta: '250 g', contenido: 250, unidad: 'g', precio: 4000, pesoGramos: 260 },
    { etiqueta: '500 g', contenido: 500, unidad: 'g', precio: 7000, pesoGramos: 515 },
    { etiqueta: '1 kg', contenido: 1000, unidad: 'g', precio: 13500, pesoGramos: 1025 },
  ],
  ...x,
});

const delantal: ProductoCatalogo = {
  slug: 'delantal',
  nombre: 'Delantal',
  foto: '/d.svg',
  fondo: '#fff',
  disponible: true,
  conservacion: 'seco',
  soloMayores: false,
  presentaciones: ['S', 'M', 'L'].map((t) => ({ etiqueta: `Talla ${t}`, contenido: 1, unidad: 'unidad' as const, precio: 38000, pesoGramos: 300 })),
};

describe('carrito', () => {
  test('la misma presentación dos veces suma en una sola línea', () => {
    const c = agregar(agregar([], linea()), linea());
    expect(c).toHaveLength(1);
    expect(articulos(c)).toBe(2);
    expect(subtotal(c)).toBe(14000);
  });

  test('otra presentación del mismo producto va en otra línea', () => {
    const c = agregar(agregar([], linea()), linea({ presentacion: '1 kg', precio: 13500, pesoGramos: 1025 }));
    expect(c).toHaveLength(2);
    expect(subtotal(c)).toBe(20500);
  });

  test('cada talla va en su línea', () => {
    const talla = (t: string) => linea({ slug: 'delantal', presentacion: `Talla ${t}`, precio: 38000, conservacion: 'seco' });
    const c = agregar(agregar(agregar([], talla('S')), talla('M')), talla('S'));
    expect(c.map((l) => [l.presentacion, l.cantidad])).toEqual([
      ['Talla S', 2],
      ['Talla M', 1],
    ]);
  });

  test('bajar a cero lo quita y no pasa de 200', () => {
    expect(cambiar([linea()], 'helado', '500 g', 0)).toEqual([]);
    expect(cambiar([linea()], 'helado', '500 g', 50)[0].cantidad).toBe(50);
    expect(cambiar([linea()], 'helado', '500 g', 500)[0].cantidad).toBe(200);
    expect(agregar([linea({ cantidad: 200 })], linea())[0].cantidad).toBe(200);
  });

  test('sabe si lleva algo para mayores', () => {
    expect(llevaAlcohol([linea()])).toBe(false);
    expect(llevaAlcohol([linea(), linea({ slug: 'cerveza', soloMayores: true, conservacion: 'alcohol' })])).toBe(true);
  });
});

describe('presentaciones', () => {
  test('por peso y por volumen: 1000 g se escribe 1 kg y 1000 ml, 1 l', () => {
    expect(etiqueta(1000, 'g')).toBe('1 kg');
    expect(etiqueta(250, 'g')).toBe('250 g');
    expect(etiqueta(750, 'ml')).toBe('750 ml');
    expect(etiqueta(2000, 'ml')).toBe('2 l');
  });

  test('por unidades, en singular o plural', () => {
    expect(etiqueta(1, 'unidad')).toBe('1 unidad');
    expect(etiqueta(3, 'unidad')).toBe('3 unidades');
  });

  test('con nombre propio, el nombre manda', () => {
    expect(etiqueta(1, 'unidad', 'Talla M')).toBe('Talla M');
    expect(etiqueta(1980, 'ml', '6 botellas de 330 ml')).toBe('6 botellas de 330 ml');
  });

  test('el kilo ahorra frente a cuatro de 250 g', () => {
    const { presentaciones } = helado();
    expect(ahorro(presentaciones, presentaciones[2])).toBe(2500);
    expect(ahorro(presentaciones, presentaciones[0])).toBe(0);
  });

  test('las tallas no ahorran: tienen el mismo contenido', () => {
    expect(delantal.presentaciones.map((p) => ahorro(delantal.presentaciones, p))).toEqual([0, 0, 0]);
  });

  test('no se compara lo que se mide distinto', () => {
    const mezcla = [
      { etiqueta: '250 g', contenido: 250, unidad: 'g' as const, precio: 4000, pesoGramos: 260 },
      { etiqueta: '1000 ml', contenido: 1000, unidad: 'ml' as const, precio: 5000, pesoGramos: 1100 },
    ];
    expect(ahorro(mezcla, mezcla[1])).toBe(0);
  });
});

describe('peso para el envío', () => {
  test('separa lo congelado de lo seco, con el empaque', () => {
    const carga = cargaDe([
      linea({ cantidad: 2, pesoGramos: 1025 }),
      linea({ slug: 'cerveza', conservacion: 'alcohol', pesoGramos: 1350 }),
      linea({ slug: 'canasto', conservacion: 'seco', pesoGramos: 65, cantidad: 3 }),
    ]);
    expect(carga).toEqual({ kilosCongelados: 2.05, kilosSecos: 1.545 });
  });
});

describe('carrito guardado hace días', () => {
  test('actualiza el precio y avisa', () => {
    const r = reconciliar([linea({ precio: 5000 })], [helado()]);
    expect(r.lineas[0].precio).toBe(7000);
    expect(r.avisos).toEqual(['El precio de Helado de 500 g cambió.']);
  });

  test('saca lo agotado y la presentación que ya no existe', () => {
    expect(reconciliar([linea()], [helado({ disponible: false })]).lineas).toEqual([]);
    expect(reconciliar([linea({ presentacion: '2 kg' })], [helado()]).lineas).toEqual([]);
  });

  test('reconoce las presentaciones con nombre', () => {
    const talla = linea({ slug: 'delantal', presentacion: 'Talla M', precio: 38000, conservacion: 'seco', pesoGramos: 300 });
    expect(reconciliar([talla], [delantal]).lineas).toHaveLength(1);
    expect(reconciliar([{ ...talla, presentacion: 'Talla XL' }], [delantal]).lineas).toEqual([]);
  });

  test('si nada cambió, no avisa nada', () => {
    expect(reconciliar([linea()], [helado()]).avisos).toEqual([]);
  });
});
