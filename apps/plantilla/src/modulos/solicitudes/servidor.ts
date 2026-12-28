// Solicitudes: peticiones, quejas, reclamos y solicitudes sobre datos personales. Cada una lleva un radicado, un
// plazo que cuenta en días hábiles (src/modulos/legal/plazos.ts) y un enlace para ver en qué va.
export { corregirSolicitudes, reclamoEnTramite, solicitudesDelCelular, type Solicitud } from './servidor/repositorio';
export { rutasDeSolicitudes, rutasDeSolicitudesEnElPanel } from './servidor/rutas';
export { anonimizarSolicitudes, limpiezaDeSolicitudes } from './servidor/servicio';
