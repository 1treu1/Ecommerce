import { expect, test } from 'vitest';
import { abrirTienda, pedidoDe, solicitudDe } from './tienda';

// Misma ficha y mismas solicitudes. El navegador nunca decide si un pedido real es de prueba.
for (const estado of ['prueba', 'vendiendo', 'abierta'] as const) {
  const tienda = await abrirTienda(`negocio.estado = '${estado}';`, { alAzar: true });
  test(`pedidos y solicitudes en estado ${estado}`, async () => {
    const pedido = pedidoDe({ prueba: false });
    const solicitud = solicitudDe({ prueba: false });
    expect((await tienda.pedir('/api/pedidos', { cuerpo: pedido })).estado).toBe(200);
    expect((await tienda.pedir('/api/solicitudes', { cuerpo: solicitud })).estado).toBe(200);
    const marca = Number(estado === 'prueba');
    expect(await tienda.filas('SELECT prueba FROM pedidos WHERE numero = ?', pedido.numero)).toEqual([{ prueba: marca }]);
    expect(await tienda.filas('SELECT prueba FROM solicitudes WHERE radicado = ?', solicitud.radicado)).toEqual([{ prueba: marca }]);
  });
}
