// Inventario, lo del servidor: las existencias que ve la tienda, los movimientos que deja cada pedido y la pestaña
// «Inventario» del panel. Las cuentas están en ./inventario.ts.
export { conExistencias } from './servidor/existencias/servicio';
export { inventarioDePedido, movimientosDePedido, textoDeFaltantes } from './servidor/pedidos/servicio';
export { borrarDePedidos } from './servidor/repositorio';
export { rutasDeInventario } from './servidor/rutas';
