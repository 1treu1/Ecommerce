import { describe, expect, test } from 'vitest';
import { celular, enlaceWhatsApp, mensaje, numeroDePedido, total, vacio, validar, type Pedido } from './pedido';

const datos = {
  ...vacio,
  nombre: 'Ana Ruiz',
  celular: '300 123 4567',
  departamento: 'Antioquia',
  ciudad: 'Medellín',
  direccion: 'Calle 10 # 20-30, apto 402',
  aceptaDatos: true,
};

const pedido: Pedido = {
  numero: '261209-AB12',
  datos,
  envio: 0,
  autorizadoEl: '9/12/2026, 6:00 p. m.',
  lineas: [
    { slug: 'a', unidades: 1, cantidad: 1, nombre: 'Especiero', foto: '', fondo: '', precio: 89900 },
    { slug: 'b', unidades: 6, cantidad: 2, nombre: 'Cajas para zapatos', foto: '', fondo: '', precio: 129900 },
  ],
};

describe('celular', () => {
  test.each([
    ['3001234567', '3001234567'],
    ['300 123 4567', '3001234567'],
    ['+57 300 123 4567', '3001234567'],
    ['573001234567', '3001234567'],
  ])('%s sirve', (entra, sale) => expect(celular(entra)).toBe(sale));

  test.each(['', '6041234567', '30012345', '30012345678'])('%s no sirve', (x) => expect(celular(x)).toBeNull());
});

describe('validar', () => {
  test('con todo lleno no hay errores', () => expect(validar(datos)).toEqual({}));

  test('sin autorización de datos no deja pedir', () => {
    expect(validar({ ...datos, aceptaDatos: false })).toHaveProperty('aceptaDatos');
  });

  test('vacío marca todos los campos obligatorios', () => {
    expect(Object.keys(validar(vacio)).sort()).toEqual(
      ['aceptaDatos', 'celular', 'ciudad', 'departamento', 'direccion', 'nombre'],
    );
  });
});

describe('mensaje de WhatsApp', () => {
  test('trae productos, total, dirección y autorización', () => {
    const m = mensaje(pedido);
    expect(m).toContain('• 1 × Especiero: $89.900');
    expect(m).toContain('• 2 × Cajas para zapatos (pack de 6): $259.800');
    expect(m).toContain('*Total: $349.700*');
    expect(m).toContain('Pago: contraentrega');
    expect(m).toContain('Celular: 3001234567');
    expect(m).toContain('Ciudad: Medellín, Antioquia');
    expect(m).toContain('Autorizo el uso de mis datos para este pedido (9/12/2026, 6:00 p. m.)');
    expect(m).toContain('No quiero recibir promociones.');
  });

  test('suma el envío cuando se cobra aparte', () => {
    expect(total({ ...pedido, envio: 12000 })).toBe(361700);
    expect(mensaje({ ...pedido, envio: 12000 })).toContain('Envío: $12.000');
  });

  test('el enlace conserva tildes, saltos de línea y símbolos', () => {
    const url = new URL(enlaceWhatsApp('573001234567', mensaje(pedido)));
    expect(url.origin + url.pathname).toBe('https://wa.me/573001234567');
    expect(url.searchParams.get('text')).toBe(mensaje(pedido));
  });
});

test('el número de pedido lleva la fecha y no usa letras que se confundan', () => {
  expect(numeroDePedido(new Date('2026-12-09T00:00:00Z'), () => 0)).toBe('261209-AAAA');
  expect(numeroDePedido(new Date('2026-12-09T00:00:00Z'))).toMatch(/^261209-[A-HJ-NP-Z2-9]{4}$/);
});
