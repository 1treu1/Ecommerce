import { total, type Pedido } from '../../../modulos/pedidos';

export type Guardado = 'guardando' | 'listo' | 'fallo';

/** Guarda el pedido en la tienda sin frenar WhatsApp: el navegador lo termina de enviar aunque se cambie de página. */
export function guardarPedido(p: Pedido, codigo: string, prueba: boolean): Promise<Guardado> {
  const cuerpo = {
    numero: p.numero,
    codigo,
    lineas: p.lineas.map(({ slug, presentacion, cantidad, precio }) => ({ slug, presentacion, cantidad, precio })),
    destino: p.destino.codigo,
    envio: p.envio.servicioId,
    totalCliente: total(p),
    prueba,
    datos: {
      nombre: p.datos.nombre.trim(),
      celular: p.datos.celular,
      direccion: p.datos.direccion.trim(),
      indicaciones: p.datos.indicaciones.trim(),
      mayorDeEdad: p.datos.mayorDeEdad,
      aceptaTerminos: p.datos.aceptaTerminos,
      aceptaDatos: p.datos.aceptaDatos,
      aceptaPromociones: p.datos.aceptaPromociones,
    },
  };
  return fetch('/api/pedidos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), keepalive: true })
    .then((r) => (r.ok ? 'listo' : 'fallo') as Guardado)
    .catch(() => 'fallo' as Guardado);
}
