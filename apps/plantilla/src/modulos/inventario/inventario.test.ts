import { describe, expect, it } from 'vitest';
import { ajustarLd, ajustarXml, aplicar } from '../catalogo';
import { reconciliar, type Linea, type ProductoCatalogo } from '../carrito';
import {
  agruparLineas,
  ajustesConInventario,
  alertas,
  estadoInventario,
  faltantes,
  leerCsvInventario,
  leerFecha,
  limpiarEntrada,
  planDeMovimientos,
  repartirLotes,
  type DatosDelPedido,
} from './inventario';
import { puede } from '../equipo';

const helado: ProductoCatalogo = {
  slug: 'helado',
  nombre: 'Helado artesanal',
  foto: '/bolsa.svg',
  fondo: '#000',
  disponible: true,
  conservacion: 'congelado',
  soloMayores: false,
  presentaciones: [
    { etiqueta: '250 g', contenido: 250, unidad: 'g', precio: 4000, pesoGramos: 260 },
    { etiqueta: '500 g', contenido: 500, unidad: 'g', precio: 7000, pesoGramos: 515 },
    { etiqueta: '1 kg', contenido: 1000, unidad: 'g', precio: 13500, pesoGramos: 1025 },
  ],
};
const licor: ProductoCatalogo = {
  ...helado,
  slug: 'licor',
  nombre: 'Licor artesanal',
  conservacion: 'alcohol',
  soloMayores: true,
  presentaciones: [{ etiqueta: '750 ml', contenido: 750, unidad: 'ml', precio: 45000, pesoGramos: 1300 }],
};
const catalogo = [helado, licor];

describe('estado del inventario', () => {
  const controles = [
    { slug: 'helado', etiqueta: '1 kg', activo: 1, umbral: null },
    { slug: 'helado', etiqueta: '500 g', activo: 1, umbral: 2 },
    { slug: 'licor', etiqueta: '750 ml', activo: 0, umbral: null },
  ];
  const existencias = [
    { slug: 'helado', etiqueta: '1 kg', existencias: 30, reservado: 26 },
    { slug: 'helado', etiqueta: '500 g', existencias: 3, reservado: 3 },
    { slug: 'licor', etiqueta: '750 ml', existencias: 0, reservado: 0 },
  ];
  const estados = estadoInventario(controles, existencias, 5);

  it('solo trae las presentaciones que se controlan', () => {
    expect(estados.map((e) => e.etiqueta)).toEqual(['1 kg', '500 g']);
  });
  it('disponible es lo que hay menos lo apartado, y marca bajo y agotado', () => {
    expect(estados[0]).toMatchObject({ disponible: 4, bajo: true, agotado: false, umbral: 5 });
    expect(estados[1]).toMatchObject({ disponible: 0, agotado: true, bajo: false, umbral: 2 });
  });
  it('una presentación controlada sin movimientos queda agotada', () => {
    const [e] = estadoInventario([{ slug: 'helado', etiqueta: '250 g', activo: 1, umbral: null }], [], 5);
    expect(e).toMatchObject({ existencias: 0, disponible: 0, agotado: true });
  });
  it('avisa cuando salió más de lo que había', () => {
    const [e] = estadoInventario(
      [{ slug: 'helado', etiqueta: '250 g', activo: 1, umbral: null }],
      [{ slug: 'helado', etiqueta: '250 g', existencias: -2, reservado: 0 }],
      5,
    );
    expect(e.negativo).toBe(true);
  });
});

