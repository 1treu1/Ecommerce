// Lo que la matriz legal (documentos/matriz-legal.md, en la carpeta de la tienda) pide que digan los textos de la tienda.
import { describe, expect, it } from 'vitest';
import { avisoDePrivacidad, casillas } from './casillas';
import { mensajeAlCliente } from '../pedidos';
import { CONSERVAR, RECLAMOS_DE_DATOS, TIPOS } from './plazos';

const vendedor = { nombre: 'Asociación de Prueba', nit: '900000000-1', correo: 'prueba@example.com' };
const cop = (n: number) => `$${n.toLocaleString('es-CO')}`;

describe('el aviso de privacidad', () => {
  const aviso = avisoDePrivacidad(vendedor, '573000000000');
  it('dice quién responde y cómo contactarlo (Ley 1581, art. 12)', () => {
    expect(aviso).toContain('Asociación de Prueba');
    expect(aviso).toContain('NIT 900000000-1');
    expect(aviso).toContain('prueba@example.com');
    expect(aviso).toContain('+573000000000');
  });
  it('dice para qué, incluida la prueba con la IP, y los derechos', () => {
    expect(aviso).toMatch(/entregarte este pedido/);
    expect(aviso).toMatch(/IP/);
    expect(aviso).toMatch(/conocer, corregir y borrar/);
    expect(aviso).toMatch(/Superintendencia de Industria y Comercio/);
  });
  it('termina en el enlace a la política', () => expect(aviso.endsWith('política de datos')).toBe(true));
  it('en las PQR habla de la solicitud, no del pedido', () => {
    const otro = avisoDePrivacidad(vendedor, '573000000000', 'solicitud');
    expect(otro).toMatch(/responder tu solicitud/);
    expect(otro).not.toMatch(/pedido/);
  });
});

describe('las casillas', () => {
  it('términos y datos son textos distintos, y promociones dice que es opcional', () => {
    const c = casillas('Asociación de Prueba');
    expect(c.terminos).not.toEqual(c.datos);
    expect(c.terminos).toMatch(/términos/);
    expect(c.datos).toMatch(/Autorizo/);
    expect(c.promociones).toMatch(/opcional/);
  });
});

describe('el acuse de recibo (Ley 1480, art. 50 lit. d)', () => {
  const p = { numero: '261212-ABCD', nombre: 'Ana Prueba', total: 120000, valorEnvio: 20000, envio: { empresa: '4-72', entrega: '8 a 15 días hábiles' } };
  it('al confirmar lleva el precio con impuestos, el envío, el tiempo de entrega y la forma de pago', () => {
    const m = mensajeAlCliente('confirmado', p, cop);
    expect(m).toContain('Hola Ana');
    expect(m).toContain('$120.000');
    expect(m).toMatch(/impuestos incluidos/);
    expect(m).toContain('$20.000');
    expect(m).toContain('4-72. 8 a 15 días hábiles.');
    expect(m).toMatch(/pagar/);
  });
  it('sin datos de envío no inventa nada', () => {
    const m = mensajeAlCliente('nuevo', { numero: '261212-ABCD' }, cop);
    expect(m).not.toMatch(/Envío:/);
    expect(m).not.toMatch(/Total/);
  });
});

describe('los plazos', () => {
  it('se conservan como dice la matriz', () => {
    expect(CONSERVAR.pedidoSinConfirmarDias).toBe(30);
    expect(CONSERVAR.ventaAnos).toBe(10);
    expect(CONSERVAR.canceladoAnos).toBe(3);
    expect(CONSERVAR.solicitudAnos).toBe(3);
  });
  it('responden datos en 10 y 15 días hábiles, y la reversión del pago es una PQR', () => {
    expect(TIPOS['datos-consulta'].dias).toBe(10);
    for (const t of RECLAMOS_DE_DATOS) expect(TIPOS[t].dias).toBe(15);
    expect(TIPOS.reversion.grupo).toBe('pqr');
  });
});
