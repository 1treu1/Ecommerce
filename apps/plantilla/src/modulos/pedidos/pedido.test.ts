import { describe, expect, test } from 'vitest';
import { celular, enlaceWhatsApp } from '../base';
import type { Linea } from '../carrito';
import type { Municipio, Opcion } from '../envios';
import { codigoDeSeguimiento, enlaceDeSeguimiento, mensaje, numeroDePedido, requiereTornaguia, total, vacio, validar, type Pedido } from './pedido';

const datos = { ...vacio, nombre: 'Ana Ruiz', celular: '300 123 4567', direccion: 'Calle 10 # 20-30', aceptaTerminos: true, aceptaDatos: true };

// La tienda de muestra sale de Manizales (Caldas).
const helado: Linea = {
  slug: 'helado',
  presentacion: '1 kg',
  cantidad: 2,
  nombre: 'Helado artesanal de vainilla',
  foto: '',
  fondo: '',
  precio: 32000,
  pesoGramos: 1150,
  conservacion: 'congelado',
  soloMayores: false,
};
const cerveza: Linea = {
  slug: 'cerveza',
  presentacion: '330 ml',
  cantidad: 1,
  nombre: 'Cerveza artesanal rubia',
  foto: '',
  fondo: '',
  precio: 9000,
  pesoGramos: 550,
  conservacion: 'alcohol',
  soloMayores: true,
};

const pereira: Municipio = { codigo: '66001', nombre: 'Pereira', departamento: 'Risaralda', lon: -75.69, lat: 4.81 };
const chinchina: Municipio = { codigo: '17174', nombre: 'Chinchiná', departamento: 'Caldas', lon: -75.6, lat: 4.98 };
const avion: Opcion = {
  servicioId: 'carga-aerea',
  empresa: 'Carga aérea',
  medio: 'avion',
  cobertura: 'aeropuerto',
  detalle: '',
  entrega: 'Lo recoges en el aeropuerto de Pereira',
  kilos: 5.1,
  termos: 1,
  transporte: 50000,
  empaque: 20000,
  total: 70000,
  diasMin: 1,
  diasMax: 2,
  estimada: true,
};
const transportadora: Opcion = { ...avion, servicioId: 'transportadora', empresa: 'Transportadora', medio: 'carretera', cobertura: 'puerta', entrega: 'Llega a tu dirección' };
const recoger: Opcion = { ...avion, servicioId: 'recoger', empresa: 'Recoger', medio: 'recoger', cobertura: 'origen', entrega: 'Lo recoges con nosotros', termos: 0, total: 0 };

const pedido: Pedido = {
  numero: '261211-AB12',
  datos,
  destino: pereira,
  envio: avion,
  autorizadoEl: '11/12/2026, 6:00 p. m.',
  lineas: [helado],
};

describe('celular', () => {
  test.each([['3001234567'], ['300 123 4567'], ['+57 300 123 4567'], ['573001234567']])('%s sirve', (x) => expect(celular(x)).toBe('3001234567'));
  test.each(['', '6041234567', '30012345'])('%s no sirve', (x) => expect(celular(x)).toBeNull());
});

describe('validar', () => {
  const listo = { lineas: [helado], destino: pereira, envio: avion, hayOpciones: true };

  test('con todo lleno no hay errores', () => expect(validar(datos, listo)).toEqual({}));

  test('no hay pedido mínimo: una sola unidad basta', () => {
    expect(validar(datos, { ...listo, lineas: [{ ...helado, cantidad: 1, presentacion: '500 g' }] })).toEqual({});
  });

  test('pide el municipio y la forma de envío', () => {
    expect(validar(datos, { ...listo, destino: null })).toHaveProperty('destino');
    expect(validar(datos, { ...listo, envio: null })).toHaveProperty('envio');
    expect(validar(datos, { ...listo, envio: null, hayOpciones: false }).envio).toContain('no llega');
  });

  test('la dirección solo hace falta si llega a la puerta', () => {
    const sin = { ...datos, direccion: '' };
    expect(validar(sin, listo)).toEqual({});
    expect(validar(sin, { ...listo, envio: recoger })).toEqual({});
    expect(validar(sin, { ...listo, envio: transportadora })).toHaveProperty('direccion');
  });

  test('con licor pide confirmar la mayoría de edad', () => {
    expect(validar(datos, { ...listo, lineas: [cerveza] })).toHaveProperty('mayorDeEdad');
    expect(validar({ ...datos, mayorDeEdad: true }, { ...listo, lineas: [cerveza] })).toEqual({});
  });

  test('sin autorización de datos no deja pedir', () => {
    expect(validar({ ...datos, aceptaDatos: false }, listo)).toHaveProperty('aceptaDatos');
    expect(validar({ ...datos, aceptaTerminos: false }, listo)).toHaveProperty('aceptaTerminos');
  });
});