describe('la tienda con el inventario', () => {
  const estados = estadoInventario(
    [
      { slug: 'helado', etiqueta: '1 kg', activo: 1, umbral: null },
      { slug: 'helado', etiqueta: '500 g', activo: 1, umbral: null },
    ],
    [
      { slug: 'helado', etiqueta: '1 kg', existencias: 7, reservado: 3 },
      { slug: 'helado', etiqueta: '500 g', existencias: 2, reservado: 2 },
    ],
    5,
  );

  it('agota sola la presentación sin disponible y pone el tope a las demás', () => {
    const a = ajustesConInventario({}, estados, false);
    const hoy = aplicar(helado, a.helado);
    expect(hoy.presentaciones.map((x) => x.etiqueta)).toEqual(['250 g', '1 kg']);
    expect(hoy.presentaciones.find((x) => x.etiqueta === '1 kg')?.maximo).toBe(4);
    expect(hoy.presentaciones.find((x) => x.etiqueta === '250 g')?.maximo).toBeUndefined();
    expect(hoy.presentaciones.some((x) => x.pocas)).toBe(false);
  });
  it('respeta lo del panel: precios y agotados manuales siguen', () => {
    const a = ajustesConInventario({ helado: { precios: { '1 kg': 14000 }, agotadas: ['250 g'] } }, estados, false);
    const hoy = aplicar(helado, a.helado);
    expect(hoy.presentaciones).toHaveLength(1);
    expect(hoy.presentaciones[0]).toMatchObject({ etiqueta: '1 kg', precio: 14000, maximo: 4 });
  });
  it('«Últimas unidades» solo si la tienda lo muestra y es verdad', () => {
    const hoy = aplicar(helado, ajustesConInventario({}, estados, true).helado);
    expect(hoy.presentaciones.find((x) => x.etiqueta === '1 kg')?.pocas).toBe(true);
  });
  it('sin presentaciones controladas no cambia nada', () => {
    const ajustes = { helado: { precios: { '1 kg': 14000 } } };
    expect(ajustesConInventario(ajustes, [], true)).toBe(ajustes);
  });
  it('si se agotan todas, el producto queda agotado', () => {
    const todas = estadoInventario(
      helado.presentaciones.map((x) => ({ slug: 'helado', etiqueta: x.etiqueta, activo: 1, umbral: null })),
      [],
      5,
    );
    expect(aplicar(helado, ajustesConInventario({}, todas, false).helado).disponible).toBe(false);
  });
  it('lo agotado llega a los datos de Google y al catálogo de Meta', () => {
    const a = ajustesConInventario({}, estados, false);
    const ld = JSON.stringify({
      '@type': 'Product',
      sku: 'helado',
      offers: helado.presentaciones.map((x) => ({ name: x.etiqueta, price: x.precio, availability: 'https://schema.org/InStock' })),
    });
    const offers = JSON.parse(ajustarLd(ld, catalogo, a)).offers;
    expect(offers.map((o: { availability: string }) => o.availability.split('/').pop())).toEqual(['InStock', 'OutOfStock', 'InStock']);
    const xml = '<item><g:id>helado-500</g:id><g:price>7000 COP</g:price><g:availability>in_stock</g:availability></item>';
    expect(ajustarXml(xml, catalogo, a)).toContain('<g:availability>out_of_stock</g:availability>');
  });
  it('el carrito baja la cantidad a lo que hay, con un aviso', () => {
    const linea: Linea = {
      slug: 'helado',
      presentacion: '1 kg',
      cantidad: 10,
      nombre: 'Helado artesanal',
      foto: '',
      fondo: '',
      precio: 13500,
      pesoGramos: 1025,
      conservacion: 'congelado',
      soloMayores: false,
    };
    const hoy = aplicar(helado, ajustesConInventario({}, estados, false).helado);
    const r = reconciliar([linea], [hoy]);
    expect(r.lineas[0].cantidad).toBe(4);
    expect(r.avisos[0]).toContain('Por ahora tenemos 4');
  });
});

describe('lotes', () => {
  const lotes = [
    { lote: 'B', vence: '2027-06-30', cantidad: 10, desde: 2 },
    { lote: null, vence: null, cantidad: 5, desde: 0 },
    { lote: 'A', vence: '2027-03-31', cantidad: 3, desde: 1 },
    { lote: 'C', vence: null, cantidad: 4, desde: 3 },
    { lote: 'D', vence: '2027-01-01', cantidad: 0, desde: 4 },
  ];
  it('sale primero el que vence antes, luego los sin fecha y al final lo que entró sin lote', () => {
    expect(repartirLotes(lotes, 20)).toEqual([
      { lote: 'A', cantidad: 3 },
      { lote: 'B', cantidad: 10 },
      { lote: 'C', cantidad: 4 },
      { lote: null, cantidad: 3 },
    ]);
  });
  it('si no alcanza, lo que falta sale sin lote', () => {
    expect(repartirLotes([{ lote: 'A', vence: null, cantidad: 2, desde: 0 }], 5)).toEqual([
      { lote: 'A', cantidad: 2 },
      { lote: null, cantidad: 3 },
    ]);
  });
});

