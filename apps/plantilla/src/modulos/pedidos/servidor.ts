// Pedidos, lo del servidor: se guardan antes de abrir WhatsApp, el cliente ve cómo va el suyo y el equipo los maneja
// desde el panel.
export { limpiezaDePedidos, porLimpiar } from './servidor/limpieza/servicio';
export { anonimizarPedidos, corregirPedidos, pedidosDelCelular, sinPromociones, type Pedido as PedidoGuardado } from './servidor/repositorio';
export { rutasDePedidos, rutasDePedidosEnElPanel } from './servidor/rutas';