describe('mensaje de WhatsApp', () => {
  test('trae productos, envío, total estimado, pago y autorización', () => {
    const m = mensaje(pedido);
    expect(m).toContain('• 2 × Helado artesanal de vainilla, 1 kg: $64.000');
    expect(m).toContain('Envío a Pereira, Risaralda: $70.000 (estimado)');
    expect(m).toContain('Carga aérea. Lo recoges en el aeropuerto de Pereira. 1 a 2 días hábiles. 1 termo de icopor.');
    expect(m).toContain('*Total estimado: $134.000*');
    expect(m).toContain('Pago: lo acordamos por WhatsApp.');
    expect(m).toContain('Acepté los términos y autoricé el uso de mis datos para este pedido (11/12/2026, 6:00 p. m.)');
    expect(m).not.toContain('tornaguía');
    expect(total(pedido)).toBe(134000);
  });

  test('dice si acepta las promociones', () => {
    expect(mensaje(pedido)).toContain('No quiero recibir promociones.');
    expect(mensaje({ ...pedido, datos: { ...datos, aceptaPromociones: true } })).toContain('También acepto recibir promociones.');
  });

  test('el licor que sale del departamento avisa la tornaguía y la edad', () => {
    const conLicor = { ...pedido, lineas: [helado, cerveza], datos: { ...datos, mayorDeEdad: true } };
    expect(requiereTornaguia(conLicor)).toBe(true);
    expect(mensaje(conLicor)).toContain('necesita tornaguía');
    expect(mensaje(conLicor)).toContain('Confirmo que tengo 18 años o más.');
    expect(mensaje(conLicor)).toContain('Prohíbase el expendio de bebidas embriagantes a menores de edad.');
    expect(requiereTornaguia({ ...conLicor, destino: chinchina })).toBe(false);
  });

  test('el enlace conserva tildes, saltos de línea y símbolos', () => {
    const url = new URL(enlaceWhatsApp('573001234567', mensaje(pedido)));
    expect(url.origin + url.pathname).toBe('https://wa.me/573001234567');
    expect(url.searchParams.get('text')).toBe(mensaje(pedido));
  });
});

test('el número de pedido lleva la fecha y no usa letras que se confundan', () => {
  expect(numeroDePedido(new Date('2026-12-11T00:00:00Z'), () => 0)).toBe('261211-AAAA');
  expect(numeroDePedido(new Date('2026-12-11T00:00:00Z'))).toMatch(/^261211-[A-HJ-NP-Z2-9]{4}$/);
});

test('el código de seguimiento es largo, al azar y cabe en un enlace', () => {
  const codigo = codigoDeSeguimiento();
  expect(codigo).toMatch(/^[\w-]{24}$/);
  expect(codigoDeSeguimiento()).not.toBe(codigo);
  expect(codigoDeSeguimiento(() => new Uint8Array(24))).toBe('A'.repeat(24));
  expect(enlaceDeSeguimiento('https://tienda.example/', '261211-AB12', 'x'.repeat(24))).toBe(
    `https://tienda.example/pedido/estado/#n=261211-AB12&c=${'x'.repeat(24)}`,
  );
});

test('el mensaje lleva el enlace de seguimiento si lo hay', () => {
  const pedido = {
    numero: '261211-AB12',
    datos: { ...vacio, nombre: 'Ana Ruiz', celular: '3001234567', aceptaTerminos: true, aceptaDatos: true },
    destino: { codigo: '17001', nombre: 'Manizales', departamento: 'Caldas' } as Municipio,
    envio: { servicioId: 'x', empresa: 'Lo recoges', entrega: 'En la tienda', total: 0, diasMax: 0 } as unknown as Opcion,
    autorizadoEl: 'ahora',
    lineas: [],
    seguimiento: 'https://tienda.example/pedido/estado/#n=261211-AB12&c=abc',
  } as Pedido;
  expect(mensaje(pedido)).toContain('Para ver cómo va: https://tienda.example/pedido/estado/#n=261211-AB12&c=abc');
});