describe('los pedidos y el inventario', () => {
  const lineas = agruparLineas([
    { slug: 'helado', presentacion: '1 kg', cantidad: 2, nombre: 'Helado' },
    { slug: 'helado', presentacion: '1 kg', cantidad: 1, nombre: 'Helado' },
    { slug: 'licor', presentacion: '750 ml', cantidad: 1, nombre: 'Licor' },
  ]);
  const vacio: DatosDelPedido = { controladas: new Set(['helado|1 kg']), reservado: {}, salidas: {}, lotes: {} };

  it('junta las líneas repetidas', () => {
    expect(lineas).toEqual([
      { slug: 'helado', etiqueta: '1 kg', cantidad: 3, nombre: 'Helado' },
      { slug: 'licor', etiqueta: '750 ml', cantidad: 1, nombre: 'Licor' },
    ]);
  });
  it('confirmar aparta solo lo que se controla', () => {
    expect(planDeMovimientos('reservar', lineas, vacio)).toEqual([
      { slug: 'helado', etiqueta: '1 kg', tipo: 'reserva', dExistencias: 0, dReservado: 3, lote: null },
    ]);
  });
  it('enviar vuelve salida lo apartado, por lotes', () => {
    const d = {
      ...vacio,
      reservado: { 'helado|1 kg': 3 },
      lotes: {
        'helado|1 kg': [
          { lote: 'A', vence: '2027-01-01', cantidad: 2, desde: 0 },
          { lote: 'B', vence: '2027-05-01', cantidad: 9, desde: 1 },
        ],
      },
    };
    expect(planDeMovimientos('sacar', lineas, d)).toEqual([
      { slug: 'helado', etiqueta: '1 kg', tipo: 'salida', dExistencias: -2, dReservado: -3, lote: 'A' },
      { slug: 'helado', etiqueta: '1 kg', tipo: 'salida', dExistencias: -1, dReservado: 0, lote: 'B' },
    ]);
  });
  it('un pedido confirmado antes del inventario descuenta al salir, sin apartado', () => {
    const d = { ...vacio, lotes: { 'helado|1 kg': [{ lote: null, vence: null, cantidad: 10, desde: 0 }] } };
    expect(planDeMovimientos('sacar', lineas, d)).toEqual([{ slug: 'helado', etiqueta: '1 kg', tipo: 'salida', dExistencias: -3, dReservado: 0, lote: null }]);
  });
  it('si dejó de controlarse, al salir solo libera lo apartado', () => {
    const d = { ...vacio, controladas: new Set<string>(), reservado: { 'helado|1 kg': 3 } };
    expect(planDeMovimientos('sacar', lineas, d)).toEqual([
      { slug: 'helado', etiqueta: '1 kg', tipo: 'liberacion', dExistencias: 0, dReservado: -3, lote: null },
    ]);
  });
  it('cancelar libera lo apartado; sin apartado no hace nada', () => {
    expect(planDeMovimientos('liberar', lineas, { ...vacio, reservado: { 'helado|1 kg': 3 } })).toEqual([
      { slug: 'helado', etiqueta: '1 kg', tipo: 'liberacion', dExistencias: 0, dReservado: -3, lote: null },
    ]);
    expect(planDeMovimientos('liberar', lineas, vacio)).toEqual([]);
  });
  it('lo que vuelve en buen estado entra a los mismos lotes', () => {
    const d = {
      ...vacio,
      salidas: {
        'helado|1 kg': [
          { lote: 'A', cantidad: 2 },
          { lote: 'B', cantidad: 1 },
        ],
      },
    };
    expect(planDeMovimientos('devolver', lineas, d).map((m) => [m.tipo, m.lote, m.dExistencias])).toEqual([
      ['devolucion', 'A', 2],
      ['devolucion', 'B', 1],
    ]);
  });
  it('dice qué falta para confirmar', () => {
    const estados = estadoInventario(
      [{ slug: 'helado', etiqueta: '1 kg', activo: 1, umbral: null }],
      [{ slug: 'helado', etiqueta: '1 kg', existencias: 1, reservado: 0 }],
      5,
    );
    expect(faltantes(lineas, estados)).toEqual(['Helado de 1 kg: pide 3 y hay 1 disponible.']);
  });
});

