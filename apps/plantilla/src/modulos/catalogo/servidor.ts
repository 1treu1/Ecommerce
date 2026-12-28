// Catálogo, lo del servidor: los precios, los agotados y las fotos que cambia el equipo, y las páginas con lo de hoy.
export { catalogoBase, complementarAjustes, leerAjustes, olvidarAjustes } from './servidor/productos/servicio';
export { rutasDeProductos } from './servidor/productos/rutas';
export { rutasDeFotos, rutasDeFotosEnElPanel } from './servidor/fotos/rutas';
export { cambiaConElPanel, paginaDeHoy } from './servidor/paginas/rutas';