describe('lo que se escribe en el panel', () => {
  it('lee fechas en los dos formatos y rechaza las que no existen', () => {
    expect(leerFecha('2027-03-31')).toBe('2027-03-31');
    expect(leerFecha('31/03/2027')).toBe('2027-03-31');
    expect(leerFecha('31-3-2027')).toBe('2027-03-31');
    expect(leerFecha('31/02/2027')).toBe(null);
    expect(leerFecha('mañana')).toBe(null);
  });
  it('revisa una entrada', () => {
    expect(limpiarEntrada({ slug: 'helado', etiqueta: '1 kg', cantidad: 20, lote: 'L-1', vence: '30/06/2027', costo: 9000 }, catalogo, true)).toEqual({
      entrada: { slug: 'helado', etiqueta: '1 kg', cantidad: 20, lote: 'L-1', vence: '2027-06-30', costo: 9000, nota: null },
    });
    expect(limpiarEntrada({ slug: 'helado', etiqueta: '2 kg', cantidad: 1 }, catalogo, true)).toHaveProperty('error');
    expect(limpiarEntrada({ slug: 'helado', etiqueta: '1 kg', cantidad: 0 }, catalogo, true)).toHaveProperty('error');
    expect(limpiarEntrada({ slug: 'helado', etiqueta: '1 kg', cantidad: 2.5 }, catalogo, true)).toHaveProperty('error');
    expect(limpiarEntrada({ slug: 'helado', etiqueta: '1 kg', cantidad: 1, lote: '<script>' }, catalogo, true)).toHaveProperty('error');
    expect(limpiarEntrada({ slug: 'helado', etiqueta: '1 kg', cantidad: 1, lote: 'L-1', vence: '2027-01-01' }, catalogo, false)).toMatchObject({
      entrada: { lote: null, vence: null },
    });
  });
  it('lee un CSV con encabezado en otro orden, punto y coma y nombres aproximados', () => {
    const r = leerCsvInventario('Cantidad;Producto;Presentación;Vencimiento;Lote\n120;Helado;1kg;30/06/2027;L-12\n5;licor;750 ml;;\n3;Helado;2 kg;;', catalogo);
    expect(r.filas).toEqual([
      { slug: 'helado', etiqueta: '1 kg', cantidad: 120, lote: 'L-12', vence: '2027-06-30', costo: null, nota: null, fila: 2 },
      { slug: 'licor', etiqueta: '750 ml', cantidad: 5, lote: null, vence: null, costo: null, nota: null, fila: 3 },
    ]);
    expect(r.errores).toEqual(['Fila 4: no encontré «Helado 2 kg».']);
  });
  it('lee un CSV sin encabezado, con comas y presentaciones en gramos', () => {
    const r = leerCsvInventario('helado,1000 g,10,L-1,2027-01-31,$9.000\nhelado,500g,doce', catalogo);
    expect(r.filas[0]).toMatchObject({ etiqueta: '1 kg', cantidad: 10, costo: 9000, vence: '2027-01-31' });
    expect(r.errores).toEqual(['Fila 2: la cantidad «doce» no es válida.']);
  });
});

describe('alertas y permisos', () => {
  it('avisa lo agotado, lo bajo, los negativos y los lotes por vencer o vencidos', () => {
    const estados = estadoInventario(
      [
        { slug: 'helado', etiqueta: '1 kg', activo: 1, umbral: null },
        { slug: 'helado', etiqueta: '500 g', activo: 1, umbral: null },
        { slug: 'licor', etiqueta: '750 ml', activo: 1, umbral: null },
      ],
      [
        { slug: 'helado', etiqueta: '1 kg', existencias: 3, reservado: 0 },
        { slug: 'licor', etiqueta: '750 ml', existencias: -1, reservado: 0 },
      ],
      5,
    );
    const lotes = [
      { slug: 'helado', etiqueta: '1 kg', lote: 'A', vence: '2026-12-01', cantidad: 1 },
      { slug: 'helado', etiqueta: '1 kg', lote: 'B', vence: '2027-01-05', cantidad: 2 },
      { slug: 'helado', etiqueta: '1 kg', lote: 'C', vence: '2027-09-01', cantidad: 2 },
    ];
    expect(alertas(estados, lotes, catalogo, '2026-12-13', 30).map((a) => a.tipo)).toEqual(['bajo', 'agotado', 'negativo', 'vencido', 'vence']);
  });
  it('Dueño y Bodega llevan el inventario; Ventas y Solo lectura no lo cambian', () => {
    expect(puede({ rol: 'dueno' }, 'inventario')).toBe(true);
    expect(puede({ rol: 'bodega' }, 'inventario')).toBe(true);
    expect(puede({ rol: 'ventas' }, 'inventario')).toBe(false);
    expect(puede({ rol: 'lectura' }, 'inventario')).toBe(false);
  });
});
